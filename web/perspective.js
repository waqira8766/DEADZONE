import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {swordPose,wrap} from './motion.js';
import {supportGrip} from './reload.js';
import {coverHeights as heights} from './scenery.js';

const V=T.Vector3,pi=Math.PI,{cos,sin,min,max,abs}=Math;
const cap=(x,a,b)=>max(a,min(b,x));
const sunlight=[0xff964e,0xffc68a,0xa6d5e6,0xff6b2c,0x91b3da,0xccbbf2,0xffb866,0xfe8395,0x85e4c5];
const heavyGuns=new Set([4,7,8,9,13,15,18,19]);

// Sample a tile of deterministic noise with hardware bilinear filtering.
// A single 64 KiB channel replaces sixteen sin() hashes per sky pixel.
function cloudTile(){
  const data=new Uint8Array(256*256);
  let seed=0x2b417fc;
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    data[i]=seed>>>24;
  }
  const tile=new T.DataTexture(data,256,256,T.RedFormat);
  tile.wrapS=tile.wrapT=T.RepeatWrapping;
  tile.magFilter=tile.minFilter=T.LinearFilter;
  tile.needsUpdate=true;
  return tile;
}

export function perspective(scene,camera){
  const ray=new T.Ray(),bounds=new T.Box3(),point=new V(),up=new V(0,1,0);
  let distance=4,prev=0,weapon,original,model,inCar=false;
  const setting=['wide','close','third','first'],names=['WIDE','CLOSE','THIRD PERSON','FIRST PERSON'];
  let mode=0;
  try{mode=max(0,setting.indexOf(localStorage.dzCamera))}catch{}
  let yaw=-pi/2,pitch=-.105,sensitivity=1,adsSpeed=.53,sideSign=1,focus=false,zoom=0;
  const sky=new T.Mesh(new T.SphereGeometry(163,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{orb:{value:new V(0,.25,-.968)},climate:{value:new V()},haze:{value:new T.Color()},light:{value:new T.Color()},wind:{value:0},tile:{value:cloudTile()}},
    vertexShader:`varying vec3 d; void main(){d=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}`,
    fragmentShader:`varying vec3 d;uniform vec3 haze,light,orb,climate; uniform float wind;uniform sampler2D tile;
      float noise(vec2 p){
        vec2 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return texture2D(tile,(q+f+.5)/256.).r;
      }
      void main(){
        vec3 v=normalize(d);
        float sun=clamp(dot(v,orb),0.,1.);
        float h=max(v.y,0.);
        vec2 p=v.xz/(.105+h)*1.8;
        p.x+=wind;
        float clouds=noise(p)*.50+noise(2.7*p)*.27+noise(7.3*p)*.15+noise(17.*p)*.08;
        float air=smoothstep(.0,.65,h);
        float mist=climate.z;
        float daylight=climate.x;
        float cover=smoothstep(.35,.68,clouds+.12*climate.y)*smoothstep(.01,.20,h);
        vec3 zenith=mix(vec3(.035,.061,.113),vec3(.22,.394,.573),daylight);
        vec3 sky=mix(haze,zenith,air);
        float halo=pow(sun,10.);
        vec3 scatter=light*(.34*halo+.53*pow(sun,200.));
        vec3 lining=mix(haze,vec3(.95,.84,.7),.46*daylight);
        vec3 bank=mix(lining,zenith,smoothstep(.37,.86,clouds)*.8+.13);
        bank+=scatter*(1.-cover)*1.8;
        sky=mix(sky+scatter,bank,cover);
        sky+=mix(vec3(.56,.69,.91),vec3(1.,.88,.61),daylight)
             *smoothstep(.99977,.99989,sun)*(1.-cover);
        sky=mix(sky,haze,mist*.63);
        gl_FragColor=vec4(sky,1.);
      }`
  }));
  // Draw at far depth after opaque geometry so hidden sky fragments can be rejected.
  sky.visible=false;sky.renderOrder=10000;scene.add(sky);
  // The foreground weapon is drawn with its own depth buffer, so doorways
  // and close targets cannot slice off the gun or the player's hands.
  const armsScene=new T.Scene(),eyes=new T.PerspectiveCamera(67,1,.025,6);
  const key=new T.DirectionalLight(0xffddaf,3.4);key.position.set(-3,5,-2);
  armsScene.add(key,new T.HemisphereLight(0xc3dfff,0xa28f82,1.86));
  const arms=[];
  {
    // One local, mipmapped grain tile for the rubber and woven panels.
    const pixels=new Uint8Array(64*64*4);
    let seed=731;
    for(let y=0;y<64;y++)for(let x=0;x<64;x++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const value=192+(seed>>>27)+(((x>>1)^(y>>1))&1)*25;
      pixels.set([value,value,value,255],(64*y+x)*4);
    }
    const grain=new T.DataTexture(pixels,64,64);
    grain.wrapS=grain.wrapT=T.RepeatWrapping;
    grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;
    grain.generateMipmaps=true;grain.needsUpdate=true;
    const fabric=(roughness,bumpScale)=>new T.MeshStandardMaterial({
      vertexColors:true,map:grain,bumpMap:grain,bumpScale,roughness
    });
    const glove=fabric(.64,.0012),sleeve=fabric(.95,.0019),guard=fabric(.78,.001);
    const rubber=0x191f22,leather=0x31393a,pad=0x41494a,thread=0x879185;
    function tint(g,hex,u=1,v=1){
      const c=new T.Color(hex),uv=g.attributes.uv,colors=new Float32Array(uv.count*3);
      for(let i=0;i<uv.count;i++){
        c.toArray(colors,i*3);
        uv.setXY(i,uv.getX(i)*u,uv.getY(i)*v);
      }
      return g.setAttribute('color',new T.BufferAttribute(colors,3));
    }
    const shell=(profile,hex,v)=>tint(new T.LatheGeometry(
      profile.map(([y,r])=>new T.Vector2(r,y)),28),hex,4,v);
    // The sleeve stretches along local Y. Gather the cloth just behind the fixed-size cuff.
    const armGeo=shell([[-.5,.092],[-.29,.088],[-.18,.082],[-.11,.087],[-.075,.081],
      [.06,.078],[.12,.082],[.15,.074],[.19,.079],[.24,.073],[.27,.077],
      [.30,.068],[.33,.071],[.36,.061],[.44,.053]],0x495851,6);
    const cloth=armGeo.attributes.position;
    for(let i=0;i<cloth.count;i++){
      const x=cloth.getX(i),y=cloth.getY(i),z=cloth.getZ(i),a=Math.atan2(x,z);
      const fold=1+.035*sin(6*a+9*y)+.019*cos(9*a-5*y);
      cloth.setXYZ(i,x*fold,y+.017*cos(3*a+8*y),z*fold*.95);
    }
    armGeo.computeVertexNormals();
    const bands=[
      shell([[-.018,.058],[.034,.055],[.057,.047],[.076,.034],[.079,0]],leather,.9),
      shell([[-.037,.062],[-.036,.074],[-.03,.076],[.026,.069],[.036,.063],[.036,.051]],rubber,.7),
      shell([[-.022,.074],[-.019,.078],[.013,.074],[.016,.069]],0x394440,.48),
      shell([[-.031,.075],[-.029,.077],[-.026,.075]],0x565f55,.06),
      shell([[.021,.069],[.024,.071],[.027,.068]],0x505a54,.06)
    ];
    const patch=(w,h,d,x,y,z,color)=>tint(new T.BoxGeometry(w,h,d).translate(x,y,z),color);
    bands.push(patch(.057,.031,.008,0,-.003,.074,rubber),patch(.046,.021,.003,0,-.003,.079,0x505952));
    for(let i=-3;i<=3;i++)bands.push(patch(.002,.014,.002,i*.005,-.003,.081,0x21282a));
    const cuffGeo=mergeGeometries(bands);
    for(const sign of [-1,1]){
      // Weapon-local +Z is forward; positive X here means the outside of either fist.
      const parts=[],p=(x,y,z)=>new V(-sign*x,y,z);
      function panel(x,y,z,rx,ry,rz,color,tilt=0){
        const g=new T.SphereGeometry(1,14,10).scale(rx,ry,rz).rotateY(-sign*tilt);
        parts.push(tint(g.translate(-sign*x,y,z),color,rx*54,ry*32));
      }
      function stroke(points,r,color,steps=12){
        const curve=new T.CatmullRomCurve3(points);
        parts.push(tint(new T.TubeGeometry(curve,steps,r,8),color,curve.getLength()*10,r*63));
      }
      panel(.014,-.006,-.017,.044,.059,.057,leather);
      panel(.033,-.006,-.021,.028,.049,.041,0x394341);
      panel(.043,-.004,.013,.016,.052,.024,rubber);
      for(let i=0;i<4;i++){
        const y=.034-i*.025,r=[.0125,.013,.012,.0105][i],z=[.015,.019,.015,.006][i];
        const trigger=sign>0&&i===0,tip=trigger?.071:.025-i*.003;
        const x=trigger?-.009:-.032+i*.002;
        stroke([p(.036,y,z-.017),p(.042,y,z),p(.029,y,z+.025),
          p(.006,y-.003,z+.037),p(x,y-.006,tip)],r,leather);
        panel(x,y-.006,tip,r,r,r,rubber);
        panel(.055,y,z,.011,r*.89,.019,pad,.22);
        panel(.036,y,z+.023,.009,r*.83,.014,rubber,.68);
        for(const dz of [-.006,0,.006])
          panel(.065,y,z+dz,.0018,r*.59,.0016,rubber);
      }
      // The firing thumb hooks behind the grip; the support thumb rides the fore-end.
      const thumb=sign>0?[p(.006,.004,-.045),p(-.022,.021,-.047),p(-.042,.034,-.019),p(-.043,.037,.012)]:
        [p(.021,.005,-.044),p(.039,.034,-.029),p(.036,.052,.005),p(.029,.053,.045)];
      stroke(thumb,.016,leather);
      const end=thumb[3];
      panel(-sign*end.x,end.y,end.z,.016,.016,.017,rubber);
      panel(.013,.038,-.031,.031,.016,.028,0x424c47);
      stroke([p(.054,-.033,-.032),p(.061,-.009,-.023),p(.058,.014,-.015),
        p(.049,.033,-.023),p(.025,.05,-.032),p(.002,.052,-.029)],.0013,thread);
      const hand=new T.Mesh(mergeGeometries(parts),glove);
      const arm=new T.Mesh(armGeo,sleeve),cuff=new T.Mesh(cuffGeo,guard);
      armsScene.add(hand,arm,cuff);arms.push({sign,hand,arm,cuff});
    }
  }
  const elbow=new V(),axis=new V();
  function firstPerson(st,held){
    if(original!==held){
      if(weapon)armsScene.remove(weapon);
      original=held;weapon=held.g.clone();weapon.visible=true;
      model={...held,g:new T.Group()};
      armsScene.add(weapon);
    }
    const narrow=cap(camera.aspect/.86,.54,1);
    model.shotSide=held.shotSide;
    const stride=min(1,Math.hypot(st.pvx,st.pvy)/245);
    const bob=st.reduced?0:sin(st.walkT)*stride*.014*(1-.58*st.prone);
    const service=held.reload;
    const dressing=st.field.heal?sin(pi*st.field.heal/(st.field.using===0?1.25:.9)):0;
    const kick=cap((held.kick||0),0,1)*(st.kitMask&2?.72:1)*(st.reduced?.45:1)*
      (held.issue===21?1.46:held.issue===22?1.2:held.issue===20?.75:1);
    const tuck=sin(pi*st.roll/.48);
    const climb=sin(pi*st.mantle/.62);
    const cut=st.field.guard>0?swordPose(0,st.cut,st.field.guard):
      st.bladeTime>0?swordPose(1-st.bladeTime/st.bladePeriod,st.cut):null;
    const swing=cut?.attack||0;
    const blade=held.blade;
    const gearY=-.245-(mode===3?(1-progress)*1.2:progress*3.8)+bob-.26*tuck-.59*climb;
    weapon.position.set(narrow*(.212+.012*stride*cos(st.walkT)),gearY,-.48+kick*.049);
    weapon.rotation.set(-.098-.12*kick+.48*tuck,pi+.142,-.041-.46*tuck,'YXZ');
    if(!blade){
      weapon.position.x*=1-.85*zoom;
      weapon.position.y+=service.lift*.119+service.seat*.017-dressing*.27;
      weapon.position.x-=service.lift*.081*narrow;
      weapon.position.z-=service.lift*.13;
      weapon.rotation.z+=service.bank;
      weapon.rotation.x+=service.pitch+dressing*.43;
      weapon.rotation.y+=service.lift*.26;
      weapon.position.x+=sin(st.timeS*1.9)*.005*(1-.8*zoom)*(1-.68*st.prone)*(st.kitMask&2?.65:1);
      const heavy=heavyGuns.has(held.id);
      weapon.position.z-=(heavy?.15:.03)+zoom*.104;
      weapon.position.y-=(heavy?.087:.032)+zoom*.032;
      weapon.rotation.y-=zoom*.124;
    }
    if(blade){
      weapon.position.x=narrow*(.168*(1-swing)-(cut?.grip.x||0)*swing);
      weapon.position.y+=.07+(cut?.grip.y||0)*swing+(st.field.guard>0?.39*(cut.grip.y+.26):0);
      weapon.position.z-=.15;
      weapon.rotation.set(cut?.pitch??-.96,pi+(cut?.yaw??.53),cut?.roll||0,'YXZ');
    }
    weapon.visible=st.mantle<=0;
    held.syncParts?.(weapon);
    // Weapon and hands are siblings in the untransformed overlay scene.
    weapon.updateMatrix();
    for(const {sign,hand,arm,cuff} of arms){
      const target=hand.position;
      if(sign<0&&!blade)supportGrip(target,held,.239);
      else target.set(0,-.03,sign<0?-.1:0);
      target.applyMatrix4(weapon.matrix);
      if(st.mantle>0)target.set(.156*sign*narrow,-.32+.31*climb,-.47-.04*sign);
      hand.quaternion.copy(weapon.quaternion);
      if(sign<0&&!blade){
        hand.rotateZ(.51*service.reach-.83*service.turn);
        hand.rotateX(.39*service.drop);
      }
      elbow.set(sign*.36*narrow,-.55-.13*tuck,.024);
      axis.subVectors(target,elbow);
      arm.position.copy(elbow).lerp(target,.5);arm.scale.y=axis.length();
      arm.quaternion.setFromUnitVectors(up,axis.normalize());
      cuff.position.copy(target).addScaledVector(axis,-.093);cuff.quaternion.copy(arm.quaternion);
    }
    model.g.quaternion.copy(camera.quaternion).multiply(weapon.quaternion);
    model.g.position.copy(weapon.position).applyQuaternion(camera.quaternion).add(camera.position);
    return model;
  }
  // Snapshot the last rendered camera in player-relative space. A second switch
  // mid-blend begins from the interpolated pose, including the current lens.
  const start=new V(),startQ=new T.Quaternion(),anchor=new V(),destination=new V();
  let startFov=33,blend=1,progress=1,lastMode=-1,wasFirst=false,firstVisible=false;
  let roofAlpha=0,startAlpha=0;
  function begin(st,dt){
    if(!st.phase){lastMode=-1;blend=1}
    else if(lastMode!==mode){
      if(lastMode!==-1){
        start.copy(camera.position).sub(anchor);
        startAlpha=roofAlpha;
        startQ.copy(camera.quaternion);startFov=camera.fov;blend=0;
        wasFirst=firstVisible;
      }
      lastMode=mode;
    }
    anchor.set(st.px*.05,st.elevation*.05,st.py*.05);
    blend=min(1,blend+min(.06,dt)/.52);
    progress=blend*blend*(3-2*blend);
    // Cut away during the player-height part of the camera sweep. Never leave
    // an opaque ceiling between a tactical camera and the landing.
    roofAlpha=st.reduced||!st.city||blend===1?Number(st.immersive):
      st.immersive?startAlpha+(1-startAlpha)*max(0,1-5*(1-blend)):startAlpha*max(0,1-5*blend);
    st.roofAlpha=roofAlpha;
    st.first=!inCar&&!!st.phase&&((mode===3&&progress>.79)||(mode!==3&&wasFirst&&progress<.074));
    firstVisible=st.first;
    st.blending=blend<1;
  }
  function finish(){
    if(progress>=1)return;
    camera.position.lerp(destination.addVectors(start,anchor),1-progress);
    camera.quaternion.slerp(startQ,1-progress);
    camera.fov=startFov+(camera.fov-startFov)*progress;
    camera.near=.06;
    camera.updateProjectionMatrix();
  }
  function setMode(index){
    mode=index;pitch=mode===2?-.184:-.093;
    try{localStorage.dzCamera=setting[mode]}catch{}
  }
  function move(x,y){
    if(mode<2)return [x,y];
    return [-sin(yaw)*x-cos(yaw)*y,cos(yaw)*x-sin(yaw)*y];
  }
  function look(dx,dy){
    const scale=sensitivity*(1-(1-adsSpeed)*zoom);
    yaw=wrap(yaw+dx*scale);
    pitch=cap(pitch-dy*scale,-.96,.5);
  }
  const muzzle=new V(),targetPos=new V(),unit=new V();
  let impact=0,critical=false;
  function occluded(st,x,y,z){
    muzzle.set(st.px,st.elevation+30-11.5*st.stance-10.5*st.prone,st.py);
    targetPos.set(x,y,z);
    unit.subVectors(targetPos,muzzle);
    const len=unit.length();
    ray.set(muzzle,unit.normalize());
    const x0=min(x,muzzle.x),x1=max(x,muzzle.x),z0=min(z,muzzle.z),z1=max(z,muzzle.z);
    const limit=max(0,len-4)**2;
    for(const o of st.obstacles){
      if(o.kind===2||o.x>x1||o.y>z1||o.x+o.w<x0||o.y+o.h<z0)continue;
      bounds.min.set(o.x,0,o.y);bounds.max.set(o.x+o.w,heights[o.kind]*20,o.y+o.h);
      if(ray.intersectBox(bounds,point)&&muzzle.distanceToSquared(point)<limit)return true;
      if(o.kind===11||o.kind===17){
        bounds.min.y=74.4;bounds.max.y=80;
        if(ray.intersectBox(bounds,point)&&muzzle.distanceToSquared(point)<limit)return true;
      }
    }
    return false;
  }
  // Converge the shoulder camera and the gun on the same point. A small
  // manual assist corrects parallax at close range without auto-firing.
  function target(st,pressed,auto){
    const fx=cos(yaw),fz=sin(yaw),shoulder=mode===2?sideSign*(camera.aspect<.85?.64:.92)*20:0;
    const boom=mode===2?distance*20:0;
    const barrel=30+st.elevation-11.5*st.stance-10.5*st.prone,eye=(mode===2?32.6:37)+st.elevation-11.5*st.stance-13.2*st.prone;
    const tangent=Math.tan(pitch);
    const pivot=260*cos(pitch);
    const answer={angle:yaw,slope:(eye-barrel)/pivot+tangent,fire:!!pressed};
    if(!pressed&&!auto||st.roll||st.mantle||st.field.floor)return answer;
    const reach=pressed?840:(st.activeGun===9||st.activeGun===11||st.activeGun===16)?630:385;
    let best=Infinity;
    for(const z of st.zombies){
      const dx=z.x-st.px,dz=z.y-st.py,front=dx*fx+dz*fz;
      if(front<1||front>reach||z.hp<=0)continue;
      const right=dz*fx-dx*fz;
      const parallax=(pivot-front)/(pivot+boom);
      const dxAim=right-shoulder*parallax;
      const h=z.kind===6?72:z.kind===2||z.kind===5?52:37;
      const rayY=eye+tangent*front+(mode===2?9.6*parallax:0);
      const dyAim=max(0,-rayY,rayY-h);
      const tolerance=pressed?.018:focus?.155:.31;
      if(abs(dxAim)>z.r+tolerance*(front+boom)||dyAim>4+tolerance*(front+boom))continue;
      const score=(abs(dxAim)+dyAim*.92)/(front+boom+5)+front*.00058;
      if(score>=best)continue;
      const hitY=pressed?cap(rayY,6,h*.94):h*.62;
      if(!pressed&&occluded(st,z.x,hitY,z.y))continue;
      best=score;
      answer.fire=true;answer.angle=Math.atan2(dz,dx);
      answer.slope=(hitY-barrel)/max(28,Math.hypot(dx,dz));
    }
    return answer;
  }
  const head=new V(),side=new V(),aim=new V(),boom=new V();
  function update(st,dt,held){
    impact=max(0,impact-dt);
    for(const e of st.cues)if(e.kind===3){
      critical=e.size===3;impact=critical?.26:.145;
    }

    const active=!inCar&&mode>=2&&st.phase!==0;
    sky.visible=st.field.floor!==2&&(active||st.blending||st.intro);
    if(sky.visible){
      sky.material.uniforms.haze.value.copy(scene.fog.color).convertLinearToSRGB();
      sky.material.uniforms.light.value.copy(st.sunColor||sky.material.uniforms.light.value.setHex(sunlight[st.district]));
      if(st.orb)sky.material.uniforms.orb.value.copy(st.orb);
      sky.material.uniforms.climate.value.set(st.daylight||0,st.rain||0,st.mist||0);
      sky.material.uniforms.wind.value=st.timeS*.013;
    }
    zoom+=(Number(active&&focus&&!st.roll&&!st.mantle&&!st.field.floor&&!st.field.reload&&!st.field.heal)-zoom)*(1-Math.exp(-14*dt));
    if(Math.abs(zoom-Math.round(zoom))<.001)zoom=Math.round(zoom);
    const fov=inCar?46:active?(cap(70/camera.aspect**.38,59,92)+(st.fovOffset||0))*(1-zoom*(st.kitMask&1?.43:.31)):33;
    if(camera.fov!==fov||camera.near!==(active?.064:1)){camera.fov=fov;camera.near=active?.064:1;camera.updateProjectionMatrix()}
    if(!active){prev=0;finish();sky.position.copy(camera.position);return st.first?firstPerson(st,held):held}
    const fp=mode===3,fx=cos(yaw),fz=sin(yaw),h=st.elevation*.05;
    const roll=sin(pi*st.roll/.48),land=sin(pi*st.land/.17);
    const walk=st.reduced?0:sin(st.walkT*1.8)*min(1,Math.hypot(st.pvx,st.pvy)/205);
    head.set(st.px*.05,h+(fp?1.85:1.63)-.575*st.stance-.66*st.prone-roll*(fp?.88:.29)-land*.11,st.py*.05);
    side.set(-fz,0,fx);aim.set(fx*cos(pitch),sin(pitch),fz*cos(pitch));
    destination.copy(head).addScaledVector(aim,13);
    if(fp){
      camera.position.copy(head);
      camera.position.y+=.026*walk;
      camera.lookAt(destination);
      if(!st.reduced)camera.rotateZ(.23*roll+.005*walk+.074*sin(pi*st.slide/.55));
    }else{
      // Sweep the shoulder boom against solid scene footprints before extending it.
      const length=(camera.aspect<.85?4.25:3.95)-zoom*1.17;
      boom.copy(aim).multiplyScalar(-length).addScaledVector(side,sideSign*(camera.aspect<.85?.64:.92));
      boom.y+=.48;
      ray.set(head,unit.copy(boom).normalize());
      let clear=boom.length();
      // Include the extra 16 cm of contact padding beyond the boom tip.
      const x0=head.x+min(0,boom.x)-.38,x1=head.x+max(0,boom.x)+.38;
      const z0=head.z+min(0,boom.z)-.38,z1=head.z+max(0,boom.z)+.38;
      if(st.field.floor){
        const room=st.layout.rooms[st.field.floor];
        const x=room.x*.05,z=room.y*.05;
        bounds.min.set(x-7.24,h+.16,z-4.74);
        bounds.max.set(x+7.24,h+(st.field.floor===2?3.58:20),z+4.74);
        if(ray.intersectBox(bounds,point))clear=min(clear,head.distanceTo(point)-.16);
        bounds.min.set(x-2.49,h,z+3.09);
        bounds.max.set(x+2.49,h+1.91,z+5);
        if(ray.intersectBox(bounds,point))clear=min(clear,head.distanceTo(point)-.16);
        for(const sign of [-1,1]){
          bounds.min.set(x+sign*5.25-1.68,h,z+1.82);
          bounds.max.set(x+sign*5.25+1.68,h+4,z+5);
          if(ray.intersectBox(bounds,point))clear=min(clear,head.distanceTo(point)-.16);
        }
      }else for(const o of st.obstacles){
        const x=o.x*.05,z=o.y*.05,w=o.w*.05,l=o.h*.05;
        // The shop and checkpoint spans sit above a walkable footprint.
        // Check them before the narrow-phase cull of the sill or rail.
        if(o.kind===11||o.kind===10||o.kind===17){
          const shop=o.kind!==10,midX=x+w*.5,midZ=z+l*.5;
          const half=o.kind===17?8:shop?4.5:5.1,ceiling=shop?4:4.4;
          bounds.min.set(midX-half-.14,ceiling-.14,midZ-(shop?.3:1.2)-.14);
          bounds.max.set(midX+half+.14,ceiling+.44,midZ+(o.kind===17?10.7:shop?6.9:1.2)+.14);
          if(ray.intersectBox(bounds,point))clear=min(clear,head.distanceTo(point)-.16);
        }
        if(x>x1||z>z1||x+w<x0||z+l<z0)continue;
        bounds.min.set(x-.22,-.3,z-.22);
        bounds.max.set(x+w+.22,heights[o.kind]+.18,z+l+.22);
        if(ray.intersectBox(bounds,point))clear=min(clear,head.distanceTo(point)-.16);
        if(o.kind===11||o.kind===17){
          bounds.min.y=3.72-.18;bounds.max.y=4.18;
          if(ray.intersectBox(bounds,point))clear=min(clear,head.distanceTo(point)-.16);
        }
      }
      clear=max(.25,clear);
      distance=prev!==mode?clear:min(clear,distance+(clear-distance)*(1-Math.exp(-9*dt)));
      camera.position.copy(head).addScaledVector(ray.direction,distance);
      camera.position.x=cap(camera.position.x,.6,st.worldW*.05-.6);
      camera.position.z=cap(camera.position.z,.6,st.worldH*.05-.6);
      camera.position.y=max(h+.39,camera.position.y);
      camera.lookAt(destination);
    }
    finish();
    sky.position.copy(camera.position);
    prev=mode;
    return st.first?firstPerson(st,held):held;
  }
  function renderWeapon(renderer,st){
    if(!st.first)return;
    const fov=max(68,camera.fov+zoom*13);
    if(eyes.aspect!==camera.aspect||eyes.fov!==fov){
      eyes.aspect=camera.aspect;eyes.fov=fov;eyes.updateProjectionMatrix();
    }
    const clear=renderer.autoClear;
    renderer.autoClear=false;renderer.clearDepth();
    renderer.render(armsScene,eyes);renderer.autoClear=clear;
  }
  function overlay(st,ctx,w,h){
    if(st.field.floor===1){
      // Sight one landmark at a time. Use the actual horizontal field of view,
      // so turning towards a route works in portrait and on wide screens.
      const span=Math.tan(camera.fov*pi/360)*camera.aspect;
      let closest=.72,label;
      function sight(name,x,y){
        const dx=x-st.px,dy=y-st.py,a=wrap(Math.atan2(dy,dx)-yaw);
        if(abs(a)>=pi/2)return;
        const offset=Math.tan(a)/span;
        if(abs(offset)>=closest)return;
        closest=abs(offset);
        label={text:name+'  ·  '+Math.round(Math.hypot(dx,dy)/20)+' m',x:w*(1+offset)/2};
      }
      for(const r of st.layout.buildings)if(r.key!==st.chunk)sight(r.name,r.x,r.y);
      sight('Checkpoint',...st.exits.points[0]);
      sight('East exit',...st.exits.points[1]);
      if(label){
        ctx.save();ctx.font='bold 12px monospace';ctx.textAlign='center';
        const width=ctx.measureText(label.text).width+20;
        const x=cap(label.x,width/2+8,w-width/2-8),y=h<420?106:134;
        ctx.fillStyle='#0b1925ed';ctx.fillRect(x-width/2,y-14,width,24);
        ctx.fillStyle='#bffde7';ctx.fillText(label.text,x,y+2);
        ctx.beginPath();ctx.moveTo(label.x-5,y+10);ctx.lineTo(label.x+5,y+10);
        ctx.lineTo(label.x,y+16);ctx.fill();ctx.restore();
      }
      return;
    }
    if(st.field.floor)return;
    const x=w/2,y=h/2,dir=Math.atan2(st.targetY-st.py,st.targetX-st.px);
    ctx.save();ctx.textAlign='center';ctx.lineCap='round';
    if(!st.roll&&!st.mantle&&!st.blending){
      const gap=6+st.muzzleT*75-2*zoom-1.5*st.stance-1.3*st.prone;
      ctx.save();ctx.translate(x,y);ctx.shadowBlur=3;ctx.shadowColor='black';
      ctx.strokeStyle='#effffa';ctx.lineWidth=1.6;
      if(st.cross==='Open ring'){
        ctx.beginPath();ctx.arc(0,0,gap+3,0,pi*2);ctx.stroke();
      }else if(st.cross!=='Dot')for(let i=0;i<4;i++){
        ctx.rotate(pi/2);
        ctx.beginPath();ctx.moveTo(gap,0);ctx.lineTo(gap+5,0);ctx.stroke();
      }
      if(impact>0){
        ctx.lineWidth=2;ctx.strokeStyle=critical?'#ff914d':'#fff';
        for(let i=0;i<4;i++){
          ctx.rotate(pi/2);ctx.beginPath();ctx.moveTo(5,5);ctx.lineTo(10,10);ctx.stroke();
        }
        if(critical){ctx.font='bold 11px monospace';ctx.fillStyle='#ffb476';ctx.fillText('HEADSHOT',0,-23)}
      }
      ctx.fillStyle=({White:'#fff',Amber:'#ffb947',Pink:'#ff85d2'})[st.reticle]||'#afffe6';ctx.fillRect(-1.5,-1.5,3,3);ctx.restore();
    }
    if(st.stage===0&&!(st.city&&st.targetProgress>0)){
      const a=wrap(dir-yaw),mx=x+cap(a*92,-w*.28,w*.28),my=h<500?126:158;
      ctx.fillStyle='#06141ced';ctx.fillRect(mx-32,my-11,64,22);
      ctx.font='bold 11px monospace';ctx.fillStyle='#7bffda';
      const dist=Math.hypot(st.targetX-st.px,st.targetY-st.py);
      ctx.fillText(st.city&&!st.objectiveDone&&dist<st.targetRadius?'LOOT':dist<st.targetRadius?Math.floor(100*(st.objectiveDone===st.objectiveGoal?st.relay:st.targetProgress))+'%':Math.round(dist*.05)+' m',mx+7,my+4);
      ctx.save();ctx.translate(mx-21,my);ctx.rotate(a);
      ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,6);ctx.lineTo(0,3);ctx.lineTo(-5,6);ctx.fill();ctx.restore();
    }
    const halfAngle=Math.atan(Math.tan(camera.fov*pi/360)*camera.aspect);
    for(const z of st.zombies){
      const dx=z.x-st.px,dz=z.y-st.py,dist2=dx*dx+dz*dz;
      if(dist2>195*195)continue;
      const a=wrap(Math.atan2(dz,dx)-yaw);
      if(abs(a)<halfAngle)continue;
      ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.translate(0,-min(w,h)*.33);
      ctx.fillStyle=dist2<80*80?st.danger:'#ffac62ce';ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(6,3);ctx.lineTo(-6,3);ctx.fill();ctx.restore();
    }
    for(const zone of st.zones){
      if(zone.kind!==3)continue;
      const p=point.set(zone.x*.05,.11,zone.y*.05).project(camera);
      if(p.z<1&&p.z>-1){
        ctx.fillStyle=st.danger;ctx.font='bold 22px sans-serif';ctx.fillText('!',x*(1+p.x),y*(1-p.y));
      }
      if(Math.hypot(st.px-zone.x,st.py-zone.y)<zone.r){
        ctx.fillStyle='#ff5c32';ctx.font='bold 15px monospace';ctx.fillText('MOVE OUT',x,y+49);
      }
    }
    ctx.restore();
  }
  if(mode===2)pitch=-.184;
  return {get focus(){return focus}, set focus(value){focus=!!value},
    set adsSpeed(value){adsSpeed=cap(value,.2,1)},
    set sensitivity(value){sensitivity=cap(value,.4,1.8)},get side(){return sideSign},set side(v){sideSign=v<0?-1:1},
    get mode(){return mode},get yaw(){return yaw},get label(){return names[mode]},get active(){return !inCar&&mode>=2},
    vehicle(active){inCar=active;lastMode=-1;blend=1;zoom=0;firstVisible=false;prev=0},
    restart(i){mode=i;yaw=0;pitch=-.06;zoom=0;lastMode=-1;blend=1;impact=0;prev=0;distance=4},
    get pitch(){return pitch},
    face(a,tilt=-.06){yaw=a;pitch=tilt},
    skyAt(lens){sky.position.copy(lens.position)},
    begin,target,next(){setMode((mode+1)%4)},move,look,update,renderWeapon,overlay};
}
