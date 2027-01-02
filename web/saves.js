import {issueFor} from './issue.js';

// Only profile progress crosses origins. Device layouts and graphics stay local.
const keys=['dzFusions','dzOptics','dzWorkshop','dz3d_evo_career','dzRecord1','dz05Unlocks','dzHero','dzStarter'];
const undoKey='dzRestorePoint1',autoKey='dzAutoSave1';
const uint=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const nums=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(x=>uint(x));
const str=s=>typeof s==='string'&&s.length<=160;
const validRecord=p=>p&&['xp','kills','combo','extracts','runs','sectors'].every(k=>uint(p[k]))&&
  Number.isFinite(p.duration)&&p.duration>=0&&nums(p.mastery,20)&&Array.isArray(p.log)&&p.log.length<=20&&p.log.every(m=>
    m&&uint(m.date,8640000000000000)&&uint(m.hero,5)&&uint(m.district,8)&&uint(m.grade,4)&&str(m.mode)&&
    typeof m.won==='boolean'&&['xp','score','kills','combo','cleared','earned','boss'].every(k=>uint(m[k]))&&
    Number.isFinite(m.seconds)&&m.seconds>=0&&nums(m.damage,21)&&nums(m.loot,7)&&
    Array.isArray(m.events)&&m.events.length<=48&&m.events.every(e=>Array.isArray(e)&&uint(e[0])&&str(e[1]))&&
    Array.isArray(m.unlocked)&&m.unlocked.every(str));
const validate={
  dzFusions:n=>uint(n,255),
  dzOptics:a=>nums(a,20)&&a.every(v=>v<=15),
  dzWorkshop:d=>d&&uint(d.balance)&&typeof d.blitz==='boolean'&&nums(d.ranks,4)&&d.ranks.every(x=>x<=3),
  dz3d_evo_career:d=>d&&uint(d.wave)&&uint(d.score)&&uint(d.kills),
  dzRecord1:validRecord,dz05Unlocks:n=>uint(n,9),dzHero:n=>uint(n,5),
  dzStarter:n=>uint(n,22)||n===254||n===255
};
function pack(){
  const data={};
  for(const k of keys){
    const raw=localStorage.getItem(k);
    if(raw!=null){
      const v=JSON.parse(raw);
      if(!validate[k](v))throw Error('Unreadable local progress');
      data[k]=v;
    }
  }
  return {game:'DEADZONE',version:1,time:Date.now(),data};
}
function read(raw){
  if(!raw||raw.length>300000)throw Error('Missing or oversized file');
  const obj=JSON.parse(raw);
  if(obj?.game!=='DEADZONE'||obj.version!==1||!uint(obj.time,8640000000000000)||!obj.data||
    typeof obj.data!=='object'||Array.isArray(obj.data)||
    !Object.entries(obj.data).every(([k,v])=>keys.includes(k)&&validate[k](v)))throw Error('Invalid save');
  return obj;
}
function describe(save){
  const d=save.data;
  return new Date(save.time).toLocaleString()+'  /  '+(d.dz05Unlocks||0)+' districts  /  '+(d.dzWorkshop?.balance||0)+' salvage  /  '+(d.dzRecord1?.runs||0)+' runs';
}
function replace(data){
  for(const k of keys){
    if(Object.hasOwn(data,k))localStorage.setItem(k,JSON.stringify(data[k]));
    else localStorage.removeItem(k);
  }
}
export function checkpoint(){
  try{localStorage.setItem(autoKey,JSON.stringify(pack()))}catch{}
}
export function transfers(parent){
  const make=(tag,label,click)=>{
    const el=document.createElement(tag);el.textContent=label;
    if(click)el.onclick=click;
    parent.append(el);return el;
  };
  make('p','Transfer campaign progress, workshop, records and mastery. City checkpoints, controls and graphics stay on this device.');
  const tools=make('div','');tools.className='save-tools';
  const area=make('textarea','');
  area.setAttribute('aria-label','Save data');area.placeholder='Paste a save here or open a JSON file';
  area.spellcheck=false;area.maxLength=300000;area.rows=3;
  const status=make('p','');status.setAttribute('role','status');
  let pending=null;
  const apply=make('button','Replace local progress and reload',()=>{
    if(!pending)return;
    let backup=null;
    try{
      backup=pack();
      localStorage.setItem(undoKey,JSON.stringify(backup));
      try{replace(pending.data)}catch(e){replace(backup.data);throw e}
      location.reload();
    }catch{
      status.textContent='Could not replace progress. Check your device storage.';
      apply.hidden=true;pending=null;
    }
  });
  apply.hidden=true;
  function clear(){pending=null;apply.hidden=true;status.textContent=''}
  function preview(raw){
    clear();
    try{
      pending=read(raw);
      status.textContent='Restore '+describe(pending)+'? Your current progress will be kept as an undo point.';
      apply.hidden=false;
    }catch{status.textContent='Invalid or unsupported save. No changes made.'}
  }
  area.oninput=clear;
  function button(label,action){tools.append(make('button',label,action))}
  button('Export',()=>{
    clear();
    try{
      const save=pack();area.value=JSON.stringify(save);
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([area.value],{type:'application/json'}));
      a.download='DEADZONE-'+save.time+'.json';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),8000);
      status.textContent='Save ready. Copy the text if downloads are unavailable.';
    }catch{status.textContent='Could not export your local save.'}
  });
  button('Copy',async()=>{
    clear();
    try{
      area.value=JSON.stringify(pack());area.select();
      try{await navigator.clipboard.writeText(area.value);status.textContent='Save copied.'}
      catch{status.textContent='Use Copy on the selected text.'}
    }catch{status.textContent='Could not read local storage.'}
  });
  const file=make('input','');file.type='file';file.accept='.json,application/json';file.hidden=true;
  file.onchange=async()=>{
    const item=file.files[0];file.value='';if(!item)return;
    try{area.value=item.size<=300000?await item.text():'';preview(area.value)}
    catch{clear();status.textContent='Unable to read this file.'}
  };
  button('Open file',()=>{clear();file.click()});
  button('Check save',()=>preview(area.value));
  for(const [key,label] of [[autoKey,'Pre-deployment checkpoint'],[undoKey,'Undo last restore']]){
    try{
      const raw=localStorage.getItem(key);if(!raw)continue;
      const b=make('button',label,()=>preview(raw));b.className='checkpoint';
      make('small',describe(read(raw)));
    }catch{}
  }
}

