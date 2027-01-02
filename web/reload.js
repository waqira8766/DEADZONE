// Coordinates are relative to the trigger hand, +Z towards the muzzle.
// The simulation owns the clock, reserve and interruptions. Camera changes
// and checkpoint restores simply sample the same point in the action.
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
const empty=Object.freeze({lift:0,bank:0,pitch:0,reach:0,x:0,y:0,z:0,drop:0,slide:0,
  open:0,load:0,shell:false,shellX:0,turn:0,seat:0});
export function reloadPose(st,held){
  const f=st.field;
  if(!st.phase||held.blade||!f.reload||!f.duration||st.activeGun!==held.id)return empty;
  const t=1-f.reload/f.duration;
  const ramp=(a,b)=>ease((t-a)/(b-a));
  const pulse=(a,b,c,d)=>ramp(a,b)-ramp(c,d);
  const lift=pulse(0,.16,.84,1),reach=pulse(.025,.17,.85,.995);
  const weight=st.reduced?.42:1;
  const heavy=held.heavy,twin=held.issue===21;
  const open=pulse(.11,.28,.73,.86);
  const seat=pulse(.604,.65,.655,.71);
  const slide=pulse(.716,.796,.8,.87);
  let drop=pulse(.175,.373,.448,.65);
  let x=.041+drop*.128,y=-.103-drop*(heavy?.242:.212),z=.149+drop*.035;
  let pitch=-.25*lift+.06*seat,bank=-lift*(heavy?.43:.76);
  let load=0,shell=false,shellX=0,turn=0;
  const count=Math.max(1,Math.min(f.capacity-f.rounds,f.reserve));
  if(twin||held.id===1){
    // One trip from the shell carrier for each missing round, then close.
    const cycle=Math.max(0,Math.min(.99999,(t-.24)/.485))*count;
    const step=cycle%1;
    load=ease(step/.7);
    const hand=load-ease((step-.74)/.26);
    shell=t>=.24&&t<.725&&step<.78;
    shellX=twin?((f.rounds+Math.floor(cycle))%2===0?-.041:.041):0;
    x=.15+(shellX-.15)*hand;
    y=twin?-.127+.234*hand:-.24+.204*hand;
    z=twin?.07+.112*hand:.061+.117*hand;
    pitch=lift*(twin?-.24:.19);bank=lift*(twin?-.41:-1.04);
    drop=0;
    if(!twin){
      const pump=ramp(.725,.784);
      x*=1-pump;y+=(-.057-y)*pump;z+=(.376-.078*slide-z)*pump;
    }
  }else if(held.id===17){
    x=.177*open;y=.071-.18*drop;z=.048-.089*drop;turn=1-drop;
    bank=-.91*lift;
  }else if(held.bow||held.id===16){
    x=.068+.114*drop;y=.141+.079*drop;z=.19+.083*drop-.126*slide;
    pitch=.21*lift;bank=-.49*lift;
  }else{
    const charge=pulse(.662,.738,.86,.94)*(f.rounds===0?1:0);
    x+=(.104-x)*charge;y+=(.08-y)*charge;z+=(.095-.093*slide-z)*charge;
    turn=charge;
  }
  return {lift:lift*weight,bank:bank*weight,pitch:pitch*weight,reach,x,y,z,drop,
    slide:f.rounds===0||held.id===1?slide:0,open,load,shell,shellX,turn,seat};
}

export function supportGrip(v,held,restZ){
  const r=held.reload;
  const z=held.supportZ??restZ;
  const y=held.id===17?-.041:held.id>=16?-.034:.007;
  const x=held.id===17?.047:0;
  return v.set(x+(r.x-x)*r.reach,y+(r.y-y)*r.reach,z+(r.z-z)*r.reach);
}
