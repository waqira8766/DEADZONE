// Run against a local static server with Playwright Core and Chromium.
// Hooks are injected into this isolated page only. The game ships without them.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const address=new URL('index.html?intro=0',process.argv[2]||'http://127.0.0.1:8765/');
const errors=[];
(async()=>{
const b=await chromium.launch({
  executablePath:process.env.CHROME_BINARY||undefined,
  args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
});
try{
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,430))});
p.on('pageerror',e=>errors.push(e.stack.slice(0,510)));
await p.route('**/index.html*',async r=>{
const res=await r.fetch();
let html=(await res.text()).replace('window.readyDZ=true;',`window.readyDZ=true;
window.f=()=>lastState; window.opt=doAction;window.render=()=>render3DFrame(lastState,.06);window.getStats=()=>[renderer.info.render.calls,renderer.info.memory.geometries,renderer.info.memory.textures];
window.tick=(x,y,n=1,fire=0)=>{for(let j=0;j<n;j++){
const [mx,my]=pov.move(x,y);
const span=wasm.dz_step(handle,1/30,mx,my,pov.yaw,fire|2|(pov.active?4:0),0);
lastState=decodeFrame(wasm.memory.buffer,span);syncUI(lastState);
actors.update(lastState,1/30,true);
}return [pov.mode,lastState.phase,lastState.elevation,lastState.mantle,lastState.lift,lastState.roll,lastState.px,lastState.py,lastState.obstacles.length]};
`).replace('requestAnimationFrame(loop);\n}).catch','window.testLoop=loop;\n}).catch');
await r.fulfill({response:res,body:html})
});
await p.goto(address.href);await p.waitForFunction(()=>window.readyDZ,null,{timeout:15000});
await p.waitForTimeout(1500);
const click=id=>p.evaluate(id=>document.getElementById(id).click(),id);
const assert=require('assert/strict');
const run=async(index,id)=>{
  const val=await p.evaluate(([index,id])=>{
    opt(4);opt(14,index);opt(9,id);opt(1);render();
    tick(0,0,3,1);render();
    return [f().district,f().activeGun,f().wepLv.length,f().zombies.length,...getStats()]
  },[index,id]);
  assert.deepEqual(val.slice(0,3),[index,id,20]);console.log('district',...val)
};
await click('view-chip');await click('view-chip');
for(let i=0;i<9;i++)await run(i,[16,17,18,19,2,9,16,17,18][i]);
await p.evaluate(()=>opt(4));await click('view-chip');
await run(6,16);
await p.evaluate(()=>{opt(4);opt(14,255);opt(9,254);opt(1);tick(0,0,1);render()});
assert.equal(await p.evaluate(()=>f().wepLv.filter(x=>x).length),2);
await p.evaluate(()=>{opt(4);opt(9,255)});
await click('view-chip');await click('view-chip');await click('view-chip');
await p.evaluate(()=>{opt(1);tick(0,0,1);render()});
await click('jump');assert.ok(await p.evaluate(()=>tick(0,0,10)[2]>20));
await p.evaluate(()=>tick(0,0,22));
await p.evaluate(()=>tick(0,-1,7));await click('jump');
assert.ok(await p.evaluate(()=>tick(0,0,8)[3]>0));
assert.equal(await p.evaluate(()=>tick(0,0,12)[2]),30);
await p.evaluate(()=>{render();opt(4)});
for(const [width,height] of [[320,640],[360,720],[390,844],[852,393],[1280,720]]){
  await p.setViewportSize({width,height});
  const ui=await p.evaluate(()=>['kit','settings','route','view-chip','btn-deploy'].map(id=>{
    const {x,y,width:w,height:h}=document.getElementById(id).getBoundingClientRect();
    return [id,Math.round(x),Math.round(y),Math.round(w),Math.round(h),document.elementFromPoint(x+w/2,y+h/2)?.closest('button,select')?.id]
  }));
  console.log(width,JSON.stringify(ui))
  for(const row of ui)assert.equal(row[0],row[5])
}
assert.deepEqual(errors,[]);
console.log('PASS');
}finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,720));process.exitCode=1});
