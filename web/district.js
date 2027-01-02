import {stormRoad,dressVehicles} from './scenery.js';
import {freight} from './freight.js';
import {street} from './street.js';
import {streamBlocks,reliefSigns} from './stream.js';
import {interiors} from './interiors.js';
export function detailWorld(T,city,district,obstacles,layout,width=150,depth=110){
 const d=district%9,loader=new T.TextureLoader();
 const spans=obstacles.filter(o=>o.kind===10||o.kind===11).map(o=>{
   const shop=o.kind===11;
   return {x:(o.x+o.w/2)/20,z:(o.y+o.h/2)/20+(shop?3.3:0),
     halfW:shop?4.5:5.1,halfL:shop?3.6:1.2,top:shop?4.3:4.7};
 });
 if(layout)for(const room of layout.rooms)spans.push({x:room.x/20,z:room.y/20,halfW:8,halfL:5.5,top:4.3});
 function sheltered(x,z,y=0){
   for(const span of spans){
     if(y<=span.top&&Math.abs(x-span.x)<=span.halfW&&Math.abs(z-span.z)<=span.halfL)return true;
   }
   return false;
 }
 function texture(name,c=false){
  const t=loader.load('./world/'+name+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(13.7*width/150,10.04*depth/110);t.rotation=.146;
  if(c)t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=c?2:1;return t
 }
 const base=(d===0||d===6)?'asphalt_02':'concrete_floor_damaged_01',arm=texture(base+'_arm');
 const mat=new T.MeshStandardMaterial({map:texture([base,'gravel_road','dirty_tiles',base,base,base,base,base,base][d]+'_Diffuse',true),color:[0xc0c8cc,0x99938a,0x9baaaa,0xb79582,0x849b9b,0x949baa,0xc6ad93,0x808b8f,0x8aa39e][d],normalMap:texture(base+'_nor_gl'),normalScale:new T.Vector2(.6,.6),roughnessMap:arm,roughness:.81});
 const roadSurface=stormRoad(T,mat,layout?.cover??obstacles,d,width,depth);
 const road=new T.Mesh(new T.PlaneGeometry(width,depth),mat);road.rotation.x=-Math.PI/2;road.position.set(width/2,0,depth/2);road.receiveShadow=true;city.add(road);
  const stream=layout&&streamBlocks(T,city,layout);
  if(layout)reliefSigns(T,city,layout);
  const rooms=layout&&interiors(T,city,layout);
 let seed=328+d;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.78}),1600),a=new T.Object3D(),col=new T.Color();m.count=0;
 function box(x,z,w,h,l,c,yaw=0){
   if(m.count>=1600)return;
   a.position.set(x,h/2+.009,z);a.scale.set(w,h,l);a.rotation.y=yaw;a.updateMatrix();
   m.setColorAt(m.count,col.setHex(c));m.setMatrixAt(m.count++,a.matrix)
 }
 for(const z of [25,55,85]){
   for(let x=2;x<149;x+=4){
     box(x,z,2.2+rand(),.007,.116,0xd3c799);
     for(const s of [-1,1])box(x,z+5*s,3.95,.008,.106,d===2?0x7fa693:0xac9457);
   }
   if(d===1||d===5||d===7){
    for(let i=0;i<150;i++)box(i,z+2,.22,.037,2.39,0x534c41);
    for(const v of [1.23,2.77])box(75,z+v,150,.066,.117,0x979898);
   }
 }
 for(let i=0;i<620;i++){
   const x=rand()*149,z=rand()*109,r=.043+rand()**4*.35;
   const h=.017+rand()*.14,yaw=rand()*6.28;
   if(!sheltered(x,z))box(x,z,r,h,r*.71,[0x4d4844,0x757168,0x383738,0x857365][i%4],yaw);
 }
 city.add(m);
 const animateStreet=street(T,city,d,obstacles,rand,sheltered);
 // Switchable lamp halos are emitted with combat lighting, not the permanent signage.
  const animateFreight=freight(T,city,obstacles.filter(o=>o.kind!==2),d,width,depth);
 // Faded stencils on the asphalt and a broken diagonal safety stripe.
 const paint=document.createElement('canvas');paint.width=1024;paint.height=320;
 const ctx=paint.getContext('2d');
 ctx.fillStyle=['#efd68d','#eacab2','#a1e6d6','#ffa267','#b3d9ff','#e4d39b','#ebb078','#ffd482','#87ebbb'][d];
 ctx.font='bold 126px sans-serif';ctx.textAlign='center';
 ctx.fillText(['EVAC   01','RAIL   02','MED   03','FUEL   04','FLOOD   05','PIER   06','AID    07','YARD   08','FLOW   09'][d],512,190);
 for(let i=0;i<26;i++)ctx.fillRect(63+i*36,231,22,20);
 for(let i=0;i<10000;i++)ctx.clearRect(rand()*1024,rand()*320,rand()*9,rand()*4);
 const ink=new T.CanvasTexture(paint);ink.colorSpace=T.SRGBColorSpace;
 const stencil=new T.MeshBasicMaterial({map:ink,transparent:true,opacity:.57,depthWrite:false,toneMapped:false});
 const signs=new T.InstancedMesh(new T.PlaneGeometry(6.8,2.12).rotateX(-Math.PI/2),stencil,9);
 signs.renderOrder=2;signs.count=0;
 for(const x of [25,75,125])for(const z of [22,52,82])signs.setMatrixAt(signs.count++,new T.Matrix4().makeTranslation(x,.048,z));
 city.add(signs);
 const count=840,streaks=new Float32Array(count*6);
 const rainGeo=new T.BufferGeometry();
 const attrib=new T.BufferAttribute(streaks,3);
 attrib.setUsage(T.DynamicDrawUsage);rainGeo.setAttribute('position',attrib);
 const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({
   color:d===3?0xff964b:0xc7e6ff,transparent:true,opacity:d===3?.55:.21,depthWrite:false
 }));
 rain.frustumCulled=false;city.add(rain);
 const coords=Float32Array.from({length:count*3},()=>rand());
 let dressed=false;
 function weather(st,low){
   const embers=d===3&&st.weather===1,amount=embers?.5:st.rain;
   rain.visible=amount>.025;
   if(!rain.visible)return;
   rain.material.color.setHex(embers?0xff8833:d===8?0x9eeed5:0xbddfff);
   rain.material.opacity=(embers?.76:.19+.064*st.mist)*(st.reduced?.63:1);
   const n=Math.floor((low?295:count)*Math.sqrt(amount));
   let k=0;
   const cx=st.px*.05,cz=st.py*.05,time=st.runTimeS,scale=st.immersive?31:38;
   const wind=embers?.47:2.3+1.6*Math.sin(time*.47+d);
   for(let i=0;i<n;i++){
     const j=i*3;
     const v=(coords[j+1]+time*(embers?.136:1.47+coords[j]*.4))%1;
     // Wrap a stable world-space tile. Running through rain must not drag it.
     const dx=coords[j]*scale+wind*v,dz=coords[j+2]*scale;
     const x=dx+scale*Math.round((cx-dx)/scale),z=dz+scale*Math.round((cz-dz)/scale);
     const y=embers?v*7:10*(1-v);
     if(sheltered(x,z,y-.32)||sheltered(x+wind*.023,z,y-.32))continue;
     streaks[k]=x;streaks[k+1]=y;streaks[k+2]=z;
     streaks[k+3]=x+wind*.023;streaks[k+4]=y+(embers?.061:-.32);streaks[k+5]=z;
     k+=6;
   }
   rainGeo.setDrawRange(0,k/3);
   attrib.clearUpdateRanges();attrib.addUpdateRange(0,k);attrib.needsUpdate=true;
 }
 const marker=new T.Group();city.add(marker);
 const glow=new T.MeshBasicMaterial({color:0x79ffd2,transparent:true,opacity:.88,depthWrite:false,side:T.DoubleSide});
  for(const radius of [1,.91]){
   const ring=new T.Mesh(new T.RingGeometry(radius-.022,radius,56),glow);ring.rotation.x=-Math.PI/2;marker.add(ring)
  }
  // One sweep and twelve one-second marks, in world space for all cameras.
  const mint=new T.MeshBasicMaterial({color:0x76ffda,side:T.DoubleSide,toneMapped:false});
  const arc=new T.Mesh(new T.RingGeometry(.942,1,240,1,Math.PI/2),mint);
  arc.rotation.x=-Math.PI/2;arc.scale.x=-1;arc.position.y=.013;
  const ticks=new T.InstancedMesh(new T.BoxGeometry(.019,.008,.094),mint,12);
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6;
    ticks.setMatrixAt(i,new T.Matrix4().makeRotationY(-angle).setPosition(.85*Math.sin(angle),.01,-.85*Math.cos(angle)));
  }
  marker.add(arc,ticks);
 const mast=new T.Group();city.add(mast);
 const stripe=new T.MeshBasicMaterial({color:0x84ffdf});
 const panel=new T.MeshStandardMaterial({color:0x243843,roughness:.53});
 const part=(g,y,mat)=>{const obj=new T.Mesh(g,mat);obj.position.y=y;mast.add(obj);return obj};
 part(new T.CylinderGeometry(.52,.67,.29,8),.16,panel);
 part(new T.CylinderGeometry(.47,.47,.09,8),.35,stripe);
 part(new T.CylinderGeometry(.26,.34,.93,8),.82,panel);
 part(new T.CylinderGeometry(.23,.23,.42,8),1.42,stripe);
 part(new T.CylinderGeometry(.31,.31,.09,8),1.67,panel);
 const beacon=part(new T.OctahedronGeometry(.26),2.11,stripe);
 return {update(st,dt,low){
   if(!dressed){dressVehicles(T,city,obstacles);dressed=true}
   roadSurface(st,low);weather(st,low);animateStreet(st,low);animateFreight(st,low);
   stream?.(st);
   rooms?.(st);
   marker.visible=st.phase!==0&&st.stage===0;
    mast.visible=marker.visible&&(!st.city||!!st.objectiveDone);
    if(marker.visible){
      const exit=st.city&&st.objectiveDone===1;
      ticks.visible=exit;arc.visible=exit&&st.targetProgress>0;
      if(arc.visible)arc.geometry.setDrawRange(0,6*Math.round(st.targetProgress*240));
      mint.color.setHex(st.hp<=st.maxHp*.25?0xff9763:0x76ffda);
     mast.position.set(st.targetX*.05,0,(st.targetY-st.targetRadius*.88)*.05);
     stripe.color.setHex(st.objectiveDone===st.objectiveGoal?0xffba53:0x79ffd2);
      const pulse=st.reduced?0:Math.sin(st.timeS*4);
      beacon.rotation.y=st.reduced?0:st.timeS*2;beacon.position.y=2.16+.105*pulse;
      glow.color.setHex(st.objectiveDone===st.objectiveGoal?0xffba53:0x79ffd2);marker.position.set(st.targetX*.05,.082,st.targetY*.05);marker.scale.setScalar(st.targetRadius*.05);glow.opacity=exit?.36:.7+.25*pulse}
 }};
}
