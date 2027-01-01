import {checkpoint,transfers} from './saves.js';
import {missions} from './contracts.js';
import {blackBox} from './replay.js';

const $=id=>document.getElementById(id);
const num=v=>Math.round(v).toLocaleString();
const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const medals=[
  ['First contact','Take down ten infected',p=>p.kills>=10],
  ['Unbroken','Reach a 25-kill streak',p=>p.combo>=25],
  ['Detour','Survive five minutes',p=>p.duration>=300],
  ['Recovery team','Extract successfully',p=>p.extracts>0],
  ['Field test','Deal damage with ten weapon families',p=>p.mastery.filter(Boolean).length>=10],
  ['Area clear','Secure all nine districts in one run',p=>p.sectors>=9]
];
const rank=xp=>1+Math.floor(Math.sqrt(xp/100));
const threshold=level=>100*(level-1)**2;
const grades=['D','C','B','A','S'];
function node(parent,tag,text,css){
  const el=document.createElement(tag);
  if(text!=null)el.textContent=text;
  if(css)el.className=css;
  parent.append(el);
  return el;
}
function row(parent,name,value){
  const r=node(parent,'div',null,'entry');
  node(r,'span',name);node(r,'b',value);
  return r;
}
function bar(parent,n,max){
  const el=node(parent,'progress');el.max=Math.max(max,1);el.value=n;
}
function load(){
  try{
    const p=JSON.parse(localStorage.dzRecord1);
    if([p.xp,p.kills,p.combo,p.duration,p.sectors,p.extracts,p.runs].every(Number.isFinite)
      &&Array.isArray(p.mastery)&&p.mastery.length===20&&p.mastery.every(Number.isFinite)
      &&Array.isArray(p.log)&&p.log.every(m=>m&&Array.isArray(m.events)&&Array.isArray(m.damage)&&Array.isArray(m.loot)))return p;
  }catch{}
  return {xp:0,kills:0,combo:0,duration:0,sectors:0,extracts:0,runs:0,mastery:Array(20).fill(0),log:[]};
}
export function records(weapons,heroes,sectors,prefs,best){
  const file=$('file'),body=file.querySelector('section'),tabs=file.querySelector('nav'),footer=file.querySelector('footer');
  const p=load(),box=blackBox(),brief=$('inbound');
  const name=i=>weapons[i]?.name||'Skills & environment';
  const survivor=i=>heroes[i]?.name.split(' ')[0]||'Survivor';
  let run=null,last=null,session=false,stored=true,timer,viewed=null;
  function badge(){
    $('dossier').textContent='RANK '+String(rank(p.xp)).padStart(2,'0')+' ›';
  }
  badge();
  function dismiss(){clearTimeout(timer);brief.hidden=true}
  brief.onclick=dismiss;
  function alert(label){
    dismiss();
    if(prefs.reduce||prefs.display==='Minimal')return;
    brief.textContent=label+'   ×';
    brief.hidden=false;
    timer=setTimeout(dismiss,1850);
  }
  function save(st){
    const won=st.phase===5;
    const grade=won?4:st.cleared>=3||st.kills>=300?3:st.cleared||st.kills>=100?2:st.kills>=25?1:0;
    const xp=st.kills*2+st.cleared*120+(won?200:0);
    const m={date:Date.now(),hero:st.heroId,district:st.district,mode:st.contract?((st.contract&32?'HC / ':'')+missions[st.contract&3]+((st.contract&3)===3?' '+new Date(st.day*86400000).toISOString().slice(0,10):'')):st.endless?'Endless':st.blitz?'Blitz':st.startDistrict===255?'Campaign':'Free Run',
      won,grade,xp,score:st.score,kills:st.kills,combo:run.combo,seconds:st.runTimeS,cleared:st.cleared,
      loot:st.loot,earned:(st.contract&32)&&!won?0:st.earned,damage:st.damage.map(Math.round),boss:Math.round(st.bossDamage),events:run.events};
    const had=medals.map(a=>a[2](p));
    p.xp+=xp;p.runs++;p.kills+=m.kills;p.extracts+=Number(won);
    p.combo=Math.max(p.combo,m.combo);p.duration=Math.max(p.duration,m.seconds);p.sectors=Math.max(p.sectors,m.cleared);
    p.mastery=p.mastery.map((n,i)=>n+m.damage[i]);
    p.log.unshift(m);p.log.length=Math.min(p.log.length,20);
    m.unlocked=medals.filter((a,i)=>!had[i]&&a[2](p)).map(a=>a[0]);
    try{localStorage.dzRecord1=JSON.stringify(p);stored=true}catch{stored=false}
    badge();session=true;
    $('report-open').textContent='GRADE '+grades[grade]+'   /   +'+num(xp)+' XP   ·   MATCH REPORT ›';
  }
  function observe(st){
    last=st;
    if(!st.phase){run=null;dismiss();return}
    if(!run&&st.phase===1){
      if(!st.city)checkpoint();
      run={events:[],combo:0,district:-1,level:1,stage:-1,kills:0,objective:0,samples:[],next:0};
      box.reset();session=false;
    }
    if(!run)return;
    const t=st.runTimeS;
    function event(label){
      run.events.push([Math.floor(t),label]);
      if(run.events.length>48)run.events.splice(1,1);
    }
    if(st.district!==run.district){
      run.district=st.district;run.stage=-1;run.objective=0;
      event(sectors[st.district]);
      alert('0'+(st.district+1)+'  /  '+sectors[st.district].toUpperCase());
    }
    if(st.contract&&run.wave!==st.wave){
      run.wave=st.wave;
      if(st.stage===3)event('Wave '+st.wave+' / 6');
    }
    if(st.stage!==run.stage){
      if(st.stage===1){event('Boss contact');alert('BOSS CONTACT')}
      if(st.stage===2)event('District secured');
      run.stage=st.stage;
    }
    if(st.objectiveDone>run.objective){
      run.objective=st.objectiveDone;
      event('Objective '+st.objectiveDone+' / '+st.objectiveGoal);
    }
    if(st.level>run.level){event('Level '+st.level);run.level=st.level}
    if(st.kills>=run.kills+25){run.kills=Math.floor(st.kills/25)*25;event(run.kills+' kills')}
    run.combo=Math.max(run.combo,st.combo);
    if(t>=run.next||st.phase===3||st.phase===5){
      box.capture(st);
      run.next=t+.098;
      const meter=$('dps');
      meter.hidden=!prefs.dps;
      if(prefs.dps){
        const total=st.damage.reduce((a,b)=>a+b,0),q=run.samples;
        q.push([t,total]);
        while(q.length>1&&q[1][0]<=t-1)q.shift();
        meter.textContent=num((total-q[0][1])/Math.max(.25,t-q[0][0]))+' DPS';
      }
    }
    if(st.phase!==1)dismiss();
    if(st.phase===3||st.phase===5){
      event(st.phase===3?'Signal lost':'Extraction');
      if(!st.city)save(st);
      run=null;
    }
  }
  function profile(){
    const level=rank(p.xp),b=best();
    row(body,'Rank '+level,num(p.xp)+' / '+num(threshold(level+1))+' XP');
    bar(body,p.xp-threshold(level),threshold(level+1)-threshold(level));
    row(body,'Completed runs',p.runs+'  /  '+p.extracts+' extracted');
    row(body,'High score',num(b.score));
    row(body,'Best run',num(b.kills)+' kills  /  Wave '+num(b.wave));
    row(body,'Longest survival',time(p.duration));
    row(body,'Peak streak',num(p.combo));
    node(body,'h3','COMMENDATIONS');
    for(const [title,desc,test] of medals){
      const line=row(body,title,test(p)?'✓ EARNED':'LOCKED');
      if(!test(p))line.classList.add('pending');
      node(body,'small',desc);
    }
  }
  function history(){
    if(!p.log.length)node(body,'p','Finish a run to see your first report.');
    for(const m of p.log){
      const btn=node(body,'button',null,'history');
      node(btn,'strong',grades[m.grade]);
      const col=node(btn,'div');
      node(col,'span',sectors[m.district]+'  /  '+m.mode);
      node(col,'small',new Date(m.date).toLocaleDateString()+'  ·  '+time(m.seconds)+'  ·  '+m.kills+' kills');
      node(btn,'b',num(m.score)+' ›');
      btn.onclick=()=>open('Report',m);
    }
  }
  function mastery(){
    node(body,'p','Mastery increases with effective damage. Each rank takes 10,000 damage.');
    const sorted=p.mastery.map((d,i)=>[i,d]).sort((a,b)=>b[1]-a[1]);
    for(const [i,n] of sorted){
      row(body,name(i),'M'+Math.floor(n/10000)+'  ·  '+num(n));
      bar(body,n%10000,10000);
    }
  }
  function report(m){
    const total=m.damage.reduce((a,b)=>a+b,0);
    if(m.unlocked?.length)node(body,'p','Earned  /  '+m.unlocked.join('  ·  '),'earned');
    row(body,survivor(m.hero)+'  /  '+time(m.seconds),num(m.score)+' pts');
    row(body,m.kills+' kills  ·  '+m.combo+' streak','+'+m.xp+' XP');
    row(body,'Boss damage',num(m.boss)+' of '+num(total));
    node(body,'h3','DAMAGE BY SOURCE');
    for(const [i,n] of m.damage.map((d,i)=>[i,d]).sort((a,b)=>b[1]-a[1])){
      if(!n)continue;
      row(body,name(i),num(n)+'  /  '+Math.round(n*100/total)+'%');
      bar(body,n,total);
    }
    if(!total)node(body,'p','No damage dealt.');
    node(body,'h3','RECOVERED');
    row(body,'Salvage',num(m.earned));
    row(body,'XP shards',num(m.loot[0]+m.loot[1]+m.loot[2]));
    row(body,'Medkits / Magnets',m.loot[3]+' / '+m.loot[4]);
    row(body,'Nukes / Chests',m.loot[5]+' / '+m.loot[6]);
    node(body,'h3','TIMELINE');
    for(const [t,label] of m.events)row(body,label,time(t));
  }
  function open(tab,m=viewed){
    viewed=m;box.stop();body.replaceChildren();tabs.replaceChildren();footer.replaceChildren();
    $('file-title').textContent=tab==='Report'?'Grade '+grades[m.grade]+'  /  '+sectors[m.district]:tab;
    $('file-tag').textContent=tab==='Report'?m.mode+'  ·  '+(m.won?'EXTRACTED':'FALLEN'):stored?'DEADZONE   /   SERVICE RECORD':'LOCAL STORAGE UNAVAILABLE';
    const pages={Profile:profile,History:history,Mastery:mastery};
    if(!last?.phase)pages.Saves=()=>transfers(body);
    if(m)pages.Report=()=>report(m);
    if(session&&m===p.log[0])pages.Replay=()=>box.play(body);
    for(const label in pages){
      const button=node(tabs,'button',label);
      button.setAttribute('aria-pressed',String(label===tab));
      button.onclick=()=>open(label,m);
    }
    pages[tab]();
    const launch=node(footer,'button',last?.phase?'REDEPLOY ›':'QUICK DEPLOY ›');
    launch.onclick=()=>{file.close();$(last?.phase?'btn-retry':'btn-deploy').click()};
    if(!file.open)file.showModal();
    body.scrollTop=0;
  }
  $('dossier').onclick=()=>open('Profile',null);
  $('report-open').onclick=()=>open('Report',p.log[0]);
  $('file-back').onclick=()=>file.close();
  file.onclose=()=>box.stop();
  return {observe};
}
