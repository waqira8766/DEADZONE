// Check the public snapshot ABI against two independent running slots.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {crc32} from 'node:zlib';
const {instance:{exports:w}}=await WebAssembly.instantiate(
  readFileSync(process.argv[2]||new URL('../web/game.wasm',import.meta.url)));
const view=s=>new Uint8Array(w.memory.buffer,Number(s&0xffffffffn),Number(s>>32n));
const first=w.dz_new(1729),second=w.dz_new(22);
assert.equal(typeof w.dz_city_save,'function');
assert.equal(w.dz_city_save(first),0n);
w.dz_action(first,14,254,0);
w.dz_action(first,1,0,0);
const step=(h,i)=>view(w.dz_step(h,1/60,i<100?1:0,i>=100?1:0,.25,8,0)).slice();
for(let i=0;i<90;i++)if(step(first,i)[4]===2)w.dz_action(first,6,0,0);
const snapshot=view(w.dz_city_save(first)).slice();
assert.deepEqual([0,4,8,12].map(offset=>new DataView(snapshot.buffer).getUint32(offset,true)),
  [0x53435a44,1,2,1729]);
assert.equal(w.dz_city_buffer(second,19),0n);
assert.equal(w.dz_city_buffer(second,524289),0n);
const restore=(h,bytes)=>{
  view(w.dz_city_buffer(h,bytes.length)).set(bytes);
  return w.dz_city_restore(h);
};
assert.equal(view(restore(second,snapshot))[4],1);
const damaged=snapshot.slice();
damaged[101]^=1;
assert.equal(restore(second,damaged),0n);
// These malformed inputs pass the outer CRC and reach the actual decoder.
for(const offset of [0,4,8,12]){
  const bytes=snapshot.slice();
  bytes[offset]^=1;
  new DataView(bytes.buffer).setUint32(bytes.length-4,crc32(bytes.subarray(0,-4)),true);
  assert.equal(restore(second,bytes),0n,`unexpected header accepted at ${offset}`);
}
for(const n of [21,220,900,snapshot.length-1,snapshot.length+1]){
  const bytes=new Uint8Array(n);
  bytes.set(snapshot.subarray(0,n));
  new DataView(bytes.buffer).setUint32(n-4,crc32(bytes.subarray(0,-4)),true);
  assert.equal(restore(second,bytes),0n);
}
for(let i=90;i<390;i++){
  const a=step(first,i),b=step(second,i);
  assert.deepEqual(b,a,`diverged on tick ${i+1}`);
  if(a[4]===2)for(const h of [first,second])w.dz_action(h,6,0,0);
  else assert.equal(a[4],1);
}
const again=view(w.dz_city_save(first)).slice();
for(let i=0;i<10;i++)assert.ok(restore(second,again));
const warm=w.memory.buffer.byteLength;
for(let i=0;i<150;i++)assert.ok(restore(second,again));
assert.equal(w.memory.buffer.byteLength,warm);
w.dz_free(first);w.dz_free(second);
console.log('PASS · 300 identical frames, invalid writes isolated, 150 repeat restores',snapshot.length,'bytes, WASM',warm);
