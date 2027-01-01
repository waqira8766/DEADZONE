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
 window.testRun=()=>{
   prefs.dps=true;
   let n=0;
   while(n++<9000){
     if(lastState.phase===2){doAction(6,0);continue}
     if(lastState.phase!==1)break;
     const auto=n<420;
     const span=wasm.dz_step(handle,1/30,0,0,0,auto?0:2,0);
     lastState=decodeFrame(wasm.memory.buffer,span);
     syncUI(lastState);
   }
   syncUI(lastState);
   return [lastState.phase,lastState.runTimeS,lastState.kills,lastState.damage,lastState.loot];
 };
 }).catch`);
 await r.fulfill({response:res,body:html});
 });
 const wait=()=>p.waitForFunction(()=>window.testRun&&document.querySelector('#loader').classList.contains('hide'));
 await p.goto(new URL('index.html',process.argv[2]||'http://127.0.0.1:8765/').href);
 await wait();
 const tap=sel=>p.locator(sel).tap();
 await tap('#dossier');await tap('#file footer button');
 const result=await p.evaluate(()=>testRun());
 console.log('Match',result);
 assert.equal(result[0],3);assert.ok(result[3][0]>0);
 assert.match(await p.locator('#dps').innerText(),/DPS/);
 await tap('#report-open');
 assert.match(await p.locator('#file section').innerText(),/TIMELINE/);
 if(process.env.CAPTURE)await p.screenshot({path:'report.jpg',quality:90});
 await tap('#file nav button:text-is("Replay")');
 await p.locator('#file input').fill('2');
 assert.equal(await p.locator('#file input').inputValue(),'2');
 await p.setViewportSize({width:852,height:393});
 if(process.env.CAPTURE)await p.screenshot({path:'replay.jpg',quality:90});
 await tap('#file-back');await tap('#btn-menu');await p.reload();await wait();
 const data=await p.evaluate(()=>JSON.parse(localStorage.dzRecord1));
 assert.equal(data.runs,1);assert.equal(data.log.length,1);
 assert.equal(data.mastery[0],Math.round(result[3][0]));
 await tap('#dossier');await tap('#file nav button:text-is("History")');await tap('.history');
 assert.equal(await p.locator('#file nav button:text-is("Replay")').count(),0);
 await tap('#file nav button:text-is("Mastery")');
 assert.equal(await p.locator('#file progress').count(),20);
 await tap('#file nav button:text-is("Saves")');
 const payload=await p.evaluate(async()=>{
   const download=document.querySelector('#file .save-tools button');download.click();
   return document.querySelector('#file textarea').value;
 });
 const save=JSON.parse(payload);
 assert.equal(save.version,1);assert.equal(save.data.dzRecord1.runs,1);
 const check='#file button:text-is("Check save")',apply='#file [role=status]+button';
 await p.locator('#file textarea').fill(JSON.stringify({...save,data:{bad:123}}));
 await tap(check);assert.equal(await p.locator(apply).isVisible(),false);
 save.data.dzWorkshop={balance:53,blitz:false,ranks:[0,0,0,0]};
 await p.locator('#file textarea').fill(JSON.stringify(save));await tap(check);
 assert.ok(await p.locator(apply).isVisible());
 await Promise.all([p.waitForEvent('load'),tap(apply)]);await wait();
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.dzWorkshop).balance),53);
 assert.ok(await p.evaluate(()=>!!localStorage.dzAutoSave1));
 await tap('#dossier');await tap('#file nav button:text-is("Saves")');
 await tap('#file button:text-is("Undo last restore")');
 await Promise.all([p.waitForEvent('load'),tap(apply)]);await wait();
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.dzWorkshop||'{}').balance),JSON.parse(payload).data.dzWorkshop?.balance);
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
