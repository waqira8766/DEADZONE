// Use the real controls in the editor, so the hit areas and icons match gameplay.
const $=id=>document.getElementById(id);
const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
const names={'move-pad':'Move','shoot-left':'Left fire',shoot:'Fire','focus-aim':'Aim',
  jump:'Jump',stance:'Crouch',power:'Skill','btn-dash':'Roll','gun-info':'Swap'};
const items=Object.keys(names).map($);
const axis=()=>innerWidth>innerHeight?'landscape':'portrait';
const hud=$('hud'),size=$('key-size'),panel=$('layout-panel'),toolbar=$('toolbox');
const coarse=matchMedia('(any-pointer:coarse)');
let slot='dzLayouts';
let selected,drag,before,store={},pending=null;
try{store=JSON.parse(localStorage[slot])||{}}catch{}
const current=()=> (pending||store)[axis()]||{};
const rect=el=>el.getBoundingClientRect();
function paint(el,entry){
  const {x=0,y=0,s=100}=entry||{};
  el.style.setProperty('--hx',clamp(+x||0,-1,1)*100+'vw');
  el.style.setProperty('--hy',clamp(+y||0,-1,1)*100+'vh');
  el.style.setProperty('--hs',clamp(+s||100,75,155)/100);
}
function place(el,dx,dy,s){
  const box=rect(el),data=current()[el.id]||{},cx=box.x+box.width*.5,cy=box.y+box.height*.5;
  const w=box.width*.5*s/(data.s||100)+5,h=box.height*.5*s/(data.s||100)+5;
  const limit=el.id==='move-pad'?innerWidth*.46:innerWidth-w;
  const x=(data.x||0)+(clamp(cx+dx,w,limit)-cx)/innerWidth;
  const y=(data.y||0)+(clamp(cy+dy,h,innerHeight-h)-cy)/innerHeight;
  const layout=(pending||store)[axis()]??={};
  paint(el,layout[el.id]={x,y,s});
}
function choose(el){
  selected?.classList.remove('adjusting');
  selected=el;
  el.classList.add('adjusting');
  size.value=current()[el.id]?.s||100;
  $('key-name').textContent=names[el.id];
  $('key-percent').textContent=size.value+'%';
  $('layout-info').textContent=axis()+'  /  Drag a control';
}
function refresh(){
  drag=null;
  const layout=current();
  for(const el of items)paint(el,layout[el.id]);
  if(pending)choose(selected||$('shoot'));
  // Recheck custom positions on rotation, browser chrome and split-screen resize.
  if(coarse.matches&&hud.classList.contains('show')&&hud.classList.contains('ground')){
    for(const el of items)if(layout[el.id])place(el,0,0,layout[el.id].s);
  }
}
$('edit-layout').onclick=()=>{
  before={next:hud.nextSibling,classes:hud.className,disabled:items.map(el=>el.disabled)};
  pending=JSON.parse(JSON.stringify(store));
  $('options').classList.add('editing');
  panel.append(hud);
  hud.classList.add('show','ground');
  for(const el of items)if(el.tagName==='BUTTON')el.disabled=false;
  panel.showModal();
  refresh();
};
function close(save){
  if(!pending)return;
  if(save){
    store=pending;
    try{localStorage[slot]=JSON.stringify(store)}catch{}
  }
  pending=drag=null;
  selected.classList.remove('adjusting');
  hud.className=before.classes;
  items.forEach((el,i)=>{if(el.tagName==='BUTTON')el.disabled=before.disabled[i]});
  document.body.insertBefore(hud,before.next);
  panel.close();
  $('options').classList.remove('editing');
  refresh();
}
panel.oncancel=e=>{e.preventDefault();close(false)};
$('undo-layout').onclick=()=>close(false);
$('save-layout').onclick=()=>{
  const boxes=[...items,$('pause-btn'),$('cycle-view'),$('mute-btn')].map(rect);
  for(let i=0;i<items.length;i++)for(let j=i+1;j<boxes.length;j++){
    const a=boxes[i],b=boxes[j];
    // Reject an obscured center, while allowing circular edges to overlap.
    const dx=Math.abs(a.x+a.width/2-b.x-b.width/2),dy=Math.abs(a.y+a.height/2-b.y-b.height/2);
    if(dx<.47*Math.max(a.width,b.width)&&dy<.47*Math.max(a.height,b.height)){
      choose(items[i]);
      $('layout-info').textContent='Separate '+names[items[i].id]+' and '+(names[items[j]?.id]||'top buttons');
      return;
    }
  }
  close(true);
};
$('dock-tools').onclick=()=>toolbar.classList.toggle('lower');
$('clear-layout').onclick=()=>{pending[axis()]={};refresh()};
size.oninput=()=>{
  $('key-percent').textContent=size.value+'%';
  place(selected,0,0,+size.value);
};
panel.addEventListener('pointerdown',e=>{
  if(!hud.contains(e.target))return;
  e.stopPropagation();e.preventDefault();
  const el=items.find(it=>it.contains(e.target));
  if(!el||drag)return;
  choose(el);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  panel.setPointerCapture(e.pointerId);
},true);
panel.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return;
  place(selected,e.clientX-drag.x,e.clientY-drag.y,+size.value);
  drag.x=e.clientX;drag.y=e.clientY;
};
panel.onpointerup=panel.onpointercancel=panel.onlostpointercapture=e=>{
  if(drag?.id===e.pointerId)drag=null;
};
panel.addEventListener('click',e=>{if(hud.contains(e.target))e.stopPropagation()},true);
// A saved arrangement may load while the hangar still hides the HUD.
let visible=false;
new MutationObserver(()=>{
  const active=hud.matches('.ground.show');
  if(active&&!visible&&!pending)refresh();
  visible=active;
}).observe(hud,{attributes:true,attributeFilter:['class']});
window.addEventListener('resize',refresh);
refresh();
// A captured drag can suppress the next synthesized click in mobile WebViews.
// Commit a toolbar tap on its own release, with no click-through to the menu.
for(const button of toolbar.querySelectorAll('button')){
  button.addEventListener('touchend',e=>{
    e.preventDefault();
    const t=e.changedTouches[0];
    if(button.contains(document.elementFromPoint(t.clientX,t.clientY)))button.click();
  },{passive:false});
}

export function switchLayout(name){
  slot=name==='Standard'?'dzLayouts':'dzLayout'+name;
  try{store=JSON.parse(localStorage[slot]||'{}')}catch{store={}}
  refresh();
}
