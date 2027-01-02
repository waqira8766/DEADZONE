// Drive the production WASM through the normal menu and interaction buttons.
// Fix only the initial seed and the clock, leaving collision and combat live.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  try{
    const p=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
    await p.addInitScript(()=>{
      localStorage.dzWorkshop=JSON.stringify({balance:53,blitz:true,ranks:[0,0,0,0]});
      localStorage.dzStarter='255';
    });
    await p.route('**/index.html*',async route=>{
      const response=await route.fetch();
      const body=(await response.text()).replace('handle = wasm.dz_new(seed)','handle = wasm.dz_new(1729)')
        .replace('requestAnimationFrame(loop);\n}).catch',`
        window.state=()=>lastState;
        window.openJournal=()=>cityJournal(wasm);
        window.staleWrite=()=>stale.save(handle,lastState.phase,pov.mode,pov.yaw,pov.pitch);
        window.walk=(x,y,ticks)=>{
          for(let i=0;i<ticks;i++){
            if(lastState.phase===2)doAction(6,0);
            if(lastState.phase!==1)break;
            const span=wasm.dz_step(handle,1/60,x,y,0,8,0);
            lastState=decodeFrame(wasm.memory.buffer,span);
          }
          syncUI(lastState);render3DFrame(lastState,1/60);
          return lastState;
        };
      }).catch`);
      await route.fulfill({response,body});
    });
    await p.goto(new URL('index.html?intro=0',process.argv[2]||'http://127.0.0.1:8765/').href);
    await p.waitForFunction(()=>window.state&&document.querySelector('#loader.hide'),null,{timeout:60000});
    const tap=sel=>p.locator(sel).tap();
    const walk=(...args)=>p.evaluate(args=>walk(...args),args);
    const profile=()=>p.evaluate(()=>['dzWorkshop','dzRecord1','dz3d_evo_career','dz05Unlocks','dzStarter','dzFusions'].map(k=>localStorage.getItem(k)));
    const before=await profile();
    await tap('#route');await tap('[data-map="0"]');
    await p.selectOption('#kit','1');
    await tap('#route');await tap('#city-route');
    assert.equal(await p.inputValue('#kit'),'255');
    assert.equal(await p.isDisabled('#mode'),true);
    await tap('#route');await tap('#chart-open');
    assert.equal(await p.inputValue('#chart-district'),'254');
    assert.match(await p.innerText('#chart-goal'),/Night Mart/);
    await tap('#chart-use');await tap('#btn-deploy');
    await p.waitForFunction(()=>state().phase===1);
    const start=await walk(0,0,0);
    assert.ok(start.city&&start.field.limited&&!start.blitz&&!start.contract);
    await p.waitForSelector('#city-status[data-state=saved]',{state:'attached'});
    // A second connection should not be able to overwrite a newer checkpoint.
    await p.evaluate(async()=>{window.stale=await openJournal()});
    await walk(0,1,42);await walk(-1,0,29);
    assert.equal(await p.textContent('#field-near'),'Search shelves');
    assert.match(await p.innerText('#mission'),/B2\s*\/\s*NIGHT MART/i);
    await tap('#field-near');
    const taken=await walk(1,0,31);
    assert.equal(taken.objectiveDone,1);
    await tap('#pause-btn');await tap('#pause-map');
    await p.waitForSelector('#city-status[data-state=saved]',{state:'attached'});
    await assert.rejects(p.evaluate(()=>staleWrite()),/updated in another tab/);
    assert.match(await p.innerText('#chart-goal'),/12s/);
    assert.deepEqual(await p.locator('#chart-risk button').allInnerTexts(),['C · Checkpoint','E · East exit']);
    await tap('[data-site="mart"]');
    assert.match(await p.innerText('#chart-hint'),/Searched/);
    await tap('[data-exit="1"]');
    assert.match(await p.innerText('#chart-hint'),/East exit.*m walk/);
    await tap('#chart-use');await tap('#btn-resume');
    await walk(0,1,48);
    const inside=await walk(1,0,176);
    assert.ok(inside.targetProgress>0&&inside.targetX===2220);
    assert.match(await p.innerText('#mission'),/Hold exit/i);
    if(process.argv[3])await p.screenshot({path:process.argv[3],quality:93});
    const done=await walk(0,0,725);
    assert.equal(done.phase,5);
    assert.ok(done.kills>0&&done.earned===0);
    assert.equal(await p.isVisible('#report-open'),false);
    assert.match(await p.innerText('#haul'),/DELIVERED/);
    assert.deepEqual(await profile(),before);
    await tap('#btn-retry');
    const retry=await walk(0,0,1);
    assert.ok(retry.city&&!retry.blitz&&!retry.field.opened&&!retry.objectiveDone);
    const death=await walk(0,0,5400);
    assert.equal(death.phase,3);
    assert.deepEqual(await profile(),before);
    await tap('#btn-menu');
    await p.waitForSelector('#menu-screen.show');
    assert.doesNotMatch(await p.innerText('#btn-deploy'),/RESUME CITY/i);
    assert.deepEqual(await p.evaluate(async()=>{
      const reloaded=await openJournal();
      return [reloaded.active,reloaded.current.phase];
    }),[false,3]);
    await tap('#route');await tap('#campaign');
    assert.equal(await p.isEnabled('#mode'),true);
    assert.equal(await p.evaluate(()=>state().blitz&&!state().city&&state().startDistrict===255),true);
    assert.deepEqual(errors,[]);
    console.log('PASS · City, map, loadout, Night Mart, stale write, extraction, retry, death saved and profile isolation');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
