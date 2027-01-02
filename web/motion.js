import * as T from './vendor/three.module.min.js';
import {supportGrip} from './reload.js';
const V=T.Vector3,Q=T.Quaternion,up=new V(0,1,0),front=new V(0,0,1);
const pi=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const turn=(from,to,rate,dt)=>from+wrap(to-from)*(1-Math.exp(-rate*dt));
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;

// The root faces travel. All aim corrections are relative to the original
// pose sampled by the mixer on this frame and restored before its next update.
export function restore(unit){
  for(const [bone,pose] of unit.edits)bone.quaternion.copy(pose);
  unit.edits.clear();
}
function mutate(unit,bone){
  if(unit.edits.has(bone))return;
  let saved=unit.bindCache.get(bone);
  if(!saved){saved=new Q();unit.bindCache.set(bone,saved)}
  unit.edits.set(bone,saved.copy(bone.quaternion));
}
// Scratch values are reused for the two-bone solver. One ancestor update
// gives us all three joints instead of traversing the spine for each point.
const parentQ=new Q(),deltaQ=new Q(),axisQ=new Q(),rotQ=new Q();
const jointA=new V(),jointB=new V(),jointC=new V(),dir=new V(),old=new V(),bend=new V();
const matrixPosition=new V(),matrixScale=new V();
function orient(unit,bone,delta){
  mutate(unit,bone);
  bone.parent.matrixWorld.decompose(matrixPosition,parentQ,matrixScale);
  rotQ.copy(parentQ).invert().multiply(delta).multiply(parentQ);
  bone.quaternion.premultiply(rotQ);
  bone.updateWorldMatrix(false,false);
}
function twist(unit,bone,axis,amount){
  if(Math.abs(amount)<1e-5)return;
  bone.parent.updateWorldMatrix(true,false);
  orient(unit,bone,axisQ.setFromAxisAngle(axis,amount));
}
function aimJoint(unit,bone,child,target){
  child.updateWorldMatrix(true,false);
  jointA.setFromMatrixPosition(bone.matrixWorld);
  old.setFromMatrixPosition(child.matrixWorld).sub(jointA).normalize();
  dir.copy(target).sub(jointA).normalize();
  orient(unit,bone,deltaQ.setFromUnitVectors(old,dir));
}
// Analytic two-link solve. Measured segment lengths preserve each character's proportions.
function limb(unit,a,b,c,dest,pole){
  c.updateWorldMatrix(true,false);
  const A=jointA.setFromMatrixPosition(a.matrixWorld);
  const B=jointB.setFromMatrixPosition(b.matrixWorld);
  const C=jointC.setFromMatrixPosition(c.matrixWorld);
  const upper=A.distanceTo(B),lower=B.distanceTo(C);
  dir.subVectors(dest,A);
  if(dir.lengthSq()<1e-8)return;
  const length=clamp(dir.length(),Math.abs(upper-lower)+.002,upper+lower-.001);
  dir.normalize();
  const along=(upper*upper-lower*lower+length*length)/(2*length);
  const high=Math.sqrt(Math.max(0,upper*upper-along*along));
  pole.addScaledVector(dir,-dir.dot(pole));
  if(pole.lengthSq()<.00001)pole.crossVectors(dir,Math.abs(dir.y)<.9?up:front);
  bend.copy(dir).multiplyScalar(along).addScaledVector(pole.normalize(),high).normalize();
  old.subVectors(B,A).normalize();
  orient(unit,a,deltaQ.setFromUnitVectors(old,bend));
  b.updateWorldMatrix(false,false);c.updateWorldMatrix(false,false);
  B.setFromMatrixPosition(b.matrixWorld);
  old.setFromMatrixPosition(c.matrixWorld).sub(B).normalize();
  dir.multiplyScalar(length).add(A).sub(B).normalize();
  orient(unit,b,deltaQ.setFromUnitVectors(old,dir));
}
export function initPose(unit){
  unit.edits=new Map();unit.bindCache=new Map();
  unit.bones={};
  unit.node.traverse(o=>{if(o.isBone)unit.bones[o.name]=o});
  unit.contacts={};
}
export function travel(unit,x,z,dt,fallback,teleport=false,aim){
  const dx=x-unit.x,dz=z-unit.z,d=Math.hypot(dx,dz);
  const reset=teleport||!Number.isFinite(d)||d>Math.max(3,dt*46);
  unit.x=x;unit.z=z;
  const speed=reset||dt<=0?0:Math.min(32,d/dt);
  unit.speed=reset?0:mix(unit.speed||0,speed,1-Math.exp(-18*dt));
  let direction=speed>.14?Math.atan2(dx,dz):fallback;
  // When backpedalling, keep the muzzle in front of the chest. Reverse the
  // actual leg cycle too, so the planted foot still moves against travel.
  const backward=Number.isFinite(aim)&&Math.abs(wrap(direction-aim))>(unit.backward?1.67:2.04);
  if(reset||backward!==unit.backward)unit.contacts={};
  unit.backward=backward;
  if(backward)direction=wrap(direction+pi);
  const bank=reset?0:clamp(wrap(direction-unit.heading)*.48,-.175,.175)*clamp(speed/5,0,1);
  unit.lean=mix(unit.lean||0,bank,1-Math.exp(-11*dt));
  if(reset||!Number.isFinite(unit.heading)){
    unit.heading=direction;unit.contacts={};unit.aimYaw=aim??fallback;unit.lean=0;
  }else{
    const delta=Math.abs(wrap(direction-unit.heading));
    unit.heading=turn(unit.heading,direction,delta>1.4?32:21,dt);
  }
  unit.node.position.set(x,0,z);
  unit.node.rotation.set(0,unit.heading,0,'YXZ');
  return speed;
}
export function gait(unit,moving,hero,dt,offset=0){
  const speed=unit.speed/unit.node.scale.x;
  let key=hero?'Idle_Loop':'Zombie_Idle_Loop';
  if(moving){
    const old=unit.action?.getClip().name;
    const running=speed>(old==='Sprint_Loop'?4.9:5.8)&&unit.clips.has('Sprint_Loop');
    const jogging=speed>(old==='Jog_Fwd_Loop'?1.85:2.35);
    key=running?'Sprint_Loop':jogging?'Jog_Fwd_Loop':hero?'Walk_Loop':'Zombie_Walk_Fwd_Loop';
  }
  const rate=key==='Sprint_Loop'?speed/6.45:key==='Jog_Fwd_Loop'?speed/5.22:key==='Walk_Loop'?speed/.91:speed/.84;
  const clip=unit.action?.getClip();
  const sync=clip&&/Walk|Jog|Sprint/.test(clip.name)?unit.action.time/clip.duration:offset;
  unit.play(key,dt,moving?(unit.backward?-1:1)*clamp(rate,.4,1.94):1,sync);
}
// Cap foot drift over the short, weight-bearing part of each stride.
export function plant(unit,dt){
  const z=unit.bones;
  for(const s of ['l','r']){
    const foot=z['foot_'+s],toe=z['ball_'+s],at=toe.getWorldPosition(new V());
    let lock=unit.contacts[s];
    const scale=unit.node.scale.x;
    const clip=unit.action.getClip();
    const walking=clip.name.includes('Walk');
    const phase=(unit.action.time/clip.duration+(s==='r'?0:.5))%1;
    // The toe dips during the forward swing. Wait for heel strike before locking it.
    if((walking&&phase>.059&&phase<.51)||at.y>.105*scale||unit.speed>19||dt>.082){delete unit.contacts[s];continue}
    if(!lock){unit.contacts[s]={at,age:0};continue}
    lock.age+=dt;
    const maxAge=walking?.66/Math.abs(unit.action.timeScale):.21;
    if(lock.age>maxAge)continue;
    const error=lock.at.clone().sub(at);
    error.y=0;
    error.clampLength(0,.125*scale).multiplyScalar((1-ease((at.y/scale-.046)/.059))*(1-ease((lock.age/maxAge-.69)/.31)));
    if(error.lengthSq()<.000005)continue;
    const footRot=foot.getWorldQuaternion(new Q());
    const kneePole=new V(s==='l'?.14:-.14,0,1).applyQuaternion(unit.node.quaternion);
    limb(unit,z['thigh_'+s],z['calf_'+s],foot,foot.getWorldPosition(new V()).add(error),kneePole);
    mutate(unit,foot);foot.quaternion.copy(foot.parent.getWorldQuaternion(new Q()).invert().multiply(footRot));
  }
}
// Position keys are in metres around the upper chest. Alternate diagonal cuts
// and a rising draw. Contact is 36% of the move, also used by the simulation.
export function swordPose(phase,cut,guard=0){
  if(guard>0){
    // Catch the blade across the collar, then ease it down as the block expires.
    const w=ease(guard/.14)*ease((.55-guard)/.072);
    return {grip:new V(-.112-.078*w,-.26+.34*w,.31+.055*w),yaw:.53+.78*w,
      pitch:-.96+.48*w,roll:-.67*w,twist:-.32*w,attack:0};
  }
  const side=cut%2?1:-1,rising=cut%3===0;
  const prep=ease(phase/.22),swing=ease((phase-.21)/.32),recover=ease((phase-.55)/.45);
  const attack=prep*(1-recover),sweep=side*(swing*2-1);
  const lift=(rising?-1:1)*(1-2*swing);
  const yaw=mix(.53,sweep*1.5,attack);
  const pitch=mix(-.96,-lift*.59,attack);
  const grip=new V(mix(-.112,sweep*.33,attack),mix(-.26,lift*.212-.036,attack),.31+.14*attack*(1-Math.abs(sweep)));
  return {grip,yaw,pitch,roll:side*attack*.67,twist:sweep*attack*.51,attack};
}
export function driveArms(unit,st,held,dt,moving,menu){
  const z=unit.bones,node=unit.node,blade=held.blade;
  const cutting=blade&&st.bladeTime>0;
  const phase=cutting?1-st.bladeTime/st.bladePeriod:0;
  const sword=swordPose(phase,st.cut,st.field.guard);
  const shot=st.cues.find(e=>e.kind===2&&e.source===held.id);
  const impulse=held.issue===21?1.32:held.issue===22?1.09:held.issue===20?.68:held.id===17?1.16:held.id===18?.37:held.id===19?.28:.85;
  if(shot&&unit.lastShot!==shot){
    unit.recoil=Math.min(1.5,(unit.recoil||0)+shot.size*impulse);
    unit.lastShot=shot;
  }else unit.recoil=(unit.recoil||0)*Math.exp(-18*dt);
  const recoil=unit.recoil*(st.kitMask&2?.72:1);
  const service=held.reload;
  const dressing=st.field.heal?Math.sin(pi*st.field.heal/(st.field.using===0?1.25:.9)):0;
  const goal=menu?unit.heading:cutting?pi/2-st.bladeAngle:pi/2-st.aim;
  unit.aimYaw=turn(unit.aimYaw,goal,cutting?34:23,dt);
  let offset=wrap(unit.aimYaw-unit.heading);
  if(Math.abs(offset)>2.88&&unit.upperTurn*offset<0)offset=Math.sign(unit.upperTurn)*Math.abs(offset);
  const torso=clamp(offset,-1.74,1.74)+(blade?sword.twist:0);
  unit.upperTurn=mix(unit.upperTurn||0,torso,1-Math.exp(-22*dt));
  const twistAngle=unit.upperTurn;
  for(const [bone,factor] of [[z.spine_01,.32],[z.spine_02,.36],[z.spine_03,.32]])twist(unit,bone,up,twistAngle*factor);
  twist(unit,z.neck_01,up,clamp(offset-twistAngle,-.5,.5)*.64);
  const side=new V(1,0,0).applyAxisAngle(up,unit.aimYaw);
  if(moving){
    const leanAxis=front.clone().applyQuaternion(node.quaternion);
    twist(unit,z.spine_01,leanAxis,-unit.lean);
    twist(unit,z.neck_01,leanAxis,unit.lean*.56);
  }
  twist(unit,z.spine_02,side,-recoil*.072+(cutting?.13*sword.attack:0)+(st.dashT>0?.32:0));
  twist(unit,z.neck_01,side,.17*service.lift);
  const chest=z.spine_03.getWorldPosition(new V());
  const shoulder=z.upperarm_r.getWorldPosition(new V()).lerp(z.upperarm_l.getWorldPosition(new V()),.5);
  chest.lerp(shoulder,.72);
  // On a sudden aim change, align the muzzle to the simulated shot at release.
  if(shot)unit.aimYaw=pi/2-shot.angle;
  const aim=new Q().setFromAxisAngle(up,unit.aimYaw);
  const weapon=held.g;
  const rest=menu?1:0,scale=node.scale.x;
  const heavy=held.id===18||held.id===19||held.id===13;
  const breath=Math.sin((st.timeS||0)*2.57);
  const gunOffset=new V(-.11,-.058-recoil*.014-rest*.095-(heavy?.053:0), (held.id===17?.449:.268)-recoil*.065);
  gunOffset.x+=.065*service.lift;
  gunOffset.y-=.048*service.lift-.018*service.seat;
  gunOffset.z-=.061*service.lift;
  if(!menu&&moving){
    const phase=2*pi*unit.action.time/unit.action.getClip().duration;
    gunOffset.x+=.019*Math.sin(phase);gunOffset.y+=.016*Math.cos(2*phase);
  }else gunOffset.y+=.005*breath;
  const grip=(blade?sword.grip:gunOffset).applyQuaternion(aim).multiplyScalar(scale).add(chest);
  const pitch=blade?sword.pitch:rest*.32-(st.immersive?Math.atan(st.gunSlope||0):.025)*(1-service.lift)+service.pitch-recoil*(held.id===17?.219:heavy?.052:.113)+.009*breath;
  const yaw=blade?sword.yaw:rest*.58+service.lift*.32+dressing*.44;
  const rotation=aim.clone().multiply(new Q().setFromEuler(new T.Euler(pitch,yaw,blade?sword.roll:rest*-.14+service.bank,'YXZ')));
  const rightOffset=blade?.012:0;
  const reach=new V(0,0,1).applyQuaternion(rotation);
  const chestSide=new V(1,0,0).applyAxisAngle(up,unit.heading+twistAngle);
  for(const s of ['r','l']){
    const left=s==='l',hand=z['hand_'+s];
    const handle=grip.clone().addScaledVector(reach,scale*(left?(blade?-.112:(held.supportZ??.198)):rightOffset));
    if(!blade&&left){
      supportGrip(handle,held,.198).applyQuaternion(rotation).multiplyScalar(scale).add(grip);
      handle.y-=dressing*.23*scale;
      handle.addScaledVector(reach,-dressing*.15*scale);
      // Free the support arm when firing over the shoulder.
      const reverse=ease((Math.abs(offset)-2.12)/.82)*(1-service.reach);
      if(reverse>0){
        const rest=chest.clone().addScaledVector(chestSide,.23*scale).addScaledVector(up,-.45*scale);
        handle.lerp(rest,reverse);
      }
    }
    const shoulder=z['upperarm_'+s];
    const toward=handle.clone().sub(shoulder.getWorldPosition(new V())).normalize();
    const wrist=handle.clone().addScaledVector(toward,-.073*scale);
    const pole=chestSide.clone().multiplyScalar(left?.62:-.62).addScaledVector(up,-1);
    limb(unit,shoulder,z['lowerarm_'+s],hand,wrist,pole);
    aimJoint(unit,hand,z['middle_01_'+s],handle);
    if(!left){
      const actual=hand.getWorldPosition(new V()).lerp(z.middle_01_r.getWorldPosition(new V()),.79);
      grip.copy(actual).addScaledVector(reach,-rightOffset*scale);
    }
  }
  weapon.position.copy(node.worldToLocal(grip));
  weapon.quaternion.copy(node.quaternion).invert().multiply(rotation);
  weapon.visible=true;
}

