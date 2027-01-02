import {blockCode} from './stream.js';
import {ceiling} from './roadside.js';

// Bake the surface, worn markings and pools of light once per room. One plane
// replaces the 176 individual tile boxes; local +z runs down the canvas.
function floorFinish(T,parent,id){
  const cv=document.createElement('canvas');cv.width=640;cv.height=440;
  const g=cv.getContext('2d');
  g.scale(40,40);g.translate(8,5.5);
  function rect(x,z,w,d,c){g.fillStyle=c;g.fillRect(x,z,w,d)}
  function pool(x,z,r,c){
    const gradient=g.createRadialGradient(x,z,0,x,z,r);
    gradient.addColorStop(0,c);gradient.addColorStop(1,'rgba(0,0,0,0)');
    rect(x-r,z-r,2*r,2*r,gradient);
  }
  rect(-8,-5.5,16,11,['#647876','#443632','#28383a'][id]);
  if(id===1){
    const wood=['#956f53','#8b674e','#95775d','#80624d','#98765d'];
    for(let j=0;j<22;j++)for(let i=-1;i<6;i++){
      const x=-8+i*3+(j%3),z=-5.5+j*.5;
      rect(x,z,2.975,.475,wood[(i*3+j*7+i*j+35)%wood.length]);
      rect(x+.06,z+.05,2.85,.025,'#edbd8b44');
      rect(x+.18,z+.32,1.54,.025,'#321e111e');
    }
    // A woven hall runner leaves both stair approaches clear.
    rect(-4,-2.65,8,3.5,'#583c34');rect(-3.9,-2.55,7.8,3.3,'#d3a06d');
    rect(-3.82,-2.47,7.64,3.14,'#843f31');rect(-3.48,-2.15,6.96,2.5,'#34494a');
    for(let i=-2;i<=2;i++){
      g.save();g.translate(i*1.36,-.9);g.rotate(Math.PI/4);
      rect(-.43,-.43,.86,.86,'#d1a370');rect(-.34,-.34,.68,.68,'#904c37');
      rect(-.14,-.14,.28,.28,'#e5c391');g.restore();
    }
    for(const s of [-1,1])for(let j=0;j<31;j++)rect(s*4-.1,-2.43+j*.1,.2,.05,'#c6a782');
  }else if(id===0){
    const tile=['#9aafaa','#a3b7af','#aebfb2','#9baea6'];
    for(let i=0;i<16;i++)for(let j=0;j<11;j++)
      rect(i-8,j-5.5,.975,.975,tile[(i*3+j*7+i*j)%4]);
    for(const s of [-1,1]){
      rect(s*4.9-2.48,1.56,4.96,.11,'#407876');
      rect(s*3.31,1.56,.11,3.4,'#407876');
      rect(s*4.95-2.64,-1.5,5.28,.13,'#f5f2db');
      rect(s*4.95-2.64,-1.33,5.28,.07,'#a34b41');
    }
    g.beginPath();g.arc(0,-1.4,1.39,0,2*Math.PI);g.fillStyle='#e1e5cd';g.fill();
    rect(-.32,-2.37,.64,1.94,'#b94639');rect(-.97,-1.72,1.94,.64,'#b94639');
  }else{
    const tile=['#4c6060','#4a5c59','#435655','#52625f'];
    for(let i=0;i<8;i++)for(let j=0;j<6;j++){
      const x=i*2-8,z=j*2-5.5;
      rect(x,z,1.96,1.96,tile[(i*3+j*5+i*j)%4]);
      for(const a of [.1,1.79])for(const b of [.1,1.79])rect(x+a,z+b,.065,.065,'#263334');
    }
    rect(-2.2,-2.8,4.4,2.65,'#284646');rect(-2.2,-2.8,.19,2.65,'#63c6a7');
    g.font='bold 2.25px sans-serif';g.fillStyle='#aaceb5';g.textAlign='center';
    g.fillText('03',0,-.67);
    for(const s of [-1,1])for(let i=0;i<12;i++)
      rect(s*4.62-1.42+i*.24,-4.26,.125,.54,'#223234');
  }
  for(let i=0;i<460;i++){
    const x=(i*157%631)/40-8,z=(i*97%433)/40-5.5;
    rect(x,z,.025*(1+i%8),.025,i%3?'#10191824':'#fff3cd1f');
  }
  for(const s of [-1,1]){
    for(const a of [-1,1])pool(s*3.34,a*2.37,2.95,['#c6ffff64','#ffce815e','#7effdb42'][id]);
    pool(s*5.25,3.65,2.53,'#071214bf');
    rect(s*7.44-.46,-1.94,.92,3.88,'#283536');
    for(let j=0;j<12;j++)rect(s*7.44-.35,-1.78+j*.31,.7,.095,'#71817b');
  }
  pool(0,4.4,3.44,'#061014bc');
  for(const s of [-1,1]){
    const shade=g.createLinearGradient(0,4.94*s,0,3.76*s);
    shade.addColorStop(0,'#071316ab');shade.addColorStop(1,'#07131600');
    rect(-8,s*4.94,16,-1.18*s,shade);
  }
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const floor=new T.Mesh(new T.PlaneGeometry(15.96,10.98),new T.MeshStandardMaterial({map,roughness:.87}));
  floor.rotation.x=-Math.PI/2;floor.position.y=.0825;floor.receiveShadow=true;parent.add(floor);
}

