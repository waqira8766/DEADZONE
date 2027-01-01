// One instanced geometry per pickup family. Colour is baked into the parts.
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';

export function createDrops(T,scene){
  const gold=0xffb235,steel=0xb9c7cd,black=0x172431,white=0xfff8ea;
  const palette=[0x49ffad,0x48cdff,0xffcd43,0xff3c39,0xbd67ff,0xff7916,gold];
  const body=new T.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.21,emissive:0x0a0b0c});
  function model(k){
    const c=palette[k],parts=[];
    function put(geometry,color,x,y,z,angle=0){
      geometry.rotateY(angle);geometry.translate(x,y,z);
      const g=geometry.index?geometry.toNonIndexed():geometry;
      const attr=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
      const col=new T.Color(color);
      for(let i=0;i<attr.count;i++)attr.setXYZ(i,col.r,col.g,col.b);
      g.setAttribute('color',attr);parts.push(g);
    }
    const box=(x,y,z,w,h,d,color,a=0)=>put(new T.BoxGeometry(w,h,d),color,x,y,z,a);
    const disc=(y,r,h,color,n=12)=>put(new T.CylinderGeometry(r,r,h,n),color,0,y,0);
    if(k<3){
      // Faceted energy cell with metal end caps and charge bars.
      disc(0,.265,.43,c,6);
      for(const s of [-1,1]){
        disc(s*.22,.292,.075,black,6);disc(s*.275,.225,.052,steel,6);
        disc(s*.31,.146,.024,c,6);
      }
      for(let i=0;i<=k;i++)box(0,.333,.095*(i-k*.5),.24,.027,.044,white);
    }else if(k===3){
      box(0,0,0,1.04,.41,.77,c);
      box(0,.012,0,1.07,.063,.8,black);
      box(0,.222,0,.48,.042,.14,white);box(0,.222,0,.14,.042,.48,white);
      for(const s of [-1,1]){
        box(.39*s,.05,.4,.11,.19,.059,steel);
        box(.16*s,0,-.44,.06,.09,.13,black);
      }
      box(0,0,-.5,.38,.09,.06,steel);
      for(const s of [-1,1]){
        box(0,.035,s*.405,.25,.055,.02,white);
        box(0,.035,s*.405,.055,.246,.022,white);
        box(.508*s,.075,0,.044,.19,.266,steel);
      }
    }else if(k===4){
      const arch=new T.TorusGeometry(.365,.148,8,18,Math.PI);
      arch.rotateX(-Math.PI*.5);put(arch,c,0,.01,0);
      for(const s of [-1,1]){
        box(s*.365,0,.145,.278,.26,.35,c);
        box(s*.365,0,.318,.29,.269,.064,black);
        box(s*.365,0,.415,.28,.26,.15,white);
      }
    }else if(k===5){
      disc(0,.421,.61,black);disc(.01,.435,.37,c);
      for(const s of [-1,1])disc(s*.279,.458,.083,steel);
      disc(.335,.373,.052,gold);disc(.375,.061,.035,black);
      for(let i=0;i<3;i++)put(new T.CylinderGeometry(.304,.304,.02,7,1,false,0,Math.PI/3),black,0,.376,0,i*Math.PI*2/3);
      disc(.394,.104,.014,gold);disc(.411,.061,.017,black);
    }else{
      box(0,0,0,1.23,.55,.846,0x785329);
      box(0,.22,0,1.28,.18,.87,gold);box(0,.099,0,1.3,.055,.884,black);
      for(const s of [-1,1]){
        box(.425*s,.01,0,.127,.65,.916,black);
        box(.425*s,.348,0,.082,.024,.81,steel);
      }
      box(0,.16,.459,.23,.29,.069,gold);box(0,.19,.5,.07,.108,.02,black);
      box(0,.339,0,.255,.043,.255,white,Math.PI/4);
      for(const s of [-1,1]){
        for(const t of [-1,1]){
          box(.547*s,-.178,.4*t,.16,.16,.106,steel);
          box(.43*s,.211,.458*t,.105,.133,.048,steel);
        }
        box(.625*s,-.02,0,.058,.095,.39,black);
      }
      for(let i=-2;i<=2;i++) box(i*.081,-.082,.433,.04,.036,.018,gold);
    }
    const geo=mergeGeometries(parts);
    parts.forEach(g=>g.dispose());return geo;
  }
  const make=(geo,mat)=>{
    const im=new T.InstancedMesh(geo,mat,160);
    im.count=0;im.frustumCulled=false;im.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(im);return im;
  };
  const types=palette.map((_,i)=>make(model(i),body));
  const ring=make(new T.RingGeometry(.89,1,28).rotateX(-Math.PI/2),new T.MeshBasicMaterial({transparent:true,opacity:.86,depthWrite:false,toneMapped:false}));
  const shadow=make(new T.CircleGeometry(1,22).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x030612,transparent:true,opacity:.48,depthWrite:false}));
  const obj=new T.Object3D(),tint=new T.Color();
  function add(im){obj.updateMatrix();im.setMatrixAt(im.count++,obj.matrix)}
  // A thin vertical beacon keeps high value items readable in street views.
  const beacon=make(new T.CylinderGeometry(.012,.031,1,6),new T.MeshBasicMaterial({
    transparent:true,opacity:.72,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending
  }));
  const all=[...types,ring,shadow,beacon];
  function update(st){
    for(const im of all)im.count=0;
    if(st.phase)for(const p of st.pickups){
      if(Math.abs(p.x-st.px)>840||Math.abs(p.y-st.py)>635||ring.count>=160)continue;
      const k=p.kind,x=p.x*.05,z=p.y*.05,wave=Math.sin(p.pulse);
      const r=[.39,.46,.55,.68,.65,.63,.8][k];
      obj.position.set(x,.047,z);obj.scale.setScalar(r*.94);obj.rotation.set(0,0,0);add(shadow);
      ring.setColorAt(ring.count,tint.setHex(palette[k]));obj.scale.setScalar(r*(1+.045*wave));obj.position.y=.056;add(ring);
      if(k>=3&&st.immersive){
        const h=(k===6?2.5:1.7)+wave*.082;
        obj.position.y=.1+h*.5;obj.scale.set(1,h,1);
        beacon.setColorAt(beacon.count,tint.setHex(palette[k]));add(beacon);
      }
      obj.position.y=.509+wave*.095;
      obj.rotation.set(k<3?.27:.12,k<3?p.pulse*.48:.24*Math.sin(p.pulse*.53),0);
      obj.scale.setScalar(k<3?.93+k*.18:.94);add(types[k]);
    }
    for(const im of all)if(im.count)im.instanceMatrix.needsUpdate=true;
    if(beacon.instanceColor)beacon.instanceColor.needsUpdate=true;
    if(ring.instanceColor)ring.instanceColor.needsUpdate=true;
  }
  return {update};
}
