const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({viewport:{width:640,height:360},hasTouch:true,serviceWorkers:'block'});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  await p.route('**/freight.js*',async r=>{
    const res=await r.fetch();
    const source=await res.text(),guard='if(m.count>=m.instanceMatrix.count)return;';
    assert.ok(source.includes(guard));
    await r.fulfill({response:res,body:source.replace(guard,
      "if(m.count>=m.instanceMatrix.count)throw Error('District '+district+' overflow at '+m.count);")});
  });
 await p.route('**/index.html',async r=>{
 const res=await r.fetch();
 const html=(await res.text()).replace('requestAnimationFrame(loop);\n}).catch',`
 window.state=()=>lastState;
 window.cycle=(d)=>{
   doAction(16,1729,262144*d+256*6);
   render3DFrame(lastState,.016);
   return [renderer.info.memory.geometries,renderer.info.memory.textures,wasm.memory.buffer.byteLength];
 };window.render=()=>render3DFrame(lastState,.016); }).catch`);
 await r.fulfill({response:res,body:html});
 });
 const wait=()=>p.waitForFunction(()=>window.state&&document.querySelector('#loader').classList.contains('hide'));
 await p.goto(new URL('index.html',process.argv[2]||'http://127.0.0.1:8765/').href);
 await wait();
 const passes=[];
 for(let i=0;i<5;i++){
   const pass=[];
   for(let d=0;d<9;d++){
     const sample=await p.evaluate(d=>cycle(d),d);
     pass.push(sample);
     await p.waitForTimeout(70);
   }
   console.log(JSON.stringify(pass));
   passes.push(pass);
 }
 assert.deepEqual(errors,[]);
 // Compare identical maps after the first two passes stream the units.
 for(const [d,sample] of passes.at(-1).entries()){
   for(const [i,delta] of [2,2,65536].entries()){
     assert.ok(sample[i]<=passes[2][d][i]+delta,'District '+d+' resource '+i+' increased');
   }
 }
 console.log('PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