// Dimensions come from the City collision table. Split at waist height so a
// tactical camera can follow the action without looking through a ceiling.
export function interiors(T,city,layout){
  const box=new T.BoxGeometry(),matrix=new T.Matrix4(),color=new T.Color(),size=new T.Vector3();
  const paint=new T.MeshStandardMaterial({roughness:.79,metalness:.09});
  const lit=new T.MeshBasicMaterial({toneMapped:false});
  const dark=0x202c31,steel=0x516568,white=0xd2d3bd,amber=0xe0a24e;
  const updates=[];
  function batch(group,n,material=paint){
    const mesh=new T.InstancedMesh(box,material,n);
    mesh.count=0;mesh.receiveShadow=true;group.add(mesh);
    return (x,y,z,w,h,d,c,roll=0,yaw=0)=>{
      if(mesh.count>=n)throw Error('Interior instance budget exceeded');
      if(roll)matrix.makeRotationZ(roll).scale(size.set(w,h,d));
      else if(yaw)matrix.makeRotationY(yaw).scale(size.set(w,h,d));
      else matrix.makeScale(w,h,d);
      matrix.setPosition(x,y,z);
      mesh.setMatrixAt(mesh.count,matrix);mesh.setColorAt(mesh.count++,color.setHex(c));
    };
  }
  function group(parent,y=0){
    const g=new T.Group();g.position.y=y;parent.add(g);return g;
  }
  function sign(parent,text,x,y,z,tint,angle=0,width=5.6){
    const cv=document.createElement('canvas');cv.width=512;cv.height=80;
    const ctx=cv.getContext('2d');
    ctx.fillStyle='#122026';ctx.fillRect(0,0,512,80);
    ctx.fillStyle=tint;ctx.fillRect(0,72,512,8);ctx.fillRect(0,0,10,80);
    ctx.font='bold 51px sans-serif';ctx.fillStyle='#fff4ce';ctx.textAlign='center';
    ctx.fillText(text,256,55,462);
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const panel=new T.Mesh(new T.PlaneGeometry(width,width/6.4),new T.MeshBasicMaterial({map,toneMapped:false}));
    panel.position.set(x,y,z);panel.rotation.y=angle;parent.add(panel);
  }
  for(const room of layout.rooms){
    const {id,x,y,parts}=room;
    const tint=[0xbe463c,0xd19548,0x268f80][id],ink='#'+tint.toString(16);
    const base=group(city);base.name='room-'+room.name;base.position.set(x/20,0,y/20);
    const high=group(base),low=batch(base,220),upper=batch(high,360),light=batch(high,96,lit);
    const lamp=[0xc6fff3,0xffd28c,0x81f5d3][id];
    const shutter=group(base),door=batch(shutter,40);
    door(-7.7,2,0,.6,4,4,dark);
    for(let i=0;i<21;i++)door(-7.7,.11+i*.18,0,.65,.16,3.95,i===5||i===6?tint:steel);
    for(const side of [-1,1]){
      door(-7.7+side*.34,1.38,0,.08,.19,1.4,amber);
      for(const a of [-1,1]){
        door(-7.7+side*.34,1.93,a*1.73,.06,3.75,.09,dark);
        door(-7.7+side*.35,1.38,a*.72,.09,.35,.12,dark);
      }
    }
    low(0,.035,0,15.96,.07,10.98,dark);
    floorFinish(T,base,id);
    // Recessed fittings either side of the vault window. Keep the sill and
    // the four-metre opening completely free of dressing.
    function wallBay(s){
      const u=s*4.76,frame=id===1?0x513b32:dark;
      upper(u,2.38,-4.84,4.35,2.06,.12,frame);
      upper(u,2.38,-4.76,4.1,1.83,.06,id===1?0x795840:0x304347);
      upper(u,3.49,-4.75,4.44,.1,.28,frame);
      light(u,3.42,-4.65,3.8,.055,.09,lamp);
      if(id===0){
        // Glass-fronted pharmacy cabinets with uneven stocks of vials.
        for(let row=0;row<3;row++){
          const y=1.48+row*.58;
          upper(u,y,-4.65,4.07,.065,.2,white);
          for(let j=0;j<12;j++){
            const k=(j*7+row*4+s+1)%13;
            if(k<4)continue;
            const x=u-1.82+j*.33,h=.25+.045*(k%5);
            upper(x,y+.04+h/2,-4.64,.235,h,.15,k%3?white:0x956134);
            upper(x,y+.04+h,-4.64,.16,.07,.13,k%2?tint:steel);
            upper(x,y+.04+h*.45,-4.56,.22,.075,.02,k%2?0x338786:0xe8bc74);
          }
        }
        upper(u,2.38,-4.53,.085,1.86,.07,steel);
      }else if(id===1&&s<0){
        // A framed sunset over the old skyline above the hall bookshelf.
        upper(u,2.69,-4.7,3.94,1.06,.035,0xb96947);
        upper(u,2.55,-4.67,3.94,.5,.035,0xe49a58);
        upper(u+.87,2.76,-4.64,.48,.48,.04,0xffdb87);
        for(let i=0;i<15;i++){
          const h=.19+(i*7%5)*.09;
          upper(u-1.82+i*.26,2.16+h/2,-4.6,.26,h,.045,i%3?0x344851:0x4d5960);
        }
        upper(u,1.46,-4.67,4.22,.08,.3,frame);
        for(let i=0;i<21;i++){
          if(i===6||i===7||i===15)continue;
          const h=.34+(i*3%5)*.055;
          upper(u-1.86+i*.185,1.5+h/2,-4.63,.17,h,.19,[0x923d32,0x346568,0xc2915c,0x757751][i%4]);
        }
      }else if(id===1){
        upper(u,3.03,-4.68,4.06,.16,.12,0xac8054);
        for(let i=-2;i<=2;i++){
          const x=u+i*.77;
          upper(x,2.92,-4.6,.08,.25,.1,amber);
          if(i===-1||i===2)continue;
          const coat=i<0?0x42615b:i?0x874337:0xb28c5b;
          upper(x,2.22,-4.6,.47,1.17,.12,coat);
          upper(x,2.33,-4.51,.04,.97,.035,frame);
          for(const a of [-1,1])upper(x+a*.283,2.35,-4.61,.13,.8,.14,coat,a*.12);
          upper(x,2.78,-4.56,.36,.18,.16,0x382f2b);
        }
      }else if(s<0){
        // Dispatch board: street grid with a pinned evacuation route.
        upper(u,2.38,-4.7,3.82,1.65,.05,0xb6b392);
        for(let j=-4;j<=4;j++)upper(u+j*.4,2.38,-4.66,.06,1.63,.025,0x818b76);
        for(let j=-2;j<=2;j++)upper(u,2.38+j*.31,-4.65,3.8,.055,.025,0x818b76);
        const route=[[-1.6,-.31],[-.8,-.31],[-.4,.31],[.4,.31],[1.2,-.31],[1.6,0]];
        route.forEach(([x,y],i)=>{
          upper(u+x,2.38+y,-4.58,.13,.13,.1,i?0x943c2b:0x126451);
          if(!i)return;
          const [a,b]=route[i-1];
          upper(u+(x+a)/2,2.38+(y+b)/2,-4.61,Math.hypot(x-a,y-b),.048,.03,0xb43529,Math.atan2(y-b,x-a));
        });
      }else{
        for(let j=-1;j<=1;j++){
          const x=u+j*1.33;
          upper(x,2.38,-4.66,1.21,1.64,.17,steel);
          upper(x,2.7,-4.55,.94,.56,.06,dark);
          for(let k=0;k<5;k++){
            upper(x,1.73+k*.08,-4.56,.94,.035,.04,dark);
            const h=.11+(k*5+j+7)%4*.08;
            light(x-.32+k*.16,2.51+h/2,-4.51,.095,h,.03,j===1?0xffb05e:lamp);
          }
        }
      }
    }
    for(const o of parts){
      const u=(o.x+o.w/2-x)/20,v=(o.y+o.h/2-y)/20,w=o.w/20,d=o.h/20;
      if(o.kind===18)continue;
      if(o.kind===19){
        // The two clinic bays contain exam tables. The middle bay is loot.
        if(u===0){
          low(0,.53,v,w,1.04,d,id===1?0x604438:steel);
          low(0,1.01,v,w+.06,.08,d+.04,id===1?0xb58b5f:white);
          for(const s of [-1,1]){
            low(s*1.12,.56,v-.81,2.15,.8,.055,dark);
            low(s*.47,.7,v-.86,.47,.06,.06,white);
            low(s*1.12,.38,v-.85,2.04,.027,.035,steel);
            low(s*1.38,.69,v-.85,.97,.08,.04,tint);
          }
        }else{
          low(u,.5,v,w-.35,.81,d-.3,steel);
          low(u,.92,v,w,.26,d,0xd1ded8);
          low(u,1.07,v+.9,1.64,.18,.66,white);
          low(u,1.06,v-.56,w,.08,1.6,0x478a89);
          for(const a of [-1,1]){
            low(u+a*1.38,1.04,v,.08,.09,2.57,steel);
            for(const b of [-1,1])low(u+a*1.38,.88,v+b*1.23,.08,.4,.08,dark);
          }
          low(u,1.11,v-.11,w-.28,.03,.13,0x91bfad);
          upper(u,2.07,4.81,2.25,1.24,.16,dark);
          upper(u,2.11,4.71,2.06,.92,.06,0x123437);
          const wave=[[-.9,0],[-.57,0],[-.42,.09],[-.28,0],[-.13,0],[0,-.15],[.12,.39],[.26,-.27],[.37,0],[.56,0],[.66,.1],[.77,0],[.91,0]];
          for(let i=1;i<wave.length;i++){
            const [a,b]=wave[i-1],[c,d]=wave[i];
            light(u+(a+c)/2,2.11+(b+d)/2,4.65,Math.hypot(c-a,d-b)+.018,.045,.035,0x6adbc5,Math.atan2(d-b,c-a));
          }
          light(u+.84,1.54,4.71,.25,.055,.05,amber);
        }
        continue;
      }
      if(o.kind===20)continue;
      low(u,.5,v,w,1,d,steel);
      low(u,.84,v,w+.025,.22,d+.025,tint);
      if(o.kind===17){
        low(u,1,v,w+.04,.07,d+.16,white);
        upper(u,3.86,v,w,.28,d,dark);
      }else{
        upper(u,2.5,v,w,3,d,id===0?0xacb9ae:id===1?0x958978:0x687b76);
        upper(u,1.13,v,w+.035,.23,d+.035,tint);
        upper(u,3.66,v,w+.04,.2,d+.04,dark);
      }
    }
    updates.push(ceiling(T,base,room.name+'-roof',dark,0,4.15,0,16,.3,11));
    for(const s of [-1,1]){
      wallBay(s);
      upper(s*7.7,3.83,0,.6,.34,4,dark);
      light(s*7.7,3.63,0,.32,.065,3.54,s<0?0xffbd68:lamp);
      for(const a of [-1,1]){
        upper(s*7.7,2.19,a*2.15,.72,3.38,.26,dark);
        low(s*7.7,.74,a*2.15,.73,.83,.24,amber);
        light(s*7.32,1.65,a*2.15,.06,.6,.11,s<0?0xffbd68:lamp);
        upper(s*3.34,3.94,a*2.37,2.88,.11,.52,dark);
        for(const b of [-1,1])light(s*3.34,3.86,a*2.37+b*.115,2.61,.065,.135,lamp);
      }
      upper(s*4.72,2.49,-5.54,4.23,1.68,.1,dark);
      for(let i=-2;i<=2;i++)upper(s*4.72+i*.78,2.48,-5.62,.69,1.48,.08,steel);
      if(id===0){
        light(s*4.72,2.48,-5.7,.33,1.34,.12,tint);
        light(s*4.72,2.48,-5.7,1.34,.33,.12,tint);
      }
    }
    const title=blockCode(room.key)+'   /   '+room.name.toUpperCase();
    sign(high,title,0,4.25,-5.63,ink,Math.PI,7);
    sign(high,['+  NIGHT CLINIC','RESIDENTS  /  02','SAFEHOUSE  /  03'][id],0,2.91,4.84,ink,Math.PI);
    for(let i=-2;i<=2;i++){
      const x=i*.85;
      upper(x,1.77,4.76,.79,1.03,.25,id===1?0x644635:steel);
      if(id===1){
        for(let j=0;j<3;j++){
          upper(x,1.46+j*.31,4.61,.7,.25,.08,0x987150);
          upper(x,1.5+j*.31,4.56,.46,.055,.04,dark);
          if((i+j)%3===0)upper(x,1.46+j*.31,4.53,.33,.115,.025,white,.11);
        }
      }else{
        upper(x,1.75,4.61,.61,.62,.08,dark);
        if(id===0){
          upper(x,1.81,4.55,.45,.32,.04,white);
          upper(x,1.81,4.52,.25,.08,.03,tint);
          upper(x,1.81,4.52,.08,.25,.03,tint);
        }else{
          for(let k=0;k<4;k++)upper(x,1.71+k*.08,4.55,.47,.035,.05,steel);
        }
        light(x,1.56,4.55,.42,.05,.04,i===-2?amber:lamp);
      }
    }
    light(0,2.36,4.65,4.36,.046,.085,lamp);
    function cache(parent,bit,h){
      const bin=group(parent,h),draw=batch(bin,20);
      draw(0,.32,3.83,1.66,.64,.92,dark);
      draw(0,.6,3.83,1.73,.18,.97,tint);
      for(const s of [-1,1]){
        draw(s*.55,.35,3.83,.1,.71,1,white);
        draw(s*.55,.5,3.31,.17,.2,.055,amber);
        draw(s*.78,.11,3.83,.14,.17,.99,steel);
      }
      draw(0,.34,3.34,.45,.16,.09,amber);
      draw(0,.34,3.27,.24,.06,.06,dark);
      // Keep the entire lid stencil on the disappearing case, including in
      // overhead views. The fixed counter is bare once the cache is searched.
      if(bit===0){
        draw(0,.704,3.83,.2,.028,.68,0xfff3ce);
        draw(0,.704,3.83,.68,.028,.2,0xfff3ce);
      }else{
        draw(0,.704,3.83,.72,.028,.55,dark);
        for(let i=-1;i<=1;i++)draw(i*.18,.725,3.83,.095,.02,.32,0xffce70,0,-.34);
      }
      updates.push(st=>{bin.visible=!(st.field.caches>>bit&1)});
    }
    cache(base,id,1.05);
    let deck,cap;
    if(id){
      const roof=id===1;
      deck=group(city);deck.position.set(x/20,roof?4.3:-4,y/20);
      deck.name=roof?'rooftop':'basement';
      if(!roof)city.userData.basement=deck;
      const slab=batch(deck,320);
      cap=group(deck);const surround=batch(cap,260);
      const glow=batch(deck,42,lit);
      slab(0,-.08,0,16,.16,11,roof?0x6d7474:0x49514b);
      // Raised seams, drains and painted lanes follow the two usable stairs.
      for(let i=0;i<10;i++)for(let j=0;j<7;j++){
        const shade=(i*7+j*11+i*j)%4;
        slab((i-4.5)*1.48,.002,(j-3)*1.4,1.463,.016,1.383,
          (roof?[0x757978,0x767e7d,0x80817a,0x757874]:[0x455659,0x405054,0x465856,0x435454])[shade]);
      }
      for(const s of [-1,1]){
        slab(s*7.7,.48,0,.6,.96,11,dark);
        slab(0,.48,s*5.2,15,.96,.6,dark);
        slab(s*7.7,.99,0,.63,.09,11,amber);
        slab(0,.99,s*5.2,15,.09,.63,amber);
        for(const a of [-1,1]){
          slab(s*5.25+a*1.54,.02,.6,.09,.015,2.85,tint);
          for(let j=0;j<6;j++)slab(s*5.25+a*1.54,.02,-1.16-j*.58,.09,.015,.32,tint);
        }
        slab(s*5.25,.034,1.4,2.88,.028,.38,dark);
        for(let i=-4;i<=4;i++)slab(s*5.25+i*.32,.052,1.4,.16,.016,.38,amber);
        for(const a of [-1,1])glow(s*5.25+a*1.43,.89,1.97,.15,.18,.1,0x8bffe4);
        for(let j=-3;j<=3;j++)slab(s*7.36,.56,j*1.43,.14,1.09,.19,steel);
        if(roof){
          // North parapet doubles as a sighting rail over the extraction routes.
          for(let j=0;j<5;j++){
            const u=s*(.67+j*1.49);
            slab(u,.56,-4.83,.16,1.16,.21,steel);
            glow(u,1.18,-4.83,.13,.09,.18,j===4?0xff7641:0xffcb75);
          }
          slab(s*3.8,.53,-4.79,6.87,.08,.1,steel);
          slab(s*3.8,.76,-4.79,6.87,.055,.1,steel);
          slab(s*4.9,.02,-4.31,3.45,.015,.53,dark);
          for(let i=-7;i<=7;i++)slab(s*4.9+i*.22,.04,-4.31,.065,.025,.52,steel);
          // Signal masts stay on the parapet, outside the playable roof.
          const mast=s*7.56;
          surround(mast,1.38,-4.45,.46,.72,.53,steel);
          surround(mast,2.58,-4.45,.095,2.42,.095,dark);
          for(let i=0;i<3;i++)surround(mast,2.63+i*.34,-4.45,1.19-i*.24,.055,.065,white);
          surround(mast,3.78,-4.45,.14,.22,.14,0xd75a34);
        }
        if(!roof){
          surround(s*7.7,2.43,0,.6,2.94,11,steel);
          surround(0,2.43,s*5.2,15,2.94,.6,steel);
          for(let j=-3;j<=3;j++)surround(s*7.36,2.45,j*1.4,.12,2.81,.16,dark);
          for(let j=0;j<3;j++){
            surround(s*7.19,3.04+j*.22,0,.14,.14,9.76,j===0?tint:dark);
            if(s===1)surround(0,3.04+j*.22,-4.77,14.5,.14,.14,j===0?tint:dark);
          }
          for(let j=0;j<5;j++){
            const u=s*(1.02+j*1.37);
            surround(u,1.85,-4.79,1.29,1.78,.21,dark);
            surround(u,1.85,-4.66,1.2,1.61,.08,0x688384);
            for(let k=0;k<4;k++)surround(u,2.43-k*.09,-4.6,.87,.04,.06,steel);
            surround(u,1.74,-4.59,.93,.37,.06,dark);
            for(let k=-1;k<=1;k++)surround(u+k*.22,1.74,-4.53,.12,.21,.1,k===1?amber:steel);
            surround(u,1.29,-4.59,.58,.083,.065,tint);
            glow(u,.74,-4.85,.64,.08,.07,0x88edd7);
          }
        }
        function stairs(draw,trim,up){
          const u=s*5.25;
          for(const a of [-1,1]){
            draw(u+a*1.46,.49,3.45,.11,.98,2.9,steel);
            trim(u+a*1.46,2.46,3.45,.11,2.99,2.9,dark);
            draw(u+a*1.46,1,3.45,.13,.06,2.91,tint);
            // Painted chevrons point at the usable landing from both floors.
            const y=draw===low?.096:.024;
            for(let j=0;j<2;j++)draw(u+a*.31,y,.38+j*.49,.77,.018,.115,white,0,a*.51);
          }
          draw(u,.12,3.45,2.92,.18,2.9,dark);
          for(let i=0;i<10;i++){
            const h=up?.18+i*.275:.22+(9-i)*.044;
            (h>.9?trim:draw)(u,h,2.16+i*.28,2.8,.18,.28,steel);
            (h>.9?trim:draw)(u,h+.08,2.03+i*.28,2.8,.06,.055,amber);
          }
          trim(u,3.46,2.11,3,.74,.2,dark);
        }
        stairs(low,upper,roof);
        stairs(slab,surround,!roof);
        for(const a of [-1,1])light(s*5.25+a*1.43,.89,1.97,.15,.18,.1,lamp);
        sign(high,roof?'ROOF  ↑':'B1  ↓',s*5.25,3.46,1.99,ink,Math.PI,2.8);
        sign(cap,roof?'EXIT  ↓':'EXIT  ↑',s*5.25,3.46,1.99,ink,Math.PI,2.8);
      }
      if(!roof){
        updates.push(ceiling(T,deck,'basement-ceiling',dark,0,3.9,0,16,.2,11));
        sign(cap,'B1   /   RESERVE',0,2.52,4.84,ink,Math.PI);
        const tubes=batch(cap,12,lit);
        for(const s of [-1,1]){
          tubes(s*3,3.74,0,.28,.1,5.48,0x87ffdc);
          surround(s*2.92,1.86,4.76,.66,2.88,.24,dark);
          for(let k=0;k<5;k++){
            surround(s*2.92,1.27+k*.35,4.61,.55,.31,.1,steel);
            tubes(s*2.92,1.27+k*.35,4.54,.3,.055,.04,k===3?0xff9555:0x8ff3cb);
          }
        }
      }
      slab(0,.52,4.1,4.6,1.04,1.6,steel);
      slab(0,1.01,4.1,4.61,.08,1.61,white);
      for(const s of [-1,1]){
        slab(s*1.12,.56,3.29,2.15,.8,.055,dark);
        slab(s*.47,.7,3.23,.47,.06,.06,amber);
      }
      cache(deck,id+3,1.05);
    }
    updates.push(st=>{
      const onDeck=st.field.floor===id&&id!==0;
      base.visible=!onDeck||!!st.immersive;
      high.visible=st.immersive&&!st.blending;
      shutter.visible=!(st.field.doors>>id&1);
      if(deck){
        deck.visible=onDeck;
        cap.visible=st.immersive&&!st.blending;
      }
    });
  }
  return st=>{for(const update of updates)update(st)};
}
