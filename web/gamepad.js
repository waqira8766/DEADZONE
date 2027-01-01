export function analog(ax,ay,dead){
 const radius=Math.hypot(ax,ay);
 if(radius<=dead)return [0,0];
 const f=Math.min(1,(radius-dead)/(1-dead))/radius;
 return [ax*f,ay*f];
}

export function controller(prefs,pov,focus){
 const state={x:0,y:0,fire:false,angle:null};
 let prev=[],aim=false;
 state.poll=(dt,phase,paused,blocked)=>{
   let gamepad;
   if(!blocked&&!document.hidden&&prefs.pad){
     try{gamepad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.mapping==='standard')}catch{}
   }
   const down=gamepad?gamepad.buttons.map(b=>b.pressed):[];
   const tap=i=>down[i]&&!prev[i];
   state.x=state.y=0;state.fire=false;state.angle=null;
   const active=phase===1&&!paused;
   if(aim&&(!down[6]||!active||!pov.active)){aim=false;focus(false)}
   if(gamepad){
     const click=id=>document.getElementById(id)?.click();
     const swap=prefs.padLayout==='Alternate';
     if(phase===1&&tap(9))click(paused?'btn-resume':'pause-btn');
     else if(active){
       const d=Math.min(.45,Math.max(.05,prefs.deadzone/100));
       const [x,y,u,v]=gamepad.axes;
       [state.x,state.y]=analog(x||0,y||0,d);
       const [a,b]=analog(u||0,v||0,d);
       if(pov.active){
         pov.look(a*dt*3,b*dt*2);
         if(down[6]&&!aim){focus(true);aim=true}
       }else if(a||b)state.angle=Math.atan2(b,a);
       state.fire=!!down[7]||state.angle!==null;
       if(tap(swap?1:0))click(pov.active?'jump':'btn-dash');
       if(tap(swap?0:1))click('btn-dash');
       if(tap(2)&&pov.active)click('stance');
       if(tap(3))click('gun-info');
       if(tap(4))click('cycle-view');
       if(tap(5))click('power');
     }else if(phase===2){
       const cards=document.querySelectorAll('#upg-stack button');
       for(let i=0;i<3;i++)if(tap(i))cards[i]?.click();
       if(tap(3))click('reroll');
     }
   }
   prev=down;
 };
 return state;
}
