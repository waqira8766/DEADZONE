import {blockCode,supplyMark} from './stream.js';
// The preview uses a separate Blood slot. Opening the map never advances a run.
export function atlas({state,preview,select,names,goals,bosses,weapons}){
  const $=id=>document.getElementById(id),panel=$('atlas'),map=$('chart');
  const ctx=map.getContext('2d'),points=new Map(),list=$('chart-district');
  let st,pin=null,zoom=1,cx=0,cy=0,live=false,drag=false;
  const cap=(v,min,max)=>Math.max(min,Math.min(max,v));
  for(const [i,n] of names.entries())list.add(new Option('0'+(i+1)+' / '+n,i));
  list.add(new Option('City / Overpass',254));
  const route=s=>s.city?254:s.district;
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
        if(zoom>1||key===st.chunk){
          ctx.font=`bold ${w*18/map.width/zoom}px monospace`;
          ctx.textAlign='left';ctx.fillStyle=key===st.chunk?'#a9f6dc':'#7c9f9f';
          ctx.fillText(blockCode(key),x+24*r,y+64*r);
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
      for(const [slot,o] of st.layout.lockers.entries()){
        if(st.field.searched>>>slot&1)continue;
        supplyMark(ctx,o.x+o.w/2,o.y+o.h/2,o.supply,29*r);
      }
      ctx.lineWidth=7*r;ctx.strokeStyle='#ffbe68';
      for(const [i,[x,y]] of st.exits.points.entries()){
        ctx.beginPath();ctx.arc(x,y,st.exits.radius,0,Math.PI*2);ctx.stroke();
        ctx.font=`bold ${w*16/map.width/zoom}px monospace`;
        ctx.textAlign='center';ctx.fillStyle='#ffbe68';
        ctx.fillText(i?'E':'C',x,y-st.exits.radius-w*7/map.width/zoom);
      }
    }
    if(st.stage===0){
      ctx.strokeStyle='#6bffd1';ctx.lineWidth=9*r;ctx.beginPath();
      ctx.arc(st.targetX,st.targetY,st.targetRadius,0,Math.PI*2);ctx.stroke();
      dot(st.targetX,st.targetY,'#6bffd1',20);
    }
    dot(st.px,st.py,'#6acbff',47);dot(st.px,st.py,'#e8faff',23);
    if(pin&&pin.d===route(st)){
      ctx.strokeStyle='#ffdc70';ctx.lineWidth=8*r;ctx.setLineDash([30*r,20*r]);
      ctx.beginPath();ctx.moveTo(st.px,st.py);ctx.lineTo(pin.x,pin.y);ctx.stroke();ctx.setLineDash([]);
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
    $('chart-use').textContent=live?'BACK TO PAUSE':st.city?'SELECT CITY ›':'SELECT FREE RUN ›';
    if(st.city){
      $('chart-goal').textContent=st.objectiveDone?'Hold either exit for 12s':'Search the shelves inside Night Mart';
      $('chart-risk').textContent='C · Checkpoint   /   E · East exit   /   Limited ammo';
      $('chart-hint').textContent='Mint target · Gold ammo · Red dressings · Blue plates. Tap to pin a waypoint.';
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
  $('chart-clear').onclick=()=>{pin=null;draw()};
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
    if(x<18||x>st.worldW-18||y<18||y>st.worldH-18||st.obstacles.some(o=>x>o.x-18&&x<o.x+o.w+18&&y>o.y-18&&y<o.y+o.h+18)){
      $('chart-hint').textContent='Blocked by cover. Tap open ground.';return;
    }
    pin={x,y,d:route(st)};
    $('chart-hint').textContent='Waypoint pinned  /  '+Math.round(Math.hypot(x-st.px,y-st.py)*.05)+' m away';
    draw();
  };
  function compass(st,ctx,w,h,rotation){
    if(!pin||pin.d!==route(st))return;
    const dx=pin.x-st.px,dy=pin.y-st.py,d=Math.hypot(dx,dy);
    if(d<48){pin=null;return}
    const a=Math.atan2(dy,dx)+rotation,rad=Math.min(w,h)*.19;
    ctx.save();ctx.translate(w/2+rad*Math.cos(a),h/2+rad*Math.sin(a));
    ctx.fillStyle='#ffdc70';ctx.strokeStyle='#201e15';ctx.lineWidth=2;ctx.rotate(a);
    ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(-5,7);ctx.lineTo(-5,-7);ctx.closePath();ctx.fill();ctx.stroke();ctx.rotate(-a);
    ctx.fillStyle='#071215e6';ctx.fillRect(-19,12,38,16);
    ctx.fillStyle='#ffdc70';ctx.font='bold 11px monospace';ctx.textAlign='center';ctx.fillText(Math.round(d*.05)+' m',0,24);ctx.restore();
  }
  return {compass};
}
