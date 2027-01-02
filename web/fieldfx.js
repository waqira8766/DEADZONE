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
  function ground(x,y,r,color,amount,width,height=.045){
    const p=project(x,y,height);
    if(p.z>1)return;
    // Project the perimeter itself so contact and warning rings also fit the close camera.
    ctx.beginPath();
    for(let i=0;i<=40;i++){
      const theta=tau*i*amount/40-Math.PI/2;
      const q=project(x+r*Math.cos(theta),y+r*Math.sin(theta),height);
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
    const floor=st.elevation*.05;
    const center=project(st.px,st.py,floor+.045);
    const cx=center.x,cy=center.y;
    if(!st.car?.time){
      ground(st.px,st.py,23,'#06131988',1,3,floor+.045);
      ground(st.px,st.py,23,st.powerT>0?skill:'#94feddb3',1,1.2,floor+.045);
    }
    if(st.field.floor){ctx.restore();return}
    if(st.powerT>0){
      const elapsed=5-st.powerT;
      ground(st.px,st.py,29+2*Math.sin(9*t),skill,st.powerT/5,2);
      if(elapsed<.58){
        ctx.globalAlpha=1-elapsed/.58;
        ground(st.px,st.py,25+elapsed*474,skill,1,5);
        ctx.globalAlpha=1;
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
      }else if(!(z.flags&224)&&(z.kind>=5||z.kind===4&&d<195)){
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
        // The world renderer owns the perimeter and contracting fuse in all
        // cameras. Keep a contrast wash and a centre marker on the map.
        ground(zone.x,zone.y,zone.r,'#160b1266',1,1);
        ctx.fillStyle=(st.danger||'#ff4327')+'1c';ctx.fill();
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
      const p=project(b.x,b.y,1.28+b.altitude*.05);
      if(p.z>1||p.x<0||p.y<0||p.x>w||p.y>h)continue;
      const x=p.x,y=p.y;

      // Keep hostile rounds readable against bright pavement. The tracer
      // and glow already follow the 3D projectile, including its altitude.
      circle(x,y,6.5,'#110b11c9',1,3.5,1);
      circle(x,y,6.5,b.kind===4?'#c5ff2f':st.danger||'#ff4939',1,1.6,1);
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
    if(st.stage===0&&!(st.city&&st.targetProgress>0)){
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
      const label=st.city&&!st.objectiveDone&&d<st.targetRadius?'LOOT':d<st.targetRadius?Math.floor(value*100)+'%':Math.round(d*.05)+' m';
      const x=dest.x,y=d<st.targetRadius?cy-76:dest.y-11;
      ctx.fillStyle='#06141ce0';ctx.fillRect(x-23,y-10,46,20);
      ctx.fillStyle=color;ctx.fillText(label,x,y+4);
    }
    if(st.kills>previous&&st.combo>=2)light(cx,cy-15,22,'#ffbf4e');
    previous=st.kills;
    ctx.restore();
  }
  let lastTime=-1,impact,impactAt=-Infinity,attackAt=-Infinity,bearing;
  const markers=[];
  // Incoming event angles are the attacker's travel direction, so rotate by
  // half a turn before converting world space to the active camera frame.
  draw.feedback=(st,w,h)=>{
    const time=st.runTimeS,danger=st.danger||'#ff4939';
    if(time<lastTime||st.field?.floor){impactAt=attackAt=-Infinity;impact=null}
    if(st.field?.floor){lastTime=time;return}
    if(time!==lastTime)for(const e of st.cues){
      if(e.kind===3&&(impactAt!==time||e.size===3)){impact=e;impactAt=time}
      if(st.hurtT>0&&(e.kind===5||e.kind===8)){bearing=e.angle+Math.PI;attackAt=time}
    }
    lastTime=time;
    ctx.save();
    ctx.textAlign='center';ctx.lineJoin=ctx.lineCap='round';
    if(st.hurtT>0){
      const edge=ctx.createRadialGradient(w*.5,h*.5,h*.19,w*.5,h*.5,Math.hypot(w,h)*.5);
      edge.addColorStop(0,danger+'00');edge.addColorStop(1,danger);
      ctx.fillStyle=edge;ctx.globalAlpha=Math.min(.72,st.hurtT*(st.reduced?1:2.4));
      ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;
    }
    if(time-attackAt<.74){
      const r=Math.min(w,h)*.21;
      ctx.save();ctx.translate(w*.5,h*.5);
      ctx.rotate(bearing+(st.immersive?-st.viewYaw-Math.PI/2:st.mapYaw||0));
      ctx.globalAlpha=Math.min(1,(.74-time+attackAt)*3);
      ctx.beginPath();ctx.arc(0,0,r,-.34,.34);
      ctx.strokeStyle='#12090f';ctx.lineWidth=8;ctx.stroke();
      ctx.strokeStyle=danger;ctx.lineWidth=5;ctx.stroke();
      ctx.beginPath();ctx.moveTo(r+14,0);ctx.lineTo(r+3,-7);ctx.lineTo(r+3,7);
      ctx.fillStyle='#fff7df';ctx.fill();ctx.restore();
    }
    const visible=p=>Math.abs(p.z)<1&&Math.abs(p.x)<.97&&Math.abs(p.y)<.94;
    if(!st.immersive&&impact&&time-impactAt<.18){
      const p=point.set(impact.x*.05,impact.size===3?1.79:1.2,impact.y*.05).project(camera);
      if(visible(p)){
        ctx.save();ctx.translate((p.x+1)*w*.5,(1-p.y)*h*.5);
        ctx.globalAlpha=Math.min(1,(.18-time+impactAt)*10);
        ctx.beginPath();
        const gap=st.reduced?4:4+Math.max(0,1-(time-impactAt)*14)*3;
        const length=impact.size===3?8:5;
        for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.moveTo(gap,gap);ctx.lineTo(gap+length,gap+length)}
        ctx.strokeStyle='#0c0b0b';ctx.lineWidth=4;ctx.stroke();
        ctx.strokeStyle=impact.size===3?'#ffc55b':'#efffff';ctx.lineWidth=2;ctx.stroke();ctx.restore();
      }
    }
    // Prioritise imminent attacks over ambient investigation. Cap the cost and
    // keep adjacent heads from covering each other in a dense horde.
    markers.length=0;
    ctx.font='bold 12px monospace';
    for(let priority=0;priority<2;priority++)for(const z of st.zombies){
      const flags=z.flags,active=flags&4?flags&64:flags&224,elite=z.kind>=5;
      if(markers.length>=12)break;
      if(z.culled||z.hp<=0||(!elite&&!active&&!(flags&16))||priority!==Number(!active&&z.kind!==6))continue;
      const dist=(z.x-st.px)**2+(z.y-st.py)**2;
      if(!elite&&dist>(active?500**2:215**2))continue;
      const p=point.set(z.x*.05,z.kind===6?4.16:z.kind>=2?3.84:2.85,z.y*.05).project(camera);
      if(!visible(p))continue;
      const x=(1+p.x)*w*.5,y=(1-p.y)*h*.5;
      const shield=z.kind===5&&(flags&16)&&!active;
      const half=shield?23:12;
      if(y<72||markers.some(m=>Math.abs(m.x-x)<m.half+half&&Math.abs(m.y-y)<22))continue;
      markers.push({x,y,half});
      const bright=active&64?'#8affd7':active?danger:elite?'#deb1ff':'#ffcb80';
      const glyph=active&64?'◎':active&32?'»':active&128?'!':shield?'ARMOR':elite?'◆':'?';
      ctx.beginPath();
      if(shield)ctx.roundRect(x-22,y-9,44,18,3);
      else{ctx.moveTo(x,y-10);ctx.lineTo(x+10,y);ctx.lineTo(x,y+10);ctx.lineTo(x-10,y);ctx.closePath()}
      ctx.fillStyle='#061018ec';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle=bright;ctx.stroke();
      ctx.fillStyle=bright;ctx.fillText(glyph,x,y+4);
      if(active&128){
        // The short fuse drains to contact even when the player cannot see
        // the floor in first-person view. No pulsing or camera movement.
        const fraction=Math.min(1,Math.max(0,(z.atkAnim-.55)/.45));
        ctx.fillStyle='#061018';ctx.fillRect(x-11,y-16,22,4);
        ctx.fillStyle=bright;ctx.fillRect(x-10*fraction,y-15,20*fraction,2);
      }
    }
    const message=st.lightNotice;
    if(message){
      ctx.font='bold 11px monospace';
      const y=h*.68,size=ctx.measureText(message).width+22;
      ctx.fillStyle='#06161bea';ctx.fillRect((w-size)/2,y-12,size,23);
      ctx.fillStyle='#a3ffdc';ctx.fillText(message,w/2,y+3);
    }
    ctx.restore();
  };
  return draw;
}
