// Short, repeatable render probes. Use benchmark.cjs for sustained frame pacing.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,
    args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const viewport={width:640,height:360};
    const p=await browser.newPage({viewport,hasTouch:true,serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/index.html*',async route=>{
      const response=await route.fetch();
      const marker='requestAnimationFrame(loop);\n}).catch';
      const source=await response.text();
      assert.ok(source.includes(marker));
      const body=source.replace(marker,`
        window.probe=async ({view,count,seed,samples})=>{
          pov.restart(view);labelCamera();
          doAction(16,seed,256*count);
          const gl=renderer.getContext(),pixel=new Uint8Array(4);
          const frames=[];
          for(let i=0;i<samples+4;i++){
            await new Promise(requestAnimationFrame);
            const angle=i*.31;
            pov.face(angle);
            const start=performance.now();
            const span=wasm.dz_step(handle,1/60,.35,0,angle,view>=2?14:10,0);
            const sim=performance.now()-start;
            lastState=decodeFrame(wasm.memory.buffer,span);
            syncUI(lastState);
            render3DFrame(lastState,1/60);
            // Force completion: do not count only the CPU submission time.
            gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
            if(gl.isContextLost())throw Error('WebGL context lost');
            if(i>=4)frames.push({ms:performance.now()-start,sim,calls:renderer.info.render.calls,
              ...renderer.info.memory,bytes:wasm.memory.buffer.byteLength,enemies:lastState.zombies.length});
          }
          return frames;
        };
      }).catch`);
      await route.fulfill({response,body});
    });
    await p.goto(new URL('index.html?intro=0',process.argv[2]||'http://127.0.0.1:8765/').href);
    await p.waitForFunction(()=>window.probe,null,{timeout:60000});
    const seed=1729,samples=20,results=[];
    for(const count of [50,100,200,500]){
      for(const [view,camera] of ['wide','close','third','first'].entries()){
        const frames=await p.evaluate(options=>window.probe(options),{view,count,seed,samples});
        assert.ok(frames.every(f=>f.enemies===count&&f.calls>0&&f.ms>0));
        assert.deepEqual(errors,[]);
        const sorted=k=>frames.map(f=>f[k]).sort((a,b)=>a-b);
        const p95=k=>+sorted(k)[Math.ceil(samples*.95)-1].toFixed(2);
        const peak=k=>sorted(k).at(-1);
        const result={camera,count,p95Ms:p95('ms'),simP95Ms:p95('sim'),draws:peak('calls'),
          geometries:peak('geometries'),textures:peak('textures'),wasmBytes:peak('bytes')};
        results.push(result);
        console.log(JSON.stringify(result));
      }
    }
    if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({
      browser:browser.version(),renderer:'SwiftShader, synchronous 1px readback',
      viewport,seed,samples,results
    },null,2)+'\n');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
