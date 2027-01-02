import {library,unlock} from './fusions.js';
import {depots} from './depot.js';
import {kits} from './bench.js';
import {issueFor} from './issue.js';

export function configuration(prefs){
  // This fits in 53 significant bits. Only split at the WASM boundary.
  const packed=[0,1,9,10,11,12,13,14,15,16,17,18,19].reduce(
    (n,id,j)=>n+(kits[id]&15)*2**(1+4*j),1);
  return [packed%2**28,Math.floor(packed/2**28)];
}
const catalog=[
  ['Dressing',4,0,'Restore 42 HP and clear 60 exposure in 1.25 s. Take cover first.','M4 7h16v13H4zM8 7V4h8v3M12 10v7m-3.5-3.5h7'],
  ['Ballistic plate',12,2,'Fit 35 armor in 0.9 s. Holds up to 75.','M8 3h8l4 5-1 10-7 4-7-4L4 8zM8 10l4 2 4-2m-8 4 4 2 4-2'],
  ['Ammunition',6,1,'Add one magazine to each reserve.','M4 18V9l2-5 2 5v9m2 0V9l2-5 2 5v9m2 0V9l2-5 2 5v9M3 20h18'],
  ['Power cell',3,1,'Charge your ability by 45 points.','M7 5h10v16H7zM10 2h4m0 6-4 5h4l-4 5'],
  ['Scrap steel',2,0,'Combine scrap at the field bench.','M3 8l12-5 6 4-12 5zM3 12l6 4 12-5M3 16l6 4 12-5'],
  ['Cloth',1,0,'Salvage for dressings or incendiaries.','M4 16l9-12q6-3 8 5l-9 11q-6 5-8-4zM5 15q5-4 7 5M8 17l1 1'],
  ['Frag grenade',5,2,'Blast the area 7 m ahead of you.','M9 7h6l4 6-2 7H7l-2-7zM10 7V4h8l3 5M6 12h12M7 16h10M12 8v11'],
  ['Firebomb',3,1,'Ignite the ground 5.6 m ahead for 5 s.','M10 7h4v4l3 3v7H7v-7l3-3zM9 7h6M12 5q1-3 6-2M9 16h6']
];
const recipes={0:[0,2],1:[3,0],6:[2,1],7:[0,2]};
const hands=[0,1,2,3,6,7];
const glyph=i=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${catalog[i][4]}"/></svg>`;
const $=id=>document.getElementById(id);
function label(node,s){if(node.textContent!==s)node.textContent=s}
const roofs=[30,200,200,34,34,53,29,18,46,28,24,20,80,80,80];
const roomTasks=['','Open shutter','Close shutter','Up to roof','To basement','Street level','Search supplies'];
const roomGlyph=['','M3 20V4h18v16M4 8h16M4 12h16M8 19l4-4 4 4','M3 20V4h18v16M4 8h16M4 12h16M8 15l4 4 4-4',
  'M2 21h7v-5h6v-5h7M4 12l9-9m-7 0h7v7','M2 11h7v5h6v5h7M10 3l9 9m0-7v7h-7',
  'M4 21V3h11v5M9 13h13m-5-5 5 5-5 5M15 18v3H4','M3 8h18v12H3zM8 8V4h8v4M3 13h18M11 12h2v3h-2z'];
