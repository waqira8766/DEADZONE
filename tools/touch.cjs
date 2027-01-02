// Run against a local static server with Playwright Core and Chromium.
// Test hooks are injected into this isolated page only. The game ships without them.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const address=new URL('index.html?intro=0',process.argv[2]||'http://127.0.0.1:8765/');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME_BINARY||undefined,args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
const p=await b.newPage({viewport:{width:852,height:393},hasTouch:true,serviceWorkers:'block'});
const assert=require('node:assert/strict');
const errs=[];
p.setDefaultTimeout(35000);
p.on('console',m=>{if(m.type()==='error'){errs.push(m.text().slice(0,400));console.error(errs.at(-1))}});
p.on('pageerror',e=>{errs.push(e.stack.slice(0,440));console.error(errs.at(-1))});
await p.route('**/index.html*',async r=>{
 const res=await r.fetch();
 let html=(await res.text()).replace('window.readyDZ=true;',`window.readyDZ=true;
 window.state=()=>({x:stickL.mx,y:stickL.my,yaw:pov.yaw,trigger,tapPending,focus:pov.focus,phase:lastState.phase,mode:pov.mode});
 window.run=()=>{doAction(1);render3DFrame(lastState,.016)};
 `).replace('requestAnimationFrame(loop);\n}).catch','window.testLoop=loop;\n}).catch');
 await r.fulfill({response:res,body:html});
});
await p.goto(address.href);
await p.waitForFunction(()=>window.readyDZ&&document.querySelector('#loader').classList.contains('hide'));
const d=await p.context().newCDPSession(p);
const dispatch=(type,...touchPoints)=>d.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
const pt=async(id,i=0)=>{
 const r=await p.locator('#'+id).boundingBox();
 if(!r)throw Error(id+' missing');
 return {x:r.x+r.width/2,y:r.y+r.height/2,id:i}
};
const tap=async id=>p.locator('#'+id).tap();
const s=async()=>p.evaluate(()=>state());
const click=id=>p.evaluate(id=>document.getElementById(id).click(),id);

await tap('settings');await tap('edit-layout');
const src=await pt('shoot');
await dispatch('Start',src);
await dispatch('Move',{...src,x:src.x-70,y:src.y-25});await dispatch('End');
await p.locator('#key-size').fill('115');
const to=await pt('shoot');
console.log('layout',src,to);
assert.ok(to.x<src.x-60);
await tap('save-layout');
assert.equal(await p.locator('#layout-panel').isVisible(),false);
await tap('aim-setting');await tap('save-options');
await click('view-chip');await click('view-chip');
await p.evaluate(()=>run());
const pad=await pt('move-pad'),left=await pt('shoot-left',1),right=await pt('shoot',2),scope=await pt('focus-aim',3);
console.log('controls',pad,left,right,scope);
assert.ok(Math.abs(right.x-to.x)<1);
await dispatch('Start',pad);
const slow={...pad,y:pad.y-24};
await dispatch('Move',slow);
console.log('partial',await s());
assert.ok((await s()).y<-.1&&(await s()).y>-.7);
await dispatch('Start',slow,left);
await dispatch('Start',slow,left,right);
await dispatch('Start',slow,left,right,scope);
let prev=await s();
console.log('four',prev);
assert.ok(prev.focus&&prev.trigger);
await dispatch('Move',slow,left,{...right,x:right.x-20},scope);
assert.ok((await s()).yaw<prev.yaw);
await dispatch('End');
assert.ok(!(await s()).focus&&!(await s()).trigger&&(await s()).y===0);
await dispatch('Start',pad);
await dispatch('Move',{...pad,y:pad.y-99});
await dispatch('End');
console.log('locked',await s());
assert.equal((await s()).y,-1);

await dispatch('Start',{id:0,x:270,y:177});
await dispatch('Move',{id:0,x:317,y:177});
assert.ok((await s()).x>.95);
await dispatch('Cancel');
await p.waitForFunction(()=>state().x===0,null,{timeout:2000});
assert.equal((await s()).x,0);
await tap('pause-btn');await tap('pause-settings');await tap('edit-layout');
await tap('clear-layout');
await p.setViewportSize({width:390,height:844});
await p.waitForFunction(()=>document.querySelector('#layout-info').textContent.startsWith('portrait'));
assert.equal(await p.locator('#key-size').inputValue(),'100');
await p.setViewportSize({width:852,height:393});
await p.waitForFunction(()=>document.querySelector('#layout-info').textContent.startsWith('landscape'));
await tap('undo-layout');
await tap('save-options');await tap('btn-resume');
assert.ok(Math.abs((await pt('shoot')).x-to.x)<1);
await click('cycle-view');assert.equal((await s()).mode,3);
await dispatch('Start',left);assert.ok((await s()).trigger);
// The debugger protocol can acknowledge touchCancel before pointercancel
// reaches JavaScript. Wait for delivery and require both fire paths to clear.
await dispatch('Cancel');
await p.waitForFunction(()=>!state().trigger&&!state().tapPending,null,{timeout:2000});
assert.ok(!(await s()).trigger);
assert.ok(!(await s()).tapPending);
await click('cycle-view');
assert.equal(await p.locator('#move-pad').isVisible(),false);
await p.reload();
await p.waitForFunction(()=>window.readyDZ&&document.querySelector('#loader').classList.contains('hide'));
await tap('settings');await tap('edit-layout');
assert.equal(await p.locator('#key-size').inputValue(),'115');
assert.ok(Math.abs((await pt('shoot')).x-to.x)<1);
await tap('undo-layout');
assert.equal(await p.locator('#aim-setting b').textContent(),'HOLD');
assert.deepEqual(errs,[]);
console.log('PASS');
}finally{await b.close()}
})().catch(e=>{console.error(e.stack?.slice(0,650)||e);process.exitCode=1});
