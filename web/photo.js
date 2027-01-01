// Own a separate camera so orbit, FOV and free flight cannot change combat aim.
export function photography({T,renderer,scene,camera,reset}){
  const $=id=>document.getElementById(id),canvas=renderer.domElement;
  const ui=$('photo'),cam=new T.PerspectiveCamera(),fov=$('photo-fov'),tone=$('tone');
  const move=$('fly'),pan=$('pan'),pad=move.firstElementChild,keys=new Set();
  const held=new Set();
  let yaw,pitch,stick,look,x=0,y=0,mx=0,my=0,dirty=true,url='';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function draw(){
    cam.aspect=innerWidth/innerHeight;
    cam.fov=Number(fov.value);cam.updateProjectionMatrix();
    cam.rotation.set(pitch,yaw,0,'YXZ');
    renderer.setViewport(0,0,innerWidth,innerHeight);
    renderer.clear();renderer.render(scene,cam);
    dirty=false;
  }
  function home(){
    cam.copy(camera,false);cam.near=.08;
    const e=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ');
    yaw=e.y;pitch=e.x;fov.value=clamp(cam.fov,20,95);draw();
  }
  function release(){
    mx=my=0;keys.clear();held.clear();stick=look=null;pad.style.transform='';
  }
  function closeImage(){
    $('photo-preview').hidden=true;
    if(url){URL.revokeObjectURL(url);url=''}
  }
  function exit(){
    release();closeImage();ui.hidden=true;canvas.style.filter='';
    document.documentElement.classList.remove('photograph');
    renderer.clear();renderer.render(scene,camera);
  }
  $('photo-open').onclick=()=>{
    reset();release();ui.hidden=false;ui.classList.remove('clean');
    document.documentElement.classList.add('photograph');
    canvas.style.filter=tone.value;home();
  };
  $('photo-exit').onclick=exit;
  $('photo-home').onclick=home;
  $('photo-clean').onclick=()=>ui.classList.add('clean');
  tone.onchange=()=>canvas.style.filter=tone.value;
  fov.oninput=()=>dirty=true;
  addEventListener('resize',()=>dirty=true);
  addEventListener('blur',release);
  addEventListener('keydown',e=>{
    if(ui.hidden)return;
    if(e.code==='Escape'){e.stopImmediatePropagation();if(!$('photo-preview').hidden)closeImage();else exit();return}
    if(e.code==='KeyH')ui.classList.toggle('clean');
    keys.add(e.code);
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  pan.onpointerdown=e=>{
    if(ui.classList.contains('clean')){ui.classList.remove('clean');return}
    if(look!=null)return;
    look=e.pointerId;x=e.clientX;y=e.clientY;pan.setPointerCapture(look);
  };
  pan.onpointermove=e=>{
    if(look!==e.pointerId)return;
    yaw-=(e.clientX-x)*.005;pitch=clamp(pitch-(e.clientY-y)*.005,-1.56,1.56);
    x=e.clientX;y=e.clientY;dirty=true;
  };
  pan.onlostpointercapture=()=>look=null;
  move.onpointerdown=e=>{
    if(stick!=null)return;
    stick=e.pointerId;move.setPointerCapture(stick);move.onpointermove(e);
  };
  move.onpointermove=e=>{
    if(e.pointerId!==stick)return;
    const b=move.getBoundingClientRect(),dx=e.clientX-b.x-b.width/2,dy=e.clientY-b.y-b.height/2;
    const scale=Math.max(Math.hypot(dx,dy),b.width*.36);
    mx=dx/scale;my=dy/scale;
    pad.style.transform='translate('+mx*31+'px,'+my*31+'px)';
  };
  move.onlostpointercapture=()=>{stick=null;mx=my=0;pad.style.transform=''};
  for(const id of ['rise','lower']){
    $(id).onpointerdown=e=>{$(id).setPointerCapture(e.pointerId);held.add(id)};
    $(id).onlostpointercapture=()=>held.delete(id);
  }
  $('photo-save').onclick=()=>{
    release();draw();
    const image=document.createElement('canvas');
    image.width=canvas.width;image.height=canvas.height;
    const ctx=image.getContext('2d');ctx.filter=tone.value;ctx.drawImage(canvas,0,0);
    image.toBlob(blob=>{
      if(!blob||ui.hidden)return;
      closeImage();url=URL.createObjectURL(blob);
      $('photo-result').src=url;$('photo-link').href=url;
      $('photo-preview').hidden=false;
    },'image/jpeg',.95);
  };
  $('photo-close').onclick=closeImage;
  return {get active(){return !ui.hidden},frame(dt){
    const dx=mx+Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
    const dz=my+Number(keys.has('KeyS'))-Number(keys.has('KeyW'));
    const dy=Number(held.has('rise')||keys.has('KeyE'))-Number(held.has('lower')||keys.has('KeyQ'));
    if(dx||dz||dy){
      const d=Math.min(.08,dt)*(keys.has('ShiftLeft')?20:7);
      cam.position.x=clamp(cam.position.x+d*(Math.cos(yaw)*dx+Math.sin(yaw)*dz),0,150);
      cam.position.z=clamp(cam.position.z+d*(-Math.sin(yaw)*dx+Math.cos(yaw)*dz),0,110);
      cam.position.y=clamp(cam.position.y+dy*d,.24,68);dirty=true;
    }
    if(dirty)draw();
  }};
}
