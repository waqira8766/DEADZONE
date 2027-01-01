const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 await p.route('**/index.html',async r=>{
 const res=await r.fetch();
 const html=(await res.text()).replace('requestAnimationFrame(loop);\n}).catch',`
 window.state=()=>lastState;window.render=()=>render3DFrame(lastState,.016); }).catch`);
 await r.fulfill({response:res,body:html});
 });
 const wait=()=>p.waitForFunction(()=>window.state&&document.querySelector('#loader').classList.contains('hide'));
 await p.goto(new URL('index.html',process.argv[2]||'http://127.0.0.1:8765/').href);
 await wait();
 const tap=sel=>p.locator(sel).tap();

 await tap('#route');await tap('#chart-open');
 for(let i=0;i<9;i++){
   await p.selectOption('#chart-district',String(i));
   assert.equal(await p.evaluate(()=>state().phase),0);
   console.log(i,await p.locator('#chart-goal').textContent());
 }
 await tap('#chart-more');
 assert.equal(await p.locator('#chart-scale').textContent(),'150%');
 const chart=p.locator('#chart');
 for(let x=50;x<240;x+=20){
   await chart.tap({position:{x,y:66}});
   if(await p.locator('#chart-clear').isEnabled())break;
 }
 assert.ok(await p.locator('#chart-clear').isEnabled());
 if(process.env.CAPTURE)await p.screenshot({path:'map.jpg',quality:92});
 await tap('#chart-use');await tap('#btn-deploy');
 assert.equal(await p.evaluate(()=>{render();return state().district}),8);
 await tap('#pause-btn');await tap('#pause-map');
 assert.equal(await p.locator('#chart-district').isDisabled(),true);
 await p.setViewportSize({width:852,height:393});
 if(process.env.CAPTURE)await p.screenshot({path:'mapwide.jpg',quality:92});
 await tap('#chart-clear');await tap('#chart-use');await tap('#btn-resume');
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
