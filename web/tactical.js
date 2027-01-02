// Upper field gestures have their own touch IDs. Neither thumbstick can
// accidentally enter a pinch, even if its owner slides into the upper field.
export function tactical(T,camera,ctx){
  const points=new Map(),v=new T.Vector3();
  let heading=0,scale=1,lock=null,initial=null;
  function project(z,w,h){
    v.set(z.x*.05,z.kind===6?2.2:1.05,z.y*.05).project(camera);
    v.x=(1+v.x)*w/2;v.y=(1-v.y)*h/2;
    return v;
  }
  function pair(){
    const [a,b]=points.values();
    const x=b.x-a.x,y=b.y-a.y;
    return {d:Math.max(16,Math.hypot(x,y)),a:Math.atan2(y,x),heading,scale};
  }
  function start(t,h){
    if(t.clientY>h*.55&&!points.size)return false;
    if(points.size===2||t.clientY>h*.62)return false;
    points.set(t.identifier,{x:t.clientX,y:t.clientY,ox:t.clientX,oy:t.clientY,tap:true});
    if(points.size===2){
      for(const p of points.values())p.tap=false;
      initial=pair();
    }
    return true;
  }
  function move(t){
    const p=points.get(t.identifier);
    if(!p)return false;
    p.x=t.clientX;p.y=t.clientY;
    if(Math.hypot(p.x-p.ox,p.y-p.oy)>9)p.tap=false;
    if(points.size===2){
      const current=pair();
      scale=Math.max(.65,Math.min(1.5,initial.scale*initial.d/current.d));
      heading=initial.heading+current.a-initial.a;
    }
    return true;
  }
  function mark(x,y,st,w,h){
    if(st.field.floor||st.car?.time)return false;
    let closest=34,id=null;
    for(const z of st.zombies){
      const p=project(z,w,h),d=Math.hypot(p.x-x,p.y-y);
      if(p.z>=-1&&p.z<=1&&d<closest){closest=d;id=z.id}
    }
    lock=lock===id?null:id;
    return id!==null;
  }
  function end(t,cancel,st,w,h){
    const p=points.get(t.identifier);if(!p)return;
    if(!cancel&&p.tap)mark(p.x,p.y,st,w,h);
    points.delete(t.identifier);
  }
  function target(st){
    if(st.field.floor||st.car?.time)lock=null;
    if(lock===null)return;
    const z=st.zombies.find(z=>z.id===lock&&z.hp>0);
    if(!z)lock=null;
    return z;
  }
  function paint(st,w,h,left,right){
    const z=target(st);
    ctx.save();
    if(z){
      const p=project(z,w,h);
      ctx.translate(Math.max(20,Math.min(w-20,p.x)),Math.max(20,Math.min(h-20,p.y)));
      ctx.lineWidth=2;ctx.strokeStyle='#ffcf76';
      for(let i=0;i<4;i++){
        ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(-15,-6);ctx.lineTo(-15,-15);ctx.lineTo(-6,-15);ctx.stroke();
      }
      ctx.fillStyle='#ffcf76';ctx.font='bold 10px monospace';ctx.textAlign='center';ctx.fillText('LOCK',0,-20);
    }
    ctx.restore();
    if(!coarse.matches)return;
    const radius=Math.max(33,Math.min(w*.114,h*.12,54));
    for(const [i,s] of [left,right].entries()){
      if(i&&(st.field.floor||st.car?.time))continue;
      const x=i?w-radius-20:radius+20;
      const y=h-radius-(w<580?76:26);
      ctx.save();ctx.translate(s.id===null?x:s.ox,s.id===null?y:s.oy);
      ctx.strokeStyle=i?'#ffba83bd':'#a3ffe3b8';ctx.fillStyle='#09141960';ctx.lineWidth=1.5;
      const r=s.id===null?radius:56;
      ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.setLineDash([2,5]);ctx.beginPath();ctx.arc(0,0,r-5,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
      if(s.id!==null)ctx.translate(s.x-s.ox,s.y-s.oy);
      ctx.fillStyle=i?'#f5ac716e':'#a3ffe369';ctx.beginPath();ctx.arc(0,0,r*.39,0,Math.PI*2);ctx.fill();ctx.stroke();
      for(let j=0;j<4;j++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(0,4);ctx.lineTo(0,11);if(!i){ctx.moveTo(-4,7);ctx.lineTo(0,11);ctx.lineTo(4,7)}ctx.stroke()}
      ctx.restore();
    }
  }
  const coarse=matchMedia('(any-pointer:coarse)');
  function transform(x,y){
    const c=Math.cos(heading),s=Math.sin(heading);
    return [c*x+s*y,-s*x+c*y];
  }
  return {start,move,end,mark,paint,target,transform,get angle(){return heading},get zoom(){return scale},
    reset(){points.clear();lock=null;heading=0;scale=1},cancel(){points.clear()}};
}
