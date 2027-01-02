// No warps or changes to the game state. Reproduce each route from deployment.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  try{
    const p=await browser.newPage({viewport:{width:1024,height:512},hasTouch:true,serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
    await p.route('**/index.html*',async route=>{
      const response=await route.fetch();
      const body=(await response.text()).replace('handle = wasm.dz_new(seed)','handle = wasm.dz_new(1729)')
        .replace('requestAnimationFrame(loop);\n}).catch',`
          window.cycleDeck=()=>{
            const samples=[];
            $('cycle-view').click();
            for(let i=0;i<10;i++){
              const span=wasm.dz_step(handle,1/60,0,0,pov.yaw,9|(pov.active?6:0),0);
              lastState=decodeFrame(wasm.memory.buffer,span);
              syncUI(lastState);render3DFrame(lastState,.06);
              const {field,elevation,blending}=lastState;
              const room=lastState.layout.rooms[field.floor];
              const roof=city.getObjectByName(field.floor===2?'basement-ceiling':'shop-roof');
              samples.push({eye:camera.position.toArray(),elevation,blending,mode:pov.mode,
                opacity:roof.parent.visible&&roof.visible?roof.material.opacity:0,
                floor:field.floor,rounds:field.rounds,
                inside:!!room&&Math.abs(camera.position.x*20-room.x)<148&&Math.abs(camera.position.z*20-room.y)<98});
            }
            // Flush the ten synthetic draws before sending more touch input.
            // SwiftShader may still be rendering them when evaluate returns.
            const gl=renderer.getContext(),t=performance.now();
            gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
            return {samples,flushMs:Math.round(performance.now()-t)};
          };
          window.walk=(steps,view,yaw)=>{
            for(const [x,y,n] of steps)for(let i=0;i<n;i++){
              if(lastState.phase===2)doAction(6,0);
              if(lastState.phase!==1)throw Error('Unexpected phase '+lastState.phase);
              const span=wasm.dz_step(handle,1/60,x,y,0,8,0);
              lastState=decodeFrame(wasm.memory.buffer,span);
            }
            pov.restart(view);pov.face(yaw);labelCamera();
            syncUI(lastState);render3DFrame(lastState,1/60);
            const {px,py,field,elevation,chunk,hp,layout}=lastState;
            const room=layout.rooms.find(r=>r.key===chunk);
            const eye=camera.position;
            const inside=room&&Math.abs(eye.x*20-room.x)<148&&Math.abs(eye.z*20-room.y)<98;
            return {px,py,field,elevation,chunk,hp,inside,eye:eye.toArray()};
          };
        }).catch`);
      await route.fulfill({response,body});
    });
    async function start(){
      // These are three independent deployments, each from a clean City slot.
      if(p.url()!=='about:blank'){
        const session=await p.context().newCDPSession(p);
        await p.goto('about:blank');
        await session.send('Storage.clearDataForOrigin',{origin:new URL(process.argv[2]).origin,storageTypes:'indexeddb'});
        await session.detach();
      }
      await p.goto(new URL('index.html?intro=0',process.argv[2]).href);
      await p.waitForFunction(()=>window.walk&&document.querySelector('#loader.hide'),null,{timeout:60000});
      await p.tap('#route');await p.tap('#city-route');await p.tap('#btn-deploy');
      await p.waitForSelector('#pause-btn',{state:'visible'});
    }
    const frame=async(steps=[],view=0,yaw=0,name)=>{
      const s=await p.evaluate(args=>walk(...args),[steps,view,yaw]);
      if(name&&process.argv[3])await p.screenshot({path:path.join(process.argv[3],name+'.jpg'),quality:93});
      if(name)console.log(name,s.chunk,s.px,s.py,s.field.roomAction,s.hp);
      return s;
    };
    async function use(text){
      assert.equal(await p.textContent('#field-near'),text);
      const start=Date.now();
      await p.tap('#field-near',{timeout:5000});
      console.log(text,'tap ms',Date.now()-start);
    }
    async function checkMap(site,pattern){
      await p.tap('#pause-btn');await p.tap('#pause-map');
      const button=p.locator(`[data-site="${site}"]`);
      if(await button.getAttribute('aria-pressed')!=='true')await button.tap();
      if(!(await p.innerText('#chart-hint')).startsWith('West'))await button.tap();
      assert.match(await p.innerText('#chart-hint'),pattern);
      await p.tap('#chart-use');await p.tap('#btn-resume');
    }
    await start();
    await frame([[0,1,23],[1,0,423]],2,.73,'clinic');
    await frame([[0,1,37]],2,0,'shutter');
    await checkMap('clinic',/West shutter · manual .*Dressing/);
    await use('Open shutter');
    const clinic=await frame([[1,0,42]],3,1.57,'exam');
    assert.equal(clinic.field.doors,1);
    await frame([[0,1,9]],0,0,'clinic-wide');
    await use('Search supplies');
    await checkMap('clinic',/West shutter \/ Street · Searched/);
    const outside=await frame([[0,-1,10],[1,0,51]]);
    assert.ok(outside.px>3690&&outside.field.bag[0]===clinic.field.bag[0]+1);
    for(const floor of [1,2]){
      const flat=floor===1,dir=flat?-1:1,name=flat?'roof':'basement';
      await start();
      await frame([[0,1,23],[1,0,166],[0,1,286],[dir,0,flat?141:24]],2,flat?2.43:0,flat?'flats':'shelter');
      if(!flat){await use('Open shutter');await frame([[1,0,20]],3,1.57,'stairwell')}
      await use(flat?'Up to roof':'To basement');
      const landing=await frame([[dir,0,24]],2,flat?-1.08:1.57,name);
      assert.equal(landing.field.floor,floor);
      assert.equal(landing.elevation,flat?86:-80);
      assert.equal(landing.inside,true);
      for(const id of ['shoot','jump','focus-aim','power','shoot-left'])
        assert.equal(await p.isVisible('#'+id),false,id+' on '+name);
      assert.match(await p.textContent('#mission'),/Search the supply case/);
      for(const view of [0,1,2,3]){
        const s=await frame([],view,1.57,view===0?name+'-wide':view===3?name+'-first':null);
        assert.ok(s.eye.every(Number.isFinite));
        if(view>=2)assert.ok(s.inside&&s.eye[1]>s.elevation/20&&s.eye[1]<s.elevation/20+3.8);
      }
      for(const mode of [0,1,2,3]){
        const {samples,flushMs}=await p.evaluate(()=>cycleDeck());
        console.log(name,mode,'render flush ms',flushMs);
        assert.ok(samples[0].blending&&!samples.at(-1).blending);
        if(mode===0||mode===2)assert.ok(samples.some(f=>f.opacity>0&&f.opacity<1),'Missing ceiling fade');
        assert.equal(samples.at(-1).opacity,mode>=2?1:0);
        for(const f of samples){
          assert.equal(f.mode,mode);
          assert.equal(f.floor,floor);
          assert.equal(f.elevation,landing.elevation);
          assert.equal(f.rounds,landing.field.rounds);
          assert.ok(f.eye.every(Number.isFinite)&&f.eye[1]>f.elevation/20);
          if(!f.blending&&mode>=2)assert.ok(f.inside&&f.eye[1]<f.elevation/20+3.8);
        }
      }
      await frame([[0,1,12]]);
      await use('Search supplies');
      const far=await frame([[0,-1,12],[dir,0,24]]);
      const slot=flat?2:1;
      assert.equal(far.field.bag[slot],landing.field.bag[slot]+1);
      assert.equal(far.hp,landing.hp);
      assert.match(await p.textContent('#mission'),/Return via either stair/);
      await checkMap(flat?'flats':'shelter',flat?/Cloth · Return to street/:/Power cell · Return to street/);
      await use('Street level');
      const back=await frame([],2,flat?Math.PI:0,name+'-return');
      assert.ok(back.field.floor===0&&back.elevation===0&&back.px*dir>landing.px*dir);
      assert.ok(await p.isVisible('#shoot'));
      if(flat){await frame([[-1,0,6]]);await use('Open shutter')}
      const street=await frame([[dir,0,29]]);
      assert.ok(street.px*dir>landing.px*dir+180);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS · clinic, apartment, safehouse, both landings, floor loot and four cameras');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
