const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:852,height:393},hasTouch:true,serviceWorkers:'block'});
 const err=[];p.on('pageerror',e=>{console.error(e.stack);err.push(e.message)});
 await p.route('**/index.html*',async r=>{
 const res=await r.fetch();
 const html=(await res.text()).replace('requestAnimationFrame(loop);\n}).catch',`
 window.dz={state:()=>lastState,mapControls,stickL,stickR,getMoveVec,doAction,render:()=>render3DFrame(lastState,.02),pov,prefs,lab,
 tick(x=0,y=0,n=1){for(let i=0;i<n;i++){lastState=decodeFrame(wasm.memory.buffer,wasm.dz_step(handle,1/60,x,y,0,pov.active?6:2,0));syncUI(lastState)}return lastState},
 view(i){resetInput();pov.restart(i);labelCamera();this.tick();this.render()}};
 }).catch`);
 await r.fulfill({response:res,body:html});
 });
 await p.goto(new URL('index.html?arena=1',process.argv[2]||'http://127.0.0.1:8765/').href);
 await p.waitForFunction(()=>window.dz);
 const d=await p.context().newCDPSession(p);
 const send=(type,...touchPoints)=>d.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
 for(const i of [2,3]){
 await p.evaluate(i=>{dz.doAction(16,1729,256);dz.view(i)},i);
 await p.keyboard.press('x');
 assert.ok(await p.evaluate(()=>dz.tick(0,0,20).stance>.8));
 await p.keyboard.press('x');
 const speed=await p.evaluate(()=>dz.tick(1,0,32).pvx);console.log(i,speed);
 await p.keyboard.press('x');
 assert.ok(await p.evaluate(()=>dz.state().slide>0&&dz.state().stamina<80));
 assert.ok(await p.evaluate(()=>dz.tick(0,0,100).stamina>85));
 }
 for(const i of [0,1]){
 await p.evaluate(i=>{dz.doAction(16,1729,256);dz.view(i);document.getElementById('lab').hidden=true},i);
 const a={id:0,x:86,y:315},b={id:1,x:785,y:315},c={id:2,x:280,y:148},e={id:3,x:535,y:148};
 await send('Start',a,b);
 await send('Move',{...a,y:274},{...b,x:740});
 assert.ok(await p.evaluate(()=>dz.stickL.my<-.5&&dz.stickR.firing));
 await send('Start',{...a,y:274},{...b,x:740},c,e);
 await send('Move',{...a,y:274},{...b,x:740},c,{...e,x:612,y:192});
 await p.waitForFunction(()=>dz.mapControls.zoom<.9,null,{timeout:2500});
 assert.ok(await p.evaluate(()=>dz.mapControls.angle>.09&&dz.stickL.my<-.5&&dz.stickR.firing));
 await send('End');
 const result=await p.evaluate(()=>{
 const st=dz.state(),m=dz.mapControls; st.zombies[0].x=st.px;st.zombies[0].y=st.py-65;
 for(let x=0;x<852;x+=15)for(let y=0;y<393;y+=15)if(m.mark(x,y,st,852,393)){
 const lock=m.target(st)?.id;m.mark(x,y,st,852,393);
 return [lock,!m.target(st),dz.stickL.my,dz.stickR.firing];
 }
 });
 console.log(i,result);
 assert.ok(result&&result[0]!=null&&result[1]&&result[2]===0&&!result[3]);
 }
 assert.deepEqual(err,[]);console.log('PASS')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
