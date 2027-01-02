// A test-only clock drives the shipped simulation. No debug commands are exported.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const errors=[];
  try{
    const p=await b.newPage({viewport:{width:852,height:393},hasTouch:true,serviceWorkers:'block'});
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
    p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,280));errors.push(m.text().slice(0,280))}});
    await p.addInitScript(()=>{
      localStorage.dzOptions=JSON.stringify({limited:true,still:true});
      localStorage.dzOptics=JSON.stringify(Array(20).fill(15));
    });
    await p.route('**/index.html*',async route=>{
      const response=await route.fetch();
      const html=(await response.text()).replace('requestAnimationFrame(loop);\n}).catch',`
      window.run={start(gun){
        doAction(4);doAction(14,0);doAction(9,gun);doAction(1);pov.restart(2);labelCamera();
        this.step(0,0,1);this.draw();return lastState.field;
      },draw(){render3DFrame(lastState,.06)},field(){return lastState.field},
      step(x,y,n,fire=0){
        for(let i=0;i<n;i++){
          lastState=decodeFrame(wasm.memory.buffer,wasm.dz_step(handle,1/60,x,y,pov.yaw,6|climateBits|fire,0));
          syncUI(lastState);
        }
        return lastState.field;
      },near(){
        const s=lastState,box=s.obstacles.filter(o=>o.kind===0).sort((a,b)=>
          Math.hypot(s.px-a.x-a.w/2,s.py-a.y-a.h/2)-Math.hypot(s.px-b.x-b.w/2,s.py-b.y-b.h/2))[0];
        const dx=box.x+box.w/2-s.px,dy=box.y+box.h/2-s.py,d=Math.hypot(dx,dy);
        this.step(dx/d,dy/d,Math.min(115,Math.ceil(d/3)));this.draw();
        return [lastState.px,lastState.py,box];
      },dose(){
        for(let i=0;i<150&&!lastState.canDrive&&lastState.phase===1;i++)this.step(0,0,6);
        this.draw();return [lastState.phase,lastState.exposure,lastState.canDrive];
      },surge(){return [lastState.drive,lastState.exposure]},
      toggle(){doAction(4);prefs.limited=false},pause(){return paused}};
      }).catch`);
      await route.fulfill({response,body:html});
    });
    await p.goto(new URL('index.html?intro=0',process.argv[2]||'http://127.0.0.1:8894/').href);
    await p.waitForFunction(()=>window.run,null,{timeout:65000});
    const shot=async name=>{
      if(process.argv[3]){
        fs.mkdirSync(process.argv[3],{recursive:true});
        await p.screenshot({path:process.argv[3]+'/'+name+'.png'});
      }
    };
    const field=()=>p.evaluate(()=>run.field());
    const value=await p.evaluate(()=>run.start(0));
    assert.equal(value.capacity,36);assert.equal(value.limited,true);
    await p.evaluate(()=>run.step(0,0,12,1));
    assert.ok((await field()).rounds<36);
    await p.keyboard.press('r');assert.ok((await field()).reload>0);
    await p.evaluate(()=>run.step(0,0,110));assert.equal((await field()).rounds,36);
    await p.evaluate(()=>run.start(0));
    console.log('search location',await p.evaluate(()=>run.near()));
    assert.ok(await p.isVisible('#field-near'));await p.tap('#field-near');
    assert.ok((await field()).opened>0);
    await p.evaluate(()=>run.draw());
    await shot('street');
    await p.tap('#pack');assert.ok(await p.evaluate(()=>run.pause()));
    await p.tap('[data-item="0"]');await p.tap('[data-bind="1"]');
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.dzQuick)[1]),0);
    await p.tap('[data-sort]');await p.tap('[data-filter]');
    await shot('pack-landscape');
    await p.setViewportSize({width:390,height:844});
    await shot('pack-portrait');
    await p.tap('[data-tab="1"]');assert.equal(await p.locator('[data-make]').count(),4);
    await p.tap('[data-tab="3"]');assert.equal(await p.locator('.formula section').count(),8);
    await shot('fusions');
    await p.tap('[data-tab="2"]');await p.tap('[data-weapon="0"]');
    assert.equal(await p.evaluate(()=>run.pause()),false);
    await p.evaluate(()=>run.start(0));await p.keyboard.press('n');
    assert.equal(await p.evaluate(()=>{run.step(0,0,30);run.draw();return document.getElementById('stance').innerText.includes('KNEEL')}),true);
    await p.keyboard.press('n');
    await p.evaluate(()=>{run.step(0,0,30);run.draw()});
    await p.evaluate(()=>run.start(2));await p.keyboard.press('r');
    assert.ok((await field()).guard>0);
    assert.equal((await p.evaluate(()=>run.start(19))).capacity,27);
    assert.equal((await p.evaluate(()=>{run.toggle();return run.start(1)})).limited,false);
    await p.evaluate(()=>run.start(0));
    const [phase,dose,ready]=await p.evaluate(()=>run.dose());
    assert.equal(phase,1);assert.ok(ready&&dose>=40);
    await shot('exposure');
    const collisions=await p.evaluate(()=>{
      const get=id=>document.getElementById(id).getBoundingClientRect();
      const a=get('field-actions');
      return ['gun-info','power','btn-dash','move-pad','stance','jump','shoot','shoot-left','focus-aim']
        .filter(id=>{const b=get(id);return b.width>0&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top});
    });
    assert.deepEqual(collisions,[]);
    await p.tap('#drive');
    const [duration,risk]=await p.evaluate(()=>run.surge());
    assert.ok(duration>4.95&&risk===Math.min(100,dose+25));
    assert.deepEqual(errors,[]);
    console.log('PASS · magazine, reload, search, inventory, portrait, quick equip, weapon wheel, parry, arcade, exposure and Surge');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
