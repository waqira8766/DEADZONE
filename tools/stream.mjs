// Exercise the same static layout export and instanced batches as the web client.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../web/vendor/three.module.min.js';
import {cityLayout,streamBlocks} from '../web/stream.js';
import {coverHeights} from '../web/scenery.js';

const {instance:{exports:api}}=await WebAssembly.instantiate(
  readFileSync(process.argv[2]||new URL('../web/game.wasm',import.meta.url)),{});
const handle=api.dz_new(42);
assert.equal(api.dz_city_layout(handle),0n);
api.dz_action(handle,14,254,0);
const frame=api.dz_action(handle,1,0,0);
const d=new DataView(api.memory.buffer,Number(frame&0xffffffffn),Number(frame>>32n));
const version=d.getUint32(d.byteLength-13,true),seed=d.getUint32(d.byteLength-9,true);
const layout=cityLayout(api,handle,version,seed);
assert.equal(layout.lots.length,36);
assert.equal(layout.lockers.length,30);
const yards=layout.cover.slice(layout.core.length).filter(o=>o.kind<16);
assert.equal(yards.length,202);
assert.deepEqual(layout.rooms.map(r=>[r.key,r.name]),[[9,'Clinic'],[13,'Flats'],[14,'Safehouse']]);
assert.equal(layout.cover.length,layout.core.length+yards.length+36);
for(const room of layout.rooms){
  assert.equal(room.parts.length,12);
  const open=layout.obstacles(1<<room.id);
  assert.equal(open[room.door].h,12);
  assert.equal(layout.cover[room.door].h,80);
  assert.equal(layout.obstacles(0),layout.cover);
  assert.equal(open,layout.obstacles(1<<room.id));
  for(const other of layout.rooms)if(other!==room)assert.equal(open[other.door].h,80);
}
assert.deepEqual(layout.exits.points,[[990,890],[2220,1470]]);
const city=new T.Group(),update=streamBlocks(T,city,layout);
const matrix=new T.Matrix4();
for(const [i,o] of yards.entries()){
  city.children[0].getMatrixAt(i,matrix);
  const e=matrix.elements;
  const actual=[e[12]-e[0]/2,e[14]-e[10]/2,e[0],e[10],e[5]];
  const expected=[o.x/20,o.y/20,o.w/20,o.h/20,coverHeights[o.kind]];
  actual.forEach((v,k)=>assert.ok(Math.abs(v-expected[k])<.0001,`Obstacle ${i}, component ${k}`));
}
const ids=city.children.map(m=>m.uuid);
const counts=[];
for(let i=0;i<36*3;i++){
  const chunk=i*17%36;
  const st={chunk,field:{searched:i>=36&&i<72?0x3fffffff:0}};
  update(st);
  assert.deepEqual(ids,city.children.map(m=>m.uuid));
  const block=city.userData.stream;
  assert.equal(block.focus,chunk);
  assert.ok(block.active.length<=9&&block.active.includes(chunk));
  assert.equal(new Set(block.active).size,block.active.length);
  assert.equal(block.solids,yards.length);
  for(const m of city.children)assert.ok(m.count<=m.instanceMatrix.count);
  if(i<36)counts[chunk]=city.children.map(m=>m.count);
  if(i>=72)assert.deepEqual(city.children.map(m=>m.count),counts[chunk]);
}
api.dz_free(handle);
console.log('PASS · 36 chunks, 30 lockers, shuffled revisits, stable instance IDs and counts');