// Wind, contact and follow-through. Each row: forward transfer, pitch, twist,
// bank, neck pitch, then two wrist targets (x,y,z) relative to the chest.
// Author the lead arm on +X; mirroring happens once, before choosing the LOD.
const strikes=[
  [ // Walker: raised claw dragged diagonally across the body
    [-.09,-.14,.29,.11,-.17, .54,.39,.05, -.23,-.18,.4],
    [.31,.15,-.26,-.09,-.16, .06,.08,.78, -.42,-.25,.04],
    [.19,.21,-.4,-.16,-.08, -.29,-.31,.41, -.48,-.16,-.13]],
  [ // Runner: low coil, head-first pounce, trailing arm catches up
    [-.13,.27,.25,-.16,-.17, .42,-.32,-.24, -.3,.07,.39],
    [.23,.11,-.15,.09,-.23, .13,.19,.82, -.32,-.04,.6],
    [.12,.18,-.29,.16,-.09, .02,-.19,.51, -.18,.12,.63]],
  [ // Riot Brute: both fists overhead, crush down past the target
    [-.13,-.26,.07,0,-.09, .24,.81,.09, -.24,.81,.09],
    [.37,.49,-.08,.04,-.21, .13,-.21,.83, -.13,-.21,.83],
    [.28,.63,-.13,.07,-.13, .26,-.52,.39, -.26,-.52,.39]],
  [ // Spitter: inhale with hands drawn in, whip neck forward, recoil
    [-.12,-.31,.08,-.06,-.32, .15,.22,.31, -.15,.22,.31],
    [.2,.51,0,0,-.24, .56,-.21,-.18, -.56,-.21,-.18],
    [.04,.12,.1,.07,.18, .42,-.39,.05, -.42,-.39,.05]],
  [ // Boomer: spread arms around the belly, close in a bear hug
    [-.1,-.15,0,0,-.13, .84,.14,-.06, -.84,.14,-.06],
    [.36,.26,0,0,-.17, .33,.02,.74, -.33,.02,.74],
    [.24,.35,.04,.08,-.04, -.04,-.1,.51, .04,.06,.51]],
  [ // Stalker: sideways lean, scything backhand, high finish
    [-.09,.07,.47,-.45,-.13, .69,-.28,.03, -.12,.27,.31],
    [.29,.16,-.2,.19,-.18, .03,.09,.84, -.48,.12,-.12],
    [.17,.03,-.54,.37,-.06, -.4,.39,.3, -.52,-.18,-.19]],
  [ // Apex: one huge descending hammer blow, off-hand guards the chest
    [-.17,-.22,.45,.24,-.09, .57,.82,-.12, -.21,.09,.59],
    [.49,.54,-.32,-.15,-.32, .03,-.29,1.04, -.63,.08,.06],
    [.33,.66,-.47,-.22,-.12, -.34,-.58,.55, -.67,-.12,-.22]]
];
const cast=[
  [-.07,-.23,0,0,-.18, .19,.53,.36, -.19,.53,.36],
  [.09,.15,0,0,-.15, .96,.45,.16, -.96,.45,.16],
  [.04,.24,0,0,-.08, .74,-.08,.41, -.74,-.08,.41]];