// City interaction IDs 32–61 index persistent supply slots, not the current
// render window or the global obstacle array.
const source=(st,i)=>i<32?st.obstacles[i]:st.layout.lockers[i-32];
const searched=(field,i)=>i<32?field.opened>>>i&1:field.searched>>>(i-32)&1;
export function fieldStation({T,scene,camera,action,atmosphere,state,weapons,icon,pause,ready}){
  const pack=$('pack'),dialog=document.createElement('dialog'),point=new T.Vector3();
  dialog.id='satchel';
  dialog.setAttribute('aria-label','Field kit');
  document.body.append(dialog);
  $('hud').insertAdjacentHTML('beforeend',`<div id="bio" hidden><span></span><button id="drive" hidden>Surge</button></div><div id="field-actions"><button class="quick" id="quick-a" hidden></button><button id="field-near"></button><button id="release" hidden>Throw</button><button id="stow" hidden>Cancel</button><button id="reload" aria-label="Reload or guard"></button><button class="quick" id="quick-b" hidden></button></div>
    <div id="field-note" role="status"></div>`);
  const near=$('field-near'),reload=$('reload'),note=$('field-note');
  let selected=0,page=0,sort=0,filter=0,nearby=-1,enabled=false,until=0,quick=[0,1],focusIndex=0;
  try{const q=JSON.parse(localStorage.dzQuick);if(q.length===2&&q.every(i=>hands.includes(i)))quick=q}catch{}
  const say=message=>{note.textContent=message;until=performance.now()+1800;note.hidden=false};
  const quickButtons=[$('quick-a'),$('quick-b')],bio=$('bio'),drive=$('drive');
  const bioLabel=bio.querySelector('span');
  for(let k=0;k<2;k++)quickButtons[k].onclick=()=>use(quick[k]);
  drive.onclick=()=>action(33);
  function bind(slot){
    if(!hands.includes(selected))return;
    quick[slot]=selected;
    try{localStorage.dzQuick=JSON.stringify(quick)}catch{}
    draw();
  }
  function open(tab=0){
    if(!enabled||dialog.open||!ready())return;
    pause(true);page=tab;draw();dialog.showModal();
  }
  function close(){if(dialog.open){dialog.close();pause(false)}}
  dialog.oncancel=e=>{e.preventDefault();close()};
  dialog.onkeydown=e=>{
    if(e.code==='KeyB'&&!e.repeat){e.preventDefault();e.stopPropagation();close()}
  };
  function use(i){
    const s=state(),old=s.field;
    if(old.floor&&i>=6)return say('Use throwables at street level');
    if(!old.bag[i])return say(catalog[i][0]+' · empty');
    if(i===0&&s.hp>=s.maxHp&&!s.exposure)return say('Health full');
    if(i===1&&old.armor>=75)return say('Armor full');
    if(i===2&&(!old.limited||old.reserve>=old.capacity*3&&s.wepLv.filter(Boolean).length===1))return say('Ammo full');
    if(i===3&&(s.energy>=100||s.powerT>0))return say('Power already charged');
    action(24,i);
    const f=state().field;
    if(f.bag[i]!==old.bag[i]||f.heal>old.heal||f.toss.state===1){close();return}
    say('Recover first');
  }
  const items=catalog.map((_,i)=>i);
  function draw(){
    const s=state(),{bag,armor}=s.field;
    const mass=bag.reduce((n,v,i)=>n+catalog[i][1]*v,0);
    const tabs=['Pack','Craft','Weapons','Fusions'];
    let content='';
    if(page===3){content=library(s,weapons)}else if(page===2){
      const guns=items.concat(Array.from({length:12},(_,i)=>8+i)).filter(i=>s.wepLv[i]&&i!==5&&i!==6);
      const name=i=>(issueFor(s,i)||weapons[i])[s.wepLv[i]>=6?'evo':'name'];
      content=`<div id="holster"><strong>${name(s.activeGun)}</strong>${guns.map((i,j)=>{
        const theta=j*2*Math.PI/guns.length;
        return `<button data-weapon="${i}" aria-label="${name(i)}" aria-pressed="${i===s.activeGun}" style="left:${50+36*Math.sin(theta)}%;top:${50-36*Math.cos(theta)}%">${icon(i)}<small>${name(i)}</small></button>`;
      }).join('')}</div>`;
    }else if(page===1){
      content=`<div class="craft-list">${[0,1,6,7].map(i=>{
        const [steel,cloth]=recipes[i],ok=bag[4]>=steel&&bag[5]>=cloth;
        return `<button data-make="${i}" ${ok?'':'disabled'}>${glyph(i)}<span>${catalog[i][0]}<small>${[steel?bag[4]+'/'+steel+' steel':'',cloth?bag[5]+'/'+cloth+' cloth':''].filter(Boolean).join('   ·   ')}</small></span><b>${ok?'Build +':'Need parts'}</b></button>`;
      }).join('')}</div>`;
    }else{
      const visible=items.filter(i=>!filter||(filter===1?bag[i]>0:hands.includes(i)));
      if(sort)visible.sort((a,b)=>sort===1?catalog[b][2]-catalog[a][2]:catalog[b][1]*bag[b]-catalog[a][1]*bag[a]);
      if(!visible.includes(selected)&&visible.length)selected=visible[0];
      const [name,wt,tier,description]=catalog[selected],usable=hands.includes(selected);
      content=`<div class="kit-body"><section><div class="kit-tools"><button data-filter>${['All items','In pack','Usable'][filter]} ▾</button><button data-sort>${['By type','By rarity','By weight'][sort]} ▾</button></div>
        <div class="kit-grid">${visible.map(i=>`<button data-item="${i}" class="tier${catalog[i][2]} ${bag[i]?'':'empty'}" aria-pressed="${i===selected}">${glyph(i)}<span>${catalog[i][0]}</span><em>${bag[i]}</em></button>`).join('')||'<p>Search a vehicle or crate.</p>'}</div></section>
        <aside class="tier${tier}"><small>${['STANDARD','SPECIAL','RARE'][tier]}   /   ${(wt*.1).toFixed(1)} kg</small><strong>${name}</strong><p>${description}</p>
        <div><button data-use ${bag[selected]&&usable&&!(s.field.floor&&selected>=6)?'':'disabled'}>Use</button><button data-drop ${bag[selected]?'':'disabled'}>Discard</button></div>
        <small>DRAG OR TAP TO ASSIGN</small><div>${quick.map((i,k)=>`<button data-bind="${k}" title="${catalog[i][0]}" ${usable?'':'disabled'}>${k+1} ${glyph(i)} ×${bag[i]}</button>`).join('')}</div></aside></div>`;
    }
    const surge=s.canDrive?'<button data-surge>Surge</button>':'';
    dialog.innerHTML=`<header><strong>Field kit</strong><span>${(mass/10).toFixed(1)} / 8 kg</span><span>${Math.ceil(armor)} armor</span><button data-close aria-label="Close field kit">×</button></header>
      <nav>${tabs.map((t,i)=>`<button data-tab="${i}" aria-pressed="${page===i}">${t}</button>`).join('')}<button data-light aria-pressed="${atmosphere.flashlight}">Lamp ${atmosphere.flashlight?'on':'off'}</button></nav>
      ${s.exposure>0?'<div class="fusion-tip">'+surge+'Exposure '+Math.floor(s.exposure)+'% · At 40%, Surge adds 25% exposure for 5 seconds of stronger attacks and faster movement. At 80%, bites hit harder. A dressing clears 60%.</div>':''}
      ${content}<output aria-live="polite">${page===3?'Damage includes the extra hits and burn from each fusion':page===2?'Choose a weapon to draw it':page===1?'Materials stay in your pack until you build':'Search marked vehicles and crates for supplies'}</output>`;
  }
  dialog.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if('close'in d)return close();
    if('surge'in d){close();action(33);return}
    if('tab'in d)page=+d.tab;
    if('light'in d)atmosphere.toggleFlashlight();
    if('weapon'in d){action(27,+d.weapon);close();return}
    if('filter'in d)filter=(filter+1)%3;
    if('sort'in d)sort=(sort+1)%3;
    if('item'in d)selected=+d.item;
    if('bind'in d)return bind(+d.bind);
    if('use'in d){use(selected);if(dialog.open)dialog.querySelector('output').textContent=note.textContent;return}
    let feedback='';
    if('drop'in d||'make'in d){
      const make='make'in d,i=make?+d.make:selected,n=state().field.bag[i];
      action(make?25:26,i);
      feedback=state().field.bag[i]===n?(make?'Pack or stack full':'Already in use'):(make?'Built ':'Discarded ')+catalog[i][0];
    }
    draw();if(feedback)dialog.querySelector('output').textContent=feedback;
  };
  let drag=null;
  dialog.onpointerdown=e=>{
    const b=e.target.closest('[data-item]');if(!b||!hands.includes(+b.dataset.item))return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,item:+b.dataset.item,b};b.setPointerCapture(e.pointerId);
  };
  dialog.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;
    drag.b.style.transform=`translate(${e.clientX-drag.x}px,${e.clientY-drag.y}px)`;
    drag.b.style.zIndex=3;drag.b.style.pointerEvents='none';
    for(const b of dialog.querySelectorAll('[data-bind]'))b.disabled=false;
  };
  dialog.onpointercancel=()=>{drag=null;draw()};
  dialog.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-bind]');
    const moved=!!drag.b.style.transform;selected=drag.item;drag=null;
    if(slot)bind(+slot.dataset.bind);else if(moved)draw();
  };
  function interact(){
    const task=state().field.roomAction;
    if(task){
      const old=state().field;
      action(34,task);
      const f=state().field;
      if(task===6)say(f.caches===old.caches?'No space for this supply':
        items.filter(k=>f.bag[k]>old.bag[k]).map(k=>'+1 '+catalog[k][0]).join('  ·  '));
      else if(task===2&&old.doors===f.doors)say('Clear the doorway');
      else if(f.floor!==old.floor)say(['Street level','Rooftop lookout','Shelter basement'][f.floor]);
      return;
    }
    if(state().field.floor)return;
    if(nearby<0){atmosphere.togglePower();return}
    const i=nearby,old=state().field.bag;
    action(23,i);
    const f=state().field;
    say(searched(f,i)?items.filter(k=>f.bag[k]>old[k]).map(k=>'+'+(f.bag[k]-old[k])+' '+catalog[k][0]).join('  ·  '):'No space for this supply');
  }
  $('release').onclick=()=>action(31);
  $('stow').onclick=()=>action(32);
  pack.onclick=()=>open();
  near.onclick=interact;
  reload.onclick=()=>{
    const s=state();
    if(s.activeGun===2)return action(28);
    if(!s.field.reserve)return say(s.field.bag[2]?'Use ammunition in your pack':'Loot supplies or survive the wave');
    action(22);
  };
  function key(code){
    if(!enabled)return false;
    if(state().field.toss.state===1){
      if(code==='KeyT'||code==='KeyG'){action(31);return true}
      if(code==='Escape'||code==='KeyR'){action(32);return true}
    }
    switch(code){
      case 'KeyB':open();break;
      case 'KeyI':if(!drive.hidden)drive.click();break;
      case 'Tab':open(2);break;
      case 'KeyR':reload.click();break;
      case 'KeyF':atmosphere.toggleFlashlight();break;
      case 'KeyG':interact();break;
      case 'Digit1':case 'Digit2':use(quick[+code.at(-1)-1]);break;
      default:return false;
    }
    return true;
  }
  let lastMask=0,previous=null;
  function sync(st,lab){
    if(!lab&&!st.city&&st.fusionMask!==lastMask){
      const earned=unlock(st.fusionMask&~lastMask);lastMask=st.fusionMask;
      if(earned)say('Fusion   /   '+earned);
    }
    enabled=st.phase===1&&st.stage!==2&&!lab&&!st.car?.time;
    pack.hidden=!enabled;
    const track=$('armor-track');
    track.hidden=!enabled||!st.field.armor;
    if(!track.hidden)track.style.setProperty('--missing',(100-st.field.armor*100/75)+'%');
    const a=st.field,blade=st.activeGun===2;
    const aiming=a.toss.state===1;
    bio.hidden=!enabled||!(st.exposure>0||st.drive>0||st.cooldown>0);
    drive.hidden=!enabled||!st.canDrive||aiming;
    if(!bio.hidden){
      bio.classList.toggle('urgent',st.exposure>=80);
      label(bioLabel,st.drive>0?'Surge  '+st.drive.toFixed(1)+'s':'Exposure  '+Math.floor(st.exposure)+'%'+(st.cooldown>0?'  /  '+Math.ceil(st.cooldown)+'s':st.exposure>=80?'  /  Treat':''));
    }
    for(let k=0;k<2;k++){
      const btn=quickButtons[k],item=quick[k],count=a.bag[item];
      btn.hidden=!enabled||aiming||!count||!!a.floor&&item>=6;
      if(!btn.hidden&&btn.current!==item*256+count){
        btn.current=item*256+count;
        btn.innerHTML=glyph(item)+'<small>'+count+'</small>';
        btn.setAttribute('aria-label',catalog[item][0]+' × '+count);
      }
    }
    $('release').hidden=$('stow').hidden=!enabled||!aiming;
    reload.hidden=aiming||(!enabled&&!(lab&&st.phase===1&&!blade))||(blade&&!!a.floor)||(!blade&&(!a.limited||!a.capacity));
    if(!reload.hidden){
      const dry=!blade&&!a.reserve&&!a.rounds;
      const ready=blade?1-a.guardCd/1.05:a.reload?1-a.reload/a.duration:a.rounds/a.capacity;
      const status=blade?(a.guard>0?'Guarding':(a.chain||0)+' / 3  ·  Guard'):
        dry?'Empty · 0 / 0':(a.reload?'Reload '+a.reload.toFixed(1)+'s  ':'')+a.rounds+' / '+a.reserve;
      label(reload,status);
      reload.setAttribute('aria-label',(blade?'Guard':'Reload')+' · '+status);
      reload.classList.toggle('low',!blade&&a.rounds<=a.capacity*.25);
      reload.classList.toggle('dry',dry);
      reload.style.setProperty('--ready',Math.round(100*ready)+'%');
      if(enabled&&previous?.phase===1&&previous.activeGun===st.activeGun&&!blade){
        if(dry&&(previous.field.rounds||previous.field.reserve))say(a.bag[2]?'Use pack ammo · B':'Out of ammo · Loot or switch weapons');
        if(a.rounds+a.reserve>previous.field.rounds+previous.field.reserve)say('Ammo +'+(a.rounds+a.reserve-previous.field.rounds-previous.field.reserve));
      }
    }
    previous=st;
    if(!enabled){near.hidden=note.hidden=true;until=0;return}
    note.hidden=performance.now()>until;
    if(a.heal>0){until=0;note.hidden=false;label(note,(a.using?'Fitting plate  ':'Treating wounds  ')+a.heal.toFixed(1)+' s')}
  }
  const active=[],place=depots(T,scene);
  function world(st,lab){
    place(st);
    active.length=0;nearby=-1;
    if(!enabled||lab)return;
    if(st.field.roomAction||st.field.floor){
      near.hidden=!st.field.roomAction;
      const task=st.field.roomAction;
      if(task&&near.dataset.room!==String(task)){
        near.dataset.room=task;
        near.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${roomGlyph[task]}"/></svg>${roomTasks[task]}`;
      }
      return;
    }
    if(near.hasAttribute('data-room'))near.removeAttribute('data-room');
    let best=Infinity;
    const count=Math.min(st.obstacles.length,32)+(st.layout?.lockers.length??0);
    for(let i=0;i<count;i++){
      const o=source(st,i);
      if(o.kind===1||o.kind===2||o.kind===6||searched(st.field,i))continue;
      if(o.kind===14&&(st.py>=o.y||st.px<o.x+12||st.px>o.x+o.w-12||st.py<=o.y-120))continue;
      const dx=Math.max(o.x-st.px,st.px-o.x-o.w,0),dy=Math.max(o.y-st.py,st.py-o.y-o.h,0),d=dx*dx+dy*dy;
      if(d>340**2)continue;
      if(dx<68&&dy<68&&d<best){nearby=i;best=d}
      active.push(i);
    }
    near.hidden=st.field.toss.state===1||nearby<0&&!st.nearSwitch;
    if(!near.hidden){
      const o=source(st,nearby),kind=o?.kind;
      const name=nearby>=32?['medical kit','armor','ammo'][o.supply]:nearby===29?'trauma kit':kind===14?'shelves':['crate','','','car','patrol','bus','','cache','crate','locker'][kind]||'cache';
      label(near,nearby>=0?'Search '+name:(st.lampPower?'Cut power':'Restore power'));
    }
  }
  function overlay(st,c,w,h){
    if(!enabled)return;
    c.save();c.lineWidth=1.6;c.shadowBlur=3;c.shadowColor='#000';
    for(const i of active){
      const o=source(st,i);
      if(o.kind===14)point.set((o.x+o.w/2)*.05,1.96,o.y*.05-.2);
      else point.set((o.x+o.w/2)*.05,roofs[o.kind]*.05+.58,(o.y+o.h/2)*.05);
      point.project(camera);
      if(Math.abs(point.x)>.94||Math.abs(point.y)>.84||Math.abs(point.z)>1)continue;
      const x=(point.x+1)*w*.5,y=(1-point.y)*h*.5;
      c.strokeStyle=i===nearby?'#fff1bc':'#e9c386b8';
      c.beginPath();c.moveTo(x-7,y-2);c.lineTo(x,y+3);c.lineTo(x+7,y-2);c.stroke();
      c.strokeRect(x-3,y-10,6,4);
    }
    const t=st.field.toss;
    if(t.state){
      const aiming=t.state===1;
      c.fillStyle=t.item===6?'#ffcf79':'#ff9265';
      const steps=aiming?20:0;
      for(let i=0;i<=steps;i++){
        const f=aiming?i/steps*t.end:t.age;
        point.set((t.x+f*t.dx)*.05,(1-f)*(t.z+172*f)*.05,(t.y+f*t.dy)*.05).project(camera);
        if(Math.abs(point.z)>1||Math.abs(point.x)>1||Math.abs(point.y)>1)continue;
        const x=(point.x+1)*w/2,y=(1-point.y)*h/2;
        c.beginPath();c.arc(x,y,aiming?(i===steps?6:1.85):5,0,Math.PI*2);
        c.fill();
        if(i===steps&&aiming){
          c.strokeStyle=c.fillStyle;c.beginPath();c.ellipse(x,y,14,7,0,0,Math.PI*2);c.stroke();
        }
      }
    }
    c.restore();
  }
  let previousButtons=[];
  function pad(gamepad){
    const buttons=gamepad?.buttons.map(b=>b.pressed)||[];
    const last=previousButtons;
    previousButtons=buttons;
    if(!dialog.open)return;
    const tap=i=>buttons[i]&&!last[i];
    if(tap(1)||tap(9))return close();
    const list=[...dialog.querySelectorAll('button:enabled')];if(!list.length)return;
    if(tap(12)||tap(14))focusIndex--;
    if(tap(13)||tap(15))focusIndex++;
    focusIndex=(focusIndex+list.length)%list.length;
    if(tap(12)||tap(13)||tap(14)||tap(15))list[focusIndex].focus();
    if(tap(0))list[focusIndex].click();
  }
  return {key,sync,world,overlay,pad,get open(){return dialog.open}};
}
