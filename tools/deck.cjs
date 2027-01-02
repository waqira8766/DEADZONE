// A real touch viewport with an asymmetric cutout; also check the old save path.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY||undefined,
   args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(15000);
  const menu=new URL(url);menu.searchParams.set('intro','0');
  await page.goto(menu.href);
  await page.waitForFunction(()=>window.readyDZ);
  await page.locator('#btn-deploy').waitFor({state:'visible'});
  await page.locator('#btn-deploy').tap({trial:true});
  await page.evaluate(()=>document.fonts.ready);
  const capture=async name=>{if(process.argv[3])await page.screenshot({path:process.argv[3]+'-'+name+'.jpg',quality:90})};
  await capture('lobby');
  const tap=selector=>page.locator(selector).tap();
  assert.equal(await page.locator('#settings svg,#sound svg,#pause-settings svg').count(),3,'SVG controls');
  await tap('#sound');
  assert.match(await page.innerText('#sound'),/OFF/);
  await tap('#sound');
  assert.equal(await page.locator('#sound svg').count(),1);
  await tap('#settings');
  await capture('settings');
  await tap('[aria-controls=panel-HUD]');
  assert.equal(await page.locator('#pref-largeText').count(),1,'large text preference');
  const size=()=>page.locator('#panel-HUD .adjust').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
  const small=await size();
  await tap('#pref-largeText');
  assert.ok(await size()>small);
  await tap('#save-options');
  const session=await page.context().newCDPSession(page);
  for(const [width,height,left,right,top,bottom] of [[320,640,0,0,28,18],[844,390,56,8,0,18],[740,360,0,50,0,14]]){
    await page.setViewportSize({width,height});
    await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{left,right,top,bottom}});
    await tap('#settings');
    await tap('[aria-controls=panel-HUD]');
    if(width>500){
      const side=left?'Left':'Right';
      await page.selectOption('#pref-reach',side);
      const b=await page.locator('#options').boundingBox();
      assert.ok(left?b.x<left+16:b.x+b.width>width-right-16,'thumb reach '+side);
    }
    await tap('#pref-contrast');
    const ok=await page.locator('#options').evaluate((el,[left,right,top,bottom])=>{
      const b=el.getBoundingClientRect();
      return el.scrollWidth<=el.clientWidth+1&&b.left>=left&&b.right<=innerWidth-right&&b.top>=top&&b.bottom<=innerHeight-bottom;
    },[left,right,top,bottom]);
    assert.ok(ok,`safe settings ${width}`);
    await tap('#save-options');
    await capture('hangar-'+width);
    const deploy=await page.locator('#btn-deploy').boundingBox();
    assert.ok(deploy.y+deploy.height<=height-bottom+1,`deploy bottom ${width} ${JSON.stringify(deploy)}`);
    for(const id of ['dossier','settings','sound','kit','inspect','route','btn-deploy']){
      const el=page.locator('#'+id);
      await el.scrollIntoViewIfNeeded();
      const b=await el.boundingBox();
      assert.ok(b.x>=left&&b.x+b.width<=width-right,`${id} ${width} ${JSON.stringify(b)}`);
      await el.tap({trial:true});
    }
  }
  await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{}});
  await page.setViewportSize({width:390,height:844});
  await page.reload();
  await tap('#settings');
  await tap('[aria-controls=panel-HUD]');
  assert.ok(await page.isChecked('#pref-largeText'));
  assert.equal(await page.inputValue('#pref-reach'),'Right');
  await tap('#save-options');
  assert.deepEqual(errors,[]);
  console.log('PASS • hangar and settings');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
