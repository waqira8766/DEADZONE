import {supplyMark} from './stream.js';
// Show the next few seconds of danger. The full district remains available
// from the pause map. Transform the world once instead of rotating each blip.
export function radar(ctx,st,w,h,angle){
  const r=w<600?35:h<500?40:54;
  const x=w-14-r,y=(w<600?91:61)+r;
  const deck=st.field.floor;
  const scale=(r-3)/(deck?355:st.immersive?560:750);
  const dot=(x,y,n)=>ctx.fillRect(x-n*.5,y-n*.5,n,n);
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='#071316dc';ctx.strokeStyle='#93b8b193';ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.clip();
  ctx.strokeStyle='#abc3c32d';ctx.beginPath();ctx.arc(0,0,r*.5,0,Math.PI*2);
  ctx.moveTo(-r,0);ctx.lineTo(r,0);ctx.moveTo(0,-r);ctx.lineTo(0,r);ctx.stroke();
  ctx.rotate(angle);
  ctx.fillStyle='#80decd24';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,st.aim-.55,st.aim+.55);ctx.closePath();ctx.fill();
  ctx.fillStyle='#536669';
  const range=r/scale;
  if(deck){
    const room=st.layout.rooms[deck],dx=room.x-st.px,dy=room.y-st.py;
    ctx.strokeStyle='#8cb7b1';ctx.lineWidth=1.4;
    ctx.strokeRect((dx-160)*scale,(dy-110)*scale,320*scale,220*scale);
    ctx.fillStyle='#87f1ce';
    for(const s of [-1,1])for(let i=0;i<3;i++)
      ctx.fillRect((dx+105*s-26)*scale,(dy+32+i*26)*scale,52*scale,1.35);
    if(!(st.field.caches>>(3+deck)&1))supplyMark(ctx,dx*scale,(dy+70)*scale,deck===1?2:1,3);
  }else{
  for(const o of st.obstacles){
    const dx=o.x-st.px,dy=o.y-st.py;
    if(dx>range||dy>range||dx+o.w<-range||dy+o.h<-range)continue;
    ctx.fillRect(dx*scale,dy*scale,Math.max(1,o.w*scale),Math.max(1,o.h*scale));
  }
  if(st.layout)for(const [slot,o] of st.layout.lockers.entries()){
    if(st.field.searched>>>slot&1)continue;
    const x=(o.x+o.w/2-st.px)*scale,y=(o.y+o.h/2-st.py)*scale;
    if(x*x+y*y<(r-2)**2)supplyMark(ctx,x,y,o.supply,3.2);
  }
  for(const p of st.pickups)if(p.kind>=3){
    ctx.fillStyle=p.kind===3?'#ffc1b2':'#efdb79';dot((p.x-st.px)*scale,(p.y-st.py)*scale,3);
  }
  ctx.fillStyle='#e98940';
  for(const b of st.barrels)if(b.alive)dot((b.x-st.px)*scale,(b.y-st.py)*scale,2.4);
  const radius2=(r-4)**2;
  for(const z of st.zombies){
    let dx=(z.x-st.px)*scale,dy=(z.y-st.py)*scale,d2=dx*dx+dy*dy;
    const elite=z.kind>=5;
    if(d2>radius2){
      if(!elite)continue;
      const k=(r-4)/Math.sqrt(d2);dx*=k;dy*=k;
    }
    ctx.fillStyle=z.kind===6?'#ffbf63':elite?'#f4b8ee':st.danger;
    if(z.flags&160){ctx.strokeStyle=ctx.fillStyle;ctx.beginPath();ctx.arc(dx,dy,4.3,0,Math.PI*2);ctx.stroke()}
    dot(dx,dy,elite?5:2.7);
  }
  if(st.stage===0){
    const dx=st.targetX-st.px,dy=st.targetY-st.py;
    const k=Math.min(scale,(r-5)/Math.max(1,Math.hypot(dx,dy)));
    ctx.fillStyle=st.objectiveDone===st.objectiveGoal?'#ffbf68':'#82f7cd';
    ctx.strokeStyle='#0e1916';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(dx*k,dy*k,3.5,0,Math.PI*2);ctx.fill();ctx.stroke();
  }
  }
  ctx.rotate(st.aim);ctx.fillStyle='#f8ffff';ctx.beginPath();
  ctx.moveTo(6,0);ctx.lineTo(-4,-3.2);ctx.lineTo(-2,0);ctx.lineTo(-4,3.2);ctx.closePath();ctx.fill();
  ctx.restore();
}
