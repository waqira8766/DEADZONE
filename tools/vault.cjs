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
    await page.route('**/index.html*',async route=>{
      const response=await route.fetch();
      const body=(await response.text()).replace('requestAnimationFrame(loop);\n}).catch',`
        window.routeTest={
          start(view,sign,live=false){
            if(live){
              doAction(4);doAction(14,0);doAction(1);
            }else doAction(16,1729,256);
            resetInput();pov.restart(view);pov.face(sign*Math.PI/2);labelCamera();
            // Approach along the gap between the centre pillar and the cover.
            const {px,py,obstacles}=lastState;
            const o=obstacles.find(o=>o.kind===(sign<0?10:11));
            const delta=o.x+o.w/2-px;
            const speed=this.move(0,sign,1).py-py;
            // Stay on the pavement until aligned with the opening.
            this.move(0,sign,Math.round(50/Math.abs(speed))-1);
            this.move(Math.sign(delta),0,Math.round(Math.abs(delta/speed)));
            return this.move(0,sign,Math.round(10/Math.abs(speed)));
          },
          move(x,y,n){
            for(let i=0;i<n;i++){
              const span=wasm.dz_step(handle,1/60,x,y,pov.yaw,pov.active?14:10,0);
              lastState=decodeFrame(wasm.memory.buffer,span);
            }
            syncUI(lastState);this.draw();
            return lastState;
          },
          draw(){render3DFrame(lastState,.06)},
          roof(){return city.getObjectByName('shop-roof')?.parent.visible},
          stock(){return city.getObjectByName('shop-supplies')?.visible}
        };
      }).catch`);
      await route.fulfill({response,body});
    });
    await page.goto(new URL('index.html?intro=0',process.argv[2]||'http://127.0.0.1:8765/').href);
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
      assert.equal(await page.evaluate(()=>routeTest.roof()),true);
      if(view===2&&process.argv[3]){
        await page.evaluate(s=>routeTest.move(0,-s,22),sign);
        await shot(kind===11?'shop-front':'checkpoint');
        await page.evaluate(s=>routeTest.move(0,s,22),sign);
      }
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
      assert.equal(await page.getAttribute('#jump','data-glyph'),'vault');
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
      if(kind===11){
        const inside=await page.evaluate(()=>routeTest.move(0,1,11));
        assert.ok(inside.py>o.y+65&&inside.py<o.y+88);
        await shot(view===2?'shop-interior':'shop-shelves');
        const outside=await page.evaluate(dir=>routeTest.move(dir,0,30),view===2?-1:1);
        assert.ok(Math.abs(outside.px-start.px)>115,'stuck at side exit');
      }
      console.log(name,view,start.px,mid.elevation,end.py);
    }
    for(const view of [0,1]){
      // Approach from the right-hand pavement in Free Run, without jumping.
      const st=await page.evaluate(v=>routeTest.start(v,1,true),view);
      const shop=st.obstacles.find(o=>o.kind===11);
      assert.equal(await page.evaluate(()=>routeTest.roof()),false);
      const inside=await page.evaluate(()=>{
        routeTest.move(1,0,29);
        routeTest.move(0,1,26);
        return routeTest.move(-1,0,29);
      });
      assert.ok(Math.abs(inside.px-shop.x-40)<6&&Math.abs(inside.py-shop.y-78)<12,
        JSON.stringify([inside.px,inside.py,shop]));
      assert.equal(await page.textContent('#field-near'),'Search shelves');
      assert.ok(await page.isVisible('#field-near'));
      assert.equal(await page.evaluate(()=>routeTest.stock()),true);
      await shot(view?'shop-close':'shop-wide');
      await page.tap('#field-near');
      const taken=await page.evaluate(()=>routeTest.move(0,0,1));
      assert.equal(taken.field.bag[0],inside.field.bag[0]+1);
      assert.equal(await page.evaluate(()=>routeTest.stock()),false);
      assert.ok(await page.isHidden('#field-near'));
      const left=await page.evaluate(()=>routeTest.move(-1,0,29));
      assert.ok(left.px<shop.x-70);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS • checkpoint, shop, blocked edge, touch, Space, side exits and shelf loot');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
