import {budget} from './budget.js';
import {traversalPose,restore,initPose,travel,gait,plant,driveArms,infectedStrike,turn} from './motion.js';
import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {clone} from './vendor/utils/SkeletonUtils.js';

const heroes=['vanguard','ronin','volt','pyro','medic','helper'];
const infected=['zombie-walker','crimson-runner','riot-brute','bio-acid-spitter','volatile-boomer','elite-stalker','apex-boss'];
const size=[1.18,1.13,1.29,1.14,1.25,1.33,1.72];
const attacks=['Zombie_Scratch','Melee_Hook','Punch_Cross','Spell_Simple_Shoot','Punch_Cross','Melee_Hook','Punch_Jab'];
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
      if(!o.isSkinnedMesh)return;
      const {bones,boneInverses}=o.skeleton;
      const skin=this.skeletons.find(s=>s.bones.length===bones.length&&
        bones.every((b,i)=>s.bones[i]===b&&s.boneInverses[i].equals(boneInverses[i])));
      if(skin)o.skeleton=skin;
      else this.skeletons.push(o.skeleton);
      o.frustumCulled=false;o.castShadow=true;
      o.material=o.material.clone();
      o.material.roughness=Math.max(.76,o.material.roughness);
      this.mats.push(o.material);
    });
    this.node.visible=false;
    initPose(this);
    parent.add(this.node);
  }
  play(key,dt,speed=1,offset=0){
    const clip=this.clips.get(key)||this.clips.get('Idle_Loop')||this.clips.get('Zombie_Idle_Loop');
    const next=this.mixer.clipAction(clip);
    if(next!==this.action){
      next.reset().play();
      next.time=offset*clip.duration;
      if(this.action){
        const blend=attacks.includes(key)||key==='Shield_Dash'?.064:.13;
        this.action.fadeOut(blend);next.fadeIn(blend);
      }
      this.action=next;
    }
    next.timeScale=speed;
    this.mixer.update(dt);
  }
  tint(flags){
    if(flags===this.flags)return;
    this.flags=flags;
    for(const m of this.mats){
      m.emissive.setHex(flags&1?0xff7048:flags&4?0x007fa2:flags&2?0xaa3405:flags&8?0x176d93:0);
      m.emissiveIntensity=flags&1?.37:.38;
    }
  }
  dispose(){
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.node);
    this.node.removeFromParent();
    for(const skeleton of this.skeletons)skeleton.dispose();
    for(const material of this.mats)material.dispose();
  }
  release(){
    this.node.visible=false;
    restore(this);this.x=this.z=NaN;this.upperTurn=0;this.recoil=0;this.menu=null;
    this.action=null;this.backward=false;this.lastShot=null;this.lean=0;
    this.mixer.stopAllAction();
    this.falling=false;this.node.rotation.x=0;this.attack=0;this.swing=0;this.lastHit=false;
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
    // A pending download is not a failed model. Never flash a proxy in the hangar.
    if(!player)return name&&!failed.has(name)?null:false;
    const p=player,menu=st.phase===0,blade=held.blade;
    p.node.visible=!st.first;
    // The dedicated first-person hands are already drawn in the camera scene.
    if(st.first){p.menu=null;return true}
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
  function enemies(st,dt,low,contact){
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
        -(z.kind>=5?50000:0)-(alive.has(z.id)?z.atkAnim>0?12000:2400:0);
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
        u.lastAttack=0;u.handSide=z.id%2?1:-1;
      }
      restore(u);
      const face=Math.atan2(st.px-z.x,st.py-z.y);
      const speed=travel(u,z.x*.05,z.y*.05,dt,face);
      if(z.atkAnim>0){
        if(z.atkAnim>u.lastAttack+.01)u.handSide*=-1;
        const phase=1-z.atkAnim;
        const rush=k===6&&z.atkAnim===1&&speed>10;
        u.heading=turn(u.heading,face,32,dt);
        u.node.rotation.y=u.heading;
        const key=rush?'Shield_Dash':attacks[k];
        // Drive the source pose from simulation phase so a late-loaded rig
        // enters the current attack at the same point as the collision check.
        u.play(key,dt,rush?1:0);
        if(!rush){
          u.action.time=phase*u.action.getClip().duration*.96;
          u.mixer.update(0);
          infectedStrike(u,k,phase,u.handSide);
        }
      }else{
        gait(u,speed>.1||u.speed>.24,false,dt,(z.id*.618)%1);
        if(!low&&speed>.15&&Math.abs(st.px-z.x)+Math.abs(st.py-z.y)<320)plant(u,dt);
        else if(u.contacts.l||u.contacts.r)u.contacts={};
      }
      u.lastAttack=z.atkAnim;
      if(z.flags&1){
        u.node.rotateX(-.13);
        u.node.position.x-=.064*Math.sin(face);
        u.node.position.z-=.064*Math.cos(face);
      }
      if(!(z.flags&1))u.node.rotation.x=0;
      u.tint(z.flags);
      contact(z.x*.05,z.y*.05,size[k]*1.54,size[k]*1.34);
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