const charge=[
  [-.14,.37,-.33,.18,-.27, .18,.13,.44, -.59,-.12,-.17],
  [.14,.29,-.24,.11,-.25, .12,.18,.66, -.58,-.14,-.25]];
const windEnd=[.26,.24,.31,.3,.26,.31,.28];
// Native clip contact frames, measured against forward wrist extension.
const clipHit=[.32,.61,.34,.45,.34,.58,.27];
function wrists(v,a,b,t,i,side){
  v.set(side*mix(a[i],b[i],t),mix(a[i+1],b[i+1],t),mix(a[i+2],b[i+2],t));
}
// One persistent record per visible ID. Blood counts DOWN through .55 on
// contact; flag 32 is authoritative even for a blocked rush or zero atkAnim.
export function infectedMotion(m,z,st,dt){
  const k=z.kind,atk=clamp(z.atkAnim||0,0,1),face=Math.atan2(st.px-z.x,st.py-z.y);
  const fresh=!m||m.kind!==k||z.animT<m.animT;
  if(fresh)m={kind:k,side:z.id%2?1:-1,yaw:face,atk:0,mode:'idle',stagger:0,
    weight:0,forward:0,pitch:0,twist:0,roll:0,neck:0,lead:new V(),guard:new V()};
  const dx=z.x-m.x,dz=z.y-m.y,moving=dx*dx+dz*dz>.0004;
  const rush=!!(z.flags&32),exposed=!!(z.flags&64);
  const start=atk>0&&!rush&&(!m.atk||atk>m.atk+.01||m.mode==='rush');
  const clock=z.animT||0;
  if(start){
    m.side=-m.side;m.lock=face;m.mode='strike';
    if(k>=5){
      const beam=st.beams?.find(b=>b.kind===3&&(b.x1-z.x)**2+(b.y1-z.y)**2<25);
      if(beam){
        m.mode='brace';m.lock=Math.atan2(beam.x2-beam.x1,beam.y2-beam.y1);
      }else if(k===6&&st.zones?.some(h=>h.kind===3&&h.a>.28))m.mode='cast';
    }
  }
  if(rush&&m.mode!=='rush'){
    if(m.mode!=='brace')m.lock=moving?Math.atan2(dx,dz):face;
    m.mode='rush';m.launch=clock;
  }
  if(!rush&&!atk)m.mode='idle';
  const goal=m.mode==='idle'?(moving&&!exposed?Math.atan2(dx,dz):face):m.lock;
  m.yaw=fresh?goal:turn(m.yaw,goal,m.mode==='idle'?22:32,dt);
  m.x=z.x;m.y=z.y;m.atk=atk;m.animT=clock;
  m.stagger=mix(m.stagger,+exposed,1-Math.exp(-dt*(exposed?18:9)));
  const strength=st.reduced?.47:1;
  if(m.mode==='idle'){
    // Broken shells, parries and the end of a rush clear the timer instantly.
    // Let only the visual overlay settle while the mixer returns to locomotion.
    if(m.weight){
      const fade=m.weight<.003?0:Math.exp(-22*dt);
      m.weight*=fade;m.forward*=fade;m.pitch*=fade;
      m.twist*=fade;m.roll*=fade;m.neck*=fade;
    }
    return m;
  }
  const p=1-atk,wind=windEnd[k],hit=clipHit[k];
  let frames=strikes[k],i=p<.45?0:1;
  let blend=i?ease((p-.45)/.19):ease((p-wind)/(.45-wind));
  m.weight=ease(p/wind)*(1-ease((p-.64)/.36));
  m.clip=p<.45?hit*p/.45:mix(hit,.985,(p-.45)/.55);
  if(m.mode==='cast'){
    frames=cast;
    // Apex spends .87s winding and then resumes the regular countdown.
    m.clip=.06+.88*p;
  }else if(rush||m.mode==='brace'){
    const elapsed=rush?clamp((clock-m.launch)/(8.2*.65),0,1):0;
    frames=charge;i=0;blend=rush?1:ease((p-.29)/.15);
    m.weight=rush?1:ease(p/.27);
    m.clip=rush?.14+elapsed*.25:.14*blend;
  }
  const a=frames[i],b=frames[i+1],w=m.weight*strength;
  m.forward=mix(a[0],b[0],blend)*w;
  m.pitch=mix(a[1],b[1],blend)*w;
  m.twist=mix(a[2],b[2],blend)*w*m.side;
  m.roll=mix(a[3],b[3],blend)*w*m.side;
  m.neck=mix(a[4],b[4],blend)*w;
  wrists(m.lead,a,b,blend,5,m.side);wrists(m.guard,a,b,blend,8,m.side);
  if(st.reduced)m.weight*=.78;
  return m;
}

