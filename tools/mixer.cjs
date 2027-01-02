const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,
   args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/index.html*',async route=>{
   const res=await route.fetch();
   await route.fulfill({response:res,body:(await res.text()).replace('window.readyDZ=true;',`window.readyDZ=true;
     window.levels=()=>[mainGain,musicGain,ambientGain,effectGain].map(v=>Math.round(v.gain.value*100));
      window.scoreReady=()=>audioCtx?.state==='running'&&score?.loop&&score.buffer.getChannelData(0).some(v=>Math.abs(v)>.001);`)});
  });
  await p.goto(new URL('index.html?intro=0',process.argv[2]||'http://127.0.0.1:8765/').href);
  await p.waitForFunction(()=>window.readyDZ);
  await p.tap('#settings');
  // Avoid a random level-up covering the pause control during gain checks.
  if(await p.getAttribute('#auto-fire','aria-checked')==='true')await p.tap('#auto-fire');
  await p.tap('[aria-controls=panel-Sound]');
  assert.equal(await p.locator('#panel-Sound input[type=range]').count(),4);
  for(const [key,n] of Object.entries({master:60,music:40,ambience:20,effects:80}))
   await p.locator('#pref-'+key).fill(String(n));
  if(process.argv[3])await p.screenshot({path:process.argv[3]+'-mixer.jpg'});
  await p.tap('#save-options');
  await p.reload();
  await p.waitForFunction(()=>window.readyDZ);
  await p.tap('#btn-deploy');
  await p.waitForFunction(()=>window.scoreReady());
  const check=values=>p.waitForFunction(v=>window.levels().every((x,i)=>x===v[i]),values,{timeout:5000});
  await check([60,40,20,80]);
  await p.tap('#mute-btn');await check([0,40,20,80]);
  await p.tap('#mute-btn');await check([60,40,20,80]);
  await p.tap('#pause-btn');await p.tap('#pause-settings');
  await p.tap('[aria-controls=panel-Sound]');
  await p.locator('#pref-music').fill('0');await check([60,0,20,80]);
  assert.deepEqual(errors,[]);
  console.log('PASS • four audio channels, reload, playing buffer, mute and pause');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
