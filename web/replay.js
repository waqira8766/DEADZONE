// Keep only nearby actors and projectiles at 10 Hz. No saved video or framebuffers.
export function blackBox(){
  const frames=[];
  let raf=0,world=null;
  function stop(){cancelAnimationFrame(raf)}
  function reset(){stop();frames.length=0;world=null}
  function capture(st){
    if(!world||world.id!==st.district){
      world={id:st.district,blocks:st.obstacles};
      frames.length=0;
    }
    const near=(list,limit)=>{
      const data=[];
      for(const e of list){
        if(Math.abs(e.x-st.px)>535||Math.abs(e.y-st.py)>335)continue;
        data.push(Math.round(e.x),Math.round(e.y),e.kind);
        if(data.length>=limit*3)break;
      }
      return Int32Array.from(data);
    };
    frames.push({t:st.runTimeS,x:st.px,y:st.py,a:st.aim,hp:Math.max(0,Math.ceil(st.hp)),kills:st.kills,
      z:near(st.zombies,120),b:near(st.bullets,96)});
    if(frames.length>81)frames.shift();
  }
  function play(parent){
    stop();
    if(!frames.length)return;
    const c=document.createElement('canvas'),ctx=c.getContext('2d');
    c.width=840;c.height=418;
    const ctrl=document.createElement('div'),pause=document.createElement('button'),seek=document.createElement('input');
    ctrl.className='replay-controls';
    seek.type='range';seek.min=0;seek.max=frames.length-1;seek.value=0;
    seek.setAttribute('aria-label','Replay position');
    pause.textContent='Pause';ctrl.append(pause,seek);parent.append(c,ctrl);
    const legend=document.createElement('small');
    legend.textContent='Mint arrow  /  survivor     •     Red  /  infected     •     Gold  /  shots';
    parent.append(legend);
    let i=0,start=performance.now(),playing=true;
    function draw(){
      const f=frames[i];seek.value=i;
      ctx.fillStyle='#081317';ctx.fillRect(0,0,c.width,c.height);
      ctx.save();ctx.translate(420-f.x,209-f.y);
      ctx.fillStyle='#193236';
      for(let x=Math.floor(f.x/50)*50-450;x<f.x+450;x+=50)ctx.fillRect(x,f.y-209,1,418);
      for(let y=Math.floor(f.y/50)*50-250;y<f.y+250;y+=50)ctx.fillRect(f.x-420,y,840,1);
      ctx.fillStyle='#2b4147';ctx.strokeStyle='#5b7074';
      for(const o of world.blocks){
        ctx.fillRect(o.x,o.y,o.w,o.h);ctx.strokeRect(o.x,o.y,o.w,o.h);
      }
      ctx.strokeStyle='#76e8c9';ctx.lineWidth=3;ctx.beginPath();
      for(let j=0;j<=i;j++)ctx.lineTo(frames[j].x,frames[j].y);
      ctx.stroke();
      for(let j=0;j<f.z.length;j+=3){
        const kind=f.z[j+2];
        ctx.fillStyle=kind>=5?'#f69965':'#ef665d';
        ctx.beginPath();ctx.arc(f.z[j],f.z[j+1],kind===6?24:kind===5?15:9,0,Math.PI*2);ctx.fill();
      }
      ctx.fillStyle='#ffcb6a';
      for(let j=0;j<f.b.length;j+=3)ctx.fillRect(f.b[j]-3,f.b[j+1]-3,6,6);
      ctx.translate(f.x,f.y);ctx.rotate(f.a);ctx.fillStyle='#7affd4';ctx.beginPath();
      ctx.moveTo(22,0);ctx.lineTo(-15,14);ctx.lineTo(-9,0);ctx.lineTo(-15,-14);ctx.fill();
      ctx.restore();ctx.fillStyle='#081215dc';ctx.fillRect(0,0,840,46);
      ctx.font='22px Plex,monospace';ctx.fillStyle='#f9eee3';
      ctx.fillText('T − '+(frames.at(-1).t-f.t).toFixed(1)+'s',18,31);
      ctx.fillText(f.hp+' HP   /   '+f.kills+' KILLS',530,31);
    }
    function update(){
      const elapsed=(performance.now()-start)/1000;
      const prev=i;
      while(i<frames.length-1&&frames[i+1].t-frames[0].t<=elapsed)i++;
      if(i!==prev)draw();
      if(i<frames.length-1)raf=requestAnimationFrame(update);
      else{playing=false;pause.textContent='Replay'}
    }
    seek.oninput=()=>{stop();playing=false;i=+seek.value;pause.textContent='Play';draw()};
    pause.onclick=()=>{
      stop();playing=!playing;
      pause.textContent=playing?'Pause':'Play';
      if(playing){
        if(i===frames.length-1)i=0;
        start=performance.now()-1000*(frames[i].t-frames[0].t);
        draw();update();
      }
    };
    draw();update();
  }
  return {capture,play,reset,stop};
}
