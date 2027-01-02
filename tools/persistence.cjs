// Freeze only the display clock. Use production actions, collision, IndexedDB
// and WebAssembly. Inject storage failures at the transaction boundary.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  try{
    const p=await browser.newPage({viewport:{width:960,height:480},hasTouch:true,serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
    await p.addInitScript(()=>{
      window.writes=0;
      const original=IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put=function(value,key){
        if(this.name==='checkpoints'&&key==='head'){
          if(window.fault==='quota')throw new DOMException('Storage full','QuotaExceededError');
          if(window.fault==='interrupt')this.transaction.abort();
          this.transaction.addEventListener('complete',()=>window.writes++);
        }
        return original.call(this,value,key);
      };
    });
    await p.route('**/index.html*',async route=>{
      const response=await route.fetch();
      const body=(await response.text()).replace('handle = wasm.dz_new(seed)','handle = wasm.dz_new(1729)')
        .replace('requestAnimationFrame(loop);\n}).catch',`
          window.state=()=>lastState;
          window.view=()=>[pov.mode,pov.yaw,pov.pitch];
          window.look=()=>pov.look(.18,-.23);
          window.walk=(steps=[])=>{
            for(const [x,y,n] of steps)for(let i=0;i<n;i++){
              if(lastState.phase===2)doAction(6,0);
              if(lastState.phase!==1)break;
              lastState=decodeFrame(wasm.memory.buffer,wasm.dz_step(handle,1/60,x,y,0,8,0));
            }
            syncUI(lastState);render3DFrame(lastState,1/60);
            const {phase,px,py,hp,kills,runTimeS,objectiveDone,targetProgress,field,zombies,level}=lastState;
            return {phase,px,py,hp,kills,runTimeS,objectiveDone,targetProgress,field,level,
              zombies:zombies.map(z=>[z.id,z.kind,z.x,z.y,z.hp])};
          };
        }).catch`);
      await route.fulfill({response,body});
    });
    const tap=sel=>p.tap(sel);
    const walk=(...steps)=>p.evaluate(steps=>walk(steps),steps);
    const shot=async name=>{
      if(process.argv[3])await p.screenshot({path:path.join(process.argv[3],name+'.jpg'),quality:93});
    };
    const boot=async()=>{
      await p.goto(new URL('index.html?intro=0',process.argv[2]).href);
      await p.waitForFunction(()=>window.walk&&document.querySelector('#loader.hide'),null,{timeout:60000});
      await tap('#route');
      await tap('#city-route');
    };
    const enter=async()=>{
      await tap('#btn-deploy');
      await p.waitForFunction(()=>state().phase===1);
    };
    const pause=async(status='saved')=>{
      await tap('#pause-btn');
      await p.waitForFunction(status=>document.querySelector('#city-status')?.dataset.state===status,status,{timeout:6000});
    };
    const resume=async()=>{
      await boot();
      assert.match(await p.innerText('#btn-deploy'),/RESUME/i);
      await enter();
      return walk();
    };
    const profile=()=>p.evaluate(()=>['dzWorkshop','dzRecord1','dz3d_evo_career','dz05Unlocks','dzStarter','dzFusions'].map(k=>localStorage.getItem(k)));
    await boot();
    assert.ok(await p.locator('#city-status').count(),'City save status missing');
    const before=await profile();
    await enter();
    await walk([0,1,42],[-1,0,29]);
    await tap('#field-near');
    const inside=await walk([1,0,31]);
    assert.equal(inside.objectiveDone,1);
    await pause();
    await shot('paused');
    await tap('#btn-quit');
    await p.waitForFunction(()=>state().phase===0);
    assert.deepEqual(await resume(),inside);
    await shot('resumed');
    console.log('PASS · Night Mart, inventory, enemies and mission match on reload');
    for(const fault of ['quota','interrupt']){
      await walk([0,1,20]);
      await p.evaluate(f=>window.fault=f,fault);
      await pause('error');
      assert.deepEqual(await resume(),inside);
      console.log('PASS · rollback after',fault);
    }
    const hold=await walk([0,1,48],[1,0,176]);
    assert.ok(hold.targetProgress>0);
    await pause();
    assert.deepEqual(await resume(),hold);
    await shot('hold');
    await p.evaluate(()=>new Promise((resolve,reject)=>{
      const request=indexedDB.open('deadzone-city');
      request.onsuccess=()=>{
        const db=request.result,tx=db.transaction('checkpoints','readwrite'),s=tx.objectStore('checkpoints');
        tx.oncomplete=()=>{db.close();resolve()};tx.onabort=()=>reject(tx.error);
        const head=s.get('head');
        head.onsuccess=()=>{
          const key=head.result.slot,record=s.get(key);
          record.onsuccess=()=>{const data=record.result;data.bytes[90]^=1;s.put(data,key)};
        };
      };
    }));
    assert.deepEqual(await resume(),inside);
    console.log('PASS · corrupt newest slot recovered previous fight');
    await walk([0,1,48],[1,0,176]);
    const result=await walk([0,0,725]);
    assert.equal(result.phase,5);
    await p.waitForFunction(()=>document.querySelector('#city-status').dataset.state==='saved');
    await boot();
    assert.doesNotMatch(await p.innerText('#btn-deploy'),/RESUME/i);
    assert.deepEqual(await profile(),before);
    console.log('PASS · finished extraction cannot be resumed, campaign unchanged');
    await enter();
    await walk([0,1,23],[1,0,166],[0,1,286],[1,0,24]);
    await tap('#field-near');
    await walk([1,0,20]);
    await tap('#field-near');
    const basement=await walk([1,0,24]);
    assert.equal(basement.field.floor,2);
    await walk([0,1,12]);
    assert.equal(await p.textContent('#field-near'),'Search supplies');
    await tap('#field-near');
    await p.waitForFunction(()=>document.querySelector('#city-status').dataset.state==='saved');
    const writes=await p.evaluate(()=>window.writes);
    await tap('#cycle-view');await tap('#cycle-view');await tap('#cycle-view');
    const camera=await p.evaluate(()=>{look();return view()});
    assert.equal(camera[0],3);
    assert.ok(Number.isFinite(camera[2]));
    const rolling=await walk([0,0,1810]);
    assert.equal(rolling.field.floor,2);
    assert.equal(rolling.field.caches,32);
    await p.waitForFunction(count=>window.writes>count,writes);
    assert.equal(await p.evaluate(()=>window.writes),writes+1);
    // Move past the checkpoint, then suppress the last-chance lifecycle
    // events to model a force-close without destroying the test context.
    const later=await walk([0,-1,12]);
    assert.notEqual(later.py,rolling.py);
    await p.evaluate(()=>{
      for(const event of ['blur','visibilitychange','pagehide'])
        window.addEventListener(event,e=>e.stopImmediatePropagation(),{capture:true});
    });
    assert.deepEqual(await resume(),rolling);
    assert.deepEqual(await p.evaluate(()=>view()),camera);
    await shot('basement-resumed');
    console.log('PASS · 30s autosave, basement, opened cabinet and first-person aim');
    const shifted=await walk([-1,0,6]);
    await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
    await p.waitForSelector('#ov-pause.show #city-status[data-state=saved]');
    assert.deepEqual(await resume(),shifted);
    assert.deepEqual(await profile(),before);
    assert.deepEqual(errors,[]);
    console.log('PASS · background pause and restore');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
