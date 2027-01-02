// Capture live frames at deterministic inputs without publishing a debug API.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const out=process.argv[3]||'dist/previews';
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const err=[];
 try{
  const p=await browser.newPage({viewport:{width:1056,height:594},hasTouch:true,serviceWorkers:'block'});
  p.on('pageerror',e=>{err.push(e.message);console.error(e.stack)});
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('supplies unavailable')){err.push(m.text().slice(0,200));console.log(err.at(-1))}});
  await p.route('**/index.html*',async r=>{
   const res=await r.fetch();
   let html=(await res.text()).replace('const seed = (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;', 'const seed=7119;');
   html=html.replace('requestAnimationFrame(loop);\n}).catch',`
    window.take={
      spawn(d,hero,gun,mode,angle){
        doAction(4);doAction(14,d);doAction(2,hero);doAction(9,gun);
        prefs.limited=true;doAction(1);pov.restart(mode);pov.face(angle);labelCamera();
        this.move(0,0,1);this.draw();
      },
      move(x,y,n,fire=0){
        for(let i=0;i<n;i++){
          const value=wasm.dz_step(handle,1/60,x,y,pov.yaw,2|(pov.active?4:0)|climateBits|fire,0);
          lastState=decodeFrame(wasm.memory.buffer,value);
        }
        syncUI(lastState);
      },
      pos(){return [lastState.px,lastState.py]},
      locker(){return lastState.obstacles[30]},
      objects(){return ['field-supply-locker','medical-trauma-case'].map(n=>!!scene.getObjectByName(n))},
      aim(a,p=.08){pov.face(a);pov.look(0,p)},
      draw(){render3DFrame(lastState,.06);return [lastState.phase,renderer.info.render.calls,renderer.info.render.triangles]},
      rush(){doAction(4);doAction(18,1);doAction(1);pov.restart(2);pov.face(0);this.move(0,0,1);this.draw()},
      prompt(){syncUI({...lastState,phase:4,cargo:93})},
      field(){return lastState.field}
    };
  }).catch`);
   await r.fulfill({response:res,body:html});
  });
  await p.goto(new URL('index.html?intro=0',process.argv[2]||'http://127.0.0.1:8894/').href);
  await p.waitForFunction(()=>window.take&&document.querySelector('#loader.hide'),null,{timeout:60000});
  const save=async name=>{await p.screenshot({path:out+'/'+name+'.jpg',quality:94})};
  const draw=async name=>{
    await p.evaluate(()=>take.draw());await p.waitForTimeout(280);
    console.log(name,...await p.evaluate(()=>take.draw()));await save(name);
  };
  await p.evaluate(()=>take.spawn(0,0,0,3,-.32));
  for(let i=0;i<16&&!await p.evaluate(()=>take.objects().every(Boolean));i++){
    await p.waitForTimeout(350);await p.evaluate(()=>take.draw());
  }
  assert.deepEqual(await p.evaluate(()=>take.objects()),[true,true]);
  await p.evaluate(()=>{const o=window.take.locker();
   for(let i=0;i<90;i++){
     const [x,y]=take.pos(),dx=o.x-x,dy=o.y+o.h/2-y,d=Math.hypot(dx,dy);
     if(d<53){take.aim(Math.atan2(dy,dx),.25);break}
     take.move(dx/d,dy/d,1);
   }});
  await draw('locker');
  console.log(await p.evaluate(()=>[take.pos(),take.locker(),document.getElementById('field-near').textContent]));
  await p.tap('#field-near');assert.equal(await p.evaluate(()=>take.field().bag[1]),1);
  await p.keyboard.press('2');
  await p.evaluate(()=>take.move(0,0,65));assert.equal(await p.evaluate(()=>take.field().armor),35);
  await p.evaluate(()=>take.spawn(0,0,1,3,-Math.PI/2));
  await p.evaluate(()=>{take.move(0,-1,9);take.aim(-Math.PI/2,.20)});
  await draw('trauma');
  await p.evaluate(()=>take.spawn(2,1,2,2,.49));
  await p.waitForTimeout(1200);await p.evaluate(()=>{take.move(0,0,44);take.aim(.3,.11)});
  await draw('ronin');
  await p.keyboard.press('n');await p.evaluate(()=>take.move(.5,0,35));await draw('crawl');
  await p.evaluate(()=>take.spawn(6,3,1,0,0));await p.waitForTimeout(650);
  await p.evaluate(()=>take.move(0,0,120,1));await draw('market');
  await p.evaluate(()=>take.spawn(3,0,9,2,-2.28));await p.waitForTimeout(800);
  await p.evaluate(()=>{take.move(0,0,43);take.aim(-2.30,-.12)});await draw('twilight');
  await p.evaluate(()=>take.rush());
  for(let i=0;i<20&&!await p.isVisible('#encounter');i++){
    await p.waitForTimeout(350);await p.evaluate(()=>take.draw());
  }
  assert.ok(await p.isVisible('#encounter'));
  await p.evaluate(()=>take.move(0,0,33));await draw('breacher');
  await p.evaluate(()=>{take.move(0,0,1,1);take.draw()});
  assert.ok(!await p.isVisible('#encounter'));
  await p.evaluate(()=>take.spawn(7,0,11,3,2.8));await p.waitForTimeout(600);
  await p.evaluate(()=>{take.move(0,0,45);take.aim(2.83,.02)});await draw('dock');
  await p.evaluate(()=>take.prompt());
  await p.waitForFunction(()=>document.querySelector('.lz img').naturalWidth===960);
  await p.waitForTimeout(250);await save('extraction-menu');
  await p.setViewportSize({width:390,height:844});await save('extraction-mobile');
  assert.deepEqual(err,[]);console.log('PASS • two GLBs, armor, four districts, prone, first and third person, overhead');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
