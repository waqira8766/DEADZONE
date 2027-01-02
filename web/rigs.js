import {budget} from './budget.js';
import {traversalPose,restore,initPose,travel,gait,plant,driveArms,infectedMotion,infectedStrike} from './motion.js';
import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {clone} from './vendor/utils/SkeletonUtils.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';

const heroes=['vanguard','ronin','volt','pyro','medic','helper'];
const infected=['zombie-walker','crimson-runner','riot-brute','bio-acid-spitter','volatile-boomer','elite-stalker','apex-boss'];
const size=[1.18,1.13,1.29,1.14,1.25,1.33,1.72];
const attacks=['Zombie_Scratch','Melee_Hook','Punch_Cross','Spell_Simple_Shoot','Punch_Cross','Melee_Hook','Punch_Jab'];
const infection=[0xffab52,0xff4225,0xffb735,0xb6ff37,0xff761d,0xe188ff,0xff5b30];
// Canvas, webbing, unit stripe, rear and front offsets from spine_03 (metres).
const harness=[
  [0x465953,0x958963,0x61d6ff,.17,.174],
  [0x282932,0x574746,0xe34145,.14,.126],
  [0x34495a,0x677880,0xffc837,.12,.087],
  [0x524439,0x8f7155,0xff852b,.17,.175],
  [0x496760,0x9ca894,0x89efc4,.16,.166],
  [0x625440,0x9c805b,0xe8ba69,.15,.14]
];

