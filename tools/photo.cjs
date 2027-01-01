const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:852,height:393},hasTouch:true,serviceWorkers:'block'});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 await p.route('**/index.html*',async r=>{
 const res=await r.fetch();
 const html=(await res.text()).replace('window.readyDZ=true;', 'window.state=()=>lastState;window.readyDZ=true;');
 await r.fulfill({response:res,body:html});
 });
 await p.goto(new URL('index.html?arena=1&play=1',process.argv[2]||'http://127.0.0.1:8765/').href);
 await p.waitForFunction(()=>window.state&&document.querySelector('#loader').classList.contains('hide'));
 const tap=sel=>p.locator(sel).tap();
 await p.selectOption('#lab-district','6');await p.selectOption('#weapon','16');
 await p.locator('#lab-lv').fill('6');await tap('#apply');
 assert.deepEqual(await p.evaluate(()=>[state().district,state().wepLv[16]]),[6,6]);
 await tap('#showlab');await tap('#lab-boss');
 assert.ok(await p.evaluate(()=>state().zombies.some(z=>z.kind===6)));
 await tap('#pause-btn');await tap('#photo-open');
 const t=await p.evaluate(()=>state().runTimeS);
 await p.keyboard.down('w');await p.waitForTimeout(450);await p.keyboard.up('w');
 await p.locator('#photo-fov').fill('45');
 await p.selectOption('#tone',{label:'Silver'});
 await tap('#photo-clean');await tap('#pan');await tap('#photo-save');
 await p.waitForFunction(()=>document.querySelector('#photo-result').naturalWidth>0);
 const size=await p.evaluate(async()=>(await (await fetch(document.getElementById('photo-link').href)).blob()).size);
 console.log('JPEG',size);
 assert.ok(size>3500);
 if(process.env.CAPTURE)await p.screenshot({path:'frame.jpg',quality:91});
 assert.equal(await p.evaluate(()=>state().runTimeS),t);
 await tap('#photo-close');await p.keyboard.press('Escape');
 assert.ok(await p.locator('#ov-pause').isVisible());
 await tap('#btn-resume');
 await p.waitForFunction(t=>state().runTimeS>t,t);
 assert.deepEqual(errors,[]);console.log('PASS');
}finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
