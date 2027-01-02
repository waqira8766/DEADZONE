const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 await p.route('**/index.html*',async r=>{
 const res=await r.fetch();
 const html=(await res.text()).replace('requestAnimationFrame(loop);\n}).catch',`
 window.state=()=>lastState;window.render=()=>render3DFrame(lastState,.016);
 window.opt=doAction;window.pushPhase=(phase,earned)=>syncUI({...lastState,phase,earned});
 window.balance=()=>JSON.parse(localStorage.dzWorkshop||'{}').balance||0;
  }).catch`);
 await r.fulfill({response:res,body:html});
 });
 const wait=()=>p.waitForFunction(()=>window.state&&document.querySelector('#loader').classList.contains('hide'));
 await p.goto(new URL('index.html?intro=0',process.argv[2]||'http://127.0.0.1:8765/').href);
 await wait();
 const tap=sel=>p.locator(sel).tap();

 const select=async val=>{await tap('#route');await tap('#contracts-open');await p.selectOption('#contract-type',val)};
 const back=()=>p.evaluate(()=>opt(4));
 await select('1');await tap('#contract-start');
 const rush=await p.evaluate(()=>[state().contract,state().stage,state().bossHp,state().wepLv[0]]);
 console.log('Rush',rush);assert.deepEqual(rush,[1,1,18000,4]);
 await back();await select('2');await p.selectOption('#contract-area','7');await tap('#risk');
 assert.match(await p.locator('#contract-risk').innerText(),/forfeits/);
 if(process.env.CAPTURE)await p.screenshot({path:'contracts.jpg',quality:91});
 await tap('#contract-start');
 const stand=await p.evaluate(()=>[state().contract,state().district,state().stage]);
 console.log('Stand',stand);assert.deepEqual(stand,[34,7,3]);
 // Inject UI frames at the banking boundary. Native tests drive all mission transitions.
 const flow=await p.evaluate(()=>{
   const scores=[balance()];pushPhase(1,24);scores.push(balance());pushPhase(3,24);scores.push(balance());
   opt(1);pushPhase(1,52);scores.push(balance());pushPhase(4,52);scores.push(balance());
   pushPhase(5,52);pushPhase(5,52);scores.push(balance());return scores;
 });
 assert.deepEqual(flow,[0,0,0,0,0,52]);
 await back();await select('3');await tap('#risk');await tap('#contract-start');
 const daily=await p.evaluate(()=>{const x=state().zombies[0].x;opt(1);return [state().district,state().day%9,x===state().zombies[0].x,state().contract]});
 console.log('Daily',daily);assert.equal(daily[0],daily[1]);assert.ok(daily[2]);assert.equal(daily[3],3);
 await back();
 assert.equal(await p.evaluate(()=>state().contract),0);
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
