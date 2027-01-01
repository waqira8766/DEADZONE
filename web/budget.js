// Per-renderer ceilings. Simulation, drops and attack timing stay identical.
const safe=new URLSearchParams(location.search).has('safe');
const app=location.hostname==='appassets.androidplatform.net';
const memory=navigator.deviceMemory||8;
const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<750;
const tiny=safe||memory<=2;
const small=app||memory<=4;
export const budget=Object.freeze(tiny?
  {tier:'Compact',hero:512,enemy:256,decode:1,live:4,dead:2,idle:5,bodies:10,marks:24,motes:160}:
  small?{tier:'Mobile',hero:768,enemy:384,decode:1,live:7,dead:3,idle:8,bodies:16,marks:42,motes:270}:
  mobile?{tier:'Touch',hero:1024,enemy:512,decode:2,live:12,dead:4,idle:14,bodies:24,marks:70,motes:430}:
  {tier:'Full',hero:2048,enemy:1024,decode:4,live:20,dead:8,idle:22,bodies:42,marks:110,motes:760});
