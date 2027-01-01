const chart=document.getElementById('frame-chart');
const c=chart.getContext('2d'),times=new Float32Array(90);
let cursor=0,last=0,draw=0;
export function graph(now,calls){
  const dt=now-last;last=now;
  if(dt>1500)return;
  times[cursor++%times.length]=dt;
  if(now-draw<200)return;
  draw=now;
  c.fillStyle='#061217';c.fillRect(0,0,260,90);
  let total=0,n=0;
  for(let i=0;i<90;i++){
    const t=times[(cursor+i)%90];if(!t)continue;
    total+=t;n++;
    const h=Math.min(55,t*.9);
    c.fillStyle=t<20?'#75e9c4':t<36?'#ffd07e':'#ff7962';
    c.fillRect(4+2.8*i,86-h,2.2,h);
  }
  c.fillStyle='#fff';c.font='18px monospace';
  c.fillText(Math.round(total/n)+' ms   '+calls+' draws',7,23);
}
const tips=[
 ['Drag the left side to move.','Drag the right side to aim and fire.','Dash through a gap to escape.'],
 ['Use Close for a tighter view.','Aim with the right stick.','Tap the weapon strip to switch guns.'],
 ['Push up past the chevrons to lock sprint.','Jump beside a low crate to climb.','Swap shoulders with the arrow button.'],
 ['Swipe on the right to look.','Drag Fire to track a target.','Tap the reticle to focus.']
];
let current=-1,index=0;
export function teach(mode){
  if(current===mode)return;
  const lesson=document.getElementById('lesson');
  current=mode;index=0;lesson.hidden=true;
  if(mode<0)return;
  const key='dzLesson'+mode;
  try{if(sessionStorage.getItem(key))return}catch{}
  lesson.hidden=false;
  function next(){
    if(index>=tips[mode].length){
      try{sessionStorage.setItem(key,'seen')}catch{}lesson.hidden=true;return;
    }
    lesson.querySelector('span').textContent=tips[mode][index++];
    lesson.querySelector('progress').value=index;
    lesson.lastElementChild.textContent=index===3?'DONE':'NEXT';
  }
  lesson.lastElementChild.onclick=next;
  lesson.querySelector('button').onclick=()=>{index=3;next()};
  next();
}
