// Run against the same local web server as smoke.cjs.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY||undefined});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.route('**/rig-test',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
  await page.goto(new URL('rig-test',process.argv[2]||'http://127.0.0.1:8765/').href);
  await page.evaluate(async()=>{
   const {createRigs}=await import('./rigs.js'),T=await import('./vendor/three.module.min.js');
   const root=new T.Group(),rigs=createRigs(root),held={g:new T.Group(),id:0};
   const state={phase:1,field:{guard:0},stance:0,prone:0,roll:0,mantle:0,land:0,elevation:0,aim:0,px:0,py:0,pvx:0,pvy:0,timeS:0,cues:[],viewYaw:0,corpses:[],zombies:[]};
   const wait=()=>new Promise(r=>setTimeout(r,30));
   const visible=()=>root.children.filter(n=>n.visible);
   for(const [heroId,name] of ['vanguard','ronin','volt','pyro','medic','helper'].entries()){
    state.heroId=heroId;
    const draw=()=>rigs.survivor(state,held,.016,0,false);
    if(draw()!==null||visible().length)throw Error('proxy flash '+name);
    for(let i=0;i<300&&draw()===null;i++)await wait();
    if(visible().length!==1||visible()[0].name!==name)throw Error('missing '+name);
   }
   state.first=true;rigs.survivor(state,held,.016,0,false);
   state.zombies=Array.from({length:7},(_,id)=>({id,x:id*5,y:10,kind:0,flags:0,atkAnim:0}));
   const draw=()=>rigs.enemies(state,.016,true,()=>{});
   for(let i=0;i<300&&draw().size<7;i++)await wait();
    const before=new Set(visible());
    if(before.size!==7)throw Error('live rigs');
    const skeletons=new Set();
    for(const actor of before){
      const local=new Set();
      actor.traverse(node=>{if(node.isSkinnedMesh)local.add(node.skeleton)});
      if(local.size!==1)throw Error('Walker has '+local.size+' skeletons for one skin');
      skeletons.add([...local][0]);
    }
    if(skeletons.size!==7)throw Error('Actors must animate independently');
   state.corpses=state.zombies.map(z=>({...z,a:1,fallT:0}));state.zombies=[];
   for(let i=0;i<100;i++){
    state.corpses.reverse();
    for(const c of state.corpses){c.a-=.008;c.fallT=Math.min(1,i/30)}
    const covered=draw();
    if(covered.size!==7||!visible().length||visible().some(n=>!before.has(n)))throw Error('corpse swapped');
   }
   state.corpses=[];
   if(draw().size||visible().length)throw Error('stale death');
  });
  console.log('PASS · 6 heroes and 7 simultaneous deaths');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
