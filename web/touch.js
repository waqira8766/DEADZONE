// Each finger owns its original surface until release. No global "primary" pointer.
const $=id=>document.getElementById(id);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function preference(id,key,choices,initial){
  const el=$(id);
  let selected=initial;
  try{if(Object.prototype.hasOwnProperty.call(choices,localStorage[key]))selected=localStorage[key]}catch{}
  function show(){el.querySelector('b').textContent=choices[selected]}
  el.onclick=()=>{
    const values=Object.keys(choices);
    selected=values[(values.indexOf(selected)+1)%values.length];
    try{localStorage[key]=selected}catch{}
    show();
  };
  show();
  return ()=>selected;
}

export function tacticalInput({stick,pov,ready,focus,fire}){
  const pad=$('move-pad'),knob=$('move-knob');
  const sprint=preference('lock-setting','dzSprint',{on:'ON',off:'OFF'},'on');
  const aim=preference('aim-setting','dzAim',{tap:'TAP',hold:'HOLD'},'tap');
  const ads=$('ads-speed');
  try{ads.value=localStorage.dzADS||'53'}catch{}
  function sensitivity(){
    $('ads-value').textContent=ads.value+'%';
    pov.adsSpeed=Number(ads.value)/100;
  }
  sensitivity();
  ads.oninput=()=>{sensitivity();try{localStorage.dzADS=ads.value}catch{}};
  let extent=50,zoom=1,armed=false,locked=false;
  function show(x,y){
    knob.style.transform='translate3d('+x/zoom+'px,'+y/zoom+'px,0)';
  }
  function release(){
    locked=armed=false;
    stick.id=null;stick.mx=stick.my=0;
    pad.classList.remove('active','sprint','locked');
    pad.style.transform=knob.style.transform='';
  }
  function overPad(t){
    const r=pad.getBoundingClientRect();
    return Math.hypot(t.clientX-r.x-r.width/2,t.clientY-r.y-r.height/2)<=r.width*.5;
  }
  function start(t){
    release();
    const r=pad.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
    const fixed=r.width&&Math.hypot(t.clientX-cx,t.clientY-cy)<=r.width*.51;
    zoom=r.width/pad.offsetWidth||1;
    extent=r.width*.39||48;
    stick.ox=fixed?cx:t.clientX;stick.oy=fixed?cy:t.clientY;
    stick.id=t.identifier;
    pad.style.transform='translate3d('+(stick.ox-cx)/zoom+'px,'+(stick.oy-cy)/zoom+'px,0)';
    pad.classList.add('active');
    move(t);
  }
  function move(t){
    const x=t.clientX-stick.ox,y=t.clientY-stick.oy;
    const d=Math.hypot(x,y),u=d/extent;
    const length=clamp((u-.095)/.905,0,1);
    // Gentle near center for precise strafing. Reach full speed at the ring.
    const gain=length*(.68+.32*length)/(d||1);
    stick.mx=x*gain;stick.my=y*gain;
    const scale=Math.min(1,extent/(d||1));
    show(x*scale,y*scale);
    armed=sprint()==='on'&&y<-(armed?1.18:1.72)*extent&&Math.abs(x)<-y*.58;
    pad.classList.toggle('sprint',u>=.95&&y<-Math.abs(x));
    pad.classList.toggle('locked',armed);
  }
  function end(cancel){
    if(cancel||!armed){release();return}
    locked=true;stick.id=null;stick.mx=0;stick.my=-1;
    pad.style.transform='';
    show(0,-extent);
  }
  function look(dx,dy){
    const short=Math.min(innerWidth,innerHeight);
    pov.look(dx*3.7/short,dy*2.05/Math.min(innerHeight,short*1.55));
  }
  // Independent triggers allow left-index fire + right-thumb aiming. The
  // right trigger and the scope double as captured, edge-free look surfaces.
  const active=new Map();
  const buttons=[$('shoot'),$('shoot-left'),$('focus-aim')];
  for(const button of buttons){
    const scope=button.id==='focus-aim',fixed=button.id==='shoot-left';
    button.onpointerdown=e=>{
      if(!ready()||e.button!==0||active.has(button))return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      active.set(button,{id:e.pointerId,x:e.clientX,y:e.clientY});
      button.classList.add('pressed');
      if(scope)focus(aim()==='hold'||!pov.focus);
      else fire(true,true);
    };
    if(!fixed)button.onpointermove=e=>{
      const p=active.get(button);
      if(p?.id!==e.pointerId)return;
      look(e.clientX-p.x,e.clientY-p.y);
      p.x=e.clientX;p.y=e.clientY;
    };
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
      if(active.get(button)?.id!==e.pointerId)return;
      active.delete(button);
      button.classList.remove('pressed');
      if(scope){if(aim()==='hold')focus(false)}
      else fire(active.has(buttons[0])||active.has(buttons[1]),false,e.type==='pointercancel');
    };
    button.onclick=e=>{
      if(e.detail||!ready())return;
      if(scope)focus(!pov.focus);
      else fire(active.has(buttons[0])||active.has(buttons[1]),true);
    };
  }
  function reset(){
    release();
    for(const [el,p] of active){
      el.classList.remove('pressed');
      if(el.hasPointerCapture(p.id))el.releasePointerCapture(p.id);
    }
    active.clear();
  }
  return {start,move,end,reset,look,overPad,stopRun(){if(locked)release()}};
}
