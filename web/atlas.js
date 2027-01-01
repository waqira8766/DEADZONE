import {blockCode,buildingAt,supplyMark} from './stream.js';

// A walking preview only. Use the active Blood footprints, including the
// current shutter positions. Never move the player or plan through a vault.
export function streetRoute(cover,edge,start,end){
  function clear(a,b){
    const dx=b.x-a.x,dy=b.y-a.y;
    const x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x);
    const y0=Math.min(a.y,b.y),y1=Math.max(a.y,b.y);
    for(const o of cover){
      const l=o.x-18,r=o.x+o.w+18,t=o.y-18,u=o.y+o.h+18;
      if(x1<l||x0>r||y1<t||y0>u)continue;
      if(!dx||!dy)return false;
      const nearX=((dx>0?l:r)-a.x)/dx,farX=((dx>0?r:l)-a.x)/dx;
      const nearY=((dy>0?t:u)-a.y)/dy,farY=((dy>0?u:t)-a.y)/dy;
      if(Math.max(nearX,nearY)<=Math.min(farX,farY))return false;
    }
    return true;
  }
  if(clear(start,end))return [start,end];
  // One metre cells, allocated only on the paused map. The padded solids
  // are wider than a cell, so four-way steps cannot skip narrow walls.
  const step=20,n=edge/step;
  const prev=new Int32Array(n*n),queue=new Int32Array(n*n);
  const xy=i=>({x:i%n*step,y:Math.floor(i/n)*step});
  for(const o of cover){
    const left=Math.ceil((o.x-18)/step),right=Math.floor((o.x+o.w+18)/step);
    for(let j=Math.ceil((o.y-18)/step);j*step<=o.y+o.h+18;j++)
      prev.fill(-1,j*n+left,j*n+right+1);
  }
  function nearest(p){
    const x=Math.round(p.x/step),y=Math.round(p.y/step);
    let best=Infinity,index=-1;
    for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++){
      const k=j*n+i;
      if(i<2||i>n-2||j<2||j>n-2||prev[k])continue;
      const d=(i*step-p.x)**2+(j*step-p.y)**2;
      if(d<best&&clear(p,xy(k))){best=d;index=k}
    }
    return index;
  }
  const from=nearest(start),to=nearest(end);
  if(from<0||to<0)return null;
  const steps=[1,-1,n,-n];
  let head=0,tail=0;
  queue[tail++]=from;prev[from]=from;
  while(head<tail&&!prev[to]){
    const cur=queue[head++];
    for(const offset of steps){
      const k=cur+offset;
      if(prev[k]||k%n<2||k%n>n-2||k<2*n||k>=(n-1)*n)continue;
      prev[k]=cur;queue[tail++]=k;
    }
  }
  if(!prev[to])return null;
  const reverse=[end];
  for(let k=to;k!==from;k=prev[k])reverse.push(xy(k));
  reverse.push(xy(from));
  const path=[start];
  // Skip intermediate steps when a straight leg has full body clearance.
  for(let i=reverse.length-1;i>=0;){
    let j=i;
    while(j>0&&clear(path.at(-1),reverse[j-1]))j--;
    path.push(reverse[j]);i=j-1;
  }
  return path;
}

