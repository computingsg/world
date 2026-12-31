// Run against a built site or a deployed release. No sign-in or learner data.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const local=process.argv[2]!=='live';
const home=local?'http://127.0.0.1:8123/':'https://computing.sg/world/';
const projects=JSON.parse(fs.readFileSync('public-projects.json'));
const errors=[];
let page;
async function check(browser,width,height){
 const p=page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
 p.setDefaultTimeout(10000);
 p.on('pageerror',e=>errors.push(e.message));
 const count=async(sel,n)=>assert.equal(await p.locator(sel).count(),n,sel);
 async function visit(hash,sel){
  await p.goto(home+'#'+hash,{waitUntil:'domcontentloaded'});
  await p.locator(sel).first().waitFor({state:'visible'});
 }
 async function fit(){
  const diff=await p.locator('#modal').evaluate(m=>m.scrollWidth-m.clientWidth);
  assert(diff<=2,'overflow at '+p.url()+' by '+diff)
 }
 await visit('world-map','.wmNext');
 await fit();await count('.wmDeck .xCard',6);await count('.wmTrips button',5);
 await p.click('.wmNext');await p.waitForSelector('.lfStatus');
 await p.click('#close');
 await p.click('#all');await p.waitForSelector('.libHome');await fit();
 await count('.visit',6);await count('.libFilters option',projects.length+1);
 for(const name of projects){
  await p.selectOption('.libFilters select',name);
  const href=await p.locator('.libRow a').first().getAttribute('href');
  assert(href.startsWith('https://computing.sg/'+(name==='computingsg.github.io'?'':name+'/')),name)
 }
 await p.selectOption('.libFilters select','');
 await p.fill('#inside input','Python');await fit();
 await p.locator('.libSave').first().click();
 const saved=await p.locator('.libRow a').first().getAttribute('href');
 await p.reload();await p.click('.libFilters button');await count('.libRow',1);
 assert.equal(await p.locator('.libRow a').getAttribute('href'),saved);
 await p.click('.libSave');await count('.libRow',0);
 await p.click('.libHome');await p.click('#mic2');
 await p.fill('#heard','find Python');await p.click('#go');
 assert.equal(await p.inputValue('#inside input'),'python');
 await p.click('.libHome');
 await p.locator('.wmNav button').first().click();
 assert.equal(await p.locator('#tourVideo').getAttribute('src'),'python-to-recursion.mp4');
 await p.click('#openTrail');await count('.trailName',5);
 await p.locator('.trailName').last().click();await p.waitForSelector('.tutor');
 assert.equal(await p.textContent('#modalTitle'),'Recursion');
 await visit('world-map','.wmNext');assert.match(await p.textContent('.wmNext'),/Recursion/);
 for(let i=0;i<6;i++){
  await visit('world-map','.wmNext');
  await p.locator('.wmDeck .xCard').nth(i).click();
  const stage=i?'.xStages button':'.rStrip button';
  await p.waitForSelector(stage);await count(stage,5);
  await p.click('#close');
  await p.click('#talk');
  const right=await p.evaluate(()=>islands[current][6]);
  await p.locator('#inside .choice').nth(right).click();
  await p.waitForSelector('.feedback.win');
  await p.click('#close');
 }
 assert.equal(await p.textContent('#badge'),'6 / 6');
 const routes={'first-flight':'.lfGo','return-flight':'.rfChoices','night-mail':'.nmDeck','changing-tides':'.nmPython','reef-radar':'.nmPython','echo-strait':'.nmPython','signals':'.sigList','orchid-relay':'.relayMap','orchid-relay/race':'.rgDeck','orchid-relay/python':'.dpDeck','orchid-relay/search':'.bqDeck','orchid-relay/journey':'.rvChart','trace':'.traceGrid','missions':'.xIndex'};
 for(const [route,selector] of Object.entries(routes))await visit(route,selector);
 for(const key of await p.evaluate(()=>signalKeys))await visit('signals/'+key+'/1','.sigDeck');
 for(const key of await p.evaluate(()=>topics.map(t=>t[0])))await visit('topic/'+key,'.tutor');
 await visit('library','.libFilters');
 const stats=await p.evaluate(()=>[pageIndex.length,catalogue.length,pageIndex.every(([path])=>catalogue.some(r=>r.path===path))]);
 assert(stats[0]>0&&stats[2],JSON.stringify(stats));
 let calls=0;
 await p.route('https://api.github.com/repos/computingsg/world/actions/workflows/monitor.yml/runs**',r=>{
  const headers={'access-control-allow-origin':'*'};
  if(++calls!==2)return r.fulfill({status:403,headers,body:'limited'});
  const tick=id=>({id,run_attempt:1,actor:{login:'github-actions[bot]'},event:'workflow_dispatch',status:'completed',conclusion:'success',updated_at:new Date().toISOString()});
  return r.fulfill({headers,json:{workflow_runs:[tick(22),tick(11)]}})
 });
 await p.route('https://api.github.com/repos/computingsg/world/actions/runs/*/jobs**',r=>{
  const completed_at=r.request().url().includes('/22/')?'2026-12-01T02:15:10Z':'2026-12-01T02:00:00Z';
  return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{jobs:[{name:'check',steps:[{name:'Check public default branches',conclusion:'success',completed_at}]}]}})
 });
 await p.goto(home+'dashboard.html');await p.waitForSelector('#blocks button');
 await count('#blocks button',projects.length);
 await count('#table a.commit',projects.length);
 const refs=await p.locator('#table a.commit').evaluateAll(links=>links.map(a=>a.href).sort());
 const expected=JSON.parse(fs.readFileSync('_site/summary.json')).projects.map(r=>'https://github.com/computingsg/'+r.name+'/commit/'+r.sha).sort();
 assert.deepEqual(refs,expected);
 await p.fill('#q','h2book');await p.click('#reset');await p.waitForFunction(()=>!document.querySelector('#reload').disabled);
 assert.match(await p.textContent('#checkTime'),/Published report/);
 await p.click('#reload');await p.waitForFunction(()=>!document.querySelector('#reload').disabled);
 assert.match(await p.textContent('#checkTime'),/Monitor current/);
 assert.match(await p.textContent('#cadence'),/1 of 1 gaps over 15 minutes/);
 await p.click('#reload');await p.waitForFunction(()=>!document.querySelector('#reload').disabled);
 assert.match(await p.textContent('#checkTime'),/Last confirmed run/);
 console.log(width+'px',stats,'guide stamps, missions, signals, topics, video, library, dashboard OK',await p.textContent('#checkTime'));
 await p.close()
}
async function flight(){
 const gl=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=page=await gl.newPage({viewport:{width:900,height:650}});
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(home,{timeout:90000});
  await p.click('#launch');await p.waitForSelector('body.flying:not(.inTransit)',{state:'attached',timeout:90000});
  await p.click('#exitFlight');await p.waitForSelector('body:not(.flying):not(.inTransit)',{state:'attached',timeout:90000});
  await p.click('#next');await p.waitForSelector('#jump:not([hidden])');
  await p.waitForSelector('#jump[hidden]',{state:'attached',timeout:90000});
  assert.equal(await p.textContent('#who'),'Kopi');
  console.log('WebGL flight and arrival OK')
 }finally{await gl.close()}
}
async function live(){
 const b=await chromium.launch({channel:'chrome',args:['--disable-webgl','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+process.cwd()+'/command.wav']});
 try{
  const p=page=await b.newPage({permissions:['microphone']});p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>console.log('Failed request',r.url().slice(0,160),r.failure()?.errorText));
  p.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url().slice(0,150))});
  p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log(m.text().slice(0,160))});
  const response=await p.goto(home+'?release='+process.env.GITHUB_SHA+'#world-map');
  console.log('Production',p.url(),response.status(),await p.title());
  assert(response.ok());
  const dashboard=await p.goto(home+'dashboard.html?release='+process.env.GITHUB_SHA);
  console.log('Dashboard HTTP',dashboard.status(),await p.title());
  await p.waitForSelector('#blocks button');
  assert.equal(await p.locator('#blocks button').count(),projects.length);
  await p.waitForFunction(()=>!document.querySelector('#reload').disabled);
  console.log('Dashboard OK',await p.textContent('#checkTime'));
  const report=await p.evaluate(async expected=>{
   for(let i=0;i<5;i++){
    const r=await fetch('summary.json?version='+expected+'&n='+i,{cache:'no-store'});
    if(!r.ok)throw Error('Summary HTTP '+r.status);
    const d=await r.json();
    if(d.revision===expected){
     const actual=Array.from(document.querySelectorAll('#table a.commit'),a=>a.href).sort();
     const wanted=d.projects.map(r=>'https://github.com/computingsg/'+r.name+'/commit/'+r.sha).sort();
     if(JSON.stringify(actual)===JSON.stringify(wanted))return [d.revision,d.projects.length];
     document.querySelector('#reload').click()
    }
    console.warn('Summary pending, found '+d.revision+' '+d.published);await new Promise(f=>setTimeout(f,5000))
   }
   return []
  },process.env.REVISION);
  console.log('Published report',report);

  await p.goto(home+'?release='+process.env.GITHUB_SHA+'#world-map');
  await p.waitForSelector('.wmNext');
  console.log('Production library',await p.evaluate(()=>[selectedProjects.length,pageIndex.length,catalogue.length]));
  await p.click('#close');await p.click('#startHere');
  await p.locator('video').evaluate(v=>{v.muted=true;v.play().catch(()=>{})});
  await p.waitForFunction(()=>document.querySelector('video')?.currentTime>0.3,null,{timeout:30000});
  console.log('Video playback OK, duration',await p.locator('video').evaluate(v=>v.duration));
  await p.goto(home+'?release='+process.env.GITHUB_SHA+'#orchid-relay/python');await p.waitForSelector('.dpDeck');
  const code=p.locator('.dpDeck textarea');
  await code.fill((await code.inputValue()).replace('n // c','(n + c - 1) // c').replace('max(reef, sky)','min(reef, sky)').replace(' < t:', ' <= t:'));
  await p.locator('.dpDeck button').filter({hasText:'Run Python'}).first().click();
  await p.getByText('6 / 6 passed.',{exact:false}).first().waitFor({timeout:75000}).catch(async err=>{console.log((await p.innerText('#inside')).slice(-700));throw err});
  console.log('Live Pyodide OK');
  await p.click('#close');await p.click('#mic');await p.click('#listen');
  await p.waitForFunction(()=>!document.querySelector('#listen').disabled,null,{timeout:180000});
  assert.equal(await p.textContent('#listen'),'Start speaking',await p.textContent('#stateText'));
  await p.click('#listen');await p.waitForFunction(()=>document.querySelector('#listen').textContent.includes('Stop'));
  await p.waitForTimeout(4100);await p.click('#listen');
  await p.waitForFunction(()=>!document.querySelector('#listen').disabled,null,{timeout:60000});
  const heard=await p.inputValue('#heard');console.log('TinyASR heard',heard);
  assert.match(heard,/find python/i);await p.click('#go');
  await p.waitForSelector('.libRow');assert.equal(await p.inputValue('#inside input'),'python');
  assert.deepEqual(report,[process.env.REVISION,projects.length]);
 }finally{await b.close()}
}
(async()=>{
 if(process.argv[2]==='flight')await flight();
 else if(!local)await live();
 else{
  const b=await chromium.launch({channel:'chrome',args:['--disable-webgl']});
  try{await check(b,390,760);await check(b,1280,960)}finally{await b.close()}
 }
 assert.deepEqual(errors,[])
})().catch(e=>{console.error(page?.url(),errors,e);process.exitCode=1});
