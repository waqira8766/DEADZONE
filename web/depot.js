import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {budget} from './budget.js';

// These are static props. Share the original texture atlas and batch only
// parts with the same material. The simulation owns both footprints.
export function depots(T,scene){
  const loader=new GLTFLoader();
  const locker={name:'field-supply-locker',slot:30},kit={name:'medical-trauma-case',slot:29};
  const props=[locker,kit];
  let shelfCase;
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
      if(p===kit){
        // Keep the shared meshes outside district disposal. Fit the same case
        // on the Night Mart shelf, with its handle up and front facing the aisle.
        const bounds=new T.Box3().setFromObject(source),size=bounds.getSize(new T.Vector3());
        const scale=Math.min(1.14/size.x,.84/size.y,.55/size.z);
        const copy=source.clone();
        copy.visible=true;
        copy.position.sub(bounds.getCenter(new T.Vector3()));
        shelfCase=new T.Group();shelfCase.name='shelf-trauma-case';
        shelfCase.add(copy);shelfCase.rotation.y=Math.PI;shelfCase.scale.setScalar(scale);
        shelfCase.userData.height=size.y*scale;
        shelfCase.visible=false;scene.add(shelfCase);
      }
      scene.add(source);p.root=source;
    }catch(error){
      console.warn('Field supplies unavailable',p.name,error);
      p.retryAt=performance.now()+15000;
    }finally{p.loading=false}
  }
  return st=>{
    if(shelfCase)shelfCase.visible=false;
    st.shelfCase=false;
    if(st.phase&&!st.field.floor){
      const slot=st.obstacles.findIndex(o=>o.kind===14);
      if(slot>=0&&slot<32&&!(st.field.opened>>>slot&1)){
        const o=st.obstacles[slot],x=o.x+o.w*.5;
        if((st.px-x)**2+(st.py-o.y)**2<650**2){
          if(shelfCase){
            shelfCase.position.set(x*.05,1.086+shelfCase.userData.height*.5,o.y*.05-.285);
            shelfCase.visible=st.shelfCase=true;
          }else if(!kit.loading&&!(kit.retryAt>performance.now()))load(kit);
        }
      }
    }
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