const rightAxis=new V(),headingAxis=new V(),sternum=new V(),targetHand=new V(),elbowPole=new V();
const hands=['l','r'];
export function infectedStrike(unit,m){
  const z=unit.bones,root=unit.node,scale=root.scale.x;
  const forward=headingAxis.copy(front).applyQuaternion(root.quaternion);
  const right=rightAxis.set(1,0,0).applyQuaternion(root.quaternion);
  root.position.addScaledVector(forward,scale*m.forward);
  twist(unit,z.spine_01,right,m.pitch+.32*m.stagger);
  twist(unit,z.spine_02,up,m.twist);
  twist(unit,z.spine_03,forward,m.roll);
  twist(unit,z.neck_01,right,m.neck+.23*m.stagger);
  if(!m.weight)return;
  z.spine_03.getWorldPosition(sternum);
  for(const s of hands){
    const sign=s==='l'?1:-1,guide=sign===m.side?m.lead:m.guard;
    const arm=z['upperarm_'+s],lower=z['lowerarm_'+s],hand=z['hand_'+s];
    targetHand.copy(guide).applyQuaternion(root.quaternion).multiplyScalar(scale).add(sternum);
    elbowPole.copy(right).multiplyScalar(sign).addScaledVector(up,-.61).addScaledVector(forward,-.21);
    limb(unit,arm,lower,hand,targetHand,elbowPole);
    // Blend joint rotations (not only wrist targets) to avoid an elbow pop.
    if(m.weight<1&&unit.edits.has(arm)){
      arm.quaternion.slerp(unit.edits.get(arm),1-m.weight);
      lower.quaternion.slerp(unit.edits.get(lower),1-m.weight);
    }
  }
}

