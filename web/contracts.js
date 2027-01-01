export const missions=['','Boss Rush','Last Stand','Daily Siege'];
const $=id=>document.getElementById(id);
export function contracts(state,sectors,action){
  const panel=$('contracts'),district=$('contract-area'),type=$('contract-type');
  const modifiers=Array.from(panel.querySelectorAll('input'));
  for(const [i,name] of sectors.entries())district.add(new Option(name,i));
  let day=0;
  function update(){
    const kind=+type.value;
    district.disabled=kind!==2;
    if(kind===1)district.value=0;
    if(kind===3)district.value=day%9;
    const date=new Date(day*86400000).toISOString().slice(0,10);
    const extra=modifiers.filter(el=>el.checked).length;
    const hardcore=$('risk').checked;
    const payout=(25+10*extra)*(state().blitz?2:1);
    $('contract-info').textContent=kind===1?'Defeat the Breacher, Furnace and Leviathan. Start with level 4 weapons and a charged skill. Faster kills increase your bonus.':
      (kind===3?date+' UTC  /  '+sectors[day%9]+'. Same opening seed all day. ':'')+'Survive six waves in 90 seconds. A supply cache arrives with each new wave. Finish with more health for a higher score.';
    $('contract-pay').textContent='+'+payout+' salvage per clear  /  '+(100+25*extra)+'% clear score'+(state().blitz?'  /  BLITZ':'');
    $('contract-risk').textContent=hardcore?'HARDCORE   /   Death or quitting forfeits all salvage earned this run. Extract to bank it. Existing balance and equipment stay safe.':'Salvage is banked as you earn it. Contracts do not unlock campaign kits.';
    $('contract-risk').classList.toggle('risk',hardcore);
    $('contract-start').textContent=(hardcore?'HARDCORE   /   ':'DEPLOY   /   ')+missions[kind].toUpperCase()+' ›';
  }
  $('contracts-open').onclick=()=>{
    day=Math.floor(Date.now()/86400000);
    district.value=state().startDistrict===255?0:state().startDistrict;
    update();panel.showModal();
  };
  panel.onchange=update;
  $('contract-close').onclick=()=>panel.close();
  $('contract-start').onclick=()=>{
    if(state().phase!==0)return;
    const flags=modifiers.reduce((v,el)=>el.checked?v|Number(el.value):v,+type.value);
    panel.close();$('back').click();
    action(14,+district.value);
    action(18,flags,day);
    $('btn-deploy').click();
  };
}
