// All combat cues are projections of the current simulation state.
export function fieldEffects(T,camera,ctx){
  const point=new T.Vector3(),tau=Math.PI*2;
  let vignette,lastW=0,lastH=0,previous=0;
  const accents=['#ffb151','#ff6454','#59dfff','#ff8238','#77ffce','#b0e8ff'];
  function project(x,y,h=.045){
    point.set(x*.05,h,y*.05).project(camera);
    point.x=(point.x+1)*.5*lastW;point.y=(1-point.y)*.5*lastH;
    return point;
  }
  function circle(x,y,r,color,amount=1,width=2,ratio=.79){
    ctx.beginPath();ctx.ellipse(x,y,r,r*ratio,0,-Math.PI/2,-Math.PI/2+tau*amount);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function ground(x,y,r,color,amount,width){
    const p=project(x,y);
    if(p.z>1)return;
    // Project the perimeter itself so contact and warning rings also fit the close camera.
    ctx.beginPath();
    for(let i=0;i<=40;i++){
      const theta=tau*i*amount/40-Math.PI/2;
      const q=project(x+r*Math.cos(theta),y+r*Math.sin(theta));
      if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);
    }
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function light(x,y,r,hex){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,hex+'c8');g.addColorStop(.35,hex+'52');g.addColorStop(1,hex+'00');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function draw(st,w,h){
    if(lastW!==w||lastH!==h){
      lastW=w;lastH=h;
      vignette=ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*.16,w/2,h/2,Math.hypot(w,h)*.54);
      vignette.addColorStop(0,'#030c1600');vignette.addColorStop(.66,'#030c1618');vignette.addColorStop(1,'#020a15a8');
    }
    ctx.save();ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
    ctx.lineCap='round';
    const skill=accents[st.heroId],t=st.timeS;
    const center=project(st.px,st.py);
    const cx=center.x,cy=center.y;
    ground(st.px,st.py,23,'#06131988',1,3);
    ground(st.px,st.py,23,st.powerT>0?skill:'#94feddb3',1,1.2);
    if(st.powerT>0){
      const elapsed=5-st.powerT;
      ground(st.px,st.py,29+2*Math.sin(9*t),skill,st.powerT/5,2);
      if(elapsed<.58){
        ctx.globalAlpha=1-elapsed/.58;
        ground(st.px,st.py,25+elapsed*474,skill,1,5);
        ctx.globalAlpha=1;
      }
    }
    if(st.dashT>0){
      ctx.strokeStyle='#8effeda8';ctx.lineWidth=2;
      for(const side of [-1,1]){
        const x=st.px+st.pvy*.014*side,y=st.py-st.pvx*.014*side;
        const a=project(x,y,.55);ctx.beginPath();ctx.moveTo(a.x,a.y);
        const b=project(x-st.pvx*.094,y-st.pvy*.094,.55);ctx.lineTo(b.x,b.y);ctx.stroke();
      }
    }
    const threats=Array(10).fill(null);
    for(const z of st.zombies){
      const d=Math.hypot(z.x-st.px,z.y-st.py);
      if(d>405&&z.kind<5)continue;
      const p=project(z.x,z.y,1);
      if(p.z>1||p.x<10||p.y<68||p.x>w-10||p.y>h-30){
        const a=Math.atan2(z.y-st.py,z.x-st.px)+(st.mapYaw||0);
        const i=(Math.floor((a+Math.PI)/tau*10)%10+10)%10;
        if(!threats[i]||threats[i].d>d||z.kind===6)threats[i]={a,d,kind:z.kind};
      }else if(z.kind>=5||z.kind===4&&d<195){
        ground(z.x,z.y,z.r*1.25,z.kind===6?'#ff452f':z.kind===5?'#de93ff':'#ff9249',1,2);
      }
    }
    for(const m of threats){
      if(!m)continue;
      const dx=Math.cos(m.a),dy=Math.sin(m.a);
      const r=Math.min((w/2-18)/(Math.abs(dx)+.0001),(dy<0?cy-91:h-cy-72)/(Math.abs(dy)+.0001));
      ctx.save();ctx.translate(cx+r*dx,cy+r*dy);ctx.rotate(m.a);
      ctx.globalAlpha=m.kind>=5?1:Math.min(.94,1.17-m.d/490);
      ctx.strokeStyle='#170f12';ctx.lineWidth=2;
      ctx.fillStyle=m.kind===6?'#ffb45d':m.kind===5?'#e19dff':'#ff785e';
      ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-4,-6);ctx.lineTo(-1,0);ctx.lineTo(-4,6);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore();
    }
    for(const zone of st.zones){
      if(zone.kind===3){
        ground(zone.x,zone.y,zone.r,'#ff4327',1,3);
        ground(zone.x,zone.y,zone.r*(1-zone.a),'#ffc385',1,2);
        const p=project(zone.x,zone.y);
        ctx.fillStyle='#ffddbc';ctx.font='20px Anton';ctx.textAlign='center';ctx.fillText('!',p.x,p.y+8);
      }else{
        ctx.globalAlpha=Math.min(.56,zone.a*2);
        ground(zone.x,zone.y,zone.r,['#ff913e','#67dfff','#ca88ff'][zone.kind],1,1.3);
        ctx.globalAlpha=1;
      }
    }
    for(const b of st.bullets){
      if(b.kind!==9&&b.kind!==4)continue;
      const p=project(b.x,b.y,1.25);
      if(p.z>1||p.x<0||p.y<0||p.x>w||p.y>h)continue;
      const x=p.x,y=p.y;
      const danger=b.kind===9||b.kind===4;
      const tint=b.kind===4?'#c5ff2f':b.kind===9?'#ff4427':b.kind===7?'#dd81ff':b.kind===5?'#ff4958':'#ffd284';
      if(danger){
        light(x,y,16,tint);circle(x,y,6.5,'#fff4ce',1,1.2,1);
      }
      const tail=project(b.x-b.vx*.028,b.y-b.vy*.028,1.25);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tail.x,tail.y);
      ctx.strokeStyle=tint+'83';ctx.lineWidth=danger?4:2;ctx.stroke();
    }
    for(const item of st.pickups){
      const p=project(item.x,item.y,.55+Math.sin(item.pulse)*.18);
      if(p.z>1||p.x<0||p.y<0||p.x>w||p.y>h)continue;
      const color=['#5dfa98','#6acdfe','#ffcd3a','#ff7076','#e39afe','#ffa652','#ffda6b'][item.kind];
      ctx.globalAlpha=.32;
      light(p.x,p.y,item.kind<3?10:22,color);ctx.globalAlpha=1;
      if(item.kind>=3&&Math.hypot(item.x-st.px,item.y-st.py)<130){
        ctx.font='bold 10px monospace';ctx.textAlign='center';
        ctx.fillStyle='#081116dc';ctx.fillRect(p.x-22,p.y-31,44,14);
        ctx.fillStyle=color;ctx.fillText(['MEDKIT','MAGNET','NUKE','CACHE'][item.kind-3],p.x,p.y-20);
      }
    }
    if(st.stage===0){
      const relay=st.objectiveDone===st.objectiveGoal;
      const value=relay?st.relay:st.targetProgress;
      const d=Math.hypot(st.px-st.targetX,st.py-st.targetY);
      const color=relay?'#ffc46c':'#79ffd2';
      if(value>0)ground(st.targetX,st.targetY,st.targetRadius*.85,color,value,5);
      let dest=project(st.targetX,st.targetY);
      if(dest.z>1||dest.x<30||dest.x>w-30||dest.y<88||dest.y>h-90){
        const a=Math.atan2(st.targetY-st.py,st.targetX-st.px)+(st.mapYaw||0);
        dest={x:cx+89*Math.cos(a),y:cy+89*Math.sin(a)};
      }
      ctx.textAlign='center';ctx.font='bold 11px Plex, monospace';
      const label=d<st.targetRadius?Math.floor(value*100)+'%':Math.round(d*.05)+' m';
      const x=dest.x,y=d<st.targetRadius?cy-76:dest.y-11;
      ctx.fillStyle='#06141ce0';ctx.fillRect(x-23,y-10,46,20);
      ctx.fillStyle=color;ctx.fillText(label,x,y+4);
    }
    if(st.kills>previous&&st.combo>=2)light(cx,cy-15,22,'#ffbf4e');
    previous=st.kills;
    ctx.restore();
  }
  return draw;
}