// The preview uses a separate Blood slot. Opening the map never advances a run.
export function atlas({state,preview,select,names,goals,bosses,weapons}){
  const $=id=>document.getElementById(id),panel=$('atlas'),map=$('chart');
  const ctx=map.getContext('2d'),points=new Map(),list=$('chart-district');
  const nav=$('chart-sites'),hint=$('chart-hint'),risk=$('chart-risk');
  const glyphs={
    mart:'M3 10l2-6h14l2 6-3 2-3-2-3 2-3-2-3 2zM5 12v8h14v-8M10 20v-5h4v5',
    clinic:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    flats:'M5 21V3h14v18M3 21h18M9 7h1m4 0h1m-6 4h1m4 0h1m-5 10v-6h4v6',
    shelter:'M12 2l8 4v6q0 6-8 10-8-4-8-10V6zM8 12l4-4 4 4m-6-1v5h4v-5'
  };
  const cityHelp='Tap a building for its east door. Tap again for the west entrance.';
  const exits=['Checkpoint','East exit'],labels=[];
  let buildings=[],path=null;
  let st,pin=null,zoom=1,cx=0,cy=0,live=false,drag=false;
  const cap=(v,min,max)=>Math.max(min,Math.min(max,v));
  for(const [i,n] of names.entries())list.add(new Option('0'+(i+1)+' / '+n,i));
  list.add(new Option('City / Overpass',254));
  const route=s=>s.city?254:s.district;
  function describe(){
    path=null;
    if(pin?.d!==254){hint.textContent=cityHelp;return}
    const site=buildings.find(s=>s.id===pin.site);
    let label=exits[pin.exit]||'Waypoint';
    if(site){
      const closed=pin.shutter!=null&&!(st.field.doors>>pin.shutter&1);
      const loot=site.loot.filter((_,i)=>site.id==='mart'?!st.objectiveDone:
        !(st.field.caches>>(site.door+i*3)&1));
      label=`${pin.label}${closed?' · manual':''} / ${site.level} · ${loot.join(' + ')||'Searched'}`;
    }
    if(!st.field.floor)path=streetRoute(st.obstacles,st.worldW,{x:st.px,y:st.py},pin);
    const distance=path?.reduce((sum,b,i)=>i?sum+Math.hypot(b.x-path[i-1].x,b.y-path[i-1].y):0,0);
    hint.textContent=label+' · '+(path?Math.round(distance/20)+' m walk':st.field.floor?'Return to street':'Bearing only');
  }
  function focus(){
    describe();
    const line=path||[pin];
    const xs=line.map(p=>p.x),ys=line.map(p=>p.y);
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
    cx=(l+r)/2;cy=(t+b)/2;
    zoom=cap(st.worldW/(Math.max(r-l,b-t)+680),1,4);
    draw();
  }
  function entrance(site){
    const side=pin?.site===site.id?1-pin.side:1;
    pin={...site.approaches[side],site:site.id,side,d:254};
    focus();
  }
  function exit(i){
    const [x,y]=st.exits.points[i];
    pin={x,y,exit:i,d:254};focus();
  }
  risk.onclick=e=>{
    const button=e.target.closest('[data-exit]');
    if(button&&st.city)exit(+button.dataset.exit);
  };
  nav.onclick=e=>{
    const id=e.target.closest('button')?.dataset.site;
    if(id)entrance(buildings.find(s=>s.id===id));
  };
  function draw(){
    const w=st.worldW,h=st.worldH;
    cx=cap(cx,w/(zoom*2),w-w/(zoom*2));cy=cap(cy,h/(zoom*2),h-h/(zoom*2));
    const scale=map.width/w*zoom;
    ctx.setTransform(scale,0,0,scale,map.width/2-cx*scale,map.height/2-cy*scale);
    ctx.fillStyle='#0d2025';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#173036';
    for(let x=0;x<w;x+=100)ctx.fillRect(x,0,2/zoom,h);
    for(let y=0;y<h;y+=100)ctx.fillRect(0,y,w,2/zoom);
    const r=w/3000/zoom;
    if(st.layout){
      const size=st.layout.size;
      ctx.strokeStyle='#39565c';ctx.lineWidth=2*r;
      for(const {key} of st.layout.lots){
        const x=key%6*size,y=Math.floor(key/6)*size;
        ctx.strokeRect(x,y,size,size);
        if(key===st.chunk){
          ctx.fillStyle='#80eddd13';ctx.fillRect(x,y,size,size);
        }
        if(zoom>=2){
          ctx.font=`bold ${72*r}px monospace`;
          ctx.textAlign='left';ctx.fillStyle=key===st.chunk?'#a9f6dc':'#7c9f9f';
          ctx.fillText(blockCode(key),x+24*r,y+84*r);
        }
      }
    }
    ctx.lineWidth=4*r;
    for(const o of st.obstacles){
      ctx.fillStyle=o.kind===1||o.kind===2?'#435959':'#657977';
      ctx.fillRect(o.x,o.y,o.w,o.h);ctx.strokeStyle='#879891';ctx.strokeRect(o.x,o.y,o.w,o.h);
    }
    function dot(x,y,color,radius){
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,radius*r,0,Math.PI*2);ctx.fill();
    }
    for(const b of st.barrels)if(b.alive)dot(b.x,b.y,'#e17e48',14);
    if(live)for(const z of st.zombies)dot(z.x,z.y,'#ff625a',z.kind>=5?32:14);
    if(st.city){
      labels.length=0;
      const left=cx-w/(2*zoom),right=cx+w/(2*zoom);
      const top=cy-h/(2*zoom),bottom=cy+h/(2*zoom);
      ctx.strokeStyle='#cd9464';ctx.lineWidth=9*r;ctx.setLineDash([24*r,13*r]);
      ctx.strokeRect(5*r,5*r,w-10*r,h-10*r);ctx.setLineDash([]);
      for(const s of st.layout.sites)if(s.type==='booth'||s.type==='container'&&zoom>2){
        const o=st.obstacles[s.parts[0]];
        ctx.strokeStyle='#221a15';ctx.lineWidth=4*r;
        ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.lineTo(o.x+o.w,o.y+o.h);
        ctx.moveTo(o.x+o.w,o.y);ctx.lineTo(o.x,o.y+o.h);ctx.stroke();
      }
      for(const s of buildings){
        const active=pin?.site===s.id;
        const color=active?'#ffdb8d':'#a4ffdc';
        ctx.fillStyle='#0b473877';
        const {halfW:dx,halfH:dy}=s;
        ctx.fillRect(s.x-dx,s.y-dy,dx*2,dy*2);
        if(zoom>1){
          for(const a of s.approaches){
            const closed=a.shutter!=null&&!(st.field.doors>>a.shutter&1);
            ctx.strokeStyle=closed?'#ffb759':'#96ffce';ctx.lineWidth=11*r;
            ctx.beginPath();ctx.moveTo(a.x,s.y-27);ctx.lineTo(a.x,s.y+27);ctx.stroke();
          }
        }
        if(s.x<left||s.x>right||s.y<top||s.y>bottom)continue;
        const label=zoom>=2?s.name:blockCode(s.key);
        const above=s.y-dy-46*r,below=s.y+dy+116*r;
        const y=(s.id==='mart'&&below+24*r<bottom)||above-88*r<top?below:above;
        ctx.font=`bold ${96*r}px monospace`;ctx.textAlign='center';
        const half=ctx.measureText(label).width/2+10*r;
        const x=cap(s.x,left+half+12*r,right-half-12*r);
        ctx.fillStyle='#061419ef';ctx.fillRect(x-half,y-87*r,half*2,110*r);
        ctx.fillStyle=color;ctx.fillText(label,x,y);
        labels.push({x,y:y-32*r,half,site:s});
      }
      for(const button of nav.children)button.setAttribute('aria-pressed',String(button.dataset.site===pin?.site));
      for(const button of risk.querySelectorAll('button'))button.setAttribute('aria-pressed',String(+button.dataset.exit===pin?.exit));
      for(const [slot,o] of st.layout.lockers.entries()){
        if(st.field.searched>>>slot&1)continue;
        supplyMark(ctx,o.x+o.w/2,o.y+o.h/2,o.supply,29*r);
      }
      ctx.lineWidth=7*r;ctx.strokeStyle='#ffbe68';
      for(const [i,[x,y]] of st.exits.points.entries()){
        ctx.beginPath();ctx.arc(x,y,st.exits.radius,0,Math.PI*2);ctx.stroke();
        ctx.font=`bold ${94*r}px monospace`;
        ctx.textAlign='center';ctx.fillStyle='#ffbe68';
        if(x<left||x>right||y<top||y>bottom)continue;
        const base=y-st.exits.radius-24*r;
        const tx=cap(x,left+36*r,right-36*r),ty=base-90*r<top?y+33*r:base;
        ctx.fillText(i?'E':'C',tx,ty);
        labels.push({x:tx,y:ty-32*r,half:40*r,exit:i});
      }
    }
    if(st.stage===0){
      ctx.strokeStyle='#6bffd1';ctx.lineWidth=9*r;ctx.beginPath();
      ctx.arc(st.targetX,st.targetY,st.targetRadius,0,Math.PI*2);ctx.stroke();
      dot(st.targetX,st.targetY,'#6bffd1',20);
    }
    dot(st.px,st.py,'#6acbff',47);dot(st.px,st.py,'#e8faff',23);
    if(pin&&pin.d===route(st)){
      ctx.strokeStyle='#ffdc70';ctx.lineWidth=13*r;ctx.setLineDash([38*r,22*r]);
      ctx.beginPath();ctx.moveTo(st.px,st.py);
      if(st.city){if(path)for(const p of path)ctx.lineTo(p.x,p.y)}
      else ctx.lineTo(pin.x,pin.y);
      ctx.stroke();ctx.setLineDash([]);
      dot(pin.x,pin.y,'#ffdc70',43);dot(pin.x,pin.y,'#242521',21);
    }
    $('chart-clear').disabled=!pin||pin.d!==route(st);
    $('chart-scale').textContent=Math.round(100*zoom)+'%';
    $('chart-less').disabled=zoom<=1;$('chart-more').disabled=zoom>=4;
  }
  function center(){
    zoom=1;cx=st.worldW/2;cy=st.worldH/2;draw();
  }
  function refresh(){
    st=live?state():preview(+list.value);
    map.height=Math.round(map.width*st.worldH/st.worldW);
    map.classList.toggle('city',st.city);
    buildings=st.city?st.layout.buildings:[];
    nav.hidden=!st.city;
    nav.innerHTML=buildings.map(s=>`<button data-site="${s.id}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${glyphs[s.id]}"/></svg>${s.name}<b>${blockCode(s.key)}</b></button>`).join('');
    $('chart-use').textContent=live?'BACK TO PAUSE':st.city?'SELECT CITY ›':'SELECT FREE RUN ›';
    if(st.city){
      $('chart-goal').textContent=st.objectiveDone?'Hold either exit for 12s':'Search the shelves inside Night Mart';
      risk.innerHTML=exits.map((name,i)=>`<button data-exit="${i}">${i?'E':'C'} · ${name}</button>`).join('');
      describe();
      center();return;
    }
    const i=st.district;
    const danger=['Standard','Holdout','Standard','Exposed','Escort','High','High','Escort','High'][i];
    $('chart-goal').textContent=goals[i]+'  /  '+bosses[i];
    $('chart-risk').textContent=(state().blitz?'Blitz · 2× salvage':danger+' · 1× salvage')+'  /  Campaign unlock · '+weapons[i+10].name+(i===8?' + Frost Lance':'');
    $('chart-hint').textContent='Blue is you. Mint marks the objective. Tap open ground to pin a waypoint.';
    center();
  }
  function open(active){
    live=active;list.disabled=active;
    list.value=live?route(state()):state().startDistrict===255?0:state().startDistrict;
    refresh();panel.showModal();
  }
  $('chart-open').onclick=()=>open(false);$('pause-map').onclick=()=>open(true);
  $('chart-back').onclick=()=>panel.close();
  $('chart-use').onclick=()=>{panel.close();if(!live)select(+list.value)};
  $('chart-clear').onclick=()=>{pin=null;if(st.city)hint.textContent=cityHelp;draw()};
  panel.onclose=()=>points.clear();
  list.onchange=refresh;
  $('chart-scale').onclick=center;
  function scale(factor){zoom=cap(zoom*factor,1,4);draw()}
  $('chart-more').onclick=()=>scale(1.5);$('chart-less').onclick=()=>scale(1/1.5);
  map.onwheel=e=>{e.preventDefault();scale(e.deltaY<0?1.2:1/1.2)};
  map.onpointerdown=e=>{
    if(points.size>=2)return;
    map.setPointerCapture(e.pointerId);
    points.set(e.pointerId,{x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY});
    drag=points.size>1;
  };
  map.onpointermove=e=>{
    const p=points.get(e.pointerId);if(!p)return;
    if(points.size===2){
      const [a,b]=points.values(),q=p===a?b:a;
      const dist=Math.hypot(p.x-q.x,p.y-q.y);
      if(dist>6)scale(Math.hypot(e.clientX-q.x,e.clientY-q.y)/dist);
    }else if(drag||Math.hypot(e.clientX-p.ox,e.clientY-p.oy)>5){
      drag=true;
      const s=st.worldW/map.getBoundingClientRect().width/zoom;
      cx-=(e.clientX-p.x)*s;cy-=(e.clientY-p.y)*s;draw();
    }
    p.x=e.clientX;p.y=e.clientY;
  };
  map.onlostpointercapture=map.onpointercancel=e=>points.delete(e.pointerId);
  map.onpointerup=e=>{
    if(!points.delete(e.pointerId)||drag)return;
    const b=map.getBoundingClientRect(),x=cx+((e.clientX-b.left)/b.width-.5)*st.worldW/zoom,
      y=cy+((e.clientY-b.top)/b.height-.5)*st.worldH/zoom;
    if(st.city){
      const label=labels.find(l=>Math.abs(x-l.x)<=l.half&&Math.abs(y-l.y)<=55*st.worldW/3000/zoom);
      if(label?.exit!=null){exit(label.exit);return}
      const site=label?.site||buildingAt(st.layout,x,y);
      if(site){entrance(site);return}
      const i=st.exits.points.findIndex(([u,v])=>Math.hypot(u-x,v-y)<=st.exits.radius);
      if(i>=0){exit(i);return}
      if(Math.min(x,y,st.worldW-x,st.worldH-y)<38){hint.textContent='Sealed perimeter · stay inside the quarantine line.';return}
      const fixed=st.layout.sites.find(s=>s.access==='sealed'&&s.parts.some(i=>{
        const o=st.obstacles[i];
        return x>=o.x&&x<=o.x+o.w&&y>=o.y&&y<=o.y+o.h;
      }));
      if(fixed){hint.textContent=fixed.reason;return}
    }
    if(x<18||x>st.worldW-18||y<18||y>st.worldH-18||st.obstacles.some(o=>x>o.x-18&&x<o.x+o.w+18&&y>o.y-18&&y<o.y+o.h+18)){
      $('chart-hint').textContent='Blocked by cover. Tap open ground.';return;
    }
    pin={x,y,d:route(st)};
    if(st.city)describe();
    else hint.textContent='Waypoint pinned  /  '+Math.round(Math.hypot(x-st.px,y-st.py)*.05)+' m away';
    draw();
  };
  function compass(st,ctx,w,h,rotation){
    if(!pin||pin.d!==route(st))return;
    const dx=pin.x-st.px,dy=pin.y-st.py,d=Math.hypot(dx,dy);
    if(d<48&&!st.field.floor){pin=null;return}
    const a=Math.atan2(dy,dx)+rotation,rad=Math.min(w,h)*.19;
    ctx.save();ctx.translate(w/2+rad*Math.cos(a),h/2+rad*Math.sin(a));
    ctx.fillStyle='#ffdc70';ctx.strokeStyle='#201e15';ctx.lineWidth=2;ctx.rotate(a);
    ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(-5,7);ctx.lineTo(-5,-7);ctx.closePath();ctx.fill();ctx.stroke();ctx.rotate(-a);
    ctx.fillStyle='#071215e6';ctx.fillRect(-19,12,38,16);
    ctx.fillStyle='#ffdc70';ctx.font='bold 11px monospace';ctx.textAlign='center';ctx.fillText(Math.round(d*.05)+' m',0,24);ctx.restore();
  }
  return {compass};
}
