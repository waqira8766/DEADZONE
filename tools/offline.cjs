// Install the generated service worker, then start and play offline.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const ctx=await b.newContext({viewport:{width:852,height:393},hasTouch:true});
    const page=await ctx.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',e=>{if(e.type()==='error'||e.text().includes('Offline storage unavailable'))console.log(e.text().slice(0,160))});
    const wait=()=>page.waitForFunction(()=>window.readyDZ&&document.querySelector('#loader.hide'),null,{timeout:60000});
    await page.goto(process.argv[2]||'http://127.0.0.1:8765/');
    await wait();
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:100000});
    const files=await page.evaluate(async()=>{
      const name=(await caches.keys()).find(v=>v.startsWith('deadzone-extraction:'));
      return (await (await caches.open(name)).keys()).map(k=>new URL(k.url).pathname);
    });
    for(const f of ['game.wasm','score.js','deck.css','armory.js','bench.js','units/apex-boss.glb','props/medical-trauma-case.glb','props/field-supply-locker.glb','cinema/exfil.png']){
      assert.ok(files.some(k=>k.endsWith('/'+f)),f);
    }
    assert.ok(!files.some(k=>k.endsWith('/cinema/intro.mp4')));
    await ctx.setOffline(true);
    const start=await page.reload();
    assert.ok(start.fromServiceWorker());
    await wait();
    await page.tap('#btn-deploy');
    await page.waitForSelector('#hud.show #pack',{timeout:30000});
    await page.tap('#pack');await page.tap('[data-tab="3"]');
    assert.equal(await page.locator('.formula section').count(),8);
    assert.ok((await page.reload()).fromServiceWorker());
    await wait();
    const deploy=async resume=>{
      await page.tap('#route');await page.tap('#city-route');
      assert.equal(/RESUME CITY/i.test(await page.innerText('#btn-deploy')),resume);
      await page.tap('#btn-deploy');
      await page.waitForSelector('#hud.show #pack',{timeout:30000});
      await page.tap('#pause-btn');
      await page.waitForSelector('#ov-pause.show #city-status[data-state=saved]');
    };
    await deploy(false);
    assert.ok((await page.reload()).fromServiceWorker());
    await wait();
    await deploy(true);
    await page.tap('#btn-quit');
    await page.waitForSelector('#menu-screen.show');
    assert.match(await page.innerText('#btn-deploy'),/RESUME CITY/i);
    assert.deepEqual(errors,[]);
    console.log('PASS offline reload, deployment, fusion library and City save/restore · '+files.length+' cached files');
  }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
