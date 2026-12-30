const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true});
 try{
 const page=await b.newPage({viewport:{width:1280,height:960}});
 page.setDefaultTimeout(4000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(process.argv[2]).href);
 assert.deepEqual(errors,[]);
 if(process.argv[3])await page.screenshot({path:process.argv[3]});
 await page.locator('.action').click();
 assert.equal(await page.locator('#filter').inputValue(),'error');
 await page.locator('#q').fill('icaic');assert.equal(await page.locator('tbody tr').count(),18);
 const download=page.waitForEvent('download');await page.locator('#export').click();
 assert.equal((await download).suggestedFilename(),'Findings.csv');
 await page.locator('nav button').nth(2).click();
 await page.selectOption('#filter','Recursion');await page.selectOption('#collection','H2CPBook');
 assert.ok(await page.locator('details[open]').count()>0);
 await page.locator('nav button').nth(3).click();
 await page.locator('#next').click();assert.ok((await page.locator('[role=status]').innerText()).includes('Page 2'));
 await page.locator('#q').fill('2.1.3');
 assert.equal(await page.locator('tbody tr').count(),1);
 await page.setViewportSize({width:390,height:830});
 for(let i=0;i<6;i++){
   await page.locator('nav button').nth(i).click();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'mobile overflow '+i);
 }
 assert.deepEqual(errors,[]);console.log('6 tabs, mobile width, filters, export, paging and 2.1.3 verified');
 } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
