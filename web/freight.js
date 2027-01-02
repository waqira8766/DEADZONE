import {roadside} from './roadside.js';

// A reusable set of freight, skyline and overhead sign batches. All ground
// details follow collision footprints supplied by the simulation.
export function freight(T,city,obstacles,district,width=150,depth=110){
  const expanded=width>150;
  const tool=new T.Object3D(),color=new T.Color(),pi=Math.PI;
  const steel=0x313b42,iron=0x141f24,orange=0xc88f45,lip=0xabc8ac;
  let seed=423+district;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const zones=['OVERPASS','FREIGHT YARD','FIELD HOSPITAL','REFINERY','FLOOD CHANNEL','DOCK 06','QUARANTINE MARKET','SHIPBREAKER','OUTFALL'];
  const high=new T.Group(),rim=new T.Group();city.add(high,rim);
  function batch(geometry,material,count,parent=city){
    const m=new T.InstancedMesh(geometry,material,count);
    m.count=0;parent.add(m);return m;
  }
  const opaque=new T.MeshStandardMaterial({metalness:.18,roughness:.71});
  const signal=new T.MeshBasicMaterial({toneMapped:false});
  // Shipbreaker's 32 corrugated containers already use 2,240 instances.
  // Reserve room for all the street furniture and the two crossing sites.
  let boxes=batch(new T.BoxGeometry(),opaque,district===7?3200:2300);
  let lit=batch(new T.BoxGeometry(),signal,260);
  const bridge=batch(new T.BoxGeometry(),opaque,1350,high);
  const leds=batch(new T.BoxGeometry(),signal,400,high);
  function place(m,x,y,z,w,h,l,c=0xffffff,yaw=0,tilt=0){
    if(m.count>=m.instanceMatrix.count)return;
    tool.position.set(x,y,z);tool.scale.set(w,h,l);tool.rotation.set(0,yaw,tilt,'YXZ');
    tool.updateMatrix();m.setMatrixAt(m.count,tool.matrix);m.setColorAt(m.count++,color.setHex(c));
  }
  const box=(...p)=>place(boxes,...p);
  const glow=(...p)=>place(lit,...p);
  function canvas(w,h,paint){
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const ctx=cv.getContext('2d');paint(ctx,w,h);
    // Speckles and rain streaks embedded into the single shared texture.
    ctx.fillStyle='#0d1c23';
    for(let i=0;i<1200;i++){
      ctx.globalAlpha=.04+r()*.18;
      ctx.fillRect(r()*w,r()*h,1+r()*3,1+r()**8*h*.25);
    }
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=2;return tex;
  }
  const plate=canvas(512,184,(g,w,h)=>{
    g.fillStyle='#18252a';g.fillRect(0,0,w,h);
    g.fillStyle='#f7b956';g.fillRect(8,8,149,h-16);
    g.fillStyle='#111d21';g.font='900 108px sans-serif';g.fillText('0'+(district+1),22,130);
    g.fillStyle='#d5dfda';g.font='bold 51px sans-serif';g.fillText('CARGO',181,63);
    g.fillStyle='#86eed8';g.font='bold 28px monospace';g.fillText('DZ   //   RELIEF',184,98);
    g.fillStyle='#dfdfd2';for(let x=184;x<490;x+=4+r()*5)g.fillRect(x,118,1+r()*3,38);
    for(const x of [13,499])for(const y of [14,170]){g.fillStyle='#4e5a5c';g.beginPath();g.arc(x,y,5,0,2*pi);g.fill()}
  });
  const tags=batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:plate,toneMapped:false}),130);
  const pierLabel=canvas(384,192,(g,w,h)=>{
    g.fillStyle='#c9bdaa';g.fillRect(0,0,w,h);
    g.fillStyle='#312f29';g.fillRect(6,6,w-12,h-12);
    g.fillStyle='#bf9560';g.fillRect(14,14,83,h-28);
    g.fillStyle='#272922';g.font='bold 104px sans-serif';g.fillText('!',38,134);
    g.fillStyle='#dac9aa';g.font='bold 53px sans-serif';g.fillText('SECTOR 0'+(district+1),110,80,250);
    g.font='bold 26px sans-serif';g.fillText('QUARANTINE LINE',112,128,244);
    for(let i=0;i<6;i++)g.fillRect(111+i*42,151,23,6);
  });
  const placards=batch(new T.PlaneGeometry(),new T.MeshStandardMaterial({map:pierLabel,roughness:.84}),32);
  for(const ob of obstacles){
    const x=(ob.x+ob.w/2)*.05,z=(ob.y+ob.h/2)*.05,w=ob.w*.05,l=ob.h*.05;
    const kind=ob.kind;
    if(kind===10){
      // Welded rail fence with two braced bays and reflective bands.
      for(const s of [-1,0,1]){
        const px=x+s*(w/2-.1);
        box(px,.6,z,.16,1.2,.18,steel);
        box(px,.08,z,.27,.16,l,iron);
        box(px,1.07,z,.175,.19,.2,orange);
      }
      for(const h of [.25,1.14])box(x,h,z,w,.12,.14,steel);
      for(let i=1;i<24;i++)box(x+(i/24-.5)*w,.69,z,.038,.86,.05,0x727e79);
      for(const s of [-1,1]){
        box(x+s*w*.245,.69,z,Math.hypot(w*.46,.79),.075,.08,orange,0,s*.28);
        box(x,.66,z+s*.075,1.1,.34,.055,iron);
        for(let i=-2;i<=2;i++)box(x+i*.2,.66,z+s*.111,.095,.31,.026,orange,0,-.48);
        glow(x,1.206,z+s*.045,1.35,.02,.06,0x8bffda);
      }
    }else if(kind===11){
      box(x,.95,z,w,.1,l+.12,steel);
      for(const s of [-1,1]){
        place(bridge,x+s*(w/2-.045),2.37,z,.095,2.76,l+.05,steel);
        place(bridge,x+.01,3.8,z+s*l/2,w+.44,.14,.085,iron);
        glow(x,.97,z+s*(l/2+.066),1.38,.06,.024,0x8bffda);
        for(const edge of [-1,1]){
          const px=x+edge*(w/2-.24);
          for(const y of [.34,.5,.66])box(px,y,z+s*(l/2+.012),.48,.08,.036,steel);
          box(px,.81,z+s*(l/2+.012),.48,.1,.036,orange);
        }
      }
    }else if(kind===7){
      // Reinforced highway blocks.
      box(x,.18,z,w,.36,l,0x60666a);
      box(x,.58,z,w-.06,.64,l-.32,0x8f9085);
      for(const s of [-1,1]){
        box(x,.6,z+s*(l-.31)/2,w-.08,.46,.027,iron);
        const n=Math.max(2,Math.floor(w/.42));
        for(let i=0;i<n;i++)box(x+((i+.5)/n-.5)*w,.6,z+s*(l-.26)/2,.187,.51,.031,orange,0,-.49);
        box(x+s*w*.4,.89,z,.17,.061,l-.3,steel);
        glow(x,.912,z+s*(l-.4)/2,w*.24,.038,.05,lip);
      }
    }else if(kind===8){
      const paint=[0x965144,0x41717c,0xaf8242,0x537162][Math.floor(r()*4)];
      box(x,1.15,z,w-.1,2.22,l-.14,paint);
      for(const s of [-1,1]){
        for(let i=0;i<18;i++)box(x-w*.46+i*w*.054,1.15,z+s*(l*.5-.067),.126,2.08,.128,paint);
        for(const h of [.1,2.23])box(x,h,z+s*(l*.5-.05),w,.13,.136,steel);
        for(const f of [-1,1]){
          box(x+s*w*.49,1.16,z+f*l*.47,.16,2.29,.16,steel);
          box(x+s*w*.5,1.18,z+f*l*.25,.055,2.01,.074,0xaeb0a3);
          box(x+s*w*.486,1.97,z+f*l*.477,.18,.24,.17,orange);
        }
        place(tags,x+w*.27,1.73,z+s*(l*.5+.019),1.18,.424,1,0xffffff,s<0?pi:0);
        glow(x,2.26,z+s*l*.5,1.12,.053,.043,lip);
        glow(x+s*w*.502,2.24,z,.042,.052,.69,lip);
      }
      for(let j=0;j<12;j++)box(x-w*.45+j*w*.081,2.268,z,.1,.055,l*.92,paint);
    }else if(kind===0){
      // Hinges, tie-downs and an illuminated handle for each accessible lip.
      for(const s of [-1,1]){
        for(const f of [-1,1]){
          box(x+s*w*.47,.73,z+f*l*.482,.145,1.45,.15,steel);
          box(x+s*w*.34,1.2,z+f*(l*.5+.01),.24,.24,.072,iron);
          box(x+s*w*.34,1.2,z+f*(l*.5+.055),.12,.084,.042,orange);
        }
        glow(x,1.46,z+s*(l*.5+.07),.77,.047,.042,lip);
        glow(x+s*(w*.5+.066),1.46,z,.042,.047,.71,lip);
        place(tags,x,.77,z+s*(l*.5+.055),1.11,.399,1,0xffffff,s<0?pi:0);
        box(x+s*w*.32,1.53,z,.15,.055,l,iron);
        box(x,.16,z+s*(l*.5+.01),w*.94,.13,.055,steel);
      }
    }else if(kind===1){
      // Formwork seams, corner guards, bearing plate and service runs break
      // the scale of each concrete pier. Everything shares the same batches.
      box(x,4.13,z,w+.28,.19,l+.28,steel);
      box(x,3.94,z,w+.12,.12,l+.12,iron);
      for(const s of [-1,1]){
        for(const q of [-1,1]){
          box(x+s*w*.459,2.1,z+q*l*.46,.1,4.04,.1,steel);
          box(x+s*w*.463,.54,z+q*l*.463,.163,1.08,.163,iron);
          box(x+s*w*.463,.77,z+q*l*.463,.169,.11,.169,orange);
        }
        for(const k of [0,1]){
          const yaw=k?pi*.5:0,side=k?w:l,span=k?l:w;
          const placeSide=(u,y,d,width,height,depth,c,tilt=0)=>{
            box(x+(k?s*d:u),y,z+(k?-u:s*d),width,height,depth,c,yaw,tilt);
          };
          placeSide(0,.27,side*.477,span,.52,.09,iron);
          for(let i=0;i<9;i++)placeSide(((i+.5)/9-.5)*span,.27,side*.49,.168,.5,.06,orange,-.47);
          for(const y of [1.05,2.63,3.78])placeSide(0,y,side*.474,span*.94,.028,.018,0x4b4941);
          for(const u of [-.29,.29])for(const y of [.89,1.72,3.22])placeSide(u*span,y,side*.475,.068,.068,.042,0x534e45);
          if(k)place(placards,x+s*(w*.474+.008),1.97,z,1.38,.69,1,0xffffff,s*pi/2);
        }
        for(const delta of [0,.14])box(x-w*.39+delta,2.23,z+s*l*.485,.06,3.65,.085,steel);
        for(const y of [1.05,2.6,3.86])box(x-w*.39+.07,y,z+s*l*.5,.29,.055,.043,0x8f8d78);
        box(x-w*.39+.07,1.63,z+s*l*.51,.33,.58,.16,0x37423f);
      }
    }else if(kind===6){
      for(const s of [-1,1])glow(x,1.44,z+s*l*.18,.94,.062,.06,lip);
    }else if(kind===3||kind===4||kind===5){
      for(const s of [-1,1])glow(x-.19,kind===5?2.657:1.712,z+s*l*.32,.64,.043,.065,lip);
    }
  }
  const stock=roadside(T,city,high,obstacles,district,{box,canvas,expanded,
    upper:(...args)=>place(bridge,...args),light:(...args)=>place(leds,...args)});
  // Separate outer architecture so tactical cameras can skip it entirely.
  const d=district;
  const ocean=d===5||d===7,drains=d===4||d===8;
  const caution=d===2?0xa4d8c7:drains?0x79a598:0xc38742;
  const beam=d===2?0x99fff2:ocean?0xffdb90:drains?0x74facb:0xffac57;
  const lots=2*(Math.ceil(width/12)+Math.ceil(depth/12)+Math.ceil(width/16)+Math.ceil(depth/16)+4);
  boxes=batch(new T.BoxGeometry(),opaque,(expanded?2600:1250)+lots*22,rim);
  lit=batch(new T.BoxGeometry(),signal,(expanded?540:320)+lots*3,rim);
  const steelwork=batch(new T.CylinderGeometry(1,1,1,16),opaque,250+lots*6,rim);
  const exhaust=[];
  const industrial=ocean||drains||d===1||d===3;
  // Sixteen floors of glass, vents and shuttered rooms. Light spills into
  // adjacent bays in short runs; most of the block has lost power.
  const facade=canvas(1024,1024,(g,w,h)=>{
    g.fillStyle='#626e73';g.fillRect(0,0,w,h);
    for(let j=0;j<16;j++){
      const y=j*64;
      g.fillStyle='#26333c';g.fillRect(0,y,w,5);
      g.fillStyle='#89918e';g.fillRect(0,y+5,w,3);
      let run=0,warm=false;
      for(let k=0;k<16;k++){
        const x=k*64;
        if(!run&&r()<(d===2?.15:industrial?.065:.105)){
          run=1+Math.floor(r()**2*4);warm=r()>(d===2?.74:.26);
        }
        const on=run>0;
        if(on)run--;
        g.fillStyle='#48555c';g.fillRect(x,y+8,2,56);
        if(!on&&r()<.14){
          g.fillStyle='#37454a';g.fillRect(x+9,y+18,46,31);
          g.fillStyle='#697578';
          for(let p=0;p<6;p++)g.fillRect(x+10,y+19+p*5,44,2);
          continue;
        }
        const inset=industrial?4:9,span=64-inset*2;
        g.fillStyle='#13202b';g.fillRect(x+inset-3,y+13,span+6,39);
        const glass=g.createLinearGradient(0,y+16,0,y+49);
        glass.addColorStop(0,on?(warm?'#ffe7b3':'#b7f6ef'):r()<.55?'#425561':'#263744');
        glass.addColorStop(1,on?(warm?'#ce804d':'#518c99'):'#101d29');
        g.fillStyle=glass;g.fillRect(x+inset,y+16,span,33);
        g.fillStyle=on?(warm?'#815840':'#406267'):'#192631';
        g.fillRect(x+inset,y+16,span,Math.floor(r()**2*28));
        g.fillStyle='#1b2831';g.fillRect(x+31,y+15,3,36);
        g.fillRect(x+inset,y+38,span,2);
        if(r()<.24)g.fillRect(x+inset,y+16,span*.46,33);
        g.fillStyle='#939790';g.fillRect(x+inset-4,y+52,span+8,3);
        g.fillStyle='#404d55';g.fillRect(x+inset-4,y+55,span+8,4);
      }
    }
  });
  facade.wrapS=facade.wrapT=T.RepeatWrapping;
  const masonry=new T.MeshLambertMaterial({map:facade,emissiveMap:facade,emissive:0xffffff});
  // Pick a different patch per wall and scale to whole floors in the vertex
  // shader. All buildings and setbacks still share a single instanced draw.
  masonry.customProgramCacheKey=()=>'dz-skyline';
  masonry.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      float span=mix(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz),abs(normal.x));
      vec2 bays=max(vec2(1.),floor(vec2(span/2.25,length(instanceMatrix[1].xyz)/3.)+.5));
      vec2 start=floor(fract(instanceMatrix[3].xz*vec2(.317,.159)+normal.zx*.37)*16.);
      vMapUv=abs(normal.y)>.5 ? vec2(.002) : (uv*bays+start)/16.;
      vEmissiveMapUv=vMapUv;
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance*=.85*smoothstep(.30,.64,max(totalEmissiveRadiance.r,totalEmissiveRadiance.g));
    `);
  };
  const towers=batch(new T.BoxGeometry(),masonry,lots*2,rim);
  const accent=[0x94704f,0xa95935,0x639d9a,0x9d4e37,0x487476,0x436478,0x9b5038,0xba753c,0x537168][d];
  for(let edge=0;edge<4;edge++)for(const far of [false,true]){
    const along=edge<2,length=along?width:depth,front=edge%2?-1:1;
    const yaw=along?(front>0?0:pi):front*pi/2;
    const count=Math.ceil(length/(far?16:12)),pitch=length/count;
    for(let i=far?-1:0;i<count+(far?1:0);i++){
      const u=(i+.5)*pitch,offset=far?23+r()*2.7:10.5+r()*3.2;
      const v=(front<0?(along?depth:width):0)-front*offset;
      const x=along?u:v,z=along?v:u;
      // Local +Z faces the arena. Both rows stay behind the exclusion wall.
      function part(mesh,a,y,b,w,h,l,c,tilt=0){
        place(mesh,x+front*(along?a:b),y,z+front*(along?b:-a),w,h,l,c,yaw,tilt);
      }
      const block=(...p)=>part(boxes,...p),light=(...p)=>part(lit,...p);
      const w=pitch*(.68+r()*.27),l=6+r()*2.8;
      const floors=far?6+Math.floor(r()**1.5*8):3+Math.floor(r()**2*(industrial?4:7));
      const h=floors*3,step=far&&r()<.57;
      const skin=far?[0xabbcc7,0x93a7b4,0xc1ced1]:[0xcdc4b4,0xa8bcc1,0xe0e1d8];
      const tint=skin[Math.floor(3*r())];
      part(towers,0,h/2,0,w,h,l,tint);
      block(0,h,0,w+.23,.38,l+.24,steel);
      const side=r()<.5?-1:1,core=side*w*.37;
      block(core,h*.51,l*.48,w*.17,h*1.02,.84,far?0x475862:steel);
      block(core,h*.89,l*.48+.44,w*.17,1.2,.09,accent);
      if(!far){
        block(0,1.92,0,w+.18,3.84,l+.38,0x36444a);
        block(0,3.9,0,w+.33,.24,l+.72,iron);
        for(let j=2;j<floors;j+=industrial?2:1){
          block(-side*w*.12,j*3,l/2,w*.62,.2,industrial?.8:1.64,steel);
          if(!industrial)block(-side*w*.12,j*3+.44,l/2+.76,w*.62,.75,.13,0x59676a);
        }
        if(industrial)for(const s of [-1,1])block(s*w*.47,h/2,l/2,.27,h,.43,iron);
      }
      const rise=step?(h>30?3:6):0,roof=h+rise,center=step?-side*w*.1:0;
      if(step){
        part(towers,center,h+rise/2,0,w*.65,rise,l*.78,tint);
        block(center,roof,0,w*.67,.32,l*.81,steel);
      }
      // Keep even the highest obstruction lights below the old 48 m skyline.
      const kind=r();
      if(industrial&&kind<(d===3?.7:drains?.13:.32)){
        const height=Math.min(45.7-roof,5+r()*6);
        block(center,roof+1,0,3.75,2,3.2,steel);
        for(const s of [-1,1]){
          const a=center+s*.96,top=roof+height+(s>0?1.7:0);
          part(steelwork,a,(roof+top)/2,0,.56,top-roof,.56,0x594e48);
          part(steelwork,a,top-1,0,.58,1.45,.58,accent);
          part(steelwork,a,top-.23,0,.63,.46,.63,0xa39c8a);
          if(s>0){
            light(a,top+.14,0,.26,.28,.26,0xff6443);
            exhaust.push([x+front*(along?a:0),top,z-front*(along?0:a)]);
          }
        }
      }else if(kind<(drains?.79:d===6?.55:.38)){
        for(const s of [-1,1])block(center+s*1.02,roof+1,0,.26,2,.44,iron);
        part(steelwork,center,roof+3.1,0,1.58,3,1.58,accent);
        for(const y of [1.65,2.6,4.56])part(steelwork,center,roof+y,0,1.66,.2,1.66,steel);
        part(steelwork,center,roof+4.83,0,.39,.46,.39,iron);
      }else{
        block(center,roof+1.2,0,3.8,2.38,3,0x465359);
        block(center,roof+2.43,0,4,.21,3.24,iron);
        for(let j=0;j<4;j++)block(center,roof+.67+j*.36,1.52,2.96,.18,.12,iron);
        if(d===2&&i%3===0){
          block(center,roof+3.93,0,3,3,.34,0x264746);
          light(center,roof+3.93,.19,.51,2.08,.09,beam);
          light(center,roof+3.93,.19,2.08,.51,.09,beam);
        }else if(kind>.72){
          const mast=Math.min(47.6-roof,6+r()*4);
          block(center,roof+mast/2,0,.17,mast,.17,iron);
          for(const y of [mast-1.5,mast-2.4])block(center,roof+y,0,2.7,.12,.14,steel);
          light(center,roof+mast,0,.27,.32,.27,0xff5941);
        }
      }
    }
  }
  // The highway gantry spans the existing streetlamp supports. Keep overhead
  // geometry out of tactical cameras so it cannot mask actors or objectives.
  const gantry=canvas(1024,256,(g,w,h)=>{
    g.fillStyle='#102f31';g.fillRect(0,0,w,h);
    g.strokeStyle='#c0d7c4';g.lineWidth=7;g.strokeRect(10,10,w-20,h-20);
    g.fillStyle='#f5b34c';g.fillRect(28,28,192,200);
    g.fillStyle='#142529';g.font='900 145px sans-serif';g.fillText('0'+(district+1),43,180);
    g.fillStyle='#e3f5e8';g.font='bold 80px sans-serif';g.fillText(zones[district],253,119,580);
    g.font='bold 39px monospace';g.fillStyle='#99d5c3';g.fillText('EVACUATION  ROUTE',259,187);
    g.strokeStyle='#e3f5e8';g.lineWidth=24;g.beginPath();g.moveTo(914,197);g.lineTo(914,66);g.moveTo(850,121);g.lineTo(914,57);g.lineTo(977,121);g.stroke();
  });
  const signs=batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:gantry,toneMapped:false}),4,high);
  for(const z of [41.5,68.5]){
    const span=(x,y,z,w,h,d,c,a=0)=>place(bridge,x,y,z,w,h,d,c,0,a);
    for(const s of [-1,1]){
      const x=75+s*13.5;
      span(x,3.38,z,.24,6.76,.24,steel);
      span(75,6.33+s*.43,z,27.34,.14,.54,iron);
      span(x-s*1.3,5.31,z,3.2,.155,.19,steel,-s*.7);
      place(signs,75,6.38,z+s*.362,7.5,1.875,1,0xffffff,s<0?pi:0);
      for(const offset of [-9,-5,5,9]){
        span(75+offset,6.36,z,1.47,1.07,.55,iron);
        const stop=(offset===-5||offset===9);
        for(const dir of [-1,1])place(leds,75+offset+(stop?0:dir*.18),6.36,z+s*.29,stop?.9:.6,.125,.052,stop?0xff583d:0x63ffd9,0,dir*.78);
      }
    }
    span(75,6.38,z,7.64,2.01,.7,steel);
    for(let i=0;i<27;i++)span(62+i,6.33,z,1.27,.11,.14,steel,i%2?.68:-.68);
  }
  // Corrugated shutters and reinforced firing gates turn the blank exclusion
  // wall into a succession of loading bays. Keep every upright outside play.
  const dockface=canvas(512,256,(ctx,w,h)=>{
    ctx.fillStyle='#384649';ctx.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=12){
      ctx.fillStyle='#202b30';ctx.fillRect(x,0,3,h);
      ctx.fillStyle='#596163';ctx.fillRect(x+3,0,3,h);
    }
    ctx.fillStyle='#172226';ctx.fillRect(71,23,375,242);
    for(let i=0;i<20;i++){
      ctx.fillStyle=i<9?'#40474c':'#353f42';ctx.fillRect(79,37+i*11,357,9);
      ctx.fillStyle='#627177';ctx.fillRect(79,37+i*11,357,2);
    }
    ctx.font='900 88px sans-serif';ctx.fillStyle='#c7c4ae';
    ctx.fillText(expanded?'SEALED':'0'+(district+1),expanded?106:266,137,expanded?305:152);
    ctx.fillStyle='#171e22';ctx.fillRect(78,175,359,40);
    ctx.fillStyle='#e4b15c';
    for(let i=0;i<14;i++){
      const x=97+i*24;
      ctx.beginPath();ctx.moveTo(x,175);ctx.lineTo(x+10,175);ctx.lineTo(x-7,215);ctx.lineTo(x-17,215);ctx.fill();
    }
    const g=ctx.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#0005');g.addColorStop(.24,'#0000');g.addColorStop(1,'#040c13af');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  });
  const bay=batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:dockface}),64,rim);
  const tube=(x,y,z,a,h,t,tilt=0)=>place(steelwork,x,y,z,a,h,a,t,0,tilt);
  const conduits=batch(new T.CylinderGeometry(1,1,1,24).rotateX(pi/2),opaque,150,rim);
  const pipe=(x,y,z,a,h,t)=>place(conduits,x,y,z,a,a,h,t);
  const span=(...args)=>place(bridge,...args),lamp=(...args)=>place(leds,...args);
  for(let i=0;i<4;i++){
    const along=i<2,length=along?width:depth,s=i%2?1:-1,base=i%2?(along?depth:width):0;
    const yaw=along?(s>0?pi:0):(-s*pi/2);
    function local(mesh,u,y,depth,w,h,l,c){
      const a=base+s*depth;
      place(mesh,along?u:a,y,along?a:u,w,h,l,c,yaw);
    }
    const n=length/10;
    for(let j=0;j<n;j++){
      const u=5+10*j;
      local(boxes,u,1.8,.93,9.96,.14,.15,steel);
      local(boxes,u,2.58,.93,9.96,.048,.075,iron);
      local(boxes,u-4.93,1.56,.94,.21,3.12,.23,iron);
      local(boxes,u-4.93,1.26,.89,.35,1.92,.36,steel);
      local(lit,u-4.93,3.12,.94,.172,.154,.172,j%3?beam:0xff4839);
      if((j%3===1||j%5===0)&&!(drains&&along)){
        local(boxes,u,2.32,1.61,9.55,4.64,1.89,steel);
        local(bay,u,2.43,.635,9.41,4.47,1,0xddded5);
        local(boxes,u,4.68,1.54,9.95,.26,2.9,iron);
        local(lit,u,4.51,.25,1.56,.106,.19,beam);
        for(const side of [-1,1]){
          local(boxes,u+side*4.46,2.27,.55,.36,4.44,.44,caution);
          local(boxes,u+side*4.46,3.43,.29,.56,.93,.13,iron);
          local(lit,u+side*4.46,3.48,.21,.21,.42,.094,beam);
        }
      }else{
        local(boxes,u,1.35,1.4,9.98,2.71,.34,0x354448);
        if(j%2){
          local(boxes,u,3.74,1.44,.156,3.24,.25,iron);
          local(boxes,u,5.32,1.41,1.89,.51,.51,steel);
          local(lit,u,5.32,1.13,1.6,.27,.08,0xe1eff8);
        }
      }
    }
  }

  // Catenary cables sag between light poles. A single geometry accounts for
  // all spans, with each overhead detail hidden in the two tactical cameras.
  const points=[];
  function cable(x,y,z,X,Y,Z,droop=0,n=12){
    function sample(i){const f=i/n;return [x+(X-x)*f,y+(Y-y)*f-droop*4*f*(1-f),z+(Z-z)*f]}
    for(let i=0;i<n;i++)points.push(...sample(i),...sample(i+1));
  }
  for(const z of [41.5,68.5]){
    for(const s of [-1,1]){
      const x=s<0?61.5:88.5;
      if(z<55)cable(x,6.71,z,x,6.72,110-z,1.31);
      if(z<55)cable(x+.21,6.71,z,x+.21,6.72,110-z,1.11);
    }
  }
  for(const [x,z] of [[34.5,41.5],[115.5,68.5]]){
    cable(x,5.83,z,x<75?61.5:88.5,6.7,z,.98);
  }

  // Each sector gets a distinct navigational silhouette. Near-field elements
  // use existing walls, light poles or support columns for their foundations.
  if(d===0||d===1){
    for(const z of [-.72,depth+2.6]){
      box(75,6.05,z,156,1.19,2.05,0x555e62);
      box(75,5.32,z,156,.31,2.78,iron);
      box(75,6.82,z,156,.28,2.67,0x858984);
      box(75,7.62,z,156,.125,1.35,steel);
      for(let x=2;x<150;x+=12){
        box(x,7.3,z,.21,.69,1.24,steel);
        box(x,2.86,z,1.51,5.52,1.58,0x444f54);
        box(x,4.9,z,4.57,.93,1.91,steel);
        for(const s of [-1,1])box(x+s*1.31,4.22,z,2.34,.61,1.81,0x4c595e,0,s*.61);
        glow(x,6.56,z+(z<0?1.04:-1.04),1.09,.136,.14,beam);
      }
      for(let j=0;j<5;j++){
        const x=j*13.56+(z<0?27:67),coach=d===1;
        box(x,8.3,z,12.52,2.71,1.91,coach?0x768991:0x9c5a35);
        box(x,8.56,z,12.41,.95,1.95,iron);
        for(let p=-5;p<=5;p++){
          box(x+p*1.04,8.56,z,.13,.99,2.04,steel);
          if(r()>.74)glow(x+p*1.04+.45,8.69,z,.64,.36,2.02,0xd7b686);
        }
        box(x,9.77,z,12.52,.28,2.22,steel);
      }
    }
  }
  if(d===2||d===6){
    // Striped awnings, service booths and strings of sodium work lamps.
    const market=d===6;
    for(const [index,o] of obstacles.entries()){
      if(!(o.kind===1||o.kind===8||(o.kind===0&&market&&index%3!==0)))continue;
      const x=(o.x+o.w*.5)*.05,z=(o.y+o.h*.5)*.05,w=o.w*.05+1.6,l=o.h*.05+1.57;
      const y=o.kind===1?4.55:4.95;
      const paint=market?[0x953d26,0x12796e,0xac6c2d][index%3]:0x3b6b64;
      for(const s of [-1,1]){
        for(const v of [-1,1])span(x+s*(w*.5-.98),y*.5,z+v*(l*.5-.98),.086,y,.097,steel);
        span(x+s*(w*.5-.08),y,z,.15,.17,l,steel);
        span(x,y-.14,z+s*l*.5,w,.49,.122,paint);
        span(x,y+.37,z+s*l*.496,w*.96,.81,.066,paint);
        for(let j=0;j<7;j++){
          const xx=x+w*((j+.5)/7-.5);
          if(j%2)span(xx,y-.14,z+s*l*.51,w*.143,.49,.11,0xc4bba1);
          if(j%2===0)lamp(xx,y-.45,z+s*l*.47,.102,.16,.108,0xffd28e);
        }
        if(!market){
          lamp(x,y+.19,z+s*(l*.5+.1),1.04,.278,.041,0xb7ffdd);
          lamp(x,y+.19,z+s*(l*.5+.1),.278,1.04,.041,0xb7ffdd);
        }
      }
      for(let j=0;j<12;j++){
        const xx=(j-5.5)/12;
        span(x+w*xx,y+.81-1.5*Math.abs(xx),z,w*.088,.124,l,j%3?paint:0xbab69d,0,xx>0?-.26:.26);
      }
      lamp(x,y-.23,z,w*.72,.09,.16,beam);
    }
    for(const z of [41.5,68.5]){
      cable(61.5,6.5,z,88.5,6.5,z,2);
      for(let i=1;i<20;i++)lamp(61.5+1.35*i,6.4-8*i*.05*(1-i*.05),z,.1,.225,.11,i%3?0xffc47c:0xff6442);
    }
  }

  if(d===3||drains){
    for(const z of [-2.81,114.7]){
      const s=z<0?1:-1;
      for(let i=0;i<6;i++){
        const x=12.5+25*i,h=7+r()*9,paint=drains?0x567375:0x885542;
        tube(x,h*.5,z,2.63,h,paint);
        for(const t of [1,.94,.75,.43,.12])tube(x,h*t,z,2.77,.31,steel);
        tube(x,h+1.38,z,.81,2.71,steel);
        tube(x,h+2.63,z,.92,.32,paint);
        for(let j=0;j<5;j++)box(x-2.43,h-.61-j*.86,z+s*1.4,.68,.093,.63,steel);
        glow(x,h+2.92,z,.25,.265,.25,0xff4b23);
        const dia=drains?2.72:.82;
        if(drains){
          pipe(x+7,3.74,z,dia,5.17,0x68777b);
          pipe(x+7,3.74,z+s*2.59,dia*.927,.38,steel);
          pipe(x+7,3.74,z+s*2.84,dia*.837,.28,0x070e13);
          for(let k=-3;k<=3;k++)box(x+7+k*.55,3.74,z+s*3.03,.105,4.39-Math.abs(k)*.47,.17,0x454f4b);
          box(x+7,6.64,z,6.11,.24,2.91,iron);
          glow(x+7,6.42,z+s*1.7,1.37,.145,.22,beam);
        }else{
          tube(x+7,10,z,.81,20,0x5b554f);
          for(let k=0;k<5;k++)tube(x+7,19-1.03*k,z,.83,.92,k%2?0x9b3827:0xc3b696);
          glow(x+7,20.19,z,.26,.32,.27,0xff5b32);
        }
        tube(x+12.5,drains?7.76:6,z+s*1.34,.39,25,0x606e6f,pi/2);
      }
    }
  }

  if(ocean||d===1){
    for(const [x,z,s] of [[39,-2,1],[110,-2,-1],[61,113,1],[127,113,-1]]){
      const steelPaint=d===7?0xc48232:0x975033,h=d===7?15:12;
      for(const v of [-1,1]){
        box(x+v*3.9,h*.5,z,.72,h+.3,1.35,steelPaint,0,v*.27);
        box(x+v*5.33,2.31,z,2.72,4.62,3.32,steel);
        box(x+v*1.12,h+3.31,z,.42,7.18,.52,steelPaint,0,v*.31);
      }
      box(x,h,z,11.82,1.12,2.42,steel);
      box(x+3.5*s,h+1.59,z,3.1,2.42,2.51,steelPaint);
      box(x+3.5*s,h+1.76,z,3.22,1.19,2.59,0x1b2f3b);
      box(x-5.5*s,h+1.44,z,3.2,2.57,3.6,0x495155);
      for(const offset of [-.49,.49])box(x+8.4*s,h+4.7+offset,z,24,.25,.98,steelPaint,0,s*.355);
      for(let j=0;j<20;j++){
        const dx=j*1.1-2;
        box(x+s*dx,h+1.62+dx*.37,z,1.39,.168,.44,steelPaint,0,s*(.361+(j%2?.69:-.69)));
      }
      cable(x,h+6.72,z,x+19.67*s,h+8.98,z,.29);
      cable(x,h+6.72,z,x-6.13*s,h+2.36,z,.32);
      for(const offset of [-.64,.64])cable(x+s*18+offset,h+7.9,z,x+s*18+offset,h-1.1,z,0,1);
      box(x+s*18,h-1.42,z,2.22,.59,1.18,steelPaint);
      glow(x,h+6.79,z,.27,.28,.25,0xff5038);
      glow(x+s*18,h-1.8,z,.65,.131,.33,beam);
    }
  }
  const wire=new T.BufferGeometry();wire.setAttribute('position',new T.Float32BufferAttribute(points,3));
  high.add(new T.LineSegments(wire,new T.LineBasicMaterial({color:0x1a2528,transparent:true,opacity:.82})));
  const animateAir=air(T,high,obstacles,d,beam,r,place,batch,width,depth,exhaust);
  return (st,low)=>{
    high.visible=!!st.immersive;
    stock(st);
    rim.visible=high.visible||st.px<700||st.px>st.worldW-700||st.py<580||st.py>st.worldH-370;
    if(high.visible)animateAir(st.timeS,low);
  };
}

// Soft rain halos and moving banks of haze use two camera-facing batches.
// All movement is in the vertex shader, without per-frame allocations.
function air(T,high,obstacles,d,beam,r,place,batch,width,depth,exhaust){
  const clock={value:0};
  function mist(glow){
    const cv=document.createElement('canvas');cv.width=cv.height=128;
    const c=cv.getContext('2d');
    const radial=(x,y,radius,a)=>{
      const g=c.createRadialGradient(x,y,0,x,y,radius);
      g.addColorStop(0,'rgba(255,255,255,'+a+')');
      g.addColorStop(.4,'rgba(255,255,255,'+a*.29+')');
      g.addColorStop(1,'rgba(255,255,255,0)');
      c.fillStyle=g;c.fillRect(x-radius,y-radius,radius*2,radius*2);
    };
    if(glow){
      radial(64,64,64,.41);radial(64,64,26,.72);radial(64,64,10,1);
    }else{
      for(let j=0;j<180;j++){
        const a=r()*Math.PI*2,u=r()**.71*51;
        radial(64+Math.cos(a)*u,64+Math.sin(a)*u,5+r()*(30-.46*u),.04+r()*.17);
      }
    }
    const tex=new T.CanvasTexture(cv);
    const m=new T.MeshBasicMaterial({map:tex,transparent:true,opacity:glow?.72:.31,depthWrite:false,
      blending:glow?T.AdditiveBlending:T.NormalBlending,fog:!glow,toneMapped:false});
    m.customProgramCacheKey=()=>glow?'dz-halo':'dz-steam';
    m.onBeforeCompile=s=>{
      s.uniforms.airTime=clock;
      s.vertexShader='uniform float airTime;\n'+s.vertexShader.replace('#include <project_vertex>',`
        vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        vec2 dims=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
        ${glow?`
          dims*=smoothstep(1.4,4.,-mvPosition.z)*(1.-smoothstep(37.,77.,-mvPosition.z));
        `:`
          float key=instanceMatrix[3].x*.137+instanceMatrix[3].z*.684;
          float age=fract(airTime*.084+key);
          mvPosition+=modelViewMatrix*vec4(age*5.,dims.y*.75*age,cos(key+age)*.36,0.);
          dims*=(.5+age)*smoothstep(.0,.21,age)*(1.-smoothstep(.77,1.,age))*smoothstep(2.,8.,-mvPosition.z);
        `}
        mvPosition.xy+=position.xy*dims;
        gl_Position=projectionMatrix*mvPosition;
      `);
    };
    return batch(new T.PlaneGeometry(),m,90,high);
  }
  const lights=mist(true),smoke=mist(false);
  for(const o of obstacles)if(o.kind===2){
    const x=(o.x+o.w/2)*.05+.5,z=(o.y+o.h/2)*.05;
    place(lights,x,5.61,z,3.22,2.55,1,beam);
    place(lights,x,5.61,z,4.42,.32,1,beam);
    place(lights,x,4.82,z,2.31,4,1,0x614632);
  }
  for(const z of [41.5,68.5])for(const x of [-9,-5,5,9]){
    const stop=x===-5||x===9;
    for(const s of [-1,1])place(lights,75+x,6.36,z+s*.372,2.72,1.84,1,stop?0xff5533:0x36e6bc);
  }
  for(let i=0;i<16;i++){
    const edge=i%2?-1:1,x=6+r()*135,z=55+edge*(36+r()*12);
    const tint=d===3?0xa68366:0xa7b9bf;
    place(smoke,x,.9,z,15+r()*14,3.5+r()*2,1,tint);
    if(i%2===0)for(let j=0;j<3;j++){
      place(smoke,x+r(),8+j*4,z,9+j*5,10+j*5,1,d===3?0x463d3b:0x465058);
    }
  }
  for(let i=0;i<6;i++)place(smoke,19+i*23,.45,i%2?49.4:60.5,10,2.7,1,0x94b2be);
  // Layer cool harbour mist or refinery dust between rooflines, outside play.
  const haze=d===3?0xbd9476:d===4||d===8?0x86b2ad:0x98afc2;
  for(const s of [-18,18]){
    for(let i=0;i<4;i++)place(smoke,width*(i+.5)/4,8+r()*5,s<0?s:depth+s,width*.47,16,1,haze);
    for(let i=0;i<3;i++)place(smoke,s<0?s:width+s,8+r()*5,depth*(i+.5)/3,depth*.58,16,1,haze);
  }
  const stride=Math.max(1,Math.ceil(exhaust.length/30));
  for(let i=0;i<exhaust.length;i+=stride){
    const [x,y,z]=exhaust[i];
    place(smoke,x,y,z,5.2,10,1,d===3?0x584e48:0x89949a);
  }
  return (time,low)=>{clock.value=time;smoke.visible=!low};
}
