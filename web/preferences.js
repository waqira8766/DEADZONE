import {bindings,swapButton,padNames,padActions} from './gamepad.js';
import {switchLayout} from './layout.js';

const $=id=>document.getElementById(id);
const root=document.documentElement;
const defaults={
  limited:false,pad:true,padLayout:"Standard",padMap:"",deadzone:16,opacity:100,hudSize:100,display:'Full',palette:'Standard',contrast:false,
  shake:100,reduce:matchMedia('(prefers-reduced-motion:reduce)').matches,haptics:false,largeText:false,reach:'Center',
  master:90,music:35,ambience:70,effects:100,scale:100,shadow:'Auto',particles:'Auto',battery:false,
  fps:'60',monitor:false,tips:false,cross:'Classic',reticle:'Mint',fov:0,
  streak:true,dps:false,numbers:true,profile:'Standard',gyro:'Off',gyroGain:100,still:false
};
export const prefs={...defaults};
try{
  const values=JSON.parse(localStorage.dzOptions);
  for(const k in defaults)if(typeof values?.[k]===typeof defaults[k])prefs[k]=values[k];
}catch{}
function save(){try{localStorage.dzOptions=JSON.stringify(prefs)}catch{}}
const icons={
 Input:'M4 8h16l2 10-5-3H7l-5 3z M8 10v4m-2-2h4m5 0h1m2-2h1',
 HUD:'M3 3h18v18H3z M3 8h18M9 8v13',
 Video:'M3 4h18v13H3z M8 21h8m-4-4v4',
 Sound:'M3 9h4l6-5v16l-6-5H3z M16 9q3 3 0 6m3-9q5 6 0 12',
 Aim:'M12 2v6m0 8v6M2 12h6m8 0h6M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0'
};
export function icon(name){
  const path=name==='Settings'?'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4h4v4H7zM13 10h4v4h-4zM7 16h4v4H7z':icons[name];
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>';
}
export function notify(text){
  const toast=$('notice');
  ($('options').open?$('options'):document.body).append(toast);
  toast.textContent=text;toast.hidden=false;
  clearTimeout(notify.timer);notify.timer=setTimeout(()=>toast.hidden=true,2300);
}
export function setUpSettings({graphics,mix,gyro,benchmark}){
  for(const id of ['settings','pause-settings','sound'])
    $(id).insertAdjacentHTML('afterbegin',icon(id==='sound'?'Sound':'Settings'));
  const dialog=$('options'),done=$('save-options');
  const tabs=document.createElement('nav');
  tabs.setAttribute('aria-label','Settings categories');
  dialog.insertBefore(tabs,done);
  const panels={};
  function open(name){
    for(const [key,{panel,button}] of Object.entries(panels)){
      panel.hidden=key!==name;
      button.setAttribute('aria-pressed',String(name===key));
    }
    panels[name].panel.scrollTop=0;
  }
  for(const name in icons){
    const button=document.createElement('button'),panel=document.createElement('section');
    button.innerHTML=icon(name)+name;
    button.onclick=()=>open(name);
    panel.className='settings-body';
    button.setAttribute('aria-controls',panel.id='panel-'+name);
    panel.setAttribute('aria-label',name);
    tabs.append(button);dialog.insertBefore(panel,done);
    panels[name]={panel,button};
  }
  const group=name=>panels[name].panel;
  group('Input').append($('auto-fire'),$('fire-help'),$('view-setting'),$('view-guide'),$('touch-options'));
  group('Aim').append($('side-setting'),$('look-scale').previousElementSibling,$('look-scale'),$('ads-speed').previousElementSibling,$('ads-speed'));
  group('Video').append($('quality'));group('Sound').append($('audio-setting'));
  const controls={};
  function reflect(){
    root.style.setProperty('--hud-opacity',prefs.opacity/100);
    root.style.setProperty('--hud-size',prefs.hudSize/100);
    root.dataset.density=prefs.display;root.dataset.palette=prefs.palette;
    root.classList.toggle('large-text',prefs.largeText);
    root.dataset.reach=prefs.reach;
    root.classList.toggle('contrast',prefs.contrast);root.classList.toggle('quiet',prefs.reduce);
    $('frame-chart').hidden=!prefs.monitor;
    for(const [key,fn] of Object.entries(controls))fn();
  }
  function changed(key){
    save();reflect();
    if(['scale','shadow','battery'].includes(key))graphics();
    if(['effects','ambience','music','master'].includes(key))mix();
    if(key==='profile')switchLayout(prefs.profile);
    if(key==='gyro')gyro();
    if(key==='haptics'&&prefs.haptics)navigator.vibrate?.(18);
  }
  function field(page,key,title,choices,unit='%'){
    const row=document.createElement('label');row.className='adjust';
    const label=document.createElement('span');label.textContent=title;
    const range=Array.isArray(choices)&&typeof choices[0]==='number';
    const input=document.createElement(range||!choices?'input':'select');
    input.id='pref-'+key;
    row.append(label,input);
    if(range){
      const out=document.createElement('output');
      input.type='range';[input.min,input.max,input.step]=choices;
      input.value=prefs[key];prefs[key]=+input.value;
      row.insertBefore(out,input);
      controls[key]=()=>{out.textContent=prefs[key]+unit;input.value=prefs[key]};
    }else if(choices){
      for(const item of choices)input.add(new Option(item,item));
      if(!choices.includes(prefs[key]))prefs[key]=defaults[key];
      controls[key]=()=>input.value=prefs[key];
    }else{
      input.type='checkbox';input.role='switch';
      controls[key]=()=>input.checked=prefs[key];
    }
    input.oninput=()=>{prefs[key]=range?+input.value:choices?input.value:input.checked;changed(key)};
    group(page).append(row);
  }
  function action(page,id,label,handler){
    const b=document.createElement('button');b.className='option';b.id=id;b.textContent=label;
    b.onclick=handler;group(page).append(b);return b;
  }
  field('Input','profile','Layout slot',['Standard','Precision','Custom']);
  field('Input','limited','Magazines on next hangar deployment');
  field('Input','pad','Gamepad');
  field('Input','padLayout','Gamepad layout',['Standard','Alternate','Custom']);
  field('Input','deadzone','Stick dead zone',[5,40,1]);
  const guide=document.createElement('p'),remap=document.createElement('details');
  const summary=document.createElement('summary');summary.textContent='Remap gamepad buttons';
  remap.className='pad-select';remap.append(summary);
  const selects=padActions.map((name,index)=>{
    const row=document.createElement('label'),select=document.createElement('select');
    row.className='adjust';row.textContent=name;
    for(const [i,button] of padNames.entries())select.add(new Option(button,i));
    select.onchange=()=>{swapButton(prefs,index,+select.value);changed('padLayout')};
    row.append(select);remap.append(row);return select;
  });
  const reset=document.createElement('button');
  reset.textContent='RESET BUTTONS';reset.className='option';
  reset.onclick=()=>{prefs.padMap='';prefs.padLayout='Standard';changed('padLayout')};
  remap.append(reset);group('Input').append(guide,remap);
  controls.padGuide=()=>{
    const map=bindings(prefs),name=i=>padNames[map[i]];
    guide.textContent=name(0)+' jumps, '+name(1)+' rolls. '+name(8)+' opens the kit. '+name(12)+' searches and throws. '+name(13)+' reloads or guards. In menus, navigate with the D-pad, select with A and close with B.';
    selects.forEach((el,i)=>el.value=String(map[i]));
  };
  field('Input','tips','Show camera tips');
  field('Input','haptics','Vibrate on damage');
  if(!navigator.vibrate){$('pref-haptics').disabled=true;$('pref-haptics').previousElementSibling.textContent='Vibration unavailable'}
  field('Aim','fov','Field of view offset',[-12,12,1],'°');
  field('Aim','cross','Reticle',['Classic','Dot','Open ring']);
  field('Aim','reticle','Center color',['Mint','White','Amber','Pink']);
  field('Aim','gyro','Gyroscope',['Off','Scoped','Always']);
  field('Aim','gyroGain','Gyro sensitivity',[20,200,5]);
  action('Aim','gyro-cal','CALIBRATE WHILE STILL',()=>gyro(true));
  field('HUD','display','Information',['Full','Compact','Minimal']);
  field('HUD','largeText','Large menu text');
  field('HUD','reach','Settings position',['Center','Left','Right']);
  field('HUD','opacity','Opacity',[45,100,5]);
  field('HUD','hudSize','Readout size',[85,115,5]);
  field('HUD','palette','Danger palette',['Standard','Blue and gold','Purple and lime']);
  field('HUD','contrast','High contrast');
  field('HUD','numbers','Damage numbers');
  field('HUD','streak','Kill streaks');
  field('HUD','dps','Damage per second');
  field('HUD','reduce','Reduce motion');
  field('HUD','shake','Camera shake',[0,100,5]);
  field('Video','fps','Frame limit',['30','45','60']);
  field('Video','scale','Resolution',[60,100,5]);
  field('Video','shadow','Shadows',['Auto','Off','On']);
  field('Video','particles','Effects',['Auto','Reduced','Full']);
  field('Video','battery','Battery saver');
  field('Video','still','Static hangar');
  field('Video','monitor','Frame graph');
  action('Video','start-benchmark','OPEN BENCHMARK',benchmark);
  field('Sound','master','Master',[0,100,5]);
  field('Sound','music','Music',[0,100,5]);
  field('Sound','ambience','Ambience',[0,100,5]);
  field('Sound','effects','Effects',[0,100,5]);
  switchLayout(prefs.profile);reflect();open('Input');
  const prev=$('settings').onclick;
  $('pause-settings').onclick=$('settings').onclick=()=>{prev();open('Input')};
  return reflect;
}

