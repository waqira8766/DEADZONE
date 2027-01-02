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
 window.state=()=>lastState;window.render=()=>render3DFrame(lastState,.016); }).catch`);
 await r.fulfill({response:res,body:html});
 });
 const wait=()=>p.waitForFunction(()=>window.state&&document.querySelector('#loader').classList.contains('hide'));
 await p.goto(new URL('index.html?intro=0',process.argv[2]||'http://127.0.0.1:8765/').href);
 await wait();
 const tap=sel=>p.locator(sel).tap();

 await tap('#route');await tap('#chart-open');
  for(let i=0;i<9;i++){
   await p.selectOption('#chart-district',String(i));
   assert.equal(await p.evaluate(()=>state().phase),0);
   console.log(i,await p.locator('#chart-goal').textContent());
  }
  await p.selectOption('#chart-district','254');
  assert.equal(await p.locator('#chart-sites button').count(),4);
  const shot=async name=>{
    if(process.argv[3])await p.screenshot({path:process.argv[3]+'/'+name+'.jpg',quality:94});
  };
  await shot('city-map');
  for(const [i,name] of ['Checkpoint','East exit'].entries()){
    await tap(`#chart-risk [data-exit="${i}"]`);
    assert.match(await p.innerText('#chart-hint'),new RegExp(name+'.*m walk'));
    await tap('#chart-scale');
  }
  await tap('#chart-clear');
  const overview=await p.locator('#chart').boundingBox();
  const mark=(x,y)=>p.touchscreen.tap(overview.x+overview.width*x/6000,overview.y+overview.height*y/6000);
  await mark(909,1000);
  assert.match(await p.innerText('#chart-hint'),/Barricaded/);
  await mark(16,3500);
  assert.match(await p.innerText('#chart-hint'),/Sealed/);
  assert.deepEqual(await p.locator('#chart').boundingBox(),overview,'Hint moved the map between taps');
  assert.ok(await p.isDisabled('#chart-clear'));
  await mark(3500,1350);
  assert.match(await p.innerText('#chart-hint'),/East door.*m walk/);
  await tap('#chart-clear');
  await tap('#chart-scale');
  await mark(3500,1060); // B4 label above the building
  assert.equal(await p.getAttribute('[data-site="clinic"]','aria-pressed'),'true');
  await tap('#chart-clear');
  for(const [id,level] of [['mart','Street'],['clinic','Street'],['flats','Rooftop'],['shelter','Basement']]){
    const button=p.locator(`[data-site="${id}"]`);
    await button.tap();
    assert.match(await p.innerText('#chart-hint'),new RegExp(level,'i'));
    assert.match(await p.innerText('#chart-hint'),/East door/i);
    assert.ok(await p.isEnabled('#chart-clear'));
    await button.tap();
    assert.match(await p.innerText('#chart-hint'),id==='mart'?/West door/i:/West shutter/i);
    if(id==='clinic')await shot('clinic-route');
  }
  for(const [width,height] of [[852,393],[740,360],[320,640],[1280,720]]){
    await p.setViewportSize({width,height});
    if(width===852)await shot('shelter-route');
    const {extra,small}=await p.evaluate(()=>{
      const panel=document.getElementById('atlas');
      const small=[...panel.querySelectorAll('button,select')].filter(el=>{
        const box=el.getBoundingClientRect();
        return box.width<44||box.height<44;
      }).map(el=>el.id||el.textContent);
      return {extra:[panel.scrollWidth-panel.clientWidth,panel.scrollHeight-panel.clientHeight],small};
    });
    assert.ok(extra.every(n=>n<=1),`City map overflow ${width}×${height}: ${extra}`);
    assert.deepEqual(small,[],`Small tap targets ${width}×${height}: ${small}`);
  }
  await tap('#chart-clear');
  assert.ok(await p.isDisabled('#chart-clear'));
  await p.setViewportSize({width:390,height:844});
  await p.selectOption('#chart-district','8');
  assert.ok(await p.isHidden('#chart-sites'));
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
