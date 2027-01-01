import {coverHeights} from './scenery.js';

// Copy the one-off layout out of the WASM slot before its next step. Only
// immutable footprints are shared between the atlas preview and the live run.
let cached;
export function cityLayout(api,handle,version,seed){
  if(cached?.version===version&&cached.seed===seed)return cached;
  const span=BigInt.asUintN(64,api.dz_city_layout(handle));
  if(!span)throw Error('Missing City layout');
  const data=new DataView(api.memory.buffer,Number(span&0xffffffffn),Number(span>>32n));
  let at=0;
  function num(){at+=4;return data.getFloat32(at-4,true)}
  function short(){at+=2;return data.getUint16(at-2,true)}
  const byte=()=>data.getUint8(at++);
  const exits={points:[[num(),num()],[num(),num()]],radius:num()},size=num();
  const lots=Array.from({length:36},(_,key)=>({key,start:short(),slot:byte(),supply:byte()}));
  const cover=Array.from({length:short()},()=>({x:num(),y:num(),w:num(),h:num(),kind:byte()}));
  const core=cover.slice(0,lots[0].start),lockers=[],rooms=[];
  for(const lot of lots){
    lot.end=lots[lot.key+1]?.start??cover.length;
    if(lot.slot===255)continue;
    const locker=cover[lot.start];
    if(locker?.kind!==9||lot.slot!==lockers.length||lot.supply>2)throw Error('Invalid City locker');
    locker.supply=lot.supply;
    lockers.push(locker);
    const door=lot.start+4;
    if(cover[door].kind===18){
      const wall=cover[door+1],id=rooms.length;
      const room={id,door,key:lot.key,x:wall.x+wall.w/2,y:wall.y+110,
        name:['Clinic','Flats','Safehouse'][id],parts:cover.slice(door,door+12)};
      rooms.push(room);
    }
  }
  if(at!==data.byteLength||lockers.length!==30||size<=0)throw Error('Invalid City layout');
  // Only eight possible shutter combinations. The cached table is never
  // mutated, so preview, live state and captured frames cannot affect one another.
  const variants=[cover];
  function obstacles(mask){
    if(variants[mask])return variants[mask];
    const result=cover.slice();
    for(const {id,door} of rooms)if(mask>>id&1){
      const o=cover[door];result[door]={...o,y:o.y-56,h:12};
    }
    return variants[mask]=result;
  }
  cached={version,seed,size,exits,cover,core,lots,lockers,rooms,obstacles};
  cached.sites=citySites(cached);
  cached.buildings=cached.sites.filter(s=>s.type==='building');
  return cached;
}

// Classify structures once, using the same IDs and dimensions as collision.
// The relief counters and containers are exterior props, never locked rooms.
function citySites({cover,rooms,size}){
  const sites=[];
  const indices=predicate=>cover.flatMap((o,i)=>predicate(o)?[i]:[]);
  function building(id,name,x,y,parts,reach,loot,level,door){
    const approaches=[-1,1].map(sign=>({
      x:x+reach*sign,y,label:sign>0?'East door':door==null?'West door':'West shutter',
      shutter:sign<0?door:undefined
    }));
    sites.push({type:'building',access:'enterable',id,name,x,y,parts,approaches,loot,level,door,
      halfW:id==='mart'?90:160,halfH:id==='mart'?72:110,
      key:Math.floor(y/size)*6+Math.floor(x/size)});
  }
  const window=cover.find(o=>o.kind===11);
  building('mart','Night Mart',window.x+window.w/2,window.y+72,
    indices(o=>[11,12,14].includes(o.kind)),120,['Shelves'],'Street');
  for(const r of rooms){
    building(['clinic','flats','shelter'][r.id],r.name,r.x,r.y,
      r.parts.map((_,i)=>r.door+i),188,[['Dressing'],['Cloth','Ammo'],['Power cell','Armor']][r.id],
      ['Street','Rooftop','Basement'][r.id],r.id);
  }
  const fixed={
    1:['pier','Concrete bridge support'],8:['container','Welded cargo doors'],
    10:['rail','Vault or walk around the checkpoint'],
    13:['booth','Barricaded checkpoint booth'],15:['barrier','Solid retaining wall']
  };
  for(const [i,o] of cover.entries())if(fixed[o.kind]){
    const [type,reason]=fixed[o.kind];
    sites.push({id:type+'-'+i,type,access:'sealed',reason,parts:[i],x:o.x+o.w/2,y:o.y+o.h/2});
  }
  // Each boundary segment includes its loading bays and the skyline behind it.
  for(const side of ['north','east','south','west'])sites.push({
    id:'cordon-'+side,type:'perimeter',side,access:'sealed',parts:[],
    reason:'Quarantine wall · sealed loading bays and buildings beyond city limits'
  });
  return sites;
}

