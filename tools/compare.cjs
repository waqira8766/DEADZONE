const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,
   args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const tap=s=>p.tap(s),part=n=>tap(`[data-bit="${n}"]`);
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.dzOptics||'[]')[0]||0);
  const capture=async name=>{if(process.argv[3])await p.screenshot({path:process.argv[3]+'-'+name+'.jpg',quality:90})};
  const menu=new URL(process.argv[2]||'http://127.0.0.1:8765/');
  menu.searchParams.set('intro','0');
  await p.goto(menu.href);
  await p.waitForFunction(()=>window.readyDZ);
  await tap('#inspect');
  await part(8);
  assert.equal(await saved(),0,'preview must leave the saved kit intact');
  await part(2);
  await part(4);
  await part(1);
  const values=()=>p.locator('#comparison tbody tr').evaluateAll(rows=>rows.map(row=>[...row.cells].map(c=>c.textContent)));
  assert.deepEqual((await values()).slice(0,4),[
    ['Damage','100%','108%'],['Recoil','100%','72%'],['Range','100%','90%'],['Accuracy','±1.4°','±1.4°']
  ]);
  await capture('comparison');
  await tap('#form');
  assert.equal((await values())[3][2],'±6.0°');
  await tap('#reset-kit');
  assert.ok(await p.isDisabled('#apply-kit'));
  await part(2);await part(8);await tap('#apply-kit');
  assert.equal(await saved(),10);
  await part(2);await tap('#next-arm');
  assert.equal((await values())[0][1],'100%');
  await tap('#next-arm');
  assert.ok(await p.isHidden('#comparison'));
  await p.reload();
  await p.waitForFunction(()=>window.readyDZ);
  await tap('#inspect');
  assert.deepEqual((await values())[1],['Recoil','72%','72%']);
  await part(8);
  for(const [width,height] of [[320,640],[740,360],[844,390]]){
    await p.setViewportSize({width,height});
    for(const sel of ['#apply-kit','#reset-kit','#close-armory','#form','[data-bit="8"]','#zoom-arm']){
      const b=await p.locator(sel).boundingBox();
      assert.ok(b.x>=0&&b.x+b.width<=width+1&&b.y>=0&&b.y+b.height<=height+1,`${width} ${sel} ${JSON.stringify(b)}`);
      await p.tap(sel,{trial:true});
    }
    await capture('kit-'+width);
  }
  await tap('#close-armory');await tap('#inspect');
  assert.ok(await p.isDisabled('#apply-kit'));
  assert.equal(await saved(),10);
  assert.deepEqual(errors,[]);
  console.log('PASS • preview, comparison, reset, apply, persistence, switching and cancel');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