// Poses are layered on top of the rig's current frame. Restore() removes the
// edits before the next sample so crouching and rotating do not accumulate.
export function traversalPose(unit,st,held){
  const {node,bones:z}=unit;
  const floor=st.elevation*.05;
  node.position.y=floor;
  if(st.prone>0){
    const w=ease(st.prone),c=st.stance*(1-w);
    const side=new V(1,0,0).applyQuaternion(node.quaternion);
    const crawl=Math.min(1,Math.hypot(st.pvx,st.pvy)/34);
    const cycle=Math.sin(st.walkT*1.68)*crawl;
    // Pivot the pelvis over the player's footprint. Bias the chest upward
    // independently so the neck and muzzle continue tracking the target.
    const hip=z.thigh_l.getWorldPosition(new V()).lerp(z.thigh_r.getWorldPosition(new V()),.5);
    node.rotateX(1.49*w);
    const pivot=z.thigh_l.getWorldPosition(new V()).lerp(z.thigh_r.getWorldPosition(new V()),.5);
    node.position.add(hip.sub(pivot));
    node.position.y-=.45*c+(pivot.y+hip.y-floor-.235)*w;
    for(const leg of ['l','r']){
      const sign=leg==='l'?-1:1,stroke=(1+sign*cycle)*.5;
      twist(unit,z['thigh_'+leg],side,-1.08*c+(.1-.44*stroke)*w);
      twist(unit,z['thigh_'+leg],up,sign*(.17+.27*stroke)*w);
      twist(unit,z['calf_'+leg],side,1.84*c+(.16+.6*stroke)*w);
      twist(unit,z['foot_'+leg],side,-.5*c-.78*w);
    }
    twist(unit,z.spine_01,side,.31*c-.26*w);
    twist(unit,z.spine_03,side,-.22*w);
    twist(unit,z.neck_01,side,-.72*w);
    return;
  }
  if(st.stance&&!st.roll&&!st.mantle&&!st.lift){
    const a=st.stance,slide=Math.sin(pi*st.slide/.55);
    const axis=new V(1,0,0).applyQuaternion(node.quaternion);
    node.position.y-=(.45+.12*slide)*a;
    for(const leg of ['l','r']){
      const frontLeg=leg==='l';
      const bend=a*(1.84+(frontLeg?-1.29:.27)*slide);
      twist(unit,z['thigh_'+leg],axis,-a*(1.08+(frontLeg?.58:-.04)*slide));
      twist(unit,z['calf_'+leg],axis,bend);
      twist(unit,z['foot_'+leg],axis,-.34*bend);
    }
    twist(unit,z.spine_01,axis,a*(.31-.59*slide));
    twist(unit,z.neck_01,axis,-.15*a);
    return;
  }
  if(!st.land&&!st.roll&&!st.mantle&&!st.lift)return;
  const landing=Math.sin(pi*clamp(st.land/.17,0,1));
  const forward=front.clone().applyQuaternion(node.quaternion);
  const right=new V(1,0,0).applyQuaternion(node.quaternion);
  const climb=st.mantle>0,rolling=st.roll>0;
  const progress=rolling?1-st.roll/.48:climb?1-st.mantle/.62:0;
  const weight=Math.sin(pi*clamp(progress,0,1));
  // Vertical speed distinguishes the two halves of a jump even on a roof.
  const descent=ease((48-st.lift)/157);
  const flight=st.lift!==0?ease((179-st.lift)/102)*(1-.65*descent):0;
  const tuck=rolling?ease(progress/.21)*(1-ease((progress-.74)/.26)):0;
  const pull=climb?ease(progress/.36)*(1-ease((progress-.62)/.38)):0;
  const crouch=.104*landing+.407*tuck+.258*pull;
  node.position.y-=crouch;
  if(!rolling&&!climb&&!landing&&!flight)return;
  for(const s of ['l','r']){
    const leading=s==='l';
    const step=climb?(leading?ease(progress/.32)*(1-ease((progress-.56)/.36)):
       ease((progress-.29)/.38)*(1-ease((progress-.76)/.24))):0;
    const knee=flight*(leading?1.13:.74)+landing*.85+tuck*2.07+(leading?1.89:1.44)*step;
    const thigh=flight*(leading?1.23:.22)+landing*.456+tuck*(leading?1.39:1.24)+step*(leading?1.84:.87);
    twist(unit,z['thigh_'+s],right,-thigh);
    twist(unit,z['calf_'+s],right,knee);
    twist(unit,z['foot_'+s],right,-.25*knee);
  }
  twist(unit,z.spine_01,right,tuck*.82+landing*.24+.63*pull+.13*flight);
  twist(unit,z.spine_02,right,.37*tuck+.19*pull);
  twist(unit,z.neck_01,right,tuck*.71-.31*pull-.16*landing);
  if(!climb&&!rolling)return;
  held.g.visible=false;
  for(const s of ['l','r']){
    const sign=s==='l'?1:-1;
    const hand=z['hand_'+s],shoulder=z['upperarm_'+s];
    const reach=climb?new V(st.toX*.05,st.toZ*.05+.06,st.toY*.05).addScaledVector(forward,-.64)
      :z.Head.getWorldPosition(new V()).addScaledVector(forward,.19);
    reach.addScaledVector(right,.29*sign);
    const release=sign>0?.59:.67;
    const strength=climb?ease((progress-(sign>0?.034:0))/.185)*(1-ease((progress-release)/.29)):tuck;
    const target=hand.getWorldPosition(new V()).lerp(reach,strength);
    limb(unit,shoulder,z['lowerarm_'+s],hand,target,right.clone().multiplyScalar(sign).addScaledVector(up,-.83));
  }
  if(rolling){
    // Pivot around the tucked pelvis, not the sole of the boot.
    const pivot=z.pelvis.getWorldPosition(new V()).sub(node.position);
    node.position.add(pivot);
    node.rotateX(2*pi*ease((progress-.075)/.84));
    node.rotateZ(-.23*weight);
    pivot.applyAxisAngle(up,-unit.heading);
    node.position.sub(pivot.applyQuaternion(node.quaternion));
    // Raise the root just enough to keep the head and shoulders above ground.
    const sample=new V();
    let lift=0;
    for(const name of ['Head','spine_03','ball_l','ball_r','calf_l','calf_r']){
      const radius=name==='Head'?.176:name==='spine_03'?.18:name.startsWith('ball')?.019:.084;
      lift=Math.max(lift,floor+radius-z[name].getWorldPosition(sample).y);
    }
    node.position.y+=lift*tuck;
  }
}
