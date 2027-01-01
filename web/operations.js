const $=id=>document.getElementById(id);
const powers=[
  ['Overdrive','Clear hostile shots and fire 2.6× faster for 5s.','#ffac4e'],
  ['Blade rush','Slash nearby enemies and gain 65% damage for 5s.','#ff7765'],
  ['EMP storm','Strike a wide area and stun regular enemies for 2s.','#6bdffc'],
  ['Firestorm','Ignite six overlapping blasts around you.','#ff9744'],
  ['Lifeline','Heal 60 HP, pull in loot and block damage for 5s.','#69edbd'],
  ['Deadeye','Chill the horde and guarantee critical hits for 5s.','#b0dafa']
];
const tracks=[
 ['Trauma plate','+12 starting HP'],
 ['Hot loads','+6% base damage'],
 ['Power cell','+10% skill charge'],
 ['Field magnet','+1.5 m pickup range']
];
const costs=[40,100,220];
const sane=v=>Number.isSafeInteger(v)&&v>=0?v:0;
export function operations(dispatch){
  let data;
  try{data=JSON.parse(localStorage.dzWorkshop)}catch{}
  let balance=sane(data?.balance),blitz=data?.blitz===true;
  const ranks=tracks.map((_,i)=>Math.min(3,sane(data?.ranks?.[i])));
  let previous=0,last=-1,oldSkill=-1,prevDash=-1;
  function save(){
    try{localStorage.dzWorkshop=JSON.stringify({balance,ranks,blitz})}
    catch{$('shop-message').textContent='Storage unavailable. Progress lasts until you close this page.'}
  }
  function configure(){
    dispatch(12,ranks.reduce((n,r,i)=>n|(r<<(i*2)),0),+blitz);
    $('mode').textContent=blitz?'BLITZ / 2×':$('route').classList.contains('selected')?'FREE RUN':'CAMPAIGN';
    $('mode').classList.toggle('hot',blitz);
    $('mode').setAttribute('aria-pressed',String(blitz));
    
    $('mode-desc').textContent=blitz?'Blitz  /  42s boss timer, faster infected and double salvage.':'Campaign  /  100s boss timer and standard salvage.';
  }
  function workshop(){
    $('balance').textContent=balance.toLocaleString();
    $('tracks').replaceChildren();
    tracks.forEach(([title,detail],i)=>{
      const rank=ranks[i],price=costs[rank];
      const b=document.createElement('button');
      b.disabled=!price||price>balance;
      b.innerHTML='<span><b>'+title+'</b><small>'+detail+' per rank</small></span><span class="track-pips">'+'▰'.repeat(rank)+'▱'.repeat(3-rank)+'</span><strong>'+(price?'⬡ '+price:'MAX')+'</strong>';
      b.onclick=()=>{
        if(!price||price>balance||ranks[i]!==rank)return;
        balance-=price;ranks[i]++;save();configure();workshop();
      };
      $('tracks').appendChild(b);
    });
  }
  $('shop').onclick=()=>{workshop();$('workshop').classList.add('show')};
  $('shop-back').onclick=()=>$('workshop').classList.remove('show');
  $('mode').onclick=()=>{blitz=!blitz;save();configure()};
  $('power').onclick=()=>dispatch(10);
  $('reroll').onclick=()=>dispatch(11);
  function update(st){
    const [name,desc,color]=powers[st.heroId];
    if(st.phase===0){
      $('shop-val').textContent='⬡ '+balance;
      $('ability').innerHTML='<b>'+name+'</b> '+desc;
      $('ability').style.color=color;
    }
    if(st.phase===1&&(last===3||last===5||last===0))previous=0;
    if(st.earned>previous&&(!(st.contract&32)||st.phase===5)){
      balance+=st.earned-previous;previous=st.earned;save();
    }
    if(st.phase===0)previous=0;
    if(st.phase!==last||st.phase===2){
      $('reroll').disabled=!st.rerolls;
      $('reroll').textContent='REROLL   /   '+st.rerolls+' LEFT';
      $('haul').textContent=(st.contract&32)&&st.phase===3?'HARDCORE  /  '+st.earned+' SALVAGE LOST':'⬡  '+st.earned+' SALVAGE BANKED';
      $('power-name').textContent=name;
      $('power').style.setProperty('--skill',color);
      $('pause-ability').textContent=name+'  /  '+desc;
      last=st.phase;oldSkill=-1;
    }
    const active=st.powerT>0,ready=st.energy>=100;
    const value=active?100+Math.ceil(st.powerT*10):Math.floor(st.energy);
    if(oldSkill!==value){
      $('power').disabled=!ready||st.stage===2;
      $('power').classList.toggle('loaded',ready||active);
      $('power').style.setProperty('--fill',(active?st.powerT*20:st.energy)+'%');
      $('power-status').textContent=active?st.powerT.toFixed(1)+'s':ready?'READY':Math.floor(st.energy)+'%';
      oldSkill=value;
    }
    const wait=Math.ceil(st.dashCd*10);
    if(wait!==prevDash){
      $('btn-dash').disabled=wait>0;
      $('dash-label').textContent=wait?(wait/10).toFixed(1)+'s':'DASH';
      prevDash=wait;
    }
    if(st.phase===1&&st.stage===2)$('power').disabled=true;
    if(st.stage===2)oldSkill=-1;
  }
  return {update,configure};
}
