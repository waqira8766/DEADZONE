// Short, spatial event layers. All voices share the existing effects and
// ambience controls. The simulation clock prevents repeats on paused frames.
export function soundStage(){
  let last=null,nextFoot=0,nextThreat=0,left=false,echo,send,indoor=0;
  const winding=new Set();
  function update(s,ctx,fx,ambient,noise,yaw,wet=0){
    if(!noise||ctx.state!=='running')return;
    const t=ctx.currentTime,clock=s.runTimeS;
    if(!last||clock<last.runTimeS||s.district!==last.district){
      nextFoot=nextThreat=clock;winding.clear();last=s;return;
    }
    if(!echo){
      echo=ctx.createDelay(.25);echo.delayTime.value=.075;
      const filter=ctx.createBiquadFilter();filter.frequency.value=1550;
      send=ctx.createGain();send.gain.value=0;
      echo.connect(filter);filter.connect(send);send.connect(fx);
    }
    function layer(freq,level,duration,pan=0,rate=1,delay=0,bus=fx){
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain();
      src.buffer=noise;src.playbackRate.value=rate;
      filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=freq>950?1.25:.65;
      const at=t+delay;
      g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(level,at+.003);
      g.gain.exponentialRampToValueAtTime(.0001,at+duration);
      src.connect(filter);filter.connect(g);
      let out=g;
      if(pan&&ctx.createStereoPanner){
        out=ctx.createStereoPanner();out.pan.value=pan;g.connect(out);
      }
      out.connect(bus);if(indoor>.08&&bus===fx)out.connect(echo);
      src.start(at);src.stop(at+duration+.01);
    }
    const kit=s.field,prev=last.field;
    if(s.drive>last.drive){
      layer(106,.55,.52,0,.73);
      layer(315,.32,.45,.16,1.3,.088);
      layer(1790,.13,.53,-.13,.96,.16);
    }
    if(s.exposure>=80&&last.exposure<80){
      layer(96,.38,.29,0,.88);layer(133,.31,.21,0,.87,.22);
    }
    if(s.bossWarnT>last.bossWarnT){
      layer(94,.59,.67,0,.69);
      layer(285,.41,.55,-.2,.91,.07);
      layer(445,.27,.46,.26,.85,.24);
    }
    if(kit.reload>0&&prev.reload===0)layer(1740,.25,.08,-.3);
    if(kit.reload>0&&kit.reload<.32&&prev.reload>=.32){
      layer(740,.37,.105,-.22);layer(3250,.12,.055,-.3,1,.035);
    }
    if(kit.rounds>prev.rounds&&prev.reload>0&&s.activeGun===last.activeGun){
      layer(2480,.29,.12,.19);layer(930,.25,.084,.3,.93,.049);
    }
    if(kit.toss.state===2&&prev.toss.state===1)layer(1400,.155,.22,.32,.83);
    if(kit.heal>prev.heal)layer(kit.using?1350:3280,.16,.25,-.2,.63);
    if(kit.armor<prev.armor)layer(830,.37,.17,.2,.85);
    if(s.land>last.land)layer(170,.45,.23,0,.65);
    for(const e of s.cues)if(e.kind===9){
      layer(e.source===1?3960:1860,.28,.24,.16,.88);
      layer(540,.23,.12,-.25);
    }
    if(clock>=nextFoot){
      const speed=Math.hypot(s.pvx,s.pvy);
      const metal=s.elevation>0;
      let nearby=0;
      for(const o of s.obstacles){
        if(o.kind===2)continue;
        if(s.px>o.x-96&&s.px<o.x+o.w+96&&s.py>o.y-96&&s.py<o.y+o.h+96)nearby++;
      }
      indoor=Math.min(1,nearby*.38);
      send.gain.setTargetAtTime(indoor*.28,t,.15);
      nextFoot=clock+.16;
      if(speed>30&&!s.lift&&!s.mantle&&!s.roll&&!s.slide){
        left=!left;
        const pan=left?-.21:.21,strength=s.crouched?.055:.105;
        layer(metal?710:245,strength,.135,pan,left?.96:1.04,0,ambient);
        layer(wet>.25?2350:1180,strength*(.3+wet*.32),.17,pan,.8,.026,ambient);
        nextFoot=clock+Math.max(.225,Math.min(.48,59/speed));
      }
    }
    if(clock>=nextThreat){
      let best=480**2,target;
      for(const z of s.zombies){
        if(!(z.flags&160)){winding.delete(z.id);continue}
        if(winding.has(z.id))continue;
        const d=(z.x-s.px)**2+(z.y-s.py)**2;
        if(d<best){best=d;target=z}
      }
      if(target){
        if(winding.size>256)winding.clear();
        winding.add(target.id);
        const pan=Math.sin(Math.atan2(target.y-s.py,target.x-s.px)-yaw);
        const weight=(1-Math.sqrt(best)/540)*(target.kind>=5?.48:.29);
        layer(target.kind>=5?175:382,weight,.32,pan,.57);
        layer(1340,weight*.37,.22,pan,.7,.065);
        nextThreat=clock+.19;
      }else nextThreat=clock+.055;
    }
    last=s;
  }
  return {update};
}
