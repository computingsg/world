// Optional browser tests. Only use reviewed local site sources.
// All requests are intercepted and served from a strict file map. No network or login.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
async function main(){
const [root,issues,out]=process.argv.slice(2);
const checks=JSON.parse(fs.readFileSync(issues,'utf8'));
const groups=new Map(), records=[];
for(const e of checks.issues||checks){
 const m=/No static anchor "([^"]+)" in (\/.*)\.$/.exec(e.evidence||e[5]);
 if(!m)continue;
 if(!groups.has(m[2]))groups.set(m[2],new Set());
 groups.get(m[2]).add(m[1]);
}
const launch={headless:true};
if(process.env.CHROME_BIN)launch.executablePath=process.env.CHROME_BIN;
const browser=await chromium.launch(launch);
try{
const context=await browser.newContext({serviceWorkers:'block',acceptDownloads:false});
const cache=new Map();
const base=fs.realpathSync(root);
await context.route('**/*',async route=>{
 const u=new URL(route.request().url());
 if(u.origin!=='https://qa.invalid'||!/\.(js|mjs|json|css|html)$/.test(u.pathname))return route.abort();
 const file=path.resolve(base,'.'+decodeURIComponent(u.pathname));
 try{
   if(!cache.has(file)){
     const real=fs.realpathSync(file);
     if(!real.startsWith(base+path.sep))return route.abort();
     cache.set(file,fs.readFileSync(real));
   }
   const contentType={js:'text/javascript',mjs:'text/javascript',json:'application/json',css:'text/css',html:'text/html'}[file.split('.').pop()];
   return route.fulfill({body:cache.get(file),contentType:contentType+'; charset=utf-8',headers:{'Content-Security-Policy':"connect-src 'self'; worker-src 'none'; form-action 'none'; frame-src 'none'"}});
 }catch{return route.abort()}
});
const page=await context.newPage();
page.setDefaultTimeout(4500);
let errors=[];
page.on('pageerror',e=>errors.push(e.message.slice(0,150)));
async function visit(p){errors=[];await page.goto('https://qa.invalid'+p,{waitUntil:'domcontentloaded'});await page.waitForTimeout(180)}
let test={name:'H2 ch05 recursion controls',passed:false};
try{
 await visit('/h2book/ch05/index.html');
 const state=()=>page.evaluate(()=>['wstep','wback','wend'].map(id=>Number(document.getElementById(id).disabled)).join(''));
 const states=[await state()];
 for (const id of ['wstep','wback','wend','wreset']){await page.locator('#'+id).click();states.push(await state())}
 test.states=states;test.passed=states.join()==='010,000,010,101,010'&&!errors.length;test.errors=errors;
}catch(e){test.error=e.message.slice(0,130)}
for (const [p,ids] of groups){
 try {
 await visit(p);
 const initial=await page.evaluate(()=> (document.querySelector('main')||document.body).innerText.trim().slice(0,3500));
 const matches=await page.evaluate(a=>a.filter(id=>document.getElementById(id)),[...ids]);
 const responses=[],seen=new Set(),failures=[];
 for(const id of ids){
   if(matches.includes(id))continue;
   if(p==='/bettercomputing/python/index.html'&&id==='plan'){
     await page.evaluate(()=>{location.hash='lesson-1'});
     await page.waitForTimeout(150);
     const lesson=await page.locator('main').innerText();
     await page.locator('nav a[href="#plan"]').first().click();
     await page.waitForTimeout(150);
     const menu=await page.locator('main').innerText();
     if(menu!==lesson&&await page.locator('main a[href="#lesson-1"]').count()>0){matches.push(id);continue}
   }
   if(p==='/ibcs/lesson.html?q=A4.4'&&id==='A4.4.1'){
     await visit(p+'#'+id);
     if(await page.evaluate(value=>!!document.getElementById(value)&&document.body.innerText.includes('Ethics of machine learning'),id)){matches.push(id);continue}
   }
   const count=errors.length;
   await page.evaluate(value=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());location.hash=value},id);
   await page.waitForTimeout(85);
   const state=await page.evaluate(()=>({
     dialog:!!document.querySelector('dialog[open]'),
     scene:document.activeElement?.id==='scene'&&!!document.querySelector('#scene-title')?.innerText.trim(),
     text:(document.querySelector('dialog[open]')||document.querySelector('main')||document.body).innerText.trim().slice(0,3500),
     hash:location.hash.slice(1)
   }));
   if(errors.length>count||state.text.length<8){failures.push(id);continue}
   if(p==='/cybersec/index.html'&&id.startsWith('open-')&&(state.dialog||state.scene&&state.hash==='day')&&state.hash!==id)matches.push(id);
   else if(state.hash===id)responses.push([id,state.text]);
 }
 for(const [id,text] of responses){
   if((responses.length>1||initial!==text)&&responses.filter(a=>a[1]===text).length===1)seen.add(id);
 }
 records.push({page:p,matched:matches,distinct:[...seen],pending:[...ids].filter(i=>!matches.includes(i)&&!seen.has(i)),failures,errors});
 }catch(e){records.push({page:p,matched:[],pending:[...ids],errors:[e.message.slice(0,120)]})}
}
fs.writeFileSync(out,JSON.stringify({test,records},null,2));
console.log(test,records.map(r=>[r.page,r.matched.length,r.pending.length,r.errors[0]]));
}finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
