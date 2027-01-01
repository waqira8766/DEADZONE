// Drive real Overpass geometry on a fixed clock. No test hooks ship in the game.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:480},hasTouch:true,serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/index.html',async route=>{
      const response=await route.fetch();
      const body=(await response.text()).replace('requestAnimationFrame(loop);\n}).catch',`
        window.routeTest={
          start(view,sign){
            doAction(16,1729,256);
            resetInput();pov.restart(view);pov.face(sign*Math.PI/2);labelCamera();
            // Approach along the gap between the centre pillar and the cover.
            const {px,py,obstacles}=lastState;
            const o=obstacles.find(o=>o.kind===(sign<0?10:11));
            const delta=o.x+o.w/2-px;
            const speed=this.move(0,sign,1).py-py;
            this.move(0,sign,Math.round(60/Math.abs(speed))-1);
            return this.move(Math.sign(delta),0,Math.round(Math.abs(delta/speed)));
          },
          move(x,y,n){
            for(let i=0;i<n;i++){
              const span=wasm.dz_step(handle,1/60,x,y,pov.yaw,14,0);
              lastState=decodeFrame(wasm.memory.buffer,span);
            }
            syncUI(lastState);this.draw();
            return lastState;
          },
          draw(){render3DFrame(lastState,.06)}
        };
      }).catch`);
      await route.fulfill({response,body});
    });
    await page.goto(new URL('index.html',process.argv[2]||'http://127.0.0.1:8765/').href);
    await page.waitForFunction(()=>window.routeTest,null,{timeout:60000});
    const shot=async name=>{
      if(!process.argv[3])return;
      fs.mkdirSync(process.argv[3],{recursive:true});
      await page.evaluate(()=>routeTest.draw());
      await page.screenshot({path:process.argv[3]+'/'+name+'.jpg',quality:95});
    };
    for(const [name,kind,sign,view] of [['fence',10,-1,2],['window-wide',11,1,2],['window',11,1,3]]){
      const start=await page.evaluate(([v,s])=>routeTest.start(v,s),[view,sign]);
      const o=start.obstacles.find(o=>o.kind===kind);
      assert.ok(o && Math.abs(o.x+o.w/2-start.px)<3,JSON.stringify([o,start.px]));
      if(name==='window-wide'){
        await page.evaluate(()=>routeTest.move(1,0,7));
        assert.equal(await page.innerText('#jump'),'BLOCKED');
        assert.ok(await page.isDisabled('#jump'));
        await page.keyboard.press('Space');
        const blocked=await page.evaluate(()=>routeTest.move(0,0,1));
        assert.equal(blocked.mantle,0);
        assert.equal(blocked.lift,0);
        await page.evaluate(()=>routeTest.move(-1,0,7));
      }
      await page.evaluate(s=>routeTest.move(0,s,3),sign);
      assert.equal(await page.innerText('#jump'),'VAULT');
      await shot(name);
      if(view===2)await page.tap('#jump');
      else await page.keyboard.press('Space');
      const mid=await page.evaluate(()=>routeTest.move(0,0,19));
      assert.ok(mid.mantle>0 && mid.elevation>24 && Math.abs(mid.py-o.y-o.h/2)<8);
      await shot(name+'-crossing');
      const end=await page.evaluate(()=>routeTest.move(0,0,26));
      assert.ok((end.py-o.y-o.h/2)*sign>o.h/2+17.5);
      assert.equal(end.elevation,0);
      assert.equal(end.mantle,0);
      console.log(name,view,start.px,mid.elevation,end.py);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS • fence, window, blocked edge, touch and Space');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
