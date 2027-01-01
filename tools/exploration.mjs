// Replay walking routes against the shipping simulation. No warps,
// invulnerability, empty streets or traversal actions are used on these runs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildingAt,cityLayout} from '../web/stream.js';
import {streetRoute} from '../web/atlas.js';

const {instance:{exports:api}}=await WebAssembly.instantiate(
  readFileSync(process.argv[2]||new URL('../web/game.wasm',import.meta.url)));
function read(span){
  const data=new DataView(api.memory.buffer,Number(span&0xffffffffn),Number(span>>32n));
  return {phase:data.getUint8(4),x:data.getFloat32(47,true),y:data.getFloat32(51,true),
    hp:data.getFloat32(71,true),version:data.getUint32(data.byteLength-13,true),
    seed:data.getUint32(data.byteLength-9,true)};
}
const directions={l:[-1,0],r:[1,0],u:[0,-1],d:[0,1],wait:[0,0]};
const westDoor='l60 d40 r34',eastDoor='d42 l29';
const routes=[
  [westDoor,'l60 u23 l65 u65 r32',0],
  [eastDoor,'l60 u89 l30',0],
  [westDoor,'r30 u18 r170 d65',1],
  [eastDoor,'r31 d48 r176',1],
];
let layout;
for(const [entry,exit,index] of routes){
  const handle=api.dz_new(1729);
  api.dz_action(handle,14,254,0);
  let st=read(api.dz_action(handle,1,0,0));
  layout=cityLayout(api,handle,st.version,st.seed);
  const walk=path=>{
    for(const move of path.split(' ')){
      const [,dir,count]=move.match(/^([a-z]+)(\d+)$/);
      const [x,y]=directions[dir];
      for(let i=0;i<Number(count)&&st.phase!==5;i++){
        if(st.phase===2)st=read(api.dz_action(handle,6,0,0));
        assert.equal(st.phase,1,`${move} ${JSON.stringify(st)}`);
        st=read(api.dz_step(handle,1/60,x,y,0,8,0));
      }
    }
  };
  walk(entry);
  const shelf=layout.core.findIndex(o=>o.kind===14);
  assert.ok(shelf>=0&&shelf<32);
  st=read(api.dz_action(handle,23,shelf,0));
  walk(exit);
  const [x,y]=layout.exits.points[index];
  assert.ok(Math.hypot(st.x-x,st.y-y)<=layout.exits.radius,`${exit} ${JSON.stringify(st)}`);
  walk('wait720');
  assert.equal(st.phase,5,`Failed extraction at ${exit}: ${JSON.stringify(st)}`);
  console.log(`PASS · ${entry} / ${exit} · ${Math.ceil(st.hp)} HP`);
  api.dz_free(handle);
}

const {sites}=layout;
assert.deepEqual(sites.filter(s=>s.access==='enterable').map(s=>s.name),
  ['Night Mart','Clinic','Flats','Safehouse']);
assert.equal(sites.filter(s=>s.type==='booth').length,2);
assert.equal(sites.filter(s=>s.type==='perimeter').length,4);
assert.equal(new Set(sites.map(s=>s.id)).size,sites.length);
const structureKinds=[1,8,10,11,12,13,14,15,16,17,18,19,20];
for(const [i,o] of layout.cover.entries())if(structureKinds.includes(o.kind)){
  assert.equal(sites.filter(s=>s.parts.includes(i)).length,1,`Coverage of footprint ${i}`);
}
// Flood a conservative 25 cm grid, keeping a full player radius free on all
// four sides. A shutter approach must be reachable with every shutter closed.
const step=5,n=layout.size*6/step;
const grid=new Uint8Array(n*n),queue=new Int32Array(n*n);
const cell=(x,y)=>Math.round(y/step)*n+Math.round(x/step);
const pad=18;
for(const o of layout.cover){
  const left=Math.ceil((o.x-pad)/step),right=Math.floor((o.x+o.w+pad)/step);
  for(let j=Math.ceil((o.y-pad)/step);j*step<=o.y+o.h+pad;j++)
    grid.fill(1,j*n+left,j*n+right+1);
}
let head=0,tail=0;
queue[tail++]=cell(1500,1100);
while(head<tail){
  const pos=queue[head++];
  for(const next of [pos+1,pos-1,pos+n,pos-n]){
    if(grid[next])continue;
    const x=next%n,y=Math.floor(next/n);
    if(x<8||x>n-8||y<8||y>n-8)continue;
    grid[next]=2;queue[tail++]=next;
  }
}
for(const s of sites){
  assert.ok(['enterable','unlockable','sealed'].includes(s.access));
  if(s.access==='sealed'){assert.ok(s.reason);continue}
  if(s.access==='unlockable')assert.ok(s.unlock);
  assert.equal(s.approaches.length,2);
  assert.ok(s.approaches[0].x<s.x&&s.approaches[1].x>s.x);
  assert.equal(buildingAt(layout,s.x,s.y),s);
  for(const a of s.approaches){
    assert.equal(grid[cell(a.x,a.y)],2,`${s.name} ${a.label}`);
    assert.equal(buildingAt(layout,a.x,a.y),undefined);
  }
}
for(const o of layout.lockers)assert.equal(grid[cell(o.x+o.w/2,o.y-28)],2);
console.log(`PASS · ${sites.length} structures and boundary sections · 8 approaches · 30 lockers`);

// Every plotted leg must leave room for a walking survivor. Sample every
// 5 cm against the independent rectangle list, including each closed gate.
const destinations=sites.filter(s=>s.type==='building').flatMap(s=>s.approaches)
  .concat(layout.exits.points.map(([x,y])=>({x,y})));
for(const [x,y] of [[1500,1100],[1380,1278],[3500,1350],[5940,5940]]){
  for(const end of destinations){
    const path=streetRoute(layout.cover,6000,{x,y},end);
    assert.deepEqual(path[0],{x,y});
    assert.equal(path.at(-1).x,end.x);
    assert.equal(path.at(-1).y,end.y);
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y));
      for(let j=0;j<=n;j++){
        const px=a.x+(b.x-a.x)*j/n,py=a.y+(b.y-a.y)*j/n;
        if(layout.cover.some(o=>px>=o.x-17.5&&px<=o.x+o.w+17.5&&py>=o.y-17.5&&py<=o.y+o.h+17.5))
          assert.fail(`Route crosses cover at ${px},${py}`);
      }
    }
  }
}
const west=sites.find(s=>s.id==='clinic').approaches[0];
assert.equal(streetRoute(layout.obstacles(1),6000,{x:3500,y:1350},west).length,2);
assert.equal(streetRoute(layout.cover,6000,{x:3500,y:1350},{x:3342,y:1350}),null);
console.log('PASS · 40 walking paths · closed shutter detour and open shutter shortcut');
