// Indices follow the standard browser mapping. A custom binding is a
// permutation, so choosing an occupied button swaps the two actions.
export const padNames=['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS','D-pad up','D-pad down','D-pad left','D-pad right'];
export const padActions=['Jump / dash','Roll','Crouch / slide','Next weapon','Camera','Ability / drive','Aim down sights','Fire','Field kit','Pause','Go prone','Flashlight','Search / throw','Reload / guard','Quick item 1','Quick item 2'];
const standard=padNames.map((_,i)=>i);
const alternate=[1,0,...standard.slice(2)];
let cachedKey,custom;
export function bindings(prefs){
  if(prefs.padLayout==='Alternate')return alternate;
  if(prefs.padLayout!=='Custom')return standard;
  if(custom&&prefs.padMap===cachedKey)return custom;
  cachedKey=prefs.padMap;
  const list=String(cachedKey||'').split(',').map(Number);
  custom=list.length===16&&new Set(list).size===16&&list.every(i=>Number.isInteger(i)&&i>=0&&i<16)?list:standard;
  return custom;
}
export function swapButton(prefs,index,button){
  const mapped=bindings(prefs).slice(),other=mapped.indexOf(button);
  if(other<0||!(index in mapped))return;
  [mapped[index],mapped[other]]=[button,mapped[index]];
  prefs.padMap=mapped.join(',');prefs.padLayout='Custom';
}

export function analog(ax,ay,dead){
 const radius=Math.hypot(ax,ay);
 if(radius<=dead)return [0,0];
 const f=Math.min(1,(radius-dead)/(1-dead))/radius;
 return [ax*f,ay*f];
}

export function controller(prefs,pov,focus,station,prone,toggleCar){
 const state={x:0,y:0,fire:false,angle:null};
 let prev=[],aim=false,promptMap;
 function hints(map){
   if(map===promptMap||!document.body)return;
   promptMap=map;
   const label=i=>padNames[i].replace('D-pad ','').replace('up','↑').replace('down','↓').replace('left','←').replace('right','→');
   for(const [id,i] of [['field-near',12],['release',12],['reload',13],['stow',13],['quick-a',14],['quick-b',15],['pack',8],['gun-info',3]]){
     const el=document.getElementById(id);
     if(!el)continue;
     if(map)el.dataset.pad=label(map[i]);else delete el.dataset.pad;
   }
   document.body.classList.toggle('with-pad',!!map);
 }
 state.poll=(dt,phase,paused,blocked,car)=>{
   let gamepad;
   if((!blocked||station?.open)&&!document.hidden&&prefs.pad){
     try{gamepad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping==='standard')}catch{}
   }
   const map=bindings(prefs);
   if(!blocked)hints(gamepad?map:null);
   station?.pad(gamepad);
   const capture=blocked&&!!station;
   if(blocked&&!capture)gamepad=null;
   const down=gamepad?gamepad.buttons.map(b=>b.pressed):[];
   const tap=i=>down[i]&&!prev[i];
   state.x=state.y=0;state.fire=false;state.angle=null;
   const active=phase===1&&!paused&&!blocked;
   if(aim&&(!down[map[6]]||!active||!pov.active)){aim=false;focus(false)}
   if(gamepad&&!blocked){
     const click=id=>document.getElementById(id)?.click();
     const press=i=>tap(map[i]);
     if(phase===1&&press(9))click(paused?'btn-resume':'pause-btn');
     else if(active){
       const d=Math.min(.45,Math.max(.05,prefs.deadzone/100));
        const [x,y,u,v]=gamepad.axes;
        [state.x,state.y]=analog(x||0,y||0,d);
        if(car?.time||car?.ready&&press(5)){
          if(press(5))toggleCar();
          prev=down;
          return;
        }
       const [a,b]=analog(u||0,v||0,d);
       if(pov.active){
         pov.look(a*dt*3,b*dt*2);
         if(down[map[6]]&&!aim){focus(true);aim=true}
       }else if(a||b)state.angle=Math.atan2(b,a);
       state.fire=!!down[map[7]]||state.angle!==null;
       if(press(0))click(pov.active?'jump':'btn-dash');
       if(press(1))click('btn-dash');
       if(press(2)&&pov.active)click('stance');
       if(press(3))click('gun-info');
       if(press(4))click('cycle-view');
        if(press(5))click('power');
       if(press(10)&&pov.active)prone?.();
       if(press(11))station?.key('KeyF');
       if(press(8))station?.key('KeyB');
       if(press(12))station?.key('KeyG');
       if(press(13))station?.key('KeyR');
       if(press(14))station?.key('Digit1');
       if(press(15))station?.key('Digit2');
     }else if(phase===2){
       const cards=document.querySelectorAll('#upg-stack button');
       for(let i=0;i<3;i++)if(tap(i))cards[i]?.click();
       if(tap(3))click('reroll');
     }else if(phase===4){
       if(tap(0))click('evac');
       if(tap(2)&&!document.getElementById('black-box')?.hidden)click('black-box');
       if(tap(3)&&!document.getElementById('continue')?.hidden)click('continue');
     }else if(phase===5||phase===3){
       if(tap(0))click('btn-retry');
       if(tap(1))click('btn-menu');
     }
   }
   prev=down;
 };
 return state;
}
