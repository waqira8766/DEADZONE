// Both sites use the Blood collision rectangles. Everything above the low
// courses of the walls belongs to the same cutaway group as the highway.
export function roadside(T,city,high,obstacles,district,{box,upper,light,canvas,expanded}){
  const iron=0x18262c,steel=0x48565a,ochre=0xd3933d,ivory=0xcac3ad;
  const paint=[0x22655e,0x875038,0x286e72,0x99442d,0x36576b,0x275860,0x94402b,0x836239,0x375857][district];
  const shops=['NIGHT MART','YARD STORES','DISPENSARY','TOOL DEPOT','PUMP SUPPLY',
    'PORT SUPPLY','FOOD MART','SHIP STORES','FIELD SUPPLY'];
  const sign=(x,y,z,w,h,texture,front)=>{
    const material=new T.MeshBasicMaterial({map:texture,toneMapped:false});
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);
    mesh.position.set(x,y,z);
    mesh.rotation.y=front?Math.PI:0;
    high.add(mesh);
  };
  const fascia=(name,code,background,accent)=>canvas(1024,144,(g,w,h)=>{
    g.fillStyle=background;g.fillRect(0,0,w,h);
    g.fillStyle=accent;g.fillRect(0,0,163,h);
    g.fillStyle='#132127';g.font='900 91px sans-serif';g.fillText(code,17,104,132);
    g.strokeStyle='#e6efdc88';g.lineWidth=3;g.strokeRect(6,6,w-12,h-12);
    g.fillStyle='#fff1d0';g.font='900 90px sans-serif';g.fillText(name,188,104,756);
    for(let j=0;j<6;j++)g.fillRect(966,30+j*16,30,7);
  });
  let supplies,roof;
  for(const o of obstacles){
    if(o.kind<10||o.kind>14)continue;
    const x=(o.x+o.w/2)/20,z=(o.y+o.h/2)/20,w=o.w/20,l=o.h/20;
    if(o.kind===10){
      // Two guard booths carry a single overhead identification panel.
      upper(x,4.55,z,10.2,.3,2.4,iron);
      upper(x,4.33,z,10.2,.14,2.37,ochre);
      const panel=fascia('CHECKPOINT','0'+(district+1),'#232f32','#e2a443');
      for(const s of [-1,1]){
        upper(x,4.7,z+s*1.14,7.49,1.1,.18,iron);
        sign(x,4.7,z+s*1.24,7.28,1.02,panel,s<0);
        for(const v of [-1,1]){
          upper(x+v*4.14,4.75,z+s*1.12,.44,.54,.24,steel);
          light(x+v*4.14,4.75,z+s*1.26,.28,.28,.06,0xff562e);
          light(x+v*2.27,4.25,z+s*.76,1.12,.06,.16,0xffde99);
        }
        for(let j=0;j<4;j++)box(x+s*2.6,.025,z+j*1.03+1.43,.135,.018,.72,ochre);
      }
      continue;
    }
    if(o.kind===13){
      box(x,.51,z,w,1.02,l,0x636859);
      upper(x,2.51,z,w,2.98,l,steel);
      upper(x,4.2,z,w,.4,l,iron);
      for(const s of [-1,1]){
        box(x,.63,z+s*l/2,w,.52,.045,iron);
        for(let j=-2;j<=2;j++)box(x+j*.39,.63,z+s*(l/2+.029),.18,.5,.04,ochre,0,-.5);
        upper(x,2.17,z+s*l/2,w-.18,1.57,.06,0x0c222c);
        upper(x,2.78,z+s*(l/2+.04),w-.21,.25,.04,0x355461);
        for(let j=-1;j<=1;j++)upper(x+j*.44,2.17,z+s*(l/2+.07),.054,1.57,.045,iron);
        if(expanded)for(const a of [-1,1]){
          upper(x,2.17,z+s*(l/2+.11),2.18,.16,.038,ochre,0,a*.66);
          if(s===1)box(x,1.03,z,2.2,.045,.12,ochre,a*.77);
        }
        for(const y of [1.31,3.02,3.78])upper(x,y,z+s*l/2,w,.13,.16,ochre);
        upper(x+s*(w/2-.06),2.57,z,.16,3.14,l+.12,iron);
        light(x,3.46,z+s*(l/2+.03),1.23,.11,.055,0xffb446);
      }
      continue;
    }
    box(x,.49,z,w,.98,l,steel);
    box(x,.19,z,w+.015,.32,l+.015,iron);
    if(o.kind!==11){
      upper(x,2.48,z,w,3.04,l,paint);
      box(x,.86,z,w+.024,.13,l+.024,ivory);
      upper(x,3.66,z,w+.025,.12,l+.025,ivory);
    }
    if(o.kind===12&&w>2){
      // A pair of battered metal shutters flanks the smashed window.
      upper(x,2.29,z-.31,w-.26,2.51,.055,iron);
      for(let i=0;i<17;i++)upper(x,1.14+i*.143,z-.36,w-.43,.123,.056,i%4?steel:0x526064);
      upper(x,1.28,z-.43,w-.35,.16,.08,ochre);
      continue;
    }
    if(o.kind===11){
      // Roof and floor span the two side entrances; there is no threshold
      // collider across either opening. Keep the floor above the road decals.
      roof=ceiling(T,city,'shop-roof',iron,x,4.15,z+3.3,9,.3,7.2);
      upper(x,3.86,z,w,.28,l,steel);
      // Baked grout and contact shade avoid subpixel seams in overhead views.
      const tiles=canvas(640,512,(g,w,h)=>{
        g.fillStyle='#464c46';g.fillRect(0,0,w,h);
        for(let i=0;i<10;i++)for(let j=0;j<8;j++){
          g.fillStyle=['#95998d','#a7a89a','#a0a492','#94978a'][(i*11+j*7+i*j)%4];
          g.fillRect(i*64+1,j*64+1,62,62);
        }
        const shade=g.createLinearGradient(0,0,0,h);
        for(const [p,c] of [[0,'#091317d6'],[.23,'#09131708'],[.8,'#09131708'],[1,'#091317c4']])shade.addColorStop(p,c);
        g.fillStyle=shade;g.fillRect(0,0,w,h);
      });
      const floor=new T.Mesh(new T.BoxGeometry(8.99,.102,7.18),new T.MeshStandardMaterial({map:tiles,roughness:.83}));
      floor.position.set(x,.052,z+3.3);floor.receiveShadow=true;city.add(floor);
      for(const s of [-1,1]){
        upper(x+s*4.18,3.84,z+3.6,.62,.32,4.25,iron);
        light(x+s*4.18,3.65,z+3.6,.1,.06,1.15,0xa3ffda);
        upper(x+s*2.7,3.89,z+3.3,.32,.18,5.8,steel);
        for(const dz of [1.6,4.8])light(x+s*2.7,3.78,z+dz,.18,.06,1.97,0xffefd2);
        for(const dz of [1.45,5.76]){
          upper(x+s*4.2,2.45,z+dz,.65,3,.115,iron);
          box(x+s*4.2,.57,z+dz,.65,.88,.115,ochre);
        }
      }
      upper(x,4.38,z-.36,9.17,1.26,.21,iron);
      upper(x,5.04,z-.37,9.25,.09,.36,steel);
      sign(x,4.38,z-.478,8.43,1.11,fascia(shops[district],'24','#124642','#ecb75b'),true);
      light(x,3.79,z-.47,8.9,.044,.05,0xffcb7e);
      continue;
    }
    if(o.kind===14){
      // Recessed shelves, stocked unevenly; the red dressing case disappears
      // after searching. The display is flush with the solid rear wall.
      const face=z-l/2;
      upper(x,2.01,face,7.36,2.07,.05,iron);
      for(let bay=-2;bay<=2;bay++){
        const cx=x+bay*1.44;
        for(const side of [-1,1])upper(cx+side*.7,2.03,face-.054,.044,2.09,.13,steel);
        for(let row=0;row<4;row++){
          const y=1.05+row*.48;
          if(bay===0&&row===1)continue;
          upper(cx,y,face-.11,1.39,.057,.22,0x838476);
          upper(cx,y+.034,face-.22,1.36,.05,.022,ochre);
          if(bay===0&&row<2)continue;
          for(let j=0;j<6;j++){
            const n=(j*7+row*11+(bay+2)*13+district)%17;
            if(n<6)continue;
            const height=.18+(n%4)*.052;
            const px=cx-.55+j*.216;
            upper(px,y+.04+height/2,face-.11,.176,height,.14,
              [0x86865c,0xb16545,0x975637,0xccc89b,0x477a78][n%5]);
            upper(px,y+.15,face-.187,.15,.045,.015,ivory);
          }
        }
        light(cx,3.03,face-.13,1.32,.07,.08,bay===0?0x91ffda:0xffdfa1);
      }
      sign(x,3.42,face-.06,4.35,.61,fascia('FIRST AID','+','#1c3937','#b1f4d7'),true);
      upper(x,1.05,face-.29,1.38,.065,.58,steel);
      light(x,1.055,face-.584,1.31,.021,.012,0x93ffe1);
      const kit=new T.Group();
      kit.name='shop-supplies';
      kit.position.set(x,1.45,face-.13);
      const part=(w,h,depth,color,offset)=>{
        const m=new T.Mesh(new T.BoxGeometry(w,h,depth),new T.MeshBasicMaterial({color}));
        m.position.z=offset;kit.add(m);
      };
      part(1,.65,.24,0xad422d,0);part(.44,.127,.02,0xffefcb,-.13);part(.127,.44,.02,0xffefcb,-.13);
      city.add(kit);supplies=kit;
    }
  }
  // This list omits street lamps. Use the unfiltered simulation slot for loot.
  let slot;
  return st=>{
    roof?.(st);
    if(!supplies)return;
    slot??=st.obstacles.findIndex(o=>o.kind===14);
    supplies.visible=!st.shelfCase&&slot>=0&&slot<32&&!(st.field.opened>>>slot&1);
  };
}
// Keep roofs outside the upper-wall batch: they fade independently as the
// camera swaps between street and overhead, including a reversed transition.
export function ceiling(T,parent,name,color,x,y,z,w,h,d){
  const group=new T.Group(),mat=new T.MeshStandardMaterial({color});
  const slab=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
  slab.name=name;slab.castShadow=true;slab.position.set(x,y,z);
  parent.add(group);group.add(slab);
  return st=>{
    group.visible=st.roofAlpha>0;
    mat.opacity=st.roofAlpha;
    mat.transparent=st.roofAlpha<1;
    mat.depthWrite=!mat.transparent;
  };
}
