// Run with Node 22+ and the Three.js GLTFExporter module as the first argument.
import * as T from '../web/vendor/three.module.min.js';
import {createActors} from '../web/actors.js';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const {GLTFExporter}=await import(pathToFileURL(process.argv[2]));
T.AnimationClip.prototype.userData={};
globalThis.matchMedia=()=>({matches:true});
globalThis.FileReader=class{
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.()}
};
const names=['assault-carbine','combat-shotgun','combat-katana','tesla-emitter','molotov-launcher','guardian-blade','type-a-drone','void-projector','ricochet-sphere','gauss-railgun','smg','marksman','crossbow','grenade-launcher','flechette-gun','flamethrower','harpoon','shock-pistol','rotary-cannon','frost-lance'];
const evoNames=['sharkmaw','hellbreaker','vampire-blade','supercell-storm','plasma-napalm','defender-saw-ring','destroyer-gunship','void-cyclone','quantum-hyper-ball','orbital-death-ray','vector-storm','anti-materiel','cryo-bolts','cluster-bomb','razor-fan','thermite-lance','leviathan','thunderclap','hurricane','whiteout'];
await mkdir('dist/armory',{recursive:true});
const actors=createActors(T,new T.Scene());
for(const evo of [false,true])for(const [id,label] of (evo?evoNames:names).entries()){
  const w=actors.weapon(id,evo);
  w.g.name=label;
  w.fire?.removeFromParent();
  const animations=[];
  let part=0;
  w.g.traverse(o=>{
    if(!o.isMesh)return;
    o.name='part_'+part++;
    o.material=o.material.clone();o.material.map=null;
    const rgb=o.geometry.attributes.color.array;
    for(let j=0;j<rgb.length;j++)rgb[j]=Math.min(1,rgb[j]);
    for(const a of Object.values(o.geometry.attributes))if(!a.array.every(Number.isFinite))throw Error(label);
  });
  const spinning=w.rotors|| (w.barrel?[w.moving]:[]);
  if(spinning.length){
    const tracks=spinning.map((o,i)=>{
      const axis=w.barrel?new T.Vector3(0,0,1):new T.Vector3(0,1,0);
      const keys=Array.from({length:5},(_,k)=>new T.Quaternion().setFromAxisAngle(axis,k*Math.PI/2*(i%2?-1:1)).toArray()).flat();
      return new T.QuaternionKeyframeTrack(o.name+'.quaternion',[0,.05,.1,.15,.2],keys);
    });
    animations.push(new T.AnimationClip('Spin',.2,tracks));
  }else if(id===17){
    const count=evo?8:6,axis=new T.Vector3(0,0,1),times=[],keys=[];
    for(let i=0;i<count;i++){
      times.push(.4*i,.4*i+.29);
      const q=new T.Quaternion().setFromAxisAngle(axis,i*2*Math.PI/count);
      keys.push(...q.toArray(),...q.toArray());
    }
    times.push(count*.4);keys.push(0,0,0,-1);
    animations.push(new T.AnimationClip('Index cylinder',count*.4,[new T.QuaternionKeyframeTrack(w.moving.name+'.quaternion',times,keys)]));
  }else if(w.moving){
    animations.push(new T.AnimationClip('Cycle',.33,[new T.VectorKeyframeTrack(w.moving.name+'.position',[0,.15,.33],[0,0,0,0,0,id===16?-.198:-.078,0,0,0])]));
  }
  const glb=await new GLTFExporter().parseAsync(w.g,{binary:true,animations});
  await writeFile('dist/armory/'+String(id+1).padStart(2,'0')+(evo?'-evo-':'-')+label+'.glb',Buffer.from(glb));
}