// Make a single rigid attachment on the template. SkeletonUtils shares the
// geometry across the pool and the existing mixer carries it through every pose.
function outfit(scene,name){
  const joint=scene.getObjectByName('spine_03'),id=heroes.indexOf(name),k=infected.indexOf(name);
  if(!joint||id<0&&k<2)return;
  const parts=[],up=new T.Vector3(0,1,0),trim=0x242c2f,steel=0x889390;
  function piece(g,color,x,y,z){
    const rgb=new T.Color(color),v=g.attributes.position,n=g.attributes.normal;
    const colors=new Float32Array(v.count*3);
    for(let i=0;i<v.count;i++){
      const light=.92+.14*n.getY(i);
      colors[i*3]=rgb.r*light;colors[i*3+1]=rgb.g*light;colors[i*3+2]=rgb.b*light;
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    parts.push(g.translate(x,y,z));
  }
  function box(color,x,y,z,w,h,d,pitch=0,roll=0,r=0){
    const s=r?3:1,g=new T.BoxGeometry(w,h,d,s,s,s);
    if(r){
      // Round only the large fabric panels; buckles keep a crisp edge.
      const {position,normal}=g.attributes,p=new T.Vector3(),q=new T.Vector3();
      const limit=new T.Vector3(w/2-r,h/2-r,d/2-r),min=limit.clone().negate();
      for(let i=0;i<position.count;i++){
        p.fromBufferAttribute(position,i);q.copy(p).clamp(min,limit);
        p.sub(q).normalize();normal.setXYZ(i,p.x,p.y,p.z);
        q.addScaledVector(p,r);position.setXYZ(i,q.x,q.y,q.z);
      }
    }
    piece(g.rotateX(pitch).rotateZ(roll),color,x,y,z);
  }
  function tube(color,x,y,z,X,Y,Z,r,end=r){
    const axis=new T.Vector3(X-x,Y-y,Z-z);
    const g=new T.CylinderGeometry(end,r,axis.length(),9);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,axis.normalize()));
    piece(g,color,(x+X)/2,(y+Y)/2,(z+Z)/2);
  }
  if(id>=0){
    const [canvas,web,mark,back,front]=harness[id];
    const width=id===1?.235:id===2?.265:.313;
    const rear=-back-(id===1?.079:.13),depth=rear*-1-back+.036;
    box(canvas,0,.01,rear+depth/2,width,.342,depth,0,0,.029);
    box(trim,0,.152,rear+.014,width*.94,.018,.056);
    for(const side of [-1,1]){
      const x=side*(id===2?.089:.111);
      // Front shoulder webbing and two-piece quick-release fittings.
      box(web,x,.094,front-.013,.049,.196,.042,-.29,-side*.094);
      box(trim,x,.076,front+.013,.056,.057,.018,-.29);
      box(steel,x,.082,front+.023,.041,.009,.009,-.29);
      box(mark,x,.054,front+.029,.034,.013,.008,-.29);
      box(web,side*width*.36,.012,rear-.003,.029,.317,.016);
      box(trim,side*width*.36,.103,rear-.015,.039,.046,.014);
      box(steel,side*width*.36,.11,rear-.024,.029,.009,.006);
    }
    if(id===1){
      // Empty scabbard, brass throat and crimson bindings.
      const z=rear-.036;
      tube(trim,-.255,-.322,z,.226,.341,z,.017,.03);
      for(const t of [.14,.65,.71,.96]){
        const x=-.255+.481*t,y=-.322+.663*t;
        tube(t===.96?0xc29856:mark,x,y,z,x+.014,y+.019,z,.021+.013*t);
      }
    }else if(id===3){
      for(const side of [-1,1]){
        const x=side*.078,z=rear-.007;
        tube(0x984727,x,-.15,z,x,.184,z,.069);
        tube(steel,x,.183,z,x,.219,z,.062,.032);
        tube(trim,x,.216,z,x,.244,z,.029);
        for(const y of [-.116,.103,.145])tube(y===.145?mark:trim,x,y,z,x,y+.022,z,.072);
      }
    }else{
      box(canvas,0,-.03,rear-.018,width*.65,.191,.063,0,0,.018);
      box(web,0,.036,rear-.049,width*.67,.057,.016,-.12);
      if(id===4){
        box(mark,0,-.056,rear-.052,.108,.033,.008);
        box(mark,0,-.056,rear-.053,.033,.108,.008);
      }else{
        for(let i=0;i<3;i++)box(i===0?mark:trim,0,-.018-i*.034,rear-.053,.132,.015,.009);
      }
      if(id===0||id===5){
        const y=id===5?.185:-.155,z=rear+.006;
        tube(web,-.19,y,z,.19,y,z,.056);
        for(const x of [-.131,.11])tube(trim,x,y,z,x+.022,y,z,.059);
      }
      if(id===0||id===2){
        const x=width*.47,z=-back-.061;
        box(trim,x,.115,z,.066,.157,.073,0,0,.012);
        tube(steel,x,.19,z,x,.224,z,.015);
        tube(trim,x,.22,z,x+.024,.41,z,.008,.004);
        box(mark,x,.157,z-.039,.042,.016,.007);
      }
      if(id===5){
        tube(trim,-.14,-.109,rear,-.188,.187,rear,.041,.05);
        for(let i=0;i<3;i++){
          const x=-.207+.02*i,y=.3+.032*(i%2);
          tube(steel,x,.171,rear,x-.024,y,rear,.005);
          box(mark,x-.023,y-.014,rear,.015,.047,.013,0,.15);
        }
      }
    }
  }else{
    const mark=infection[k];
    for(const side of [-1,1]){
      if(k===2){
        // Remnant riot plates and reflective hazard paint.
        box(0x394750,side*.183,.139,.153,.164,.157,.092,-.21,-side*.24,.024);
        box(mark,side*.184,.142,.201,.127,.022,.012,-.21,-side*.24);
      }else if(k===3||k===4){
        const bloat=k===4,r=bloat?.098:.068,z=bloat?-.23:-.112;
        for(let i=0;i<3;i++){
          const x=side*((bloat?.202:.108)+.027*i),y=.201-.097*i;
          const sac=new T.SphereGeometry(r*(1-i*.16),8,5).scale(.9,1.24,1);
          piece(sac,i===0?mark:bloat?0xb55224:0x88a13a,x,y,z);
        }
      }else{
        const boss=k===6;
        for(let i=0;i<3;i++){
          const x=side*((boss?.312:.18)-i*.052),y=(boss?.198:.094)+i*.021,z=boss?-.14:-.066;
          const X=x+side*(.126-i*.032),Y=y+(boss?.264:.169)+i*.042;
          tube(boss?0x805b49:0x614960,x,y,z,X,Y,z-.103,boss?.074:.046,.006);
          tube(mark,x,y,z,x+(X-x)*.35,y+(Y-y)*.35,z-.036,boss?.076:.048,boss?.056:.036);
        }
      }
    }
  }
  const kit=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({
    vertexColors:true,roughness:.69,metalness:.12
  }));
  kit.name='FieldKit';kit.castShadow=id>=0;
  joint.add(kit);
}

