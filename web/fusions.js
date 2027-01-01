// Recipe order mirrors the fixed eight-bit mask in src/fusions.blood.
// Only the simulation can grant a fusion. A saved bit marks a discovery.
export const recipes=[
  [2,3,'Thunder Blade','A full-turn cut chains lightning through the pack.'],
  [1,4,'Dragon’s Breath','Pellets ignite their targets for 2.8 seconds.'],
  [11,9,'Hyper Rail','Line up a second beam through five more targets.'],
  [6,15,'Inferno Swarm','Drones spread fire across three separate clusters.'],
  [13,19,'Blizzard Bomb','Freeze for 0.55 seconds, then shatter chilled targets.'],
  [18,3,'Tesla Cannon','Spin up halfway to chain up to three arcs.'],
  [16,13,'Detonator Spear','Embed a charge. It follows its victim for 0.7 seconds.'],
  [17,2,'Gunblade','Each shot primes a free slash in melee range.']
];
const bit=i=>1<<i;
const damage=(s,i)=>Math.round(s.fusionDamage[i]||0).toLocaleString();
function seen(){try{return (+localStorage.dzFusions||0)&255}catch{return 0}}
export function unlock(mask){
  if(!mask)return '';
  try{localStorage.dzFusions=seen()|mask}catch{}
  return recipes.filter((_,i)=>mask&bit(i)).map(r=>r[2]).join('  /  ');
}
export function preview(gun,guns){
  return recipes.filter(([a,b])=>gun===a||gun===b)
    .map(([a,b,n])=>'+ '+guns[gun===b?a:b].name+' → '+n).join('   ·   ');
}
export function cardHint(index,s){
  const list=recipes.filter(([a,b],i)=>!(s.fusionMask&bit(i))&&(index===a||index===b)&&s.wepLv[index===a?b:a]>0);
  const next=list.filter(([a,b])=>s.wepLv[a]+s.wepLv[b]>=2);
  return list.length?`<div class="syn-line ok">${next.length?'Activate ':'Build toward '}${(next.length?next:list).map(r=>r[2]).join(' + ')}</div>`:'';
}
export function tally(s){
  return recipes.map((r,i)=>s.fusionMask&bit(i)?r[2]+'  ·  '+damage(s,i)+' DMG':'').filter(Boolean).join('    /    ');
}
export function library(s,guns){
  const known=seen();
  const order=recipes.map(([a,b],i)=>[i,(s.fusionMask&bit(i)?100:0)+(s.wepLv[a]?1:0)+(s.wepLv[b]?1:0)]).sort((a,b)=>b[1]-a[1]);
  const ingredient=i=>`<span class="${s.wepLv[i]?'owned':''}">${guns[i].name}${s.wepLv[i]?' L'+s.wepLv[i]:''}</span>`;
  return `<div class="fusion-tip">Carry both weapons and raise either to level 2. You keep both.</div><div class="formula">${order.map(([i])=>{
    const [a,b,n,desc]=recipes[i],active=(s.fusionMask&bit(i))!==0;
    return `<section class="${active?'live':''}"><div><b>${n}</b><small>${active?damage(s,i)+' DMG':known&bit(i)?'FOUND':'0'+(i+1)}</small></div>
      <div>${ingredient(a)} + ${ingredient(b)}</div><p>${desc}</p></section>`;
  }).join('')}</div>`;
}