export function motionAim(pov,ready,refresh){
  let attached=false,last=0,bias=[0,0],samples=[],calibrating=0,timer;
  function stop(msg){
    removeEventListener('devicemotion',read);attached=false;last=calibrating=0;clearTimeout(timer);
    prefs.gyro='Off';save();refresh();if(msg)notify(msg);
  }
  function read(e){
    const r=e.rotationRate;
    if(!Number.isFinite(r?.beta)||!Number.isFinite(r?.gamma))return;
    clearTimeout(timer);
    const now=performance.now(),dt=Math.min(.04,(now-last)/1000);last=now;
    if(calibrating){
      samples.push([r.beta,r.gamma]);
      if(now-calibrating>1200){
        calibrating=0;
        bias=[0,1].map(i=>samples.reduce((a,v)=>a+v[i],0)/samples.length);
        notify('Gyroscope centered');
      }
      return;
    }
    if(!ready()||prefs.gyro==='Scoped'&&!pov.focus)return;
    const a=(screen.orientation?.angle??window.orientation??0)*Math.PI/180;
    const x=r.beta-bias[0],y=r.gamma-bias[1],k=dt*Math.PI/180*prefs.gyroGain/100;
    if(Math.hypot(x,y)>.35)pov.look((-y*Math.cos(a)+x*Math.sin(a))*k,(-x*Math.cos(a)-y*Math.sin(a))*k);
  }
  return async function enable(cal=false){
    if(prefs.gyro==='Off'){stop(cal?'Enable a gyro mode first':'');return}
    if(!window.DeviceMotionEvent)return stop('Motion sensors unavailable');
    try{
      if(!attached&&DeviceMotionEvent.requestPermission&&await DeviceMotionEvent.requestPermission()!=='granted')return stop('Motion access declined');
      if(prefs.gyro==='Off')return;
      if(!attached){attached=true;addEventListener('devicemotion',read);timer=setTimeout(()=>stop('No gyroscope data'),3500)}
      if(cal){samples=[];calibrating=performance.now();notify('Hold the phone still')}
    }catch{stop('Motion access unavailable')}
  };
}
