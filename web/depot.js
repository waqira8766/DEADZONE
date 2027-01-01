import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {budget} from './budget.js';

// These are static props. Share the original texture atlas and batch only
// parts with the same material. The simulation owns both footprints.
export function depots(T,scene){
  const loader=new GLTFLoader();
  const locker={name:'field-supply-locker',slot:30},kit={name:'medical-trauma-case',slot:29};
  const props=[locker,kit];
  async function load(p){
    p.loading=true;
    try{
      const {scene:source}=await loader.loadAsync('./props/'+p.name+'.glb');
      source.updateMatrixWorld(true);
      const parts=new Map();
      source.traverse(o=>{
        if(!o.isMesh||Array.isArray(o.material))return;
        if(!parts.has(o.material))parts.set(o.material,[]);
        parts.get(o.material).push(o);
      });
      for(const [material,meshes] of parts){
        if(meshes.length<2)continue;
        const temp=meshes.map(m=>m.geometry.clone().applyMatrix4(m.matrixWorld));
        const geometry=mergeGeometries(temp);
        for(const g of temp)g.dispose();
        if(!geometry)continue;
        const combined=new T.Mesh(geometry,material);
        for(const m of meshes)m.removeFromParent();
        source.add(combined);
      }
      source.traverse(o=>{
        if(!o.isMesh)return;
        o.receiveShadow=true;o.castShadow=budget.tier==='Full';
      });
      source.name=p.name;source.visible=false;
      scene.add(source);p.root=source;
    }catch(error){
      console.warn('Field supplies unavailable',p.name,error);
      p.retryAt=performance.now()+15000;
    }finally{p.loading=false}
  }
  return st=>{
    for(const p of props){
      const o=st.obstacles[p.slot];
      const active=st.phase!==0&&o?.kind===(p===locker?9:0)&&
        (p===locker||!(st.field.opened>>>p.slot&1));
      if(!active){if(p.root)p.root.visible=false;continue}
      const x=o.x+o.w*.5,y=o.y+o.h*.5;
      const visible=(x-st.px)**2+(y-st.py)**2<(p===locker?960:580)**2;
      if(!p.root){
        if(visible&&!p.loading&&!(p.retryAt>performance.now())&&
           (budget.decode>1||p===locker||!locker.loading))load(p);
        continue;
      }
      p.root.visible=visible;
      if(!visible)continue;
      if(p===locker){
        p.root.position.set(x*.05+.029,-.035,y*.05);
        p.root.rotation.y=-Math.PI/2;
      }else{
        p.root.position.set(x*.05,1.505,(y+o.h*.26)*.05);
        p.root.rotation.y=-.18;
      }
    }
  };
}
