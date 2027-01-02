// Seeded set dressing. Details stay on the road surface or inside existing cover.
export function street(T,city,d,obstacles,rand,sheltered){
  const node=new T.Object3D(),tint=new T.Color(),pi=Math.PI;
  const amber=0xffac48,ink=0x121b22,steel=0x677077;
  const accent=[0xffb847,0xff6732,0x53e5c4,0xff6028,0x77c6ff,0xfcca71,0xf2ac79,0xffb756,0x57f1b9][d];
  function batch(geo,mat,n){
    const mesh=new T.InstancedMesh(geo,mat,n);mesh.count=0;city.add(mesh);
    return mesh;
  }
  const solid=batch(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.69,metalness:.24}),3000);
  function place(mesh,x,y,z,w,h,l,color,yaw=0,roll=0){
    if(mesh.count>=mesh.instanceMatrix.count)return;
    node.position.set(x,y,z);node.scale.set(w,h,l);node.rotation.set(0,yaw,roll,'YXZ');
    node.updateMatrix();mesh.setMatrixAt(mesh.count,node.matrix);mesh.setColorAt(mesh.count++,tint.setHex(color));
  }
  function canvas(w,h,paint){
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    paint(cv.getContext('2d'),w,h);
    const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;return t;
  }
  function ground(map,n,opacity,glow=false){
    const mat=new T.MeshBasicMaterial({map,opacity,transparent:true,depthWrite:false,toneMapped:false,blending:glow?T.AdditiveBlending:T.NormalBlending});
    const mesh=batch(new T.PlaneGeometry().rotateX(-pi/2),mat,n);mesh.renderOrder=glow?3:1;
    return mesh;
  }
  const haze=canvas(128,128,c=>{
    const g=c.createRadialGradient(64,64,1,64,64,64);
    for(const [at,a] of [[0,1],[.36,.69],[.76,.13],[1,0]])g.addColorStop(at,'rgba(255,255,255,'+a+')');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const shadow=ground(haze,200,.50),pools=ground(haze,130,.38,true);
  const tire=ground(canvas(128,768,c=>{
    c.fillStyle='#fff';
    for(let y=0;y<768;y+=12){
      c.globalAlpha=(.4+rand()*.6)*Math.sin(pi*y/768);
      for(let j=0;j<6;j++)c.fillRect(j*22,y+(j%3)*1.5,18,rand()*4+8);
    }
    for(let i=0;i<1900;i++)c.clearRect(rand()*128,rand()*768,rand()*5,rand()*17);
  }),84,.52);
  const scorch=ground(canvas(256,256,c=>{
    c.translate(128,128);
    for(let i=0;i<900;i++){
      const a=rand()*pi*2,r=rand()**2*102;
      c.fillStyle='rgba(235,235,235,'+(.08+rand()*.38)+')';c.beginPath();
      c.arc(Math.cos(a)*r,Math.sin(a)*r,rand()**3*16+1,0,pi*2);c.fill();
    }
    for(let i=0;i<1500;i++)c.clearRect(rand()*256-128,rand()*256-128,rand()*4,rand()*3);
  }),94,.63);
  // Keep new wear independent of the random sequence used by vehicles and rain.
  let seed=0x795b1d+(d+1)*811;
  const wear=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const marks=roadSheet(T,city);
  const paint=marks.tile(0,0,512,256,.47,c=>{
    c.fillStyle='#fff';
    c.fillRect(20,69,316,30);c.fillRect(20,109,316,30);
    c.beginPath();c.moveTo(312,14);c.lineTo(486,104);c.lineTo(312,194);c.fill();
    c.fillRect(20,184,216,8);
    for(let j=0;j<11;j++)c.fillRect(20+j*20,200,12,16);
    for(let i=0;i<4400;i++)c.clearRect(rand()*512,rand()*256,rand()*9,rand()*6);
  });
  for(const z of [25,55,85]){
    for(const x of [12,44,70,97,132]){
      paint(x,.033,z+2.7,3.65,1.82,accent,pi);
      paint(x+8,.033,z-2.76,3.65,1.82,0xdce0cd);
    }
    for(let i=0;i<10;i++){
      const x=rand()*140+5,yaw=pi/2+(rand()-.5)*.65,len=6+rand()*13,offset=rand()*7-3.5;
      for(const s of [-1,1])place(tire,x+Math.cos(yaw)*s*.82,.028,z+offset-Math.sin(yaw)*s*.82,.28,1,len,0x101721,yaw);
    }
    for(let x=4;x<149;x+=12)for(const sign of [-1,1]){
      const edge=z+sign*5.55;
      place(solid,x,.022,edge,1.52,.036,.57,ink);
      for(let j=-6;j<=6;j++)place(solid,x+j*.113,.05,edge,.051,.04,.52,steel);
      for(let j=0;j<7;j++){
        const offset=rand()*2.5-1.25;
        place(solid,x+offset,.054,edge+rand()*.94-.47,.08,.02,.16,[0x745029,0x997248,0x544734][j%3],rand()*pi);
      }
    }
  }
  // Broken light streaks across the wet road, aligned to the lamps and rescue vehicles.
  const glint=ground(canvas(192,512,c=>{
    for(let i=0;i<1800;i++){
      const y=rand()*512,x=96+(rand()+rand()-1)*90;
      c.globalAlpha=(1-Math.abs(96-x)/90)*Math.sin(pi*y/512)*.52;
      c.fillStyle='#fff';c.fillRect(x,y,3+rand()*18,rand()*3);
    }
  }),64,.55,true);
  const police=[],fixtures=[];
  const bulbs=batch(new T.BoxGeometry(),new T.MeshBasicMaterial({toneMapped:false}),Math.max(1,obstacles.length));
  const warm=[0xffb558,0xff8346,0x86ffef,0xff7733,0x8dd8ff,0xffc069,0xff9251,0xf594bd,0x72ffc9][d];

  for(const [index,o] of obstacles.entries()){
    const x=(o.x+o.w/2)*.05,z=(o.y+o.h/2)*.05,w=o.w*.05,l=o.h*.05,k=o.kind;
    place(shadow,x,.029,z,w*1.8+1.7,1,l*1.8+1.4,0x02060c);
    place(shadow,x+.45,.031,z+.56,w*1.41+1,1,l*1.7+1,0x020712);
    place(scorch,x-w*.46,.034,z+l*.41,3.5,1,3.9,0x171819,rand()*pi);
    if(k===2){
      fixtures.push({pool:pools.count,glint:glint.count});
      place(bulbs,x+.5,5.68,z,.65,.12,.28,warm);
      place(pools,x+.91,.069,z,10,1,9,warm);
      place(pools,x+.7,.071,z+1,.8,1,6,0xffcb76);
      place(glint,x+.83,.074,z+2.1,2.4,1,7,warm);
      for(let j=0;j<4;j++)place(solid,x,.32+j*.21,z,.39,.17,.39,j%2?ink:accent);
      place(solid,x,.12,z,.65,.24,.63,steel);
    }else if(k>=3&&k<=5){
      const yaw=(index%2?-.1:.09)*(k===5?.5:1);
      const local=(dx,h,dz,width,height,depth,color)=>{
        place(solid,x+dx*Math.cos(yaw)+dz*Math.sin(yaw),h,z+dz*Math.cos(yaw)-dx*Math.sin(yaw),width,height,depth,color,yaw);
      };
      for(const sign of [-1,1]){
        local(0,.55,sign*l*.5,w*.97,.1,.094,steel);
        if(k===5){
          for(let i=-4;i<=4;i++)local(i*w*.094,1.86,sign*l*.509,.103,.87,.09,ink);
          local(0,2.49,sign*l*.5,w*.94,.082,.059,0xffdd92);
          for(let i=0;i<9;i++)local(2+i*.19,2.66,sign*.66,.091,.081,1.23,steel);
        }else{
          local(-.21,1.69,sign*l*.36,w*.46,.06,.082,ink);
          local(w*.16,1.17,sign*l*.493,.29,.14,.24,steel);
          local(-w*.39,1.06,sign*l*.34,.97,.047,.06,ink);
          for(let j=0;j<4;j++)local(w*.5+.04,.62+j*.068,sign*l*.12,.05,.034,l*.24,ink);
          place(pools,x+w*.66,.06,z+sign*l*.33,3.36,1,1.16,0xffcd86,yaw);
          if(k===4)police.push({id:pools.count,sign});
          if(k===4){
            place(pools,x,.064,z+sign*l*.61,8.3,1,5.9,sign>0?0x358dff:0xfc3248);
            place(glint,x+sign*.85,.071,z+sign*3.4,1.97,1,6.4,sign>0?0x428fff:0xe33831);
          }
          place(glint,x+w*.51,.074,z+sign*l*.33,1.21,1,3.8,0xffc574,-1.37);
        }
      }
    }else if(k===0||k===1){
      const top=k===0?1.53:4.22;
      for(const sign of [-1,1]){
        place(solid,x+w*.34*sign,top,z,.164,.071,l*.98,steel);
        place(solid,x+w*.34*sign,top/2,z+l*.49,.16,top,.11,ink);
      }
      place(solid,x,top+.045,z,w*.47,.054,l*.44,ink);
      for(let j=-2;j<=2;j++)place(solid,x+j*w*.076,top+.083,z,.11,.038,l*.38,accent,-.34);
    }
    // Utility cabinets and spill kits share the road's instance buffer.
    if(k===1||k===2){
      const face=z+(k===2?.29:l*.48),dx=x+(k===1?w*.21:0);
      place(solid,dx,1.42,face,.47,.74,.21,0x39494a);
      place(solid,dx,1.42,face+.118,.39,.65,.04,steel);
      for(let j=0;j<4;j++)place(solid,dx,1.22+j*.048,face+.144,.26,.018,.026,ink);
      place(solid,dx,1.61,face+.144,.18,.09,.018,accent);
      for(const sign of [-1,1])place(solid,dx+sign*.12,.62,face,.044,1,.044,ink);
    }
    if(k===0||k===6||k===8){
      const side=index%2?-1:1,px=x+side*(w*.5+.174),pz=z-l*.26;
      const paint=d===2?0x87aba3:index%3?0xa04327:0x788144;
      place(solid,px,.26,pz,.32,.5,.42,paint);
      for(const sign of [-1,1]){
        place(solid,px,.23,pz+.135*sign,.336,.48,.037,ink);
        place(solid,px,.556,pz+.09*sign,.055,.104,.046,steel);
      }
      place(solid,px,.618,pz,.064,.054,.214,ink);
      place(solid,px,.533,pz+.152,.09,.057,.087,amber);
      place(solid,px+side*.164,.282,pz,.018,.125,.141,0xe0ce9c);
      place(solid,px,.038,pz,.48,.021,.54,ink);
    }
    if(k===3||k===4||k===5){
      const px=x-w*.39,pz=z+l*.53;
      place(solid,px,.084,pz,.84,.061,.46,ink,.162);
      for(let j=0;j<3;j++){
        place(solid,px+j*.15-.15,.157,pz,.131,.094,.37,j===1?0x974639:steel,.16);
        place(solid,px+j*.15-.15,.209,pz,.063,.019,.21,0xdbc697,.16);
      }
    }
    // Small clusters follow cover, leaving navigation and collision unchanged.
    for(let i=0;i<9;i++){
      const a=rand()*pi*2,px=x+Math.cos(a)*(w*.5+.92),pz=z+Math.sin(a)*(l*.5+.91);
      place(solid,px,.046,pz,rand()*.21+.09,.025,rand()*.35+.13,i%4===0?0xb0aa8f:0x4c4842,rand()*pi);
    }
  }
  // Evacuation lanes are flanked by paired hazard chevrons and utility covers.
  const stripe=marks.tile(512,0,512,128,.59,c=>{
    c.fillStyle='#fff';
    for(let i=0;i<12;i++){
      const x=i*44;
      c.beginPath();c.moveTo(x,10);c.lineTo(x+21,10);c.lineTo(x-14,118);c.lineTo(x-35,118);c.fill();
    }
    for(let i=0;i<2700;i++)c.clearRect(rand()*512,rand()*128,rand()*8,rand()*5);
  });
  for(const x of [25,75,125])for(const z of [25,55,85]){
    for(const sign of [-1,1]){
      stripe(x+sign*3.08,.047,z-4.51,4.5,.56,accent);
      stripe(x+sign*3.08,.047,z+4.51,4.5,.56,accent,pi);
    }
    place(tire,x-1.14,.037,z, .36,1,15,0x0c1217,.38);
    place(tire,x+.78,.037,z, .36,1,15,0x0c1217,.38);
    place(scorch,x+3,.034,z+1.9,2.1,1,1.23,0x491417,rand()*pi);
    place(scorch,x+2.3,.034,z+2.37,.94,1,.51,0x491417,rand()*pi);
    place(pools,x+4.57,.064,z+6.7,9.6,1,8.31,0xff9035);
    place(glint,x+4.64,.071,z+5.44,1.71,1,5.08,0xffb544,-.19);
  }
  const chip=(c,w,h,n)=>{
    for(let i=0;i<n;i++)c.clearRect(wear()*w,wear()*h,1+wear()**3*21,1+wear()*4);
  };
  const evac=marks.tile(512,128,512,128,.57,c=>{
    c.fillStyle=c.strokeStyle='#fff';c.lineWidth=5;
    c.font='900 104px Arial,sans-serif';c.fillText('EVAC',12,101,298);
    c.strokeRect(339,17,156,92);
    c.font='bold 80px monospace';c.fillText(String(d+1).padStart(2,'0'),368,92);
    for(let x=48;x<500;x+=74)c.clearRect(x,8,4,112);
    c.clearRect(0,64,512,4);
    chip(c,512,128,1450);
  });
  // The outer edge of the strip faces the pavement. Recessed joints, road
  // tar and worn amber blocks are all flat, including the reflective studs.
  const curb=marks.tile(0,256,1024,128,.83,c=>{
    const dirt=c.createLinearGradient(0,10,0,124);
    dirt.addColorStop(0,'rgba(13,19,22,0)');dirt.addColorStop(1,'rgba(13,19,22,.82)');
    c.fillStyle=dirt;c.fillRect(0,10,1024,114);
    for(let i=0;i<8;i++){
      const x=i*128;
      c.fillStyle=i%2?'#697171':'#787c77';c.fillRect(x+2,93,124,28);
      c.fillStyle='#a7a99d';c.fillRect(x+2,93,124,3);
      c.fillStyle='#232d31';c.fillRect(x,91,3,32);
      if(i%4<2){
        c.fillStyle=i%2?'#b8803d':'#dfac55';c.fillRect(x+2,94,124,18);
      }
      c.fillStyle='#b9b7a0';c.fillRect(x+10,49,71,7);
      if(i%4===0){
        c.fillStyle='#151e22';c.fillRect(x+10,65,23,15);
        c.fillStyle='#ffa633';c.fillRect(x+13,68,17,8);
        c.fillStyle='#ffedb0';c.fillRect(x+13,68,17,2);
      }
    }
    chip(c,1024,128,1950);
  });
  const cracks=marks.tile(0,384,512,128,.66,c=>{
    c.lineJoin='round';c.beginPath();
    let y=64;
    for(let x=8;x<503;x+=9+wear()*14){
      y=Math.min(93,Math.max(35,y+wear()*30-15));
      c.lineTo(x,y);
      if(wear()<.24){
        const side=wear()>.5?1:-1;
        c.lineTo(x-13,y+side*9);c.lineTo(x-9,y+side*21);
        c.lineTo(x-28,y+side*30);c.moveTo(x,y);
      }
    }
    c.strokeStyle='#8b8b7c';c.lineWidth=5;c.stroke();
    c.translate(0,-1);c.strokeStyle='#0c151a';c.lineWidth=4;c.stroke();
    chip(c,512,128,460);
  });
  const notices=marks.tile(512,384,256,128,.81,c=>{
    for(const [x,y,a] of [[51,65,-.3],[110,58,.23],[205,69,-.58]]){
      c.save();c.translate(x,y);c.rotate(a);
      c.fillStyle='#111a20';c.fillRect(-28,-36,62,82);
      c.fillStyle='#c7bea1';c.fillRect(-31,-40,62,82);
      c.fillStyle='#8a3925';c.fillRect(-26,-35,52,11);
      c.fillStyle='#474744';
      for(let i=0;i<6;i++)c.fillRect(-24,-17+i*5,28+wear()*20,2);
      c.fillRect(-24,21,24,10);c.restore();
    }
    chip(c,256,128,205);
  });
  const flare=marks.tile(768,384,256,128,.98,c=>{
    c.fillStyle='#10191b';c.fillRect(37,53,173,34);
    c.fillStyle='#a73d25';c.fillRect(42,50,141,27);
    c.fillStyle='#eece8d';c.fillRect(70,50,17,27);
    c.fillStyle='#ff7525';c.fillRect(171,50,35,27);
    c.fillStyle='#fff3b4';c.fillRect(193,53,23,21);
    for(let i=0;i<30;i++)c.fillRect(194+wear()*54,32+wear()*64,wear()*6,2);
  });
  const wet=ground(canvas(512,256,c=>{
    // Irregular water line with a thin sky reflection and interrupted ripples.
    c.beginPath();
    for(let i=0;i<96;i++){
      const a=i*pi/48,r=.82+.07*Math.sin(5*a)+.06*Math.cos(9*a)+wear()*.05;
      c.lineTo(256+248*r*Math.cos(a),128+116*r*Math.sin(a));
    }
    c.closePath();c.strokeStyle='rgba(156,189,201,.36)';c.lineWidth=2;c.stroke();c.clip();
    const sky=c.createLinearGradient(0,33,12,232);
    sky.addColorStop(0,'#0a161f');sky.addColorStop(.48,'rgba(62,88,105,.84)');
    sky.addColorStop(.72,'rgba(117,149,164,.62)');sky.addColorStop(1,'#101a21');
    c.fillStyle=sky;c.fillRect(0,0,512,256);
    for(let i=0;i<310;i++){
      c.fillStyle=i%3?'rgba(204,225,227,.28)':'rgba(8,25,34,.45)';
      c.fillRect(wear()*512,wear()*256,3+wear()**3*71,1+wear()*2);
    }
    chip(c,512,256,490);
  }),48,.3);
  const clear=(x,z,rx,rz)=>!obstacles.some(o=>
    x+rx>o.x*.05&&x-rx<(o.x+o.w)*.05&&z+rz>o.y*.05&&z-rz<(o.y+o.h)*.05);
  for(const z of [25,55,85])for(const s of [-1,1]){
    const yaw=s>0?0:pi;
    // Break the gutter at each cross street; leave the central sightline clear.
    for(const [start,n] of [[0,2],[31,4],[81,4],[131,2]]){
      for(let i=0;i<n;i++){
        const x=start+(i+.5)*9.5;
        curb(x,.036,z+s*5.33,9.5,1.24,0xffffff,yaw);
        if(wear()<.61)cracks(x+wear()*4-2,.039,z+s*(3.4+wear()),2+wear()*3,.9,0xffffff,wear()*1.6-.8);
        if(i%2===0)place(wet,x+wear()*3,.043,z+s*(4+wear()*.85),2+wear()*3.8,1,.7+wear()*1.5,0xffffff,yaw+wear()*.4-.2);
      }
    }
    for(const x of s>0?[16,48,101,136]:[136,101,48,16]){
      if(!clear(x,z-s*2.73,2.4,.93))continue;
      evac(x,.042,z-s*2.73,4.1,1.13,0xe6d6a8,yaw);
      break;
    }
    for(const junction of [25,75,125]){
      const x=junction+s*6.6,edge=z+s*5.15;
      if(!clear(x,edge,1.4,.82))continue;
      notices(x-s*.83,.049,edge,.96,.48,0xffffff,wear()*pi);
      if(s<0)continue;
      flare(x,.051,edge,.62,.31,0xffffff,-.35);
      place(pools,x+.18,.066,edge+.06,2.2,1,1.77,0xff8429);
      place(glint,x+.18,.072,edge-.58,.64,1,2.21,amber,.07);
    }
  }
  marks.finish();
  // Light splashes and ripples around the player use one draw call.
  const waves=batch(new T.RingGeometry(.91,1,16).rotateX(-pi/2),
    new T.MeshBasicMaterial({transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending}),48);
  waves.frustumCulled=false;
  const rain=Array.from({length:48},()=>[rand()*22,rand()*20,rand()]);
  let flash;
  return (st,low)=>{
    const time=st.timeS;
    wet.visible=!low||st.rain>.32;
    wet.material.opacity=.15+.53*st.rain;
    pools.material.opacity=.52-.22*st.daylight;
    glint.material.opacity=.16+.46*st.rain;
    glint.visible=!low||st.rain>.38;
    shadow.material.opacity=low?.63:.46;
    for(let i=0;i<fixtures.length;i++){
      const f=fixtures[i],on=!st.outages.has(i);
      if(f.on===on)continue;
      f.on=on;
      bulbs.setColorAt(i,tint.setHex(on?warm:0x353d40));
      pools.setColorAt(f.pool,tint.setHex(on?warm:0));
      pools.setColorAt(f.pool+1,tint.setHex(on?0xffcb76:0));
      glint.setColorAt(f.glint,tint.setHex(on?warm:0));
      bulbs.instanceColor.needsUpdate=pools.instanceColor.needsUpdate=glint.instanceColor.needsUpdate=true;
    }
    const phase=st.reduced?0:Math.floor(time*7)%2;
    if(police.length&&phase!==flash){
      flash=phase;
      for(const p of police){
        const on=(phase===0)===(p.sign<0);
        pools.setColorAt(p.id,tint.setHex(p.sign<0?0xff2343:0x1f78ff).multiplyScalar(on?.95:.08));
      }
      pools.instanceColor.needsUpdate=true;
    }
    waves.count=0;
    waves.visible=st.rain>.1&&!st.reduced&&!!st.phase;
    if(!waves.visible)return;
    waves.material.opacity=.25*st.rain;
    const cx=st.px*.05,cz=st.py*.05;
    for(let i=0;i<(low?22:48);i++){
      const [x,z,t]=rain[i],f=(time*1.38+t)%1,r=.033+.22*f;
      const px=x+22*Math.round((cx-x)/22),pz=z+20*Math.round((cz-z)/20);
      if(sheltered(px,pz))continue;
      place(waves,px,.058,pz,r,1,r,0xbadffd);
      waves.instanceColor.setXYZ(waves.count-1,.48*(1-f),.73*(1-f),1-f);
    }
    if(waves.count)waves.instanceMatrix.needsUpdate=waves.instanceColor.needsUpdate=true;
  };
}

// One static, indexed mesh for all printed details. Each quad samples its own
// region of the sheet, so extra designs don't require new materials or draws.
function roadSheet(T,city){
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=512;
  const c=sheet.getContext('2d'),tint=new T.Color(),pos=[],uv=[],colors=[],indices=[];
  function tile(left,top,w,h,opacity,draw){
    c.save();c.translate(left,top);c.beginPath();c.rect(0,0,w,h);c.clip();
    draw(c);c.restore();
    return (x,y,z,width,length,color,yaw=0)=>{
      const base=pos.length/3,cos=Math.cos(yaw),sin=Math.sin(yaw);
      tint.setHex(color);
      for(const [u,v] of [[0,0],[0,1],[1,1],[1,0]]){
        const dx=(u-.5)*width,dz=(v-.5)*length;
        pos.push(x+cos*dx+sin*dz,y,z+cos*dz-sin*dx);
        uv.push((left+1+u*(w-2))/1024,1-(top+1+v*(h-2))/512);
        colors.push(tint.r,tint.g,tint.b,opacity);
      }
      indices.push(base,base+1,base+2,base,base+2,base+3);
    };
  }
  function finish(){
    const geo=new T.BufferGeometry(),map=new T.CanvasTexture(sheet);
    map.colorSpace=T.SRGBColorSpace;
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));
    geo.setIndex(indices);
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,toneMapped:false}));
    mesh.renderOrder=1;city.add(mesh);
  }
  return {tile,finish};
}
