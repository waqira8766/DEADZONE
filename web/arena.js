// A replay uses the same 3,600 inputs in every view, independent of frame pacing.
const views=['Wide','Close','Third person','First person'];
const round=n=>Math.round(n*100)/100;
export function arena({weapons,sectors,spawn,reset,step,pov,renderer,state}){
  const outer=document.createElement('aside');
  outer.id='lab';
  outer.innerHTML=`<style>
  #lab{position:fixed;top:22%;left:50%;transform:translateX(-50%);z-index:29;background:#08151aeb;border:1px solid #6e998e;color:#d7f3e9;padding:4px;font:11px Plex,monospace;width:max-content;max-width:96vw}
  #lab section{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:7px;max-height:48dvh;overflow:auto;touch-action:pan-y}
  #lab section[hidden]{display:none}
  #lab :is(input,button,select){background:#20353a;color:white;padding:7px;min-height:32px;font:inherit;max-width:41vw;border:1px solid #597471}
  #lab label{display:grid;gap:3px}#lab #go{background:#92efce;color:#15221e}#lab output{display:block;text-align:center;padding:3px}
  </style><button id="showlab">ARENA</button> <button id="resetlab">RESET</button> <button id="go">REPLAY 60s</button>
  <output></output><section hidden>
  <label>Seed<input id="seed" type="number" min="1" max="2147483647" value="1729"></label>
  <label>Count<input id="count" type="number" min="1" max="500" value="1"></label>
  <label>Weapon<select id="weapon"></select></label>
  <label>Infected<select id="kind"></select></label>
  <label>District<select id="lab-district"></select></label>
  <label>Weapon level<input id="lab-lv" type="number" min="1" max="36" value="1"></label>
  <label>Weather<select id="sky"></select></label>
  <label>View<select id="view"></select></label>
  <button id="reinforce">Add wave</button><button id="lab-boss">Add boss</button>
  <button id="apply">Apply & reset</button><button id="suite">All views · 4 min</button>
  <button id="report">Export JSON</button><button id="leave">Exit arena</button></section>`;
  document.body.append(outer);
  const get=id=>outer.querySelector('#'+id),panel=outer.querySelector('section'),readout=outer.querySelector('output');
  function options(id,list){
    list.forEach((name,i)=>{if(name)get(id).add(new Option(name,i))});
  }
  options('weapon',weapons.map((w,i)=>i===5||i===6?'':w.name));
  options('kind',['Walker','Runner','Brute','Spitter','Boomer','Elite']);
  options('lab-district',sectors);options('sky',['Rain','Dry','Fog']);options('view',views);
  get('view').value=pov.mode;
  let config,frames=[],ticks=0,prior=0,started=0,running=false,series=false,lastShow=0;
  const results=[];
  const integer=(id,limit)=>Math.min(limit,Math.max(1,Math.trunc(+get(id).value)||1));
  function begin(play=false,all=false,view=+get('view').value){
    config={district:+get('lab-district').value,level:integer('lab-lv',36),seed:integer('seed',2147483647),count:integer('count',500),kind:+get('kind').value,weapon:+get('weapon').value,weather:+get('sky').value,view};
    for(const id of ['seed','count','view'])get(id).value=config[id];
    get('lab-lv').value=config.level;
    running=play;series=all;started=prior=ticks=lastShow=0;frames=[];
    panel.hidden=true;
    reset(config);
    get('go').textContent=play?'STOP':'REPLAY 60s';
  }
  function add(boss){
    if(running)return;
    spawn(boss?6:+get('kind').value,boss?1:integer('count',500));
    panel.hidden=true;
  }
  get('reinforce').onclick=()=>add(false);
  get('lab-boss').onclick=()=>add(true);
  get('showlab').onclick=()=>{panel.hidden=!panel.hidden};
  get('resetlab').onclick=get('apply').onclick=()=>begin();
  get('go').onclick=()=>begin(!running);
  get('suite').onclick=()=>{results.length=0;begin(true,true,0)};
  get('leave').onclick=()=>location.replace(location.pathname);
  get('report').onclick=()=>{
    const a=document.createElement('a');a.download='deadzone-arena-1.7.json';
    a.href=URL.createObjectURL(new Blob([JSON.stringify(results,null,2)],{type:'application/json'}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
  function advance(now){
    if(!started){started=prior=now;return}
    const target=Math.min(3600,Math.floor((now-started)*.06));
    while(ticks<target){
      // Hold each input for six ticks at a time. Keep step lengths below the simulation clamp.
      const n=Math.min(6-ticks%6,target-ticks),k=Math.floor(ticks/6);
      const angle=Math.sin(k*.048)*Math.PI;
      pov.face(angle);
      step(n/60,.44*Math.cos(k*.15707963),.44*Math.sin(k*.15707963),angle,k%10<8);
      ticks+=n;
    }
  }
  function sample(now){
    const {render,memory}=renderer.info,st=state();
    if(now-lastShow>250){
      readout.textContent=(running?Math.floor(ticks/60)+'s · ':'')+st.zombies.length+' infected · '+render.calls+' draws · '+memory.textures+' tex';
      lastShow=now;
    }
    if(!running||!started||now===prior)return;
    frames.push([now-prior,render.calls,st.zombies.length,memory.geometries,memory.textures]);prior=now;
    if(ticks<3600)return;
    const ms=frames.map(f=>f[0]).sort((a,b)=>a-b);
    const peak=i=>Math.max(...frames.map(f=>f[i]));
    const entry={build:'1.11.0',camera:views[config.view],config,width:innerWidth,height:innerHeight,ratio:renderer.getPixelRatio(),agent:navigator.userAgent,
      seconds:round((now-started)/1000),ticks,frames:frames.length,fps:round(1000*frames.length/(now-started)),
      medianMs:round(ms[Math.floor(ms.length/2)]),p95Ms:round(ms[Math.floor(ms.length*.95)]),
      slowestMs:ms.slice(-5).reverse().map(round),peakCalls:peak(1),peakEnemies:peak(2),peakGeometry:peak(3),peakTextures:peak(4),kills:st.kills};
    results.push(entry);
    if(series&&config.view<3)begin(true,true,config.view+1);
    else{running=false;get('go').textContent='REPLAY 60s';readout.textContent=entry.fps+' FPS · export ready';lastShow=now+5000}
  }
  begin();
  if(new URLSearchParams(location.search).get('play')==='1')panel.hidden=false;
  return {get running(){return running},get weather(){return config.weather},advance,sample,results,abort(){if(running)begin()}};
}
