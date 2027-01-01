// Keep the armory and upgrade hints consistent with the shipped Blood recipe order.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recipes,cardHint,preview,unlock,tally,library} from '../web/fusions.js';
const source=f=>readFileSync(new URL('../src/'+f+'.blood',import.meta.url),'utf8');
const ids=new Map(Array.from(source('game').matchAll(/const (WEP_\w+):\s*u64\s*=\s*(\d+)u64/g),m=>[m[1],Number(m[2])]));
const pairs=Array.from(source('fusions').matchAll(/\((WEP_\w+),\s*(WEP_\w+)\)/g),m=>[ids.get(m[1]),ids.get(m[2])]);
assert.deepEqual(pairs,recipes.map(r=>r.slice(0,2)));
assert.equal(pairs.length,8);
const guns=Array.from({length:20},(_,i)=>({name:'Weapon '+i}));
globalThis.localStorage={};
for(let i=0;i<recipes.length;i++){
  const [a,b,name]=recipes[i];
  const s={wepLv:Array(20).fill(0),fusionMask:0,fusionDamage:Array(8).fill(0)};
  assert.ok(preview(a,guns).includes(name)&&preview(b,guns).includes(name));
  assert.equal(cardHint(a,s),'');
  s.wepLv[b]=1;
  assert.ok(cardHint(a,s).includes('Build toward '+name));
  s.wepLv[a]=1;
  assert.ok(cardHint(a,s).includes('Activate '+name));
  s.wepLv[a]=2;s.fusionMask=1<<i;s.fusionDamage[i]=73;
  assert.equal(unlock(s.fusionMask),name);
  assert.equal(tally(s),name+'  ·  73 DMG');
  assert.ok(!cardHint(a,s).includes(name));
  assert.ok(library(s,guns).includes('73 DMG'));
}
assert.equal(Number(localStorage.dzFusions),255);
console.log('PASS · eight Blood recipes match discovery, preview, activation and damage UI');