export function buildingAt(layout,x,y){
  return layout?.buildings.find(s=>Math.abs(s.x-x)<s.halfW&&Math.abs(s.y-y)<s.halfH);
}

export const supplyColors=[0xe35d41,0x64b7ef,0xffbb55];
export const blockCode=key=>key>=0&&key<36?'ABCDEF'[Math.floor(key/6)]+(key%6+1):'';
// The same silhouettes appear on the map and radar, including without color.
export function supplyMark(ctx,x,y,supply,r){
  ctx.save();
  ctx.translate(x,y);ctx.scale(r,r);
  ctx.fillStyle='#'+supplyColors[supply].toString(16);
  ctx.strokeStyle='#071316';ctx.lineWidth=.38;
  ctx.beginPath();
  if(supply===0){
    ctx.rect(-.4,-1,.8,2);ctx.rect(-1,-.4,2,.8);
  }else if(supply===1){
    ctx.moveTo(-.9,-.95);ctx.lineTo(.9,-.95);ctx.lineTo(.8,.35);
    ctx.lineTo(0,1.12);ctx.lineTo(-.8,.35);ctx.closePath();
  }else{
    ctx.rect(-.87,-1,.7,2);ctx.rect(.17,-1,.7,2);
  }
  ctx.stroke();ctx.fill();ctx.restore();
}
// One texture and one draw for all permanent relief station signs. The wall
// shelters the locker; the painted apron is readable from tactical cameras.
export function reliefSigns(T,city,layout){
  const canvas=document.createElement('canvas');
  canvas.width=1536;canvas.height=384;
  const c=canvas.getContext('2d'),positions=[],uv=[];
  for(const lot of layout.lots){
    if(lot.slot===255)continue;
    const {key,supply}=lot,col=key%6,row=Math.floor(key/6);
    const tint='#'+supplyColors[supply].toString(16);
    c.save();c.translate(col*256,row*64);
    c.fillStyle='#182526';c.fillRect(0,0,256,64);
    c.strokeStyle=tint;c.lineWidth=3;c.strokeRect(4,4,248,56);
    c.fillStyle=tint;c.fillRect(5,5,64,54);
    c.font='900 37px sans-serif';c.fillStyle='#111a1d';c.fillText(blockCode(key),10,45,53);
    c.font='900 25px sans-serif';c.fillStyle='#fff1cd';
    c.fillText(['FIRST AID','ARMOR','AMMO'][supply],78,41,122);
    supplyMark(c,226,32,supply,16);c.restore();
    const locker=layout.lockers[lot.slot],wall=layout.cover[lot.start+1];
    const x=(wall.x+wall.w/2)/20,z=wall.y/20;
    function panel(x,y,z,dx,dz,dy,depth=0){
      for(const [a,b] of [[-1,-1],[1,-1],[1,1],[1,1],[-1,1],[-1,-1]]){
        positions.push(x+dx*a,y+dy*b,z+dz*a-depth*b);
        uv.push((col+.5+a*.494)/6,1-(row+.5-b*.486)/6);
      }
    }
    panel(x,2.07,z-.09,-3.05,0,.76);
    panel(x,2.07,z+wall.h/20+.09,3.05,0,.76);
    panel((locker.x+locker.w/2)/20,.045,locker.y/20-2,2.18,0,0,.54);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  city.add(new T.Mesh(geo,new T.MeshBasicMaterial({map,toneMapped:false})));
}

export function streamBlocks(T,city,layout){
  // One silhouette per footprint even at range. Swapping the detailed ring
  // rewrites existing buffers, so crossing a seam cannot orphan GPU objects.
  const transform=new T.Object3D(),tint=new T.Color(),box=new T.BoxGeometry();
  const steel=0x29343a,trim=0x84918e,amber=0xd59842;
  const material=new T.MeshStandardMaterial({roughness:.73,metalness:.18});
  function batch(cap,mat=material){
    const m=new T.InstancedMesh(box,mat,cap);
    m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.receiveShadow=true;city.add(m);
    return m;
  }
  const solids=batch(layout.cover.length-layout.core.length);
  const details=batch(2500),signals=batch(192,new T.MeshBasicMaterial({toneMapped:false}));
  const status=city.userData.stream={focus:-1,active:[],solids:0};
  function put(m,x,y,z,w,h,d,c,yaw=0){
    if(m.count>=m.instanceMatrix.count)throw Error('City instance capacity exceeded');
    transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.rotation.y=yaw;
    transform.updateMatrix();m.setMatrixAt(m.count,transform.matrix);m.setColorAt(m.count++,tint.setHex(c));
  }
  function flush(m){
    m.instanceMatrix.needsUpdate=true;
    if(m.instanceColor)m.instanceColor.needsUpdate=true;
    m.computeBoundingSphere();
  }
  for(const lot of layout.lots){
    for(let i=lot.start;i<lot.end;i++){
      const o=layout.cover[i],h=coverHeights[o.kind];
      if(o.kind>=16)continue;
      const c=o.kind===15?0x6a7779:o.kind===9?steel:o.kind===7?0x9a9586:
        [0x914932,0x397171,0x3b5268,0x86804c][(lot.key+i)%4];
      put(solids,(o.x+o.w/2)/20,h/2,(o.y+o.h/2)/20,o.w/20,h,o.h/20,c);
    }
  }
  status.solids=solids.count;flush(solids);
  function dress(o,opened,station){
    if(o.kind>=16)return;
    const x=(o.x+o.w/2)/20,z=(o.y+o.h/2)/20,h=coverHeights[o.kind];
    const along=o.w>=o.h,w=Math.max(o.w,o.h)/20,d=Math.min(o.w,o.h)/20;
    function part(u,y,v,a,b,c,color,lit=false){
      put(lit?signals:details,x+(along?u:v),y,z+(along?v:u),along?a:c,b,along?c:a,color);
    }
    if(o.kind===9){
      const color=opened?0x40484a:supplyColors[o.supply];
      part(0,h,0,w,.045,d,color);
      part(0,.09,0,w+.08,.18,d+.08,0x121a1c);
      for(const side of [-1,1]){
        part(side*w*.43,.73,0,.09,1.39,d+.08,trim);
        part(side*w*.26,h+.04,0,.12,.05,d+.05,steel);
      }
      if(!opened){
        if(o.supply===0){
          part(0,h+.034,0,.55,.02,.16,0xffffdd,true);
          part(0,h+.034,0,.16,.02,.55,0xffffdd,true);
        }else if(o.supply===2){
          for(const s of [-1,1])part(s*.14,h+.034,0,.48,.02,.1,steel);
        }
      }
      for(const s of [-1,1]){
        part(0,.72,s*d*.5,w*.92,1.2,.042,opened?0x111c22:0x495b5f);
        part(0,1.12,s*(d*.5+.026),w*.86,.19,.04,color,!opened);
        part(0,.68,s*(d*.5+.028),.38,.075,.07,trim);
        for(let i=0;i<3;i++)part(0,.29+i*.085,s*(d*.5+.025),w*.52,.036,.038,steel);
        part(s*w*.5,1.18,0,.045,.18,d*.93,color,!opened);
      }
    }else if(o.kind===7){
      part(0,.14,0,w,.28,d+.12,steel);
      part(0,.78,0,w+.02,.16,d+.04,amber);
      for(let u=.35;u<w;u+=1.4)part(u-w/2,.78,0,.66,.165,d+.065,steel);
    }else if(o.kind===8){
      for(const s of [-1,1]){
        part(0,h/2+s*(h/2-.08),0,w+.08,.16,d+.08,steel);
        part(s*(w/2-.08),h/2,0,.18,h,d+.08,steel);
        for(const side of [-1,1])part(s*w*.5,h/2,side*d*.26,.075,h-.35,.07,trim);
      }
      for(let u=.45;u<w-.2;u+=.53)part(u-w/2,h/2,0,.075,h-.26,d+.035,steel);
    }else if(station){
      const accent=supplyColors[station.supply];
      part(0,.18,0,w,.36,d+.15,steel);
      part(0,h-.11,0,w+.04,.22,d+.24,steel);
      part(0,1.02,0,w,.18,d+.05,accent);
      for(const s of [-1,1]){
        for(const n of [.245,.47]){
          part(w*s*n,h/2,0,.26,h,d+.15,steel);
          part(w*s*n,1.02,0,.27,.42,d+.17,accent);
        }
        part(w*s*.36,1.97,0,w*.19,1.38,d+.06,0x1b3336);
        for(let n=0;n<6;n++)part(w*s*.36,1.39+n*.215,0,w*.19,.066,d+.09,trim);
        const fixture=s===(layout.lockers[station.slot].x<o.x+o.w/2?-1:1);
        const powered=fixture&&!(status.outages>>>station.slot&1);
        part(w*s*.36,2.94,0,1.58,.1,d+.3,powered?0xffdda4:steel,powered);
        if(fixture){
          part(w*s*.36,1.35,-d/2-.1,.48,.7,.14,steel);
          part(w*s*.36,1.35,-d/2-.18,.22,.32,.06,powered?0x93ffd2:0xff643e,true);
        }
        part(s*w*.5,2.12,0,.06,1.52,d+.02,accent);
      }
    }else{
      part(0,h-.12,0,w+.04,.24,d+.13,steel);
      for(let u=0;u<=4;u++)part((u/4-.5)*(w-.3),h/2,0,.32,h,d+.14,steel);
      for(const s of [-1,1]){
        part(0,1.1,s*d/2,w,.23,.035,amber);
        part(s*w*.38,h-.26,0,1.16,.1,d+.2,0xffd495,true);
      }
    }
  }
  return st=>{
    let outages=0;
    if(st.outages)for(const index of st.outages){
      const slot=index-city.userData.reliefStart;
      if(slot>=0&&slot<layout.lockers.length)outages|=1<<slot;
    }
    if(status.focus===st.chunk&&status.searched===st.field.searched&&status.outages===outages)return;
    status.outages=outages;
    status.focus=st.chunk;status.searched=st.field.searched;
    status.active.length=details.count=signals.count=0;
    const cx=st.chunk%6,cy=Math.floor(st.chunk/6),size=layout.size/20;
    for(const lot of layout.lots){
      const col=lot.key%6,row=Math.floor(lot.key/6);
      if(Math.abs(col-cx)>1||Math.abs(row-cy)>1)continue;
      status.active.push(lot.key);
      if(lot.slot===255)continue;
      const opened=st.field.searched>>>lot.slot&1;
      for(let i=lot.start;i<lot.end;i++)dress(layout.cover[i],opened,i===lot.start+1?lot:null);
      const locker=layout.lockers[lot.slot],lx=(locker.x+locker.w/2)/20,lz=(locker.y+locker.h/2)/20;
      for(const side of [-1,1]){
        put(details,lx+side*1.54,.023,lz,.1,.01,3.43,amber);
        put(details,lx+side*1.13,.023,lz+1.68,.86,.01,.1,amber);
      }
      // Lane markings lead across the yards. Leave the old street paint intact.
      const x=col*size,z=row*size;
      for(let i=0;i<10;i++){
        const p=(i+.5)*size/10;
        if(layout.rooms.some(room=>room.key===lot.key)&&p>4&&p<36)continue;
        put(details,x+p,.016,z+size/2,2.7,.01,.12,0xd6c38f);
        if(row!==2||col>=3||p>10)put(details,x+size/2,.016,z+p,.12,.01,2.7,0xa6aeaa);
      }
      for(const s of [-1,1])put(details,x+size/2,.014,z+size/2+s*4.1,size,.01,.12,amber);
    }
    flush(details);flush(signals);
  };
}
