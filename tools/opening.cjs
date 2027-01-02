// Run with Playwright Core against a range-capable static server or Pages.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  try {
    for(const mode of process.argv.slice(3).length ? process.argv.slice(3) : ['skip','escape','end','error']){
      const mobile=mode==='skip';
      const p=await browser.newPage({isMobile:mobile,hasTouch:mobile,
        viewport:mobile?{width:390,height:844}:{width:1280,height:720}});
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      if(mode==='error')await p.route('**/intro.mp4',r=>r.abort());
      await p.goto(process.argv[2]||'http://127.0.0.1:8724/',{waitUntil:'commit'});
      await p.waitForSelector('#loader',{state:'attached'});
      assert.equal(await p.locator('#opening video').count(),1,'opening video missing');
      if(mode!=='error'){
        await p.waitForFunction(()=>document.querySelector('#opening video').currentTime>.1);
        assert.equal(await p.locator('#opening video').evaluate(v=>v.muted&&v.duration),300);
        if(mobile){
          await p.tap('#intro-audio');
          assert.equal(await p.locator('#opening video').evaluate(v=>v.muted),false);
          await p.tap('#intro-skip');
        }else if(mode==='escape')await p.keyboard.press('Escape');
        else await p.locator('#opening video').evaluate(v=>{
          v.addEventListener('ended',()=>window.sawEnd=true,{once:true});
          v.currentTime=v.duration-.4;
        });
      }
      await p.waitForFunction(()=>window.readyDZ&&document.querySelector('#loader.hide')&&!document.querySelector('#opening[open]'),null,{timeout:60000});
      assert.equal(await p.locator('#opening video').getAttribute('src'),null);
      if(mode==='end')assert.equal(await p.evaluate(()=>window.sawEnd),true);
      await p.click('#settings');
      await p.waitForSelector('#options[open]');
      assert.deepEqual(errors,[]);
      await p.close();
      console.log(mode,'OK');
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
