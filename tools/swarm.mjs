// Isolate simulation step + binary frame encoding. No browser or draw time.
import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
const bytes=readFileSync(process.argv[2]||new URL('../web/game.wasm',import.meta.url));
const {instance:{exports:api}}=await WebAssembly.instantiate(bytes,{});
const round=x=>Math.round(x*1000)/1000;
const results=[];
for(const enemies of [50,100,200,500]){
  const h=api.dz_new(1729);
  let span=api.dz_action(h,16,1729,256*enemies);
  const times=[];
  const mem=()=>api.memory.buffer.byteLength/1048576;
  const initial=mem();
  for(let n=0;n<720;n++){
    const t=performance.now();
    span=BigInt.asUintN(64,api.dz_step(h,1/60,0,0,0,10,0));
    const dt=performance.now()-t;
    assert(span>0n);
    if(n>=120)times.push(dt);
  }
  const view=new DataView(api.memory.buffer,Number(span&0xffffffffn),Number(span>>32n));
  assert.equal(view.getUint8(4),1);
  times.sort((a,b)=>a-b);
  results.push({enemies,medianMs:round(times[300]),p95Ms:round(times[570]),peakMs:round(times[599]),
    finalFrameBytes:view.byteLength,initialMiB:initial,finalMiB:mem()});
  api.dz_free(h);
}
console.log(JSON.stringify({seed:1729,warmup:120,samples:600,node:process.version,results},null,2));
