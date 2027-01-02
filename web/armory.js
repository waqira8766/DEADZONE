import {preview} from './fusions.js';
import {diagram,kits,compareKit} from './bench.js';
export function armory(T,renderer,actors,guns,passives,icons,card){
 const $=id=>document.getElementById(id);
 const wrap=$('armory'),stage=$('turntable');
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.01,30);
 scene.background=new T.Color(0x111c23);
 scene.add(new T.HemisphereLight(0xeeffff,0xa8b7c7,3.4));
 for(const [x,y,z,c,power] of [[4,6,2,0xffe7cb,4.4],[-2,2,-3,0x72cfff,6],[1,-3,-3,0xff6a21,2.6]]){
   const lamp=new T.DirectionalLight(c,power);lamp.position.set(x,y,z);scene.add(lamp);
 }
 const base=new T.Group(),pivot=new T.Group();base.add(pivot);scene.add(base);
 const cache=new Map(),box=new T.Box3(),center=new T.Vector3(),size=new T.Vector3();
 let index=0,evo=false,model,yaw=0,tilt=0,clock=0,zoom=1,targetZoom=1,spin=true;
 const touches=new Map();
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const zoomButton=$('zoom-arm');
 function zoomTo(n){
   targetZoom=clamp(n,1,2.15);
   zoomButton.textContent=targetZoom>1.02?'⊖':'⊕';
   zoomButton.setAttribute('aria-label',targetZoom>1.02?'Reset zoom':'Zoom in');
 }
 wrap.querySelector('.arm-label span').textContent='DRAG TO ROTATE   /   PINCH TO ZOOM';
 const buttons=guns.map((w,i)=>{
   const b=document.createElement('button');b.title=w.name;b.setAttribute('aria-label',w.name);
   b.innerHTML=(icons[card(i)]||'')+'<span>'+String(i+1).padStart(2,'0')+'</span>';
   b.onclick=()=>select(i);
   $('weapon-strip').appendChild(b);
   return b;
 });
 let split=null,exploded=false,expansion=0,formT=0,draft=0;
 const parts=$('bench').querySelectorAll('[data-bit]');
 const comparison=$('comparison'),rows=comparison.querySelector('tbody');
 function compare(){
   const slot=guns[index].slot??index;
   const values=compareKit(index,evo,kits[slot],draft);
   comparison.hidden=!values;
   for(const btn of parts){
     btn.hidden=!values;
     btn.setAttribute('aria-pressed',String(!!(draft&Number(btn.dataset.bit))));
   }
   if(!values)return;
   rows.replaceChildren();
   for(const [name,before,after] of values){
     const row=rows.insertRow(),label=document.createElement('th');
     label.scope='row';label.textContent=name;row.append(label);
     row.insertCell().textContent=before;
     const cell=row.insertCell();cell.textContent=after;
     if(before!==after)cell.className=(parseInt(after)>parseInt(before))!==(name==='Recoil')?'better':'worse';
   }
   const extras=[draft&1?'43% scope zoom':'31% scope zoom',draft&2?'−35% sway':'',
     draft&4?(index===21?'Fast loader · 1.18 s':'Larger mag, +15% reload time'):'',draft&8?'Quieter shots':''];
   if(slot!==index)extras.push('Shared with '+guns[slot].name);
   $('part-info').textContent=extras.filter(Boolean).join(' · ');
   $('reset-kit').disabled=$('apply-kit').disabled=draft===kits[slot];
 }
 function select(i,previewKit){
   split?.(0);expansion=0;
   index=(i+guns.length)%guns.length;
   draft=previewKit??kits[guns[index].slot??index];
   const w=guns[index],key=index+guns.length*Number(evo)+100*draft;
   // The inspection models own their geometry. Retain nearby selections only
   // and leave the shared materials and cloth texture in the renderer cache.
   model=cache.get(key)||actors.weapon(w.slot??index,evo,draft,w.id);
   cache.delete(key);cache.set(key,model);
   pivot.clear();pivot.add(model.g);split=diagram(model.g);
   compare();
   $('pathway').textContent=w.name+'  L5 + '+passives[w.pair].name+'  →  '+w.evo+'  L6';

   const pair=preview(w.slot??index,guns);
   if(pair)$('pathway').append(document.createElement('br'),'Fusion  /  '+pair);
   if(cache.size>5){
     const first=cache.keys().next().value;
     cache.get(first).g.traverse(o=>o.geometry?.dispose());
     cache.delete(first);
   }
   if(model.moving&&model.issue!==21)model.moving.position.z=0;
   if(model.fire)model.fire.removeFromParent();
   base.rotation.set(0,0,0);pivot.position.set(0,0,0);
   base.updateMatrixWorld(true);box.setFromObject(model.g);box.getCenter(center);box.getSize(size);
   pivot.position.copy(center).negate();
   yaw=index===5||index===6?.4:index===18?1.08:1.30;
   tilt=index===5||index===6?.76:index===12||index===16?.59:.23;
   zoom=1;zoomTo(1);clock=0;spin=true;touches.clear();
   buttons.forEach((b,n)=>{b.classList.toggle('picked',n===index);b.setAttribute('aria-pressed',String(n===index))});
   $('weapon-strip').scrollLeft=buttons[index].offsetLeft-$('weapon-strip').clientWidth/2+25;
   $('weapon-name').textContent=evo?w.evo:w.name;
   $('weapon-desc').textContent=evo?w.evoDesc:w.desc;
   $('weapon-pair').textContent=passives[w.pair].name;
   $('catalog').textContent='ARMORY    /    '+String(index+1).padStart(2,'0')+' OF '+guns.length;
   $('form').textContent=evo?'★ EVOLVED':'STANDARD';
   $('form').setAttribute('aria-pressed',String(evo));
   $('armory').classList.toggle('evolved',evo);
 }
 $('explode').onclick=()=>{
   exploded=!exploded;
   $('explode').textContent=exploded?'ASSEMBLE':'EXPLODE';
   $('explode').setAttribute('aria-pressed',String(exploded));
 };
 for(const btn of parts)btn.onclick=()=>select(index,draft^Number(btn.dataset.bit));
 $('reset-kit').onclick=()=>select(index);
 $('apply-kit').onclick=()=>{
   const slot=guns[index].slot??index;
   const next=kits.slice();next[slot]=draft;
   try{localStorage.dzOptics=JSON.stringify(next)}catch{
     $('part-info').textContent='Could not save. Check device storage.';
     return;
   }
   kits[slot]=draft;
   compare();
 };
 $('inspect').onclick=()=>{
   wrap.classList.add('show');
   const current=Number($('kit').value);
   select(current>=20&&current<guns.length?current:index);
 };
 $('close-armory').onclick=()=>{wrap.classList.remove('show');touches.clear()};
 $('prev-arm').onclick=()=>select(index-1);
 $('next-arm').onclick=()=>select(index+1);
 $('form').onclick=()=>{evo=!evo;formT=1;select(index,draft)};
 zoomButton.onclick=()=>zoomTo(targetZoom>1.02?1:1.58);
 stage.onpointerdown=e=>{
   if(e.target!==stage||touches.size>=2)return;
   stage.setPointerCapture(e.pointerId);
   if(spin)yaw+=.19*Math.sin(clock*.74);
   spin=false;
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
 };
 stage.onlostpointercapture=stage.onpointerup=stage.onpointercancel=e=>touches.delete(e.pointerId);
 stage.onpointermove=e=>{
   const last=touches.get(e.pointerId);
   if(!last)return;
   if(touches.size===2){
     const [a,b]=touches.values(),anchor=a===last?b:a;
     const before=Math.hypot(last.x-anchor.x,last.y-anchor.y);
     if(before>6)zoomTo(targetZoom*Math.hypot(e.clientX-anchor.x,e.clientY-anchor.y)/before);
   }else{
     yaw+=(e.clientX-last.x)*.013;
     tilt=clamp(tilt+(e.clientY-last.y)*.013,-1.54,1.54);
   }
   last.x=e.clientX;last.y=e.clientY;
 };
 stage.addEventListener('wheel',e=>{
   if(e.ctrlKey)return;
   e.preventDefault();zoomTo(targetZoom*Math.exp(-e.deltaY*.0015));
 },{passive:false});
 window.addEventListener('keydown',e=>{
   if(!wrap.classList.contains('show'))return;
   if(e.code==='Escape')$('close-armory').click();
   if(e.code==='ArrowRight')select(index+1);
   if(e.code==='ArrowLeft')select(index-1);
 });
 return {get open(){return wrap.classList.contains('show')},draw(dt){
    const prev=clock;clock+=dt;
    const target=Number(exploded);
    expansion+=(target-expansion)*(1-Math.exp(-13*dt));
    if(Math.abs(target-expansion)<.002)expansion=target;
    split(expansion);
    formT=Math.max(0,formT-dt*2.3);
    zoom+=(targetZoom-zoom)*(1-Math.exp(-18*dt));
    const b=stage.getBoundingClientRect();
    const height=Math.max(1,b.height),width=Math.max(1,b.width);
    cam.aspect=width/height;
    cam.position.z=Math.max(size.length()*.71,Math.max(size.z,size.x)/cam.aspect*.62)/Math.tan(Math.PI/12)/zoom;
    if(index!==5&&index!==6)cam.position.z=Math.max(.95,Math.max(size.y+.24,size.z/cam.aspect)*.65/Math.tan(Math.PI/12)/zoom);
    // A long model rotating towards the camera needs extra clearance.
    if(index!==5&&index!==6){
      // At the default zoom keep the whole gun in frame even if spun upright.
      const upright=Math.abs(Math.cos(yaw)*Math.sin(tilt));
      const heightFit=(size.y+upright*size.z)*.58/Math.tan(Math.PI/12)/zoom;
      cam.position.z=Math.max(cam.position.z,size.z*.76,heightFit);
    }
    cam.position.z*=1+expansion*.55;
    cam.updateProjectionMatrix();
    base.rotation.set(tilt,yaw+Math.sin(formT*Math.PI)*.45+(spin?.19*Math.sin(clock*.74):0),-.075,'XYZ');
    if(model.rotors)model.rotors.forEach((r,i)=>r.rotation.y=clock*15*(i%2?1:-1));
    model.cycle?.(dt,Math.floor(prev/.94)!==Math.floor(clock/.94),true);
    renderer.setViewport(0,0,innerWidth,innerHeight);
    renderer.setClearColor(0x10171b,1);renderer.clear();
    renderer.setViewport(b.left,innerHeight-b.bottom,width,height);
    renderer.setScissor(b.left,innerHeight-b.bottom,width,height);renderer.setScissorTest(true);
    renderer.render(scene,cam);renderer.setScissorTest(false);
    renderer.setViewport(0,0,innerWidth,innerHeight);
 }};
}
