export function motorHud(toggle){
  const hud=document.getElementById('hud');
  const panel=document.createElement('div');
  panel.id='motor-hud';
  panel.hidden=true;
  panel.innerHTML=`
    <style>
      #motor-hud{
        --amber:#ffc16b;--edge:max(14px,env(safe-area-inset-bottom));
        position:absolute;left:50%;transform:translateX(-50%);bottom:calc(var(--edge) + 112px);
        display:flex;align-items:center;gap:10px;white-space:nowrap;pointer-events:none;
        color:var(--paper);background:#08161af2;border:1px solid #ffbe7066;border-radius:5px;
        box-shadow:0 3px 12px #0006;letter-spacing:.025em
      }
      #hud.driving :is(.hud-bot,#shoot-left,#focus-aim,#stance,#swap-side,#cycle-view,#gun-info,#pack,#field-actions,#endurance,#dash-track,#move-pad),
      #motor-hud [hidden],#motor-hud[hidden],#layout-panel #motor-hud,#hud.boss-shot #motor-hud,
      body:has(#ov-pause.show,dialog[open],#photo:not([hidden])) #motor-hud{display:none}
      #motor-hud button{
        display:flex;align-items:center;justify-content:center;gap:9px;min-height:44px;padding:4px 13px;
        pointer-events:auto;touch-action:manipulation;border:0;border-radius:4px;
        background:var(--amber);color:#211608;font:17px/1.1 Barlow,sans-serif;letter-spacing:.035em
      }
      #motor-hud button:active{filter:brightness(.88)}
      #motor-hud svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.8}
      #motor-hud strong{font:17px/1.1 Anton,sans-serif;text-transform:uppercase;letter-spacing:.07em}
      #motor-hud small{display:block;font:13px/1.1 Barlow,sans-serif;letter-spacing:.025em;margin-top:2px}
      #motor-hud.running{bottom:var(--edge);padding:3px 3px 3px 11px;border-color:#77f1cd66}
      #motor-hud.running:after{content:'';position:absolute;left:0;bottom:0;height:2px;width:var(--fuel);background:var(--amber)}
      #motor-hud.running button{background:var(--mint);color:#061d1c}
      #motor-hud .readout{font:12px/1.25 Plex,monospace}
      #motor-hud .readout small{color:#c3d5d2}
      #motor-hud time{font:22px/1 Anton,sans-serif;color:var(--amber);min-width:1.6em}
      #motor-hud b{color:var(--mint);font-weight:400}
      @media(max-width:650px){
        #motor-hud{bottom:calc(var(--edge) + 65px)}
        #motor-hud.running{gap:6px;padding-left:7px}
        #motor-hud button{padding-inline:9px}
        #motor-hud .readout{font-size:11px}
      }
      @media(any-pointer:coarse){
        #hud.ground #motor-hud.running{bottom:var(--bottom)}
      }
      /* Share the weapon row below the field kit, clear of both thumb zones. */
      @media(any-pointer:coarse) and (max-width:700px) and (min-height:500px),
            (any-pointer:coarse) and (max-width:499px){
        #hud.ground #motor-hud:not(.running){left:auto;right:var(--right);transform:none;bottom:var(--bottom)}
        #hud.ground:has(#motor-hud:not([hidden],.running)) #gun-info{
          left:var(--left);transform:none;max-width:calc(100% - var(--left) - var(--right) - 155px)
        }
      }
      @media(orientation:landscape) and (max-height:500px){
        #motor-hud:not(.running){bottom:calc(var(--edge) + 97px)}
        #motor-hud.running{bottom:var(--edge)}
      }
    </style>
    <time hidden></time>
    <div class="readout" hidden><b></b> km/h · <b></b> hits<small>Steer with movement</small></div>
    <button type="button" aria-keyshortcuts="E" title="Drive or exit: E · Hero ability: H">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/>
        <circle cx="12" cy="12" r="3"/><path d="M2 11h7m6 0h7M12 15v7"/></svg>
      <span><strong>Drive · E</strong><small>Ram the swarm · 60s</small></span>
      <span hidden>Exit [E]</span>
    </button>`;
  hud.append(panel);
  const button=panel.querySelector('button'),[wheel,drive,exit]=button.children;
  const timer=panel.querySelector('time'),readout=panel.querySelector('.readout');
  const [speed,hits]=readout.querySelectorAll('b');
  button.onclick=()=>{
    if(!panel.hidden&&!document.querySelector('#ov-pause.show,dialog[open],#photo:not([hidden])'))toggle();
  };
  return function sync(st){
    const car=st.car,running=car?.time>0;
    const hidden=st.phase!==1||!!st.paused||(!running&&!car?.ready);
    if(panel.hidden!==hidden)panel.hidden=hidden;
    if(hidden)return;
    if(panel.classList.contains('running')!==running){
      panel.classList.toggle('running',running);
      drive.hidden=running;
      wheel.toggleAttribute('hidden',running);
      exit.hidden=timer.hidden=readout.hidden=!running;
    }
    if(!running)return;
    const seconds=Math.ceil(car.time),kmh=Math.round(.18*Math.hypot(st.pvx,st.pvy));
    if(timer.textContent!==seconds+'s'){
      timer.textContent=seconds+'s';
      panel.style.setProperty('--fuel',Math.min(100,seconds/60*100)+'%');
    }
    if(speed.textContent!==String(kmh))speed.textContent=kmh;
    if(hits.textContent!==String(car.hits))hits.textContent=car.hits;
  };
}
