import {blockCode} from './stream.js';
import {ceiling} from './roadside.js';

// Dimensions come from the City collision table. Split at waist height so a
// tactical camera can follow the action without looking through a ceiling.
export function interiors(T,city,layout){
  const box=new T.BoxGeometry(),matrix=new T.Matrix4(),color=new T.Color();
  const paint=new T.MeshStandardMaterial({roughness:.79,metalness:.09});
  const lit=new T.MeshBasicMaterial({toneMapped:false});
  const dark=0x202c31,steel=0x516568,white=0xd2d3bd,amber=0xe0a24e;
  const updates=[];
  function batch(group,n,material=paint){
    const mesh=new T.InstancedMesh(box,material,n);
    mesh.count=0;mesh.receiveShadow=true;group.add(mesh);
    return (x,y,z,w,h,d,c)=>{
      if(mesh.count>=n)throw Error('Interior instance budget exceeded');
      matrix.makeScale(w,h,d);matrix.setPosition(x,y,z);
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
    const high=group(base),low=batch(base,400),upper=batch(high,360),light=batch(high,50,lit);
    const shutter=group(base),door=batch(shutter,30);
    door(-7.7,2,0,.6,4,4,dark);
    for(let i=0;i<21;i++)door(-7.7,.11+i*.18,0,.65,.16,3.95,i===5||i===6?tint:steel);
    for(const side of [-1,1])door(-7.7+side*.34,1.38,0,.08,.19,1.4,amber);
    low(0,.035,0,15.96,.07,10.98,dark);
    for(let i=0;i<16;i++)for(let j=0;j<11;j++)
      low(i-7.5,.07,j-5,.988,.025,.987,id===1?(i%3?0x826650:0x90755a):
        id===0?((i+j)%2?0x98aaa1:0x879996):0x545e5b);
    for(const o of parts){
      const u=(o.x+o.w/2-x)/20,v=(o.y+o.h/2-y)/20,w=o.w/20,d=o.h/20;
      if(o.kind===18)continue;
      if(o.kind===19){
        // The two clinic bays contain exam tables. The middle bay is loot.
        if(u===0){
          low(0,.53,v,w,1.04,d,steel);
          low(0,1.01,v,w+.06,.08,d+.04,white);
          for(const s of [-1,1]){
            low(s*1.12,.56,v-.81,2.15,.8,.055,dark);
            low(s*.47,.7,v-.86,.47,.06,.06,white);
          }
        }else{
          low(u,.5,v,w-.35,.81,d-.3,steel);
          low(u,.92,v,w,.26,d,0xd1ded8);
          low(u,1.07,v+.9,1.64,.18,.66,white);
          low(u,1.06,v-.56,w,.08,1.6,0x478a89);
          upper(u,2.07,4.87,2.25,1.24,.15,dark);
          light(u,2.12,4.77,1.9,.065,.065,0x6adbc5);
          for(let i=-2;i<=2;i++)light(u+i*.15,2.12,4.75,.06,.88-.32*Math.abs(i),.06,0x6adbc5);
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
      upper(s*7.7,3.83,0,.6,.34,4,dark);
      light(s*7.7,3.63,0,.32,.065,3.54,0xffe4ae);
      for(const a of [-1,1]){
        upper(s*7.7,2.19,a*2.15,.72,3.38,.26,dark);
        low(s*7.7,.74,a*2.15,.73,.83,.24,amber);
        light(s*3.34,3.94,a*2.37,2.61,.065,.26,0xffefd1);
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
    sign(high,['+  NIGHT CLINIC','RESIDENTS  /  02','SHELTER  /  03'][id],0,2.91,4.84,ink,Math.PI);
    for(let i=-2;i<=2;i++){
      upper(i*.85,1.77,4.76,.79,1.03,.25,steel);
      upper(i*.85,1.75,4.61,.61,.62,.08,dark);
      light(i*.85,1.56,4.55,.42,.05,.04,0xf2c36b);
    }
    function cache(parent,bit,h){
      const bin=group(parent,h),draw=batch(bin,9);
      draw(0,.32,3.83,1.66,.64,.92,dark);
      draw(0,.6,3.83,1.73,.18,.97,tint);
      for(const s of [-1,1])draw(s*.55,.34,3.83,.1,.7,1,white);
      draw(0,.34,3.34,.41,.13,.08,amber);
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
        }
        if(!roof){
          surround(s*7.7,2.43,0,.6,2.94,11,steel);
          surround(0,2.43,s*5.2,15,2.94,.6,steel);
          for(let j=-3;j<=3;j++)surround(s*7.36,2.45,j*1.4,.12,2.81,.16,dark);
          for(let j=0;j<3;j++){
            surround(s*7.19,3.04+j*.22,0,.14,.14,9.76,j===0?tint:dark);
            surround(0,3.04+j*.22,-4.77,14.5,.14,.14,j===0?tint:dark);
          }
          for(let j=0;j<5;j++){
            const u=s*(1.02+j*1.37);
            surround(u,1.85,-4.79,1.29,1.78,.21,dark);
            surround(u,1.85,-4.66,1.2,1.61,.08,0x688384);
            for(let k=0;k<4;k++)surround(u,2.43-k*.09,-4.6,.87,.04,.06,steel);
            glow(u,.74,-4.85,.64,.08,.07,0x88edd7);
          }
        }
        function stairs(draw,trim,up){
          const u=s*5.25;
          for(const a of [-1,1]){
            draw(u+a*1.46,.49,3.45,.11,.98,2.9,steel);
            trim(u+a*1.46,2.46,3.45,.11,2.99,2.9,dark);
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
