// Quarantine loading bay. Fixed set dressing is instanced by material.
export function createBay(T,scene){
  const bay=new T.Group();
  bay.position.set(75,0,55);
  scene.add(bay);
  const colors=[0x344753,0x111c22,0x677176,0xe89b44,0x8bffff,0xff6823,0x526058];
  const batches=colors.map(()=>[]);
  const obj=new T.Object3D();
  function box(i,x,y,z,w,h,d,rot=0){
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,0,rot);obj.updateMatrix();
    batches[i].push(obj.matrix.clone());
  }
  // Recessed cargo shutter, numbered lanes and a heavy steel frame.
  box(1,0,2.8,-4.5,25,6,.21);
  for(let i=0;i<27;i++)box(0,0,.11+i*.21,-4.32,7,.194,.12);
  for(const s of [-1,1]){
    box(1,s*2.88,2,-4,1.32,4.4,.6);
    for(const off of [-.53,.53])box(2,s*2.88+off,2,-3.64,.07,4.6,.1);
    box(0,s*2.8,2,-3.57,.42,4,.23);
    for(let i=0;i<7;i++)box(3,s*2.8,.13+.22*i,-3.44,.4,.1,.02,-s*.38);
    box(1,s*1.3,1.6,-4.17,.15,3.5,.16);
    for(let k=0;k<3;k++)box(s<0?4:5,s*1.29,1.05+.73*k,-4.06,.038,.61,.09);
    for(let j=0;j<2;j++){
      const x=s*(1.57+.6*j),z=-2.15-j*.85;
      for(let k=0;k<=j;k++){
        const y=.33+k*.66;
        box(6,x,y,z,1.07,.59,.7);
        for(const a of [-1,1]){
          box(1,x+a*.38,y,z+.01,.064,.63,.74);
          box(2,x,y+a*.28,z,1.12,.043,.75);
        }
        box(3,x-.14,y+.09,z+.355,.23,.07,.013);
        box(1,x,y,z+.357,.15,.066,.025);
      }
    }
    for(let i=0;i<24;i++)box(2,s*(4+i*.33),2,-3.7,.1,5,.14);
    for(let i=0;i<3;i++)box(2,s*3.28,1.7,-3.18+i*.14,.075,3.6,.09);
  }
  for(let i=0;i<3;i++)box(2,0,3.1+i*.14,-3.3,14,.075,.09);
  // Ribbed structural columns with inset lamps, locker vents and latches.
  for(const s of [-1,1]){
    for(const x of [1.17,1.39]){
      box(2,s*x,1.86,-4.075,.042,3.94,.077);
      for(let i=0;i<14;i++)box(1,s*x,.14+i*.28,-4.013,.041,.036,.035);
    }
    for(let j=0;j<2;j++){
      const x=s*(1.57+.6*j),z=-2.15-j*.85;
      for(let k=0;k<=j;k++){
        const y=.33+k*.66;
        for(const edge of [-1,1]){
          box(2,x+edge*.38,y+.13,z+.383,.092,.149,.026);
          box(1,x+edge*.38,y+.13,z+.4,.069,.1,.013);
          box(2,x+edge*.38,y+.16,z+.412,.063,.025,.014);
          for(let i=0;i<3;i++)box(1,x+edge*.19,y-.135+i*.032,z+.356,.173,.012,.01);
        }
        box(3,x+.17,y+.09,z+.355,.11,.07,.014);
      }
    }
    for(let j=0;j<14;j++){
      box(1,s*1.08,.29+j*.202,-4.228,.26,.012,.021);
      box(2,s*1.02,.25+j*.202,-4.228,.013,.03,.021);
    }
    box(1,s*1.08,1.65,-4.15,.18,.41,.089);
    box(2,s*1.08,1.65,-4.094,.15,.35,.028);
    box(1,s*1.08,1.72,-4.072,.127,.13,.026);
    box(4,s*1.08,1.746,-4.056,.085,.013,.008);
    for(let j=0;j<4;j++)box(1,s*1.08,1.53+j*.032,-4.062,.09,.018,.009);
    for(let i=0;i<26;i++){
      box(1,s*1.17,.007,-3.76+.26*i,.24,.014,.252);
      box(3,s*1.17,.012,-3.76+.26*i,.033,.015,.243);
    }
    for(let i=0;i<17;i++){
      box(2,s*.85,.013,-3+i*.37,.045,.012,.16);
      box(1,s*.89,.008,-3+i*.37,.13,.01,.35);
    }
  }
  const floorTexture=new T.TextureLoader().load('./world/concrete_floor_damaged_01_Diffuse.jpg');
  floorTexture.colorSpace=T.SRGBColorSpace;floorTexture.wrapS=floorTexture.wrapT=T.RepeatWrapping;
  floorTexture.repeat.set(3,2);
  const floor=new T.Mesh(new T.PlaneGeometry(19,12),new T.MeshStandardMaterial({
    map:floorTexture,color:0x687783,roughness:.58,metalness:.12
  }));
  floor.rotation.x=-Math.PI/2;floor.position.z=.98;floor.receiveShadow=true;bay.add(floor);
  const pad=new T.Mesh(new T.RingGeometry(.682,.699,64,1,.21,Math.PI*1.86),
    new T.MeshBasicMaterial({color:0xe9d8aa,transparent:true,opacity:.51,depthWrite:false}));
  pad.rotation.x=-Math.PI/2;pad.position.y=.017;bay.add(pad);
  const points=new Float32Array(140*3);
  for(let i=0;i<points.length;i+=3){
    points[i]=Math.sin(i*453.3)*2.6;points[i+1]=(i*.147)%4;points[i+2]=-3.9+Math.abs(Math.cos(i*81.3))*4.1;
  }
  const dustGeo=new T.BufferGeometry();
  dustGeo.setAttribute('position',new T.BufferAttribute(points,3));
  const dust=new T.Points(dustGeo,new T.PointsMaterial({color:0xffdab5,size:.013,opacity:.32,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  bay.add(dust);
  for(const [i,parts] of batches.entries()){
    const material=i===4||i===5?new T.MeshBasicMaterial({color:colors[i],toneMapped:false}):new T.MeshStandardMaterial({color:colors[i],roughness:.78,metalness:.25});
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),material,parts.length);
    parts.forEach((matrix,j)=>mesh.setMatrixAt(j,matrix));bay.add(mesh);
  }
  const c=document.createElement('canvas');c.width=512;c.height=320;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#acc3c4';ctx.textAlign='center';ctx.font='bold 230px sans-serif';ctx.fillText('09',256,212);
  ctx.font='bold 31px monospace';ctx.fillText('Q U A R A N T I N E',256,264);
  const sign=new T.Mesh(new T.PlaneGeometry(2.5,1.56),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:.21,depthWrite:false}));
  sign.position.set(-.47,1.78,-4.24);bay.add(sign);
  const halo=document.createElement('canvas');halo.width=halo.height=128;
  const pen=halo.getContext('2d'),grad=pen.createRadialGradient(64,64,0,64,64,64);
  for(const [at,a] of [[0,1],[.16,.5],[.45,.14],[1,0]])grad.addColorStop(at,'rgba(255,255,255,'+a+')');
  pen.fillStyle=grad;pen.fillRect(0,0,128,128);
  const tex=new T.CanvasTexture(halo);
  for(const side of [-1,1]){
    const tint=side<0?0x44d9ff:0xff6129;
    const mat=new T.SpriteMaterial({map:tex,color:tint,opacity:.8,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
    const flare=new T.Sprite(mat);flare.scale.set(2,4,1);flare.position.set(side*1.29,1.72,-4.02);bay.add(flare);
    const reflection=new T.Mesh(new T.PlaneGeometry(1.65,7),new T.MeshBasicMaterial({map:tex,color:tint,transparent:true,blending:T.AdditiveBlending,opacity:.7,depthWrite:false}));
    reflection.rotation.x=-Math.PI/2;reflection.position.set(side*1.4,.042,-.7);bay.add(reflection);
  }
  const light=new T.PointLight(0xff7b38,0,7,1.5);
  light.position.set(76.36,1.92,53.6);scene.add(light);
  return (menu,still)=>{
    bay.visible=menu;light.intensity=menu?17:0;
    if(menu){
      const t=still?0:performance.now()*.00021;
      dust.position.set(.34*Math.sin(t),.41*Math.cos(t*.62),0);
      pad.rotation.z=.22*Math.sin(t);
    }
  }
}