// Keep the City journal origin-local and entirely separate from profile JSON.
// Only a successful readback through Blood can move the head. Transactions
// also serialize writes from different tabs; a stale tab must not win.
export async function cityJournal(wasm){
  const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('deadzone-city',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('checkpoints');
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(Error('City storage busy'));
    req.onsuccess=()=>resolve(req.result);
  });
  db.onversionchange=()=>db.close();
  const view=s=>new Uint8Array(wasm.memory.buffer,Number(s&0xffffffffn),Number(s>>32n));
  function restore(h,record){
    if(!(record?.bytes instanceof Uint8Array)||!uint(record.camera,3)||!Number.isFinite(record.yaw)||
       !Number.isFinite(record.pitch)||record.pitch<-.96||record.pitch>.5)return 0n;
    const span=wasm.dz_city_buffer(h,record.bytes.length);
    if(!span)return 0n;
    view(span).set(record.bytes);
    return wasm.dz_city_restore(h);
  }
  function phase(record){
    const probe=wasm.dz_new(1);
    try{
      const span=restore(probe,record);
      if(!span)return 0;
      const frame=view(span);
      record.hero=frame[5];
      // The frame header holds the receiver slot. Preview the variant only
      // when that receiver is still in hand at the saved checkpoint.
      record.gun=issueFor(record,frame[6])?.id??frame[6];
      return frame[4];
    }finally{wasm.dz_free(probe)}
  }
  const read=req=>new Promise((resolve,reject)=>{
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  const store=db.transaction('checkpoints').objectStore('checkpoints');
  const [head,a,b]=await Promise.all(['head',0,1].map(key=>read(store.get(key))));
  let rev=head?.rev??0,slot=head?.slot??1,current=null,recovered=false;
  if(head){
    if(!uint(rev)||!uint(slot,1))throw Error('Invalid City journal');
    for(const i of [slot,1-slot]){
      const candidate=[a,b][i],state=phase(candidate);
      if(!state)continue;
      recovered=i!==slot;slot=i;
      current={...candidate,phase:state};
      break;
    }
    if(!current)throw Error('Unreadable City checkpoints');
  }
  let queue=Promise.resolve();
  function commit(record){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('checkpoints','readwrite'),store=tx.objectStore('checkpoints');
      const next=1-slot;
      let failure;
      tx.onabort=()=>reject(failure||tx.error||Error('City save interrupted'));
      tx.oncomplete=()=>{slot=next;rev++;current=record;recovered=false;resolve()};
      function after(request,fn){
        request.onsuccess=()=>{
          try{fn(request.result)}
          catch(e){failure=e;try{tx.abort()}catch{}}
        };
      }
      after(store.get('head'),latest=>{
        if((latest?.rev??0)!==rev)throw Error('City updated in another tab');
        store.put(record,next);
        after(store.get(next),saved=>{
          if(phase(saved)!==record.phase)throw Error('Invalid City checkpoint');
          record.hero=saved.hero;record.gun=saved.gun;
          // Once a run ends, neither slot should resurrect a pre-exit fight.
          if(record.phase===3||record.phase===5)store.put(record,slot);
          store.put({slot:next,rev:rev+1},'head');
        });
      });
    });
  }
  return {
    get recovered(){return recovered},
    get current(){return current},
    get active(){return current?.phase===1||current?.phase===2},
    restore(h){return restore(h,current)},
    save(h,phase,camera,yaw,pitch,starter){
      const span=wasm.dz_city_save(h);
      if(!span)return Promise.reject(Error('Invalid City state'));
      const record={bytes:view(span).slice(),phase,camera,yaw,pitch,starter};
      const task=queue.then(()=>commit(record));
      queue=task.catch(()=>{});
      return task;
    }
  };
}