class Unit {
  constructor(name,source,parent){
    this.node=clone(source.scene);
    this.node.name=name;
    this.mixer=new T.AnimationMixer(this.node);
    this.clips=source.clips;
    this.mats=[];
    // SkeletonUtils clones per mesh. Parts of one skin share identical bones
    // and inverse bind matrices, so only upload that unit's pose once.
    this.skeletons=[];
    this.node.traverse(o=>{
      if(o.name==='FieldKit'){
        o.material=o.material.clone();
        this.mats.push({material:o.material,base:o.material.emissive.clone()});
      }
      if(!o.isSkinnedMesh)return;
      const {bones,boneInverses}=o.skeleton;
      const skin=this.skeletons.find(s=>s.bones.length===bones.length&&
        bones.every((b,i)=>s.bones[i]===b&&s.boneInverses[i].equals(boneInverses[i])));
      if(skin)o.skeleton=skin;
      else this.skeletons.push(o.skeleton);
      o.frustumCulled=false;o.castShadow=true;
      const material=o.material=o.material.clone(),kind=infected.indexOf(name);
      const eye=material.name.startsWith('eye-'),arms=material.name==='arms';
      // Scale the authored GLB roughness, metal and normal maps in place.
      material.roughness=eye?.43:arms?.8:kind===2?.76:.91;
      material.metalness=eye?.08:kind<0||kind===2?.81:.36;
      material.normalScale.multiplyScalar(eye?.48:arms?.91:1.08);
      material.aoMapIntensity=eye?.55:kind<0?.79:.89;
      const base=new T.Color(eye?infection[kind]:kind<0?0x1e2a34:0x281e1c);
      base.multiplyScalar(eye?.65:arms?.24:.32);
      this.mats.push({material,base,eye});
    });
    this.node.visible=false;
    initPose(this);
    parent.add(this.node);
  }
  play(key,dt,speed=1,offset=0,sample){
    const clip=this.clips.get(key)||this.clips.get('Idle_Loop')||this.clips.get('Zombie_Idle_Loop');
    const next=this.mixer.clipAction(clip);
    if(next!==this.action){
      next.reset().play();
      next.time=offset*clip.duration;
      if(this.action){
        const blend=sample!==undefined?.073:.13;
        this.action.fadeOut(blend);next.fadeIn(blend);
      }
      this.action=next;
    }
    // Sample once at the authoritative simulation pose, even after an LOD
    // promotion. No wall-clock playback or looping for strike and dash clips.
    if(sample!==undefined)next.time=Math.min(.999,sample)*clip.duration;
    next.timeScale=sample===undefined?speed:0;
    this.mixer.update(dt);
  }
  tint(flags){
    const state=this.falling?-1:flags&15;
    if(state===this.flags)return;
    this.flags=state;
    const effect=flags&1?0xff7048:flags&4?0x007fa2:flags&2?0xaa3405:flags&8?0x176d93:0;
    for(const {material,base,eye} of this.mats){
      material.emissive.setHex(effect).multiplyScalar(flags&1?.37:.38);
      if(!eye||!this.falling)material.emissive.add(base);
    }
  }
  dispose(){
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.node);
    this.node.removeFromParent();
    for(const skeleton of this.skeletons)skeleton.dispose();
    for(const {material} of this.mats)material.dispose();
  }
  release(){
    this.node.visible=false;
    restore(this);this.x=this.z=NaN;this.upperTurn=0;this.recoil=0;this.menu=null;
    this.action=null;this.backward=false;this.lastShot=null;this.lean=0;
    this.mixer.stopAllAction();
    this.falling=false;this.node.rotation.x=0;this.motion=null;
  }
}
export function createRigs(parent){
  const loader=new GLTFLoader(),templates=new Map(),heroesLoaded=new Map(),alive=new Map(),free=new Map();
  let player=null;
  const failed=new Set(),retired=new Set();
  const safeMode=new URLSearchParams(globalThis.location?.search).has('safe');
  // Bound simultaneous GLB decoding on memory-constrained WebViews.
  let inflight=0;
  function request(name){
    if(!name||templates.has(name)||safeMode&&!heroes.includes(name))return;
    if(inflight>=budget.decode)return;
    inflight++;templates.set(name,null);
    return load(name);
  }
  async function load(name){
    try{
      const gltf=await loader.loadAsync('./units/'+name+'.glb');
      const clips=new Map(gltf.animations.map(a=>[a.name,a]));
      const hero=heroes.includes(name);

      // Bound GPU texture memory on phones. Keep the source GLB intact.
      const limit=hero?budget.hero:budget.enemy;
      const textures=new Set();
      gltf.scene.traverse(o=>{
        if(o.material)for(const t of Object.values(o.material))if(t?.isTexture)textures.add(t);
      });
      if(window.createImageBitmap)for(const tex of textures){
        const im=tex.image;
        if(im?.width>limit){
          try{
            tex.image=await createImageBitmap(im,{resizeWidth:limit,resizeHeight:Math.round(im.height*limit/im.width),resizeQuality:'high',colorSpaceConversion:'none'});
            tex.needsUpdate=true;
          }catch{}
        }
      }
      outfit(gltf.scene,name);
      failed.delete(name);
      templates.set(name,{scene:gltf.scene,clips});
    }catch(error){
      failed.add(name);
      console.warn('Using procedural rig for '+name,error);
      setTimeout(()=>templates.delete(name),30000);
    }finally{inflight--}
  }
  function survivor(st,held,dt,yaw,moving){
    const name=heroes[st.heroId];
    if(!st.phase&&document.getElementById("contracts")?.open&&!navigator.connection?.saveData)request(infected[6]);
    request(name);
    // Decode common threats during a quiet hangar frame, after the survivor.
    if(!st.phase&&templates.get(name)&&!navigator.connection?.saveData){
      request(infected[0]);
      if(budget.decode>1)request(infected[1]);
    }
    if(name&&templates.get(name)&&!heroesLoaded.has(name))heroesLoaded.set(name,new Unit(name,templates.get(name),parent));
    const chosen=heroesLoaded.get(name);
    if(player!==chosen){
      player?.release();player=chosen;
    }
    // Suppress both the skinned body and the fallback, including during decode.
    if(st.first||st.car?.time>0){
      if(player){player.node.visible=false;player.menu=null}
      return true;
    }
    // A pending download is not a failed model. Never flash a proxy in the hangar.
    if(!player)return name&&!failed.has(name)?null:false;
    const p=player,menu=st.phase===0,blade=held.blade;
    p.node.visible=true;
    restore(p);
    const aimed=menu?yaw:blade&&st.bladeTime>0?Math.PI/2-st.bladeAngle:yaw;
    p.node.scale.setScalar(menu?1:1.2);
    const action=st.roll>0||st.mantle>0;
    const speed=travel(p,st.px*.05,st.py*.05,dt,moving?Math.atan2(st.pvx,st.pvy):aimed,
      p.menu!==menu,moving&&!action?aimed:undefined);
    p.menu=menu;
    if(menu)p.heading=p.node.rotation.y=yaw;
    if(action)p.node.rotation.y=p.heading=st.mantle>0||!moving?Math.PI/2-st.aim:Math.atan2(st.pvx,st.pvy);
    const running=!menu&&moving&&!action&&!st.lift&&(speed>.1||p.speed>.35);
    const dash=!menu&&st.dashT>0;
    if(action||st.lift||st.prone>.1)p.play('Idle_Loop',dt);
    else if(!running&&p.clips.has('Pistol_Idle_Loop')&&!blade)p.play('Pistol_Idle_Loop',dt);
    else gait(p,running,true,dt);
    if(running&&!dash&&!st.prone)plant(p,dt);else if(p.contacts.l||p.contacts.r)p.contacts={};
    p.tint(st.hurtT>.21?1:0);
    if(held.g.parent!==p.node)p.node.add(held.g);
    if(!menu)traversalPose(p,st,held);
    if(action){
      p.aimYaw=p.heading;p.upperTurn=0;p.recoil=0;
    }else driveArms(p,st,held,dt,running,menu);
    return true;
  }
  const near=[],wanted=new Set(),ranked=[];
  function enemies(st,dt,low,contact,headings){
    near.length=0;wanted.clear();
    const fx=Math.cos(st.viewYaw),fy=Math.sin(st.viewYaw);
    if(st.phase!==0)for(const z of st.zombies){
      const dx=z.x-st.px,dy=z.y-st.py;
      if(z.culled||Math.abs(dx)>750||Math.abs(dy)>590)continue;
      const name=infected[z.kind];
      if(!templates.has(name))request(name);
      if(!templates.get(name))continue;
      // Keep rigs already playing an attack across close ranking changes.
      const entry=ranked[near.length]??={};
      entry.z=z;entry.name=name;
      entry.dist=dx*dx+dy*dy+(st.immersive&&dx*fx+dy*fy<-36?300000:0)
        -(z.kind>=5?50000:0)-(alive.has(z.id)?z.atkAnim>0||z.flags&32?12000:2400:0);
      near.push(entry);
    }
    near.sort((a,b)=>a.dist-b.dist);
    near.length=Math.min(near.length,budget.live,low?10:20);
    // A retry or sandbox reset can recycle the same numeric ID for a
    // different species. Never attach the previous skeleton to that unit.
    for(const {z,name} of near){
      const u=alive.get(z.id);
      if(u&&(u.node.name!==name||u.falling)){
        alive.delete(z.id);u.release();free.get(u.node.name).push(u);
      }
    }
    for(const entry of near)wanted.add(entry.z.id);
    // Keep the same skeleton when a living unit falls. Walkers without a
    // death clip tip over from their current pose instead of swapping meshes.
    // Corpse order changes on swap-remove. Keep fresh falls first and retire
    // overflow permanently for this death, even when the quality tier changes.
    const fallen=[];
    for(const id of retired)if(!st.corpses.some(c=>c.id===id))retired.delete(id);
    for(const c of st.corpses){
      const u=alive.get(c.id);
      if(u&&u.node.name===infected[c.kind]&&!wanted.has(c.id))fallen.push(c);
    }
    fallen.sort((a,b)=>b.a-a.a||a.id-b.id);
    const cap=Math.min(budget.dead,low?4:8);
    for(let i=cap;i<fallen.length;i++)retired.add(fallen[i].id);
    fallen.length=Math.min(cap,fallen.length);
    for(const c of fallen){
      const u=alive.get(c.id);wanted.add(c.id);restore(u);
      if(!u.falling){
        u.falling=true;u.tint(0);
        if(u.clips.has('Death01')){
          u.play('Death01',0);
          u.action.setLoop(T.LoopOnce,1);u.action.clampWhenFinished=true;
          u.action.timeScale=u.clips.get('Death01').duration/1.04;
        }
      }
      const scale=size[c.kind]*Math.min(1,c.a*5);
      u.node.scale.setScalar(scale);
      if(u.clips.has('Death01'))u.mixer.update(dt);
      else u.node.rotation.x=-Math.PI*.48*c.fallT;
      u.node.position.set(c.x*.05,.04,c.y*.05);
      contact(c.x*.05,c.y*.05,scale*1.6,scale*1.45);
    }
    for(const [id,u] of alive)if(!wanted.has(id)){
      alive.delete(id);u.release();free.get(u.node.name).push(u);
    }
    for(const {z,name} of near){
      let u=alive.get(z.id);
      const k=z.kind;
      if(k===6)z.skinned=true;
      if(!u){
        if(!free.has(name))free.set(name,[]);
        u=free.get(name).pop()||new Unit(name,templates.get(name),parent);
        u.node.visible=true;u.node.scale.setScalar(size[k]);alive.set(z.id,u);
        u.node.rotation.y=Math.atan2(st.px-z.x,st.py-z.y);
      }
      restore(u);
      const m=headings?.get(z.id)??infectedMotion(u.motion,z,st,dt);
      u.motion=m;
      const speed=travel(u,z.x*.05,z.y*.05,dt,m.yaw);
      u.node.rotation.y=u.heading=m.yaw;
      if(m.mode!=='idle'){
        if(u.contacts.l||u.contacts.r)u.contacts={};
        if(m.mode==='rush'&&k!==6){
          // Surge walkers, runners and charging Stalkers keep taking strides.
          u.play(u.clips.has('Sprint_Loop')?'Sprint_Loop':'Jog_Fwd_Loop',dt,1.58);
        }else{
          const key=k===6&&(m.mode==='brace'||m.mode==='rush')?'Shield_Dash':
            m.mode==='cast'?'Zombie_Idle_Loop':attacks[k];
          u.play(key,dt,0,0,m.clip);
        }
      }else{
        gait(u,speed>.1||u.speed>.24,false,dt,(z.id*.618)%1);
        if(!low&&speed>.15&&Math.abs(st.px-z.x)+Math.abs(st.py-z.y)<320)plant(u,dt);
        else if(u.contacts.l||u.contacts.r)u.contacts={};
      }
      if(m.weight||m.stagger>.001)infectedStrike(u,m);
      if(z.flags&1){
        const recoil=st.reduced?.24:1-.68*m.weight;
        u.node.rotateX(-.13*recoil);
        u.node.position.x-=.064*recoil*Math.sin(m.yaw);
        u.node.position.z-=.064*recoil*Math.cos(m.yaw);
      }
      u.tint(z.flags);
      contact(u.node.position.x,u.node.position.z,size[k]*1.54,size[k]*1.34);
    }
    // Bound idle skeleton textures across all seven types combined.
    let idle=0;
    for(const pool of free.values())idle+=pool.length;
    while(idle>budget.idle){
      let largest=null;
      for(const pool of free.values())if(!largest||pool.length>largest.length)largest=pool;
      largest.pop().dispose();idle--;
    }
    // Suppress the instanced corpse only after its GPU rig has been released.
    for(const id of retired)wanted.add(id);
    return wanted;
  }
  function available(id){
    const name=heroes[id];
    request(name);
    return !name||!!templates.get(name)||failed.has(name);
  }
  return {survivor,enemies,available,prepare:id=>request(heroes[id])};
}
