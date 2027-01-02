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
 await p.route('**/index.html*',async r=>{
 const res=await r.fetch();
  const html=(await res.text()).replace('handle = wasm.dz_new(seed)','handle = wasm.dz_new(1729)')
  .replace('requestAnimationFrame(loop);\n}).catch',`
  window.state=()=>lastState;
  const returns=[];
  window.cross=(x,y,n,view=0,revisit=-1,yaw=0)=>{
    if(revisit!==-1)lastState=returns[revisit];
    for(let i=0;i<n;i++){
      if(lastState.phase===2)doAction(6,0);
      if(lastState.phase!==1)throw Error('Unexpected phase '+lastState.phase);
      const span=wasm.dz_step(handle,1/60,x,y,0,8,0);
      lastState=decodeFrame(wasm.memory.buffer,span);
    }
    if(pov.mode!==view){pov.restart(view);labelCamera()}
    if(view>=2)pov.face(yaw);
    syncUI(lastState);render3DFrame(lastState,.06);
    const {chunk,field,hp,px,py,objectiveDone,zombies}=lastState;
    if(revisit===-1)returns[chunk]=lastState;
    const meshes=[],bones=new Set();
    scene.traverse(o=>{
      const t=o.skeleton?.boneTexture;
      if(t&&renderer.properties.get(t).__webglTexture)bones.add(t.uuid);
    });
    city.traverse(o=>{if(o.isMesh)meshes.push(o.uuid)});
    return {chunk,field,hp,px,py,objectiveDone,meshes,bones:bones.size,enemies:zombies.map(z=>z.id),
      stream:city.userData.stream,usage:[renderer.info.memory.geometries,renderer.info.memory.textures,wasm.memory.buffer.byteLength]};
  };
 window.cycle=(d)=>{
   doAction(16,1729,262144*d+256*6);
   render3DFrame(lastState,.016);
   return [renderer.info.memory.geometries,renderer.info.memory.textures,wasm.memory.buffer.byteLength];
 };window.render=()=>render3DFrame(lastState,.016); }).catch`);
 await r.fulfill({response:res,body:html});
 });
 const wait=()=>p.waitForFunction(()=>window.state&&document.querySelector('#loader').classList.contains('hide'));
 await p.goto(new URL('index.html?intro=0',process.argv[2]||'http://127.0.0.1:8765/').href);
  await wait();
  if(process.argv[3]==='city'){
    const move=(...args)=>p.evaluate(args=>cross(...args),args);
    const snap=async name=>{
      if(process.argv[4])await p.screenshot({path:process.argv[4]+'/'+name+'.jpg',quality:94});
    };
    await p.setViewportSize({width:960,height:480});
    await p.tap('#route');await p.tap('#city-route');await p.tap('#btn-deploy');
    await p.waitForFunction(()=>state().phase===1);
    await move(0,1,23);
    await p.tap('#pause-btn');await p.tap('#pause-map');await snap('map');
    await p.tap('#chart-use');await p.tap('#btn-resume');
    await move(1,0,358);await move(0,1,130);
    if(process.argv[4]){
      await move(0,0,0,2,-1,.47);
      await snap('approach');
    }
    const before=await move(1,0,24);
    assert.equal(before.chunk,9);
    assert.equal(await p.innerText('#field-near').then(s=>s.toLowerCase()),'search medical kit');
    await snap('locker');
    await p.tap('#field-near');
    const loot=await move(0,0,0);
    assert.equal(loot.field.searched,8);
    assert.equal(loot.field.bag[0],before.field.bag[0]+1);
    await move(-1,0,32,2);
    await move(0,0,0,2);await snap('yard');
    const start=await move(0,0,0),history=[];
    const budget=await p.evaluate(async()=>(await import('./budget.js')).budget);
    for(let i=0;i<20;i++){
      for(const sign of [-1,1]){
        const next=await move(sign,0,5);
        assert.equal(next.chunk,sign<0?8:9);
        assert.equal(next.stream.focus,next.chunk);
        assert.equal(next.stream.solids,202);
        assert.deepEqual(next.meshes,start.meshes);
        assert.equal(next.field.searched,8);
        assert.equal(next.objectiveDone,start.objectiveDone);
        assert.ok(next.hp>0&&next.hp<=start.hp);
        assert.ok(next.field.reserve<=start.field.reserve);
        assert.ok(next.bones<=budget.live+budget.dead+budget.idle+1,'Unbounded actor pool');
        const [geos,textures,bytes]=next.usage;
        history.push([geos,textures-next.bones,bytes]);
      }
    }
    // Account separately for new enemies entering view during the live chase.
    for(const [i,delta] of [2,2,65536].entries()){
      const peak=list=>Math.max(...list.map(sample=>sample[i]));
      assert.ok(peak(history.slice(-10))<=peak(history.slice(10,20))+delta,'Growing City resource '+i);
    }
    // Replay the last crossing with an identical population: include *all*
    // GPU textures and require exact equality, including animation buffers.
    const baseline=[];
    for(let i=0;i<20;i++)for(const chunk of [8,9]){
      const frame=await move(0,0,0,0,chunk);
      assert.equal(frame.stream.focus,chunk);
      assert.deepEqual(frame.meshes,start.meshes);
      if(i===1)baseline[chunk]=frame.usage;
      if(i>1)assert.deepEqual(frame.usage,baseline[chunk]);
    }
    await move(0,0,0,3);await snap('return-first');
    await move(1,0,32);
    await move(0,1,12,2,-1,1.57);
    assert.equal(await p.textContent('#field-near'),'Cut power');
    await p.tap('#field-near');
    await move(0,0,0,2,-1,1.57);
    assert.equal(await p.textContent('#field-near'),'Restore power');
    await p.tap('#field-near');
    await move(0,0,0,2,-1,1.57);
    assert.equal(await p.textContent('#field-near'),'Cut power');
    assert.deepEqual(errors,[]);
    console.log('PASS · 20 live and 20 repeated City round trips ·',start.meshes.length,'stable meshes',
      'live excluding bones',history[10],history.at(-1),'replay including bones',baseline.slice(8));
    return;
  }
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
