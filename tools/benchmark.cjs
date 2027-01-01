const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core');
const fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BINARY||undefined,args:['--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:640,height:360},hasTouch:true,serviceWorkers:'block'});
 page.on('pageerror',e=>console.error(e.message));
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,240))});
 await page.goto(new URL('?arena=1',process.argv[2]||'http://127.0.0.1:8765/').href);
 await page.waitForSelector('#showlab');
 await page.waitForTimeout(2500);
 await page.evaluate(()=>{document.querySelector('#count').value=12;document.querySelector('#suite').click()});
 for(let i=1;i<=4;i++){
  await page.waitForFunction(n=>window.arenaReports?.length>=n,i,{timeout:135000});
  const data=await page.evaluate(()=>window.arenaReports);
  console.log(data.at(-1));
  fs.writeFileSync(process.argv[3]||'benchmark.json',JSON.stringify(data,null,2)+'\n');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
