// Run against a built site or a deployed release. No sign-in or learner data.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const local=process.argv[2]!=='live';
const home=local?'http://127.0.0.1:8123/':'https://computing.sg/world/';
const projects=JSON.parse(fs.readFileSync('public-projects.json'));
const errors=[];
let page;
// Exercise the deployed storage handler locally and the real endpoint after publication.
// No learner identifiers, code, passphrases or response bodies go in CI logs.
async function cloudCheck(browser,url,legacy=false,real=!local){
 const accounts=new Map();
 let offline=false;
 const rows=new Map(),cache=new Map();
 const service=local?require('node:vm').runInNewContext(fs.readFileSync('cloud/Code.gs','utf8')+'\ndoPost',{
  ContentService:{MimeType:{},createTextOutput:s=>({setMimeType:()=>JSON.parse(s)})},
  Utilities:{DigestAlgorithm:{},computeDigest:(_,v)=>require('node:crypto').createHash('sha256').update(v).digest(),base64EncodeWebSafe:b=>b.toString('base64url')},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>rows.get(k),setProperty:(k,v)=>rows.set(k,v),deleteProperty:k=>rows.delete(k)})},
  LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
  CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v)})}
 }):null;
 const open=async width=>{
  const p=await browser.newPage({viewport:{width,height:760},reducedMotion:'reduce'});
  p.setDefaultTimeout(50000);
  p.on('pageerror',e=>errors.push(e.name));
  if(local&&legacy)await p.route('https://script.google.com/macros/s/**',async route=>{
   if(offline&&width===390)return route.abort();
   const contents=route.request().postData();
   assert(!contents.includes('python')&&!contents.includes('PRIVATE'));
   await route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:service({postData:{contents}})})
  });
  if(local&&!real&&!legacy){
   const respond=(route,json,status=200)=>route.fulfill({status,headers:{'Access-Control-Allow-Origin':'*'},json});
   await p.route('https://identitytoolkit.googleapis.com/**',route=>{
    const req=route.request(),body=JSON.parse(req.postData()),op=new URL(req.url()).pathname.split(':').pop();
    if(op==='delete'){accounts.delete(body.idToken);return respond(route,{})}
    assert(body.email.endsWith('@passport.invalid'));
    const id=body.email.split('@')[0];
    if(op==='signUp'){
     if(accounts.has(id))return respond(route,{error:{message:'EMAIL_EXISTS'}},400);
     accounts.set(id,body.password)
    }
    if(accounts.get(id)!==body.password)return respond(route,{error:{message:'INVALID_LOGIN_CREDENTIALS'}},400);
    return respond(route,{localId:id,idToken:id})
   });
   await p.route('https://computingsg-world-default-rtdb.asia-southeast1.firebasedatabase.app/**',route=>{
    if(offline&&width===390)return route.abort();
    const req=route.request(),u=new URL(req.url()),id=u.searchParams.get('auth');
    if(accounts.has(id)&&u.pathname==='/enrolled/'+id+'.json')return respond(route,null);
    if(!accounts.has(id)||u.pathname!=='/passports/'+id+'.json')return respond(route,{error:'denied'},401);
    if(req.method()==='DELETE'){rows.delete(id);return respond(route,null)}
    if(req.method()==='PUT'){
     assert(!req.postData().includes('python')&&!req.postData().includes('PRIVATE'));
     const row=JSON.parse(req.postData());
     if(row.rev!==(rows.get(id)?.rev||0)+1||Object.keys(row).length!==2)return respond(route,{error:'denied'},401);
     rows.set(id,row)
    }
    return respond(route,rows.get(id)||null)
   })
  }
  if(legacy)await p.addInitScript(()=>{addEventListener('DOMContentLoaded',()=>{newPairing=()=>syncHex(crypto.getRandomValues(new Uint8Array(20)))})});
  await p.goto(url+'#sync');await p.waitForSelector('.syncNew');
  return p
 };
 const a=await open(390),b=await open(1280);
 const connected=async p=>{
  await p.click('.syncConfirm');
  await p.waitForFunction(()=>document.querySelector('.syncDisconnect')||document.querySelector('.syncError')?.textContent.includes('not confirmed'));
  assert(await p.isVisible('.syncDisconnect'),'Cloud connection failed')
 };
 const idle=p=>p.waitForFunction(()=>!syncBusy);
 let code,deleted=false;
 try{
  await a.check('.syncRemember');await a.click('.syncNew');
  code=await a.inputValue('.pairCode');
  await a.click('.syncReady');
  assert(await a.locator('#modal').evaluate(m=>m.scrollWidth<=m.clientWidth+2));
  if(local)assert.equal(rows.size,0);
  assert.equal(code.split('-').length,legacy?10:11);
  await connected(a);
  await a.evaluate(()=>{crossings.echo.draft='PRIVATE'});
  await a.goto(url+'#topic/python');
  await a.getByRole('button',{name:'Quiz me',exact:true}).click();
  await a.locator('.predictions').getByRole('button',{name:'8',exact:true}).click();
  await a.waitForSelector('.answer');
  await a.waitForFunction(()=>syncSession.base.lumi.solved.includes('python')&&!syncBusy);
  if(!legacy){
   const checks=await a.evaluate(async()=>{
    const owner=await worldIdentity(syncKeys(syncSession.backend.config.code),false);
    const outsider=await worldIdentity(syncKeys(newPairing()),true);
    const denied=async(url,method='GET',body)=>[401,403].includes((await cloudFetch(url,{method,body})).status);
    try{
     const wrong=passportEndpoint(owner.uid,outsider.idToken);
     const own=passportEndpoint(owner.uid,owner.idToken);
     const row=await (await cloudFetch(own,{})).json();
     const next={rev:row.rev+1,box:row.box};
     const invalid=JSON.stringify({...next,extra:true});
     return await Promise.all([denied(worldDB+'/passports.json'),denied(wrong),denied(wrong,'PUT',JSON.stringify(next)),
      denied(own,'PUT',invalid),denied(worldDB+'/passports.json?auth='+encodeURIComponent(owner.idToken))])
    }finally{await firebaseAccount('delete',{idToken:outsider.idToken})}
   });
   assert.deepEqual(checks,[true,true,true,true,true]);
   console.log('Firebase rules OK, anonymous and signed-in listing, cross-account reads and writes, extra fields denied')
  }
  await b.click('.syncJoin');
  await b.fill('.syncCode',await b.evaluate(()=>newPairing()));await b.click('.syncCheck');
  await b.waitForFunction(()=>document.querySelector('.syncError').textContent.includes('No cloud passport'));
  await b.fill('.syncCode',code);await b.click('.syncCheck');await b.waitForSelector('.syncConfirm');
  assert(await b.evaluate(()=>!solved.has('python')));
  await connected(b);
  assert(await b.evaluate(()=>solved.has('python')&&crossings.echo.draft!=='PRIVATE'));
  assert(await b.evaluate(async()=>{
   const api=syncSession.backend,old=await api.read();
   await api.write(old,old.data);
   try{await api.write(old,old.data);return false}catch(e){return e.message==='conflict'}
  }),'Stale revision must be rejected');
  offline=true;await a.context().setOffline(true);
  await a.evaluate(()=>{
   solved.add('loops');
   for(const k of ['steps','recursion'])signalBook[k]=markSignal(signalBook[k],0,true,Date.now());
   remember()
  });
  await a.waitForFunction(()=>syncNotice.includes('Retrying automatically'));
  await b.evaluate(()=>{solved.add('design');remember()});
  await b.waitForFunction(()=>syncSession.base.lumi.solved.includes('design')&&!syncBusy);
  offline=false;await a.context().setOffline(false);
  await a.waitForFunction(()=>solved.has('design')&&solved.has('loops')&&!syncBusy);
  await b.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await b.waitForFunction(()=>solved.has('loops')&&solved.has('design')&&!syncBusy);
  assert(await b.evaluate(()=>['steps','recursion'].every(k=>signalBook[k].bits===1)),'Offline G3 and H2 checkpoints should reach the paired device');
  await b.click('.syncDisconnect');await b.waitForSelector('.syncNew');
  await b.reload();await b.waitForSelector('.syncNew');
  assert(await b.evaluate(()=>solved.has('loops')&&solved.has('python')));
  await a.goto(url+'#sync');await a.waitForSelector('.syncDisconnect');
  await a.reload();await a.waitForSelector('.syncDisconnect');
  await a.waitForFunction(()=>syncNotice.startsWith('Synced')&&!syncBusy);
  await a.locator('.syncBox details').last().locator('summary').click();await idle(a);
  await a.waitForFunction(()=>!syncSession.classBusy);await a.click('.syncDelete');await a.waitForSelector('.syncNew');
  assert(await a.evaluate(async code=>{
   if(await syncDB()||!solved.has('python'))return false;
   try{await syncBackend({code:code.replaceAll('-','')}).read();return false}catch(e){return e.message==='replaced'}
  },code));
  deleted=true;assert.equal(rows.size,0);assert.equal(accounts.size,0);
  console.log('Cloud sync OK',legacy?'Apps Script local':real?'Firebase live':'Firebase local','two profiles, Python quiz star, isolation, stale write rejection, offline merge, automatic reconnect, disconnect, verified deletion')
 }finally{
  if(code&&!deleted){
   offline=false;await a.context().setOffline(false);
   await a.evaluate(async code=>{syncSession=null;await syncBackend({code:code.replaceAll('-','')}).remove()},code).catch(()=>console.log('Could not confirm test cleanup'))
  }
  await a.close();await b.close()
 }
}
// Synthetic identities only. No student data or keys are printed or saved as fixtures.
async function celebrationCheck(browser,url){
 const p=await browser.newPage({viewport:{width:390,height:760},hasTouch:true});
 try{
  const start=Date.parse('2026-12-31T23:59:50+08:00');
  await p.addInitScript(t=>{window.testNow=Number(sessionStorage.getItem('testLate'))||t;Date.now=()=>window.testNow},start-2000);
  const direct=new URL('#countdown',url).href;
  const noReplay=async()=>assert.equal(await p.locator('#nyPlay:visible,#nyAgain:visible').count(),0);
  await p.goto(direct);
  await noReplay();
  assert(!await p.isVisible('#nyShow'));
  await p.keyboard.press('Tab');
  assert.equal(await p.getAttribute('#nyAudio','aria-pressed'),'true');
  await p.goto(url);
  await p.reload();
  await noReplay();
  await p.touchscreen.tap(20,210);
  assert.equal(await p.getAttribute('#nyAudio','aria-pressed'),'true');
  assert.deepEqual(await p.evaluate(()=>[nyTrack.paused,nyTrack.currentTime]),[true,0]);
  const at=async(ms,phase,n)=>{
   await p.evaluate(t=>window.testNow=t,start+ms);
   await p.waitForSelector('#nyShow[data-phase="'+phase+'"]');
   await p.waitForFunction(v=>document.querySelector('#nyNumber').textContent===v,n);
  };
  await at(0,'count','10');
  await noReplay();
  await p.waitForFunction(()=>!nyTrack.paused&&nyTrack.currentTime>0&&Math.abs(nyTrack.duration-20)<.15);
  await p.click('#nyAudio');
  await p.keyboard.press('Tab');
  assert(await p.evaluate(()=>nyTrack.paused&&nyAudio.textContent==='Unmute'));
  await p.click('#nyAudio');
  await p.waitForFunction(()=>!nyTrack.paused);
  await at(9100,'count','1');
  await at(10000,'fireworks','2027');await at(18000,'finale','HUAT AH!');
  await at(19999,'finale','HUAT AH!');await noReplay();
  await at(20000,'done','HUAT AH!');
  assert(await p.evaluate(()=>document.querySelector('#nyTrack').paused));
  await p.click('#nyAgain');await p.waitForSelector('#nyShow[data-phase="count"]');
  await p.keyboard.press('Escape');await p.waitForSelector('#nyShow',{state:'hidden'});
  assert.deepEqual(await p.locator('#nyLaunch button:visible').allTextContents(),['✦ Replay countdown']);
  await p.click('#nyPlay');await p.waitForSelector('#nyShow[data-phase="count"]');await p.click('#nyClose');
  await p.goto(direct);await p.waitForSelector('#nyShow[data-phase="replay"]');
  await p.click('#nyClose');
  await p.evaluate(t=>sessionStorage.setItem('testLate',String(t)),start+14200);
  await p.reload();await p.waitForSelector('#nyShow[data-phase="fireworks"]');
  await p.click('#nyClose');await p.waitForTimeout(350);
  assert(!await p.isVisible('#nyShow'));
  await noReplay();
  await p.evaluate(t=>window.testNow=t,start+20000);
  await p.waitForSelector('#nyPlay');
  console.log('Singapore countdown, silent activation, midnight, HUAT AH!, late arrival and replay only after the show OK');
 }finally{await p.close()}
}
async function adaptiveCheck(browser,url,width){
 const p=await browser.newPage({viewport:{width,height:800},reducedMotion:'reduce'});
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
 const row='.apSkill[data-skill="fr201"]';
 const day=async n=>p.evaluate(n=>{recallToday=()=>21000+n;myRevision()},n);
 const start=async(level,n)=>{
  await day(n);
  await p.click(row+'[data-level="'+level+'"] .apStart');
  await p.waitForSelector('.apRound .pairChoice');
  assert(await p.evaluate(()=>['#modal','.apRound'].every(sel=>{
   const node=document.querySelector(sel);return node.scrollWidth<=node.clientWidth+2
  })))
 };
 const pick=async answer=>p.locator('.apRound .pairChoice b').getByText(answer,{exact:true}).click();
 const next=async answer=>{await pick(answer);await p.click('.apNext')};
 const finish=async(answer,level,n)=>{
  await pick(answer);
  assert.deepEqual(await p.evaluate(()=>practicePlan().map(x=>[x.level,x.due-21000,x.ready])),[[level,n,false]]);
  await p.click('.apBack');assert.equal(await p.locator('.apStart').count(),0)
 };
 try{
  await p.goto(url+'#revision');await p.waitForSelector('.revisionPlan');
  assert.equal(await p.locator('.adaptive').count(),0);
  assert(await p.evaluate(()=>{
   const all=Object.keys(togetherCases);
   if(all.length!==53||!all.every(id=>[transferCases[id],recallCases[id],togetherCases[id].slice(3)].every(r=>
    r?.length===5&&r.every(Boolean)&&new Set(r.slice(1,4)).size===3)&&new Set([transferCases[id][0],recallCases[id][0],togetherCases[id][3]]).size===3))return false;
   for(const key of signalKeys)for(let j=0;j<3;j++){
    const code=togetherCode(decodeFollow(followCode({key,j,kind:'retry'})));
    if(!all.includes(code))return false
   }
   const token='1234567890abcdef:00000000',day=21090;
   const flags=Object.fromEntries(['base_21000','p1_21001','p2_21007','p3_21030','p3_21060','p3_21090'].map(k=>[k,token]));
   const realm=recallPlan({m2:token},{m2:flags},()=>true,day);
   const plan=practicePlan(realm,day);
   if(plan.length!==3||plan.find(x=>x.code==='fs24')?.streak!==3||plan.find(x=>x.code==='fs21')?.streak!==1)return false;
   const schedule=recallPlan({fs44:token},{fs44:{...flags,pass:token}},()=>false,day);
   const help={...schedule[0],rounds:[{step:1,misses:[day]}]};
   const one=practicePlan([...schedule,...schedule],day),both=practicePlan([help,...schedule],day);
   return one.length===1&&one[0].streak===5&&one[0].due===day+30&&both[0].level==='rebuild'&&both[0].ready&&
    !practicePlan([{...help,due:day}],day).length&&practiceScope(['a'])!==practiceScope(['b'])
  }));
  await p.evaluate(()=>{recallToday=()=>21000});
  await p.goto(url+'#signals/sql/2');
  await p.locator('.sigDeck .xTools button').filter({hasText:'Hint'}).click();
  await day(0);
  const signals=await p.evaluate(()=>JSON.stringify(passportData().lumi.signals));
  await start('rebuild',0);
  await next('X');await p.click('.pairBack');
  assert.equal(await p.locator(row+' .apStart').count(),1);
  await start('rebuild',0);await next('X');await next('No');
  await finish('Pier 3, 5 seats','rebuild',1);
  await p.reload();await p.waitForSelector('.revisionPlan');await day(1);
  assert.deepEqual(await p.evaluate(()=>practicePlan()[0].focus),['row']);
  await start('rebuild',1);await next('Y');await finish('Pier 3, 5 seats','recall',2);
  await start('recall',2);await finish('Zone 4, cost 8','recall',5);
  await day(4);assert.equal(await p.locator('.apStart').count(),0);
  await start('recall',5);await finish('Pier 3, 5 seats','transfer',12);
  await start('transfer',12);await next('Zone 4, cost 8');await finish('B only','transfer',26);
  await start('transfer',26);await p.click('.apHint');await next('Pier 3, 5 seats');await finish('B only','rebuild',27);
  assert.equal(await p.evaluate(()=>JSON.stringify(passportData().lumi.signals)),signals);
  assert(await p.evaluate(()=>{
   const before=syncSession;
   try{
    syncSession={id:'another-learner'};
    return !practicePlan([]).length&&!JSON.stringify(passportData()).includes('practiceLog')
   }finally{syncSession=before}
  }));
  await p.evaluate(()=>{resting=true;myRevision()});
  assert.equal(await p.locator('.adaptive').count(),0);
  console.log('Adaptive practice OK',width,'px, 53 skills, 66 checkpoints, focused foundations, distinct days, harder cases, hint reset, reload and learner isolation')
 }finally{await p.close()}
}
async function revisionCheck(browser,url,width){
 const p=await browser.newPage({viewport:{width,height:800},hasTouch:true,reducedMotion:'reduce'});
 p.on('pageerror',e=>errors.push(e.name));p.setDefaultTimeout(25000);
 try{
  await p.goto(url+'#topics');
  await p.waitForSelector('input[placeholder="Find a topic, guide or resource"]');
  assert(await p.evaluate(expected=>{
   const allowed=new Set(expected);
   const paths=[...pageIndex,...topics.flatMap(linksFor),...islands.flatMap(r=>r[9])].map(r=>r[0]);
   return allowed.size===26&&selectedProjects.length===26&&new Set(catalogue.map(r=>r.site)).size===26&&
    paths.every(path=>path===''||allowed.has(path.split('/')[0]))&&catalogue.every(r=>allowed.has(r.site))&&
    ['goto/invite/','h2book/book.PDF','g0book/guide.pdf#page=2','unlisted/page.html','h2book/../other/','//example.org/','staffa.html'].every(path=>!projectName(path))
  },projects));
  console.log('Topics OK',width,'px, only 26 selected projects, no main-site redirect folders');
  await p.goto(url+'#revision');await p.waitForSelector('.revisionPlan');
  assert.equal(await p.locator('.revCard').count(),0);
  assert(await p.evaluate(()=>{
   const day=21000,token='1234567890abcdef:00000000',old='aaaaaaaaaaaaaaaa:00000000';
   const test=(keys,n,t=token)=>recallPlan({m2:token},{m2:Object.fromEntries(keys.map(k=>[k,t]))},()=>true,day+n)[0];
   const events=['base_21000','p1_21001','p2_21007','p3_21030'];
   const long=[...events,'p3_21060','p3_21090'];
   const late=[...long,'h3_21060','p3_21062','p3_21092'];
   return test(events,30).due===21060&&!test(long,59).ready&&test(long,60).due===21090&&
    test(long,89).count===4&&test(long,90).count===5&&!test(long,90).due&&
    test(late,60).retry&&test(late,60).due===21061&&test(late,90).count===4&&test(late,92).count===5&&
    test(events,30).count===3&&test(events,29).count===2&&!test(events,30,old).start&&
    !test(events,0).ready&&test(['base_21000','p1_21025','p2_21025'],30).count===1&&
    test([...events,'h1_21001'],30).count===0&&test(['base_21000'],30).state==='Overdue'&&
    !recallPlan({}, {},()=>true,day).length&&!recallPlan({m2:token},{},()=>false,day).length
  }));
  const coverage=await p.evaluate(()=>{
   let stages=0,checks=0;
   for(let i=0;i<6;i++)for(let j=0;j<5;j++){
    const m=[];m[i]={flags:{['h'+j]:true}};
    const first=revisionPlan([],m,0)[0],path=revisionPath(i,j);
    const route=i?readExpedition(path):readDrill(path);
    if(first?.key!==reviewKeys[i][j]||!topicKey(first.key)||!route)throw Error('Missing stage');
    if(i?route.i!==i||route.k!==j||route.s!==1||voyages[i][j].focus!==revisionSkills[i][j]:route.id!==j)throw Error('Wrong case');
    m[i].flags['s'+j]=true;if(revisionPlan([],m,0).length)throw Error('Already solved');
    stages++
   }
   for(const key of classTopics)for(let j=0;j<3;j++){
    const item=revisionPlan([{key,retry:1<<j}],[],0)[0];
    if(item.key!==key||item.j!==j||!signalTask(key,j,0).hint)throw Error('Wrong checkpoint');
    checks++
   }
   const mix=[{key:'sql',bits:7,due:1,turn:2},{key:'loops',repeat:true},{key:'testing',retry:4},{key:'python',retry:1}];
   if(revisionPlan(mix,[],10).map(v=>v.key).join()!=='testing,python,loops')throw Error('Priority');
   if(revisionPlan(mix.slice(0,1),[],0).length||revisionPlan(mix.slice(0,1),[],1)[0]?.j!==2)throw Error('Spacing');
   if(matchingFlags({h1:'old'},'new').h1)throw Error('Stale assignment');
   return [stages,checks]
  });
  assert.deepEqual(coverage,[30,66]);
  assert(await p.evaluate(()=>{
   const codes=new Set();
   for(const [i,keys] of reviewKeys.entries())for(const [j,key] of keys.entries()){
    const code=followCode({kind:'stage',stage:[i,j]});codes.add(code);
    if(decodeFollow(code).key!==key)return false
   }
   for(const kind of ['quiz','retry'])for(const key of classTopics)for(const j of [0,1,2]){
    const code=followCode({kind,key,j});codes.add(code);
    const x=decodeFollow(code);if(x.key!==key||x.kind!==kind||x.j!==j)return false
   }
   const newer='bbbbbbbbbbbbbbbb:00000000',old='aaaaaaaaaaaaaaaa:00000000';
   return codes.size===162&&followList({fs54:newer},{fs54:{pass:old}})[0].state==='Assigned'&&!decodeFollow('fs59')
  }));
  await p.evaluate(()=>{round=newRound();markPrediction(round,1);returnStop(1)});
  assert.deepEqual(await p.locator('.rfChoices b').allTextContents(),['20','12','14']);
  await p.locator('.rfChoices button').nth(2).tap();
  assert.match(await p.textContent('.rfFeedback'),/That works.*14.*3 → 6 → 12.*14/);
  assert.match(await p.textContent('.rfDeck .xChip'),/2 . 6 SOLVED/);
  console.log('Return Flight OK',width,'px, tapped option 3, 14 cakes, two stops solved');
  await p.goto(url+'#rescue');await p.click('.rBody .lumiHint');
  await p.click('.revAlert');await p.waitForSelector('.revCard[data-topic=steps]');
  await p.click('.revLesson summary');await p.click('.revFollow');
  await p.waitForSelector('.rPick');assert.match(p.url(),/#practice\/antenna\/2$/);
  await p.evaluate(()=>myRevision());await p.click('.revReturn');
  await p.locator('.rPick').nth(2).click();await p.click('.rCheck');await p.waitForFunction(()=>rescueLevel===1);
  await p.evaluate(()=>myRevision());assert.equal(await p.locator('.revCard').count(),0);
  await p.goto(url+'#signals/sql/2');await p.locator('.sigDeck .xTools button').filter({hasText:'Hint'}).click();
  await p.goto(url+'#revision');await p.waitForSelector('.revCard[data-topic=sql]');
  await p.click('.revFollow');await p.waitForSelector('.sigDeck');assert.match(p.url(),/#signals\/sql\/2$/);
  const before=await p.evaluate(()=>{
   window.checkedRound={assisted:false,turnOffset:1,banner(){},help(){this.assisted=true},finish(){this.finished=true}};
   const state=JSON.stringify(signalBook.sql);
   signalBoard('sql',1,lookup.sql[1],'signals/sql/2',false,window.checkedRound);
   return state
  });
  await p.locator('.sigDeck .xTools button').filter({hasText:'Hint'}).click();
  const correct=await p.evaluate(()=>signalTask('sql',1,signalBook.sql.turn+1).answer);
  for(const i of correct)await p.locator('.sigTiles button').nth(i).click();
  await p.locator('.sigDeck .xTools .xRun').click();
  assert(await p.evaluate(()=>window.checkedRound.finished&&window.checkedRound.assisted));
  assert.equal(await p.evaluate(()=>JSON.stringify(signalBook.sql)),before);
  console.log('Follow-up SQL OK',width,'px, separate result, original checkpoint unchanged');
  await p.evaluate(()=>{resting=true;myRevision()});assert.equal(await p.locator('.revCard').count(),0);
  await p.goto(url+'#together/fs13');
  await p.waitForSelector('.together');
  assert(await p.isHidden('.pairReason'));
  const snapshot=()=>p.evaluate(()=>JSON.stringify([signalBook,journey,rescueLevel,memory]));
  const saved=await snapshot();
  await p.click('.pairGo:visible');assert.match(await p.textContent('.pairReason'),/17 \/\/ 5/);
  await p.click('.pairGo:visible');
  await p.locator('.pairChoice b').filter({hasText:/^5$/}).click();
  assert.match(await p.textContent('.pairFeedback'),/Try again/);
  await p.locator('.pairChoice b').filter({hasText:/^4$/}).click();
  await p.waitForSelector('.pairFeedback[data-done="yes"]');
  assert.equal(await snapshot(),saved);
  assert(await p.evaluate(()=>{
   const keys=new Set();
   for(const key of followKeys)for(let j=0;j<3;j++)for(const kind of ['retry','quiz']){
    keys.add(togetherCode(decodeFollow(followCode({key,j,kind}))))
   }
   for(let i=0;i<6;i++)for(let j=0;j<5;j++)keys.add(togetherCode({stage:[i,j]}));
   return keys.size===53&&[...keys].every(k=>{
    const row=togetherCases[k];
    if(new Set(prerequisiteMap[k]).size!==2||!prerequisiteMap[k].every(id=>Object.hasOwn(foundationBank,id)))return false;
    return row?.length===8&&row.every(v=>v.length>0)&&new Set(row.slice(4,7)).size===3
   })&&document.querySelector('#modal').scrollWidth<=document.querySelector('#modal').clientWidth+1
  }));
  assert(await p.evaluate(()=>{
   const ids=Object.keys(foundationBank);
   if(!ids.every(id=>reviewBank[id]?.length===2&&reviewBank[id].every(row=>row.length===4&&new Set(row.slice(1)).size===3&&row.every(Boolean)&&!foundationBank[id].slice(2).some(q=>q[0]===row[0]))))return false;
   return ids.length===47&&new Set(Object.values(prerequisiteMap).flat()).size===47&&ids.every(id=>{
    const [name,model,q1,q2,q3]=foundationBank[id];
    return name&&model&&q3[4]&&new Set([q1[0],q2[0],q3[0]]).size===3&&[q1,q2,q3].every(q=>q.every(Boolean)&&new Set(q.slice(1,4)).size===3)
   })
  }));
  await p.goto(url+'#together/base-index');
  await p.waitForSelector('.pairGo:visible');
  await p.click('.pairGo:visible');await p.click('.pairGo:visible');
  await p.locator('.pairChoice b').getByText('5',{exact:true}).click();
  await p.waitForSelector('.pairFeedback[data-done="yes"]');
  assert.equal(await snapshot(),saved);
  console.log('Prerequisites OK',width,'px, 53 targets, 47 foundations, 141 distinct items within their sets, private practice');
  console.log('Guided practice OK',width,'px, all 53 skills mapped, worked example, retry, independent question and progress isolation');
  console.log('Revision coverage OK',width,'px, 30 stages, 66 checkpoints, spaced review, priorities, private practice, solved and stale flags')
 }finally{await p.close()}
}
async function testBuilder(t){
 assert.equal(await t.locator('#jobSelect option').count(),2);
 await t.click('#compose');await t.check('#jobChoices input[value=m1]');await t.selectOption('#audience','seats');
 await t.locator('#seatChoices input').first().check();await t.locator('#seatChoices input').last().check();
 await t.click('#saveJobs');await t.waitForSelector('#builder',{state:'hidden'});
 assert.equal(await t.locator('#jobRows tr').count(),2);
 assert.equal(await t.evaluate(()=>roster(jobs().find(j=>j.i===1&&j.all)).length),6);
 t.once('dialog',d=>d.accept());await t.click('#withdraw');await t.waitForFunction(()=>jobs().length===2);
 assert.equal(await t.evaluate(()=>roster(jobs().find(j=>j.i===1&&j.all)).length),8);
 await t.click('#compose');await t.click('#saveJobs');
 assert.match(await t.textContent('#formError'),/Select a mission/);
 await t.check('#jobChoices input[value=m2]');await t.selectOption('#audience','seats');
 await t.locator('#seatChoices input').first().check();
 assert(await t.evaluate(()=>document.querySelector('#builder').scrollWidth<=document.querySelector('#builder').clientWidth+1));
 await t.click('#saveJobs');await t.waitForSelector('#builder',{state:'hidden'});
 assert.equal(await t.locator('#jobRows tr').count(),1);
 assert.equal(await t.locator('#stageMap section').count(),5);
 await t.selectOption('#statusFilter','done');assert.equal(await t.locator('#jobRows tr').count(),1);
 t.once('dialog',d=>d.accept());await t.click('#withdraw');
 await t.waitForFunction(()=>jobs().length===2);
}
async function testAssignments(t,p){
 async function save(){
  await t.waitForFunction(()=>!session.reading);await t.click('#saveJobs');
  await t.waitForFunction(()=>!session.editing);
  assert(!await t.isVisible('#builder'),await t.textContent('#formError'));
 }
 async function update(){
  await t.waitForFunction(()=>!session.reading);await t.evaluate(()=>refresh());
 }
 const shared=()=>[memoryDays,retentionSchedule.toString(),pathSchedule.toString(),prerequisiteMap,foundationBank,recoveryPlan.toString(),foundationScores.toString(),pairChecks.toString(),readSupport.toString(),supportStamp.toString(),recallPlan.toString(),recallDate.toString(),followKeys,decodeFollow.toString(),followCode.toString(),followList.toString(),revisionPlan.toString(),revisionPath.toString(),matchingFlags.toString(),revisionSkills,reviewKeys,revisionStages];
 assert.deepEqual(await t.evaluate(shared),await p.evaluate(shared));
 await t.click('#compose');await t.click('#chooseAll');await save();
 assert.equal(await t.locator('#jobSelect option').count(),6);
 assert.match(await t.textContent('#jobRows'),/Launch pending/);
 await t.click('#compose');await t.check('#jobChoices input[value=m5]');
 await t.selectOption('#audience','seats');await t.check('#seatChoices input');
 await t.fill('#dueDate','2099-04-01');await save();
 assert.equal(await t.locator('#jobSelect option').count(),7);
 assert.match(await t.textContent('#jobRows'),/In progress/);
 assert(await t.evaluate(async()=>{
  try{await teacherRoom(session,'PATCH',{['evidence/'+rows[0].id+'/m5/h4']:currentJob().token});return false}catch{return true}
 }));
 await p.waitForFunction(()=>!syncBusy&&!syncSession.classBusy);
 await p.click('.roomControls .myTaskLink');
 await p.waitForFunction(()=>document.querySelectorAll('.taskItem').length===6&&document.querySelector('.taskItem[data-mission="5"]')?.textContent.includes('2099'),null,{timeout:65000});
 assert.match(await p.textContent('.myTasks'),/1 of 6 missions complete/);
 assert(await p.evaluate(async()=>{
  const s=syncSession,w=await s.backend.identity(),base='rooms/'+s.room.code+'/';
  const all=await classRequest(w,base+'tasks/all');
  const denied=async(path,method='GET',body)=>{
   try{await classRequest(w,base+path,method,body);return false}catch{return true}
  };
  return Object.keys(all).length===6&&all.m5!==myTask(5)&&await denied('tasks')&&
   await denied('tasks/'+s.room.owner)&&await denied('tasks/all/m5','PUT',myTask(5))&&
   await denied('evidence/'+w.uid+'/m5/h4','PUT',all.m5)&&await denied('evidence/'+w.uid+'/m5/h5','PUT',myTask(5))
 }));
 await p.click('.taskItem[data-mission="5"]');
 await p.waitForSelector('.xMain .xDial');await p.click('.xMain .lumiHint');await p.click('.xMain .xRun');
 await p.waitForFunction(()=>syncSession.events?.size===0&&!syncSession.sending);
 await update();
 await t.selectOption('#statusFilter','help');
 assert.match(await t.textContent('#jobRows'),/Usability testing \(retry, hint\)/);
 assert.match(await t.textContent('#stageMap'),/1 retried · 1 used hints/);
 const [download]=await Promise.all([t.waitForEvent('download'),t.click('#jobCSV')]);
 const csv=fs.readFileSync(await download.path(),'utf8');
 assert.equal(csv.split('\n').length,6);assert(csv.includes('"Usability testing","1","1","1"'));
 await t.click('#jobRows button');
 assert.equal(await t.locator('#seatPlan .seatStep').first().getAttribute('data-topic'),'design');
 assert.match(await t.textContent('#seatPlan'),/Usability testing/);
 assert.equal(await t.locator('#seatPlan .seatStep a').nth(1).getAttribute('href'),'./#mission/starfall-spires/5/2');
 await t.click('#dismiss');
 await p.click('.revAlert');
 await p.waitForSelector('.revCard[data-topic=design]');
 assert.deepEqual(await p.locator('.revCard').evaluateAll(ns=>ns.map(n=>n.dataset.topic)),['design','recursion','loops']);
 await p.locator('.revLesson summary').first().click();
 assert(await p.evaluate(()=>document.querySelector('#modal').scrollWidth<=document.querySelector('#modal').clientWidth+2));
 await p.waitForFunction(()=>!syncBusy&&!syncSession.classBusy);
 assert(await p.evaluate(async()=>{
  const s=syncSession;s.stageHistory={};
  await fetchTasks(s,await s.backend.identity(),s.room);
  return !s.workError&&studentRevision()[0]?.key==='design'
 }));
 await p.locator('.revFollow').first().click();
 await p.waitForSelector('.xMain .xDial');assert.match(p.url(),/#mission\/starfall-spires\/5\/2$/);
 await p.locator('.xMain .xDial').evaluate(n=>{n.value='2';n.dispatchEvent(new Event('input'))});
 await p.click('.xMain .xRun');await p.click('.revBack');
 assert(await p.evaluate(()=>journey[5]===15&&studentRevision()[0]?.key==='design'));
 // Assign one recommendation, then the remaining two as a single action.
 await t.click('#jobRows button');
 await t.click('.seatStep[data-topic=design] button.assignStep');
 await t.waitForSelector('.followHistory [data-code=fs54]');
 assert.equal(await t.locator('.seatStep[data-topic=design] button').count(),0);
 await t.click('.assignSet');
 await t.waitForFunction(()=>document.querySelectorAll('.followHistory [data-code]').length===3);
 await t.click('#dismiss');
 assert.equal(await t.locator('#followRows tr').count(),3);
 assert.match(await t.textContent('#followStats'),/0 of 3/);
 await p.click('.myTaskLink');
 await p.waitForFunction(()=>document.querySelectorAll('.myTasks .assignedCard').length===3,null,{timeout:65000});
 const ready=()=>p.waitForFunction(()=>!syncSession.sending&&!syncSession.events?.size,null,{timeout:55000});
 assert(await p.evaluate(async()=>{
  const s=syncSession,w=await s.backend.identity(),path='rooms/'+s.room.code+'/',v=s.work.fs54;
  const denied=async(name,value)=>{try{await classRequest(w,path+name,'PUT',value);return false}catch{return true}};
  return !!v&&await denied('tasks/'+w.uid+'/fs54',v)&&await denied('evidence/'+w.uid+'/fs54/pass','0000000000000000:00000000')&&
   await denied('evidence/'+w.uid+'/fs54/answer',v)&&await denied('evidence/'+s.room.owner+'/fs54/pass',v)
 }));
 const stage='.assignedCard[data-code=fs54]';
 await p.click(stage+' summary');await p.click(stage+' .startFollow');
 await p.waitForSelector('.followBanner');await ready();await update();
 assert.match(await t.textContent('#followRows [data-code=fs54]'),/Started/);
 const dial=async v=>{
  await p.locator('.xMain .xDial').evaluate((n,v)=>{n.value=v;n.dispatchEvent(new Event('input'))},String(v));
  await p.click('.xMain .xRun')
 };
 await p.click('.xMain .lumiHint');await dial(2);
 await p.waitForSelector('.tryFollow');await ready();await update();
 assert.match(await t.textContent('#followRows [data-code=fs54]'),/Needs another try/);
 await t.selectOption('#followFilter','retry');assert.equal(await t.locator('#followRows tr').count(),1);
 await t.selectOption('#followFilter','');
 await p.click('.tryFollow');await p.waitForSelector('.followBanner');await dial(6);
 await p.waitForSelector('.backFollow');await ready();await update();
 assert.match(await t.textContent('#followRows [data-code=fs54]'),/Passed independently.*Retry pending/);
 assert(await p.evaluate(()=>journey[5]===15));
 await p.click('.backFollow');
 await p.click('.assignedCard[data-code=fr041] .startFollow');await p.waitForSelector('.rPick');
 await p.locator('.rPick').nth(2).click();await p.click('.rCheck');await p.waitForSelector('.backFollow');
 await ready();await p.click('.backFollow');await update();
 assert.match(await t.textContent('#followRows [data-code=fr041]'),/Passed independently/);
 await p.click(stage+' .revReturn');await p.waitForSelector('.xMain .xDial');
 console.log('Follow-ups OK',local?'staged':'live','one click, batch, isolated evidence, supported correction, new independent attempt, original pending');
 assert.match(p.url(),/#mission\/starfall-spires$/);
 await p.locator('.xMain .xDial').evaluate(n=>{n.value='5';n.dispatchEvent(new Event('input'))});
 await p.click('.xMain .xRun');
 await p.waitForFunction(()=>journey[5]===31&&syncSession.room?.row?.score[5]==='5'&&!syncSession.sending&&!syncSession.classBusy,null,{timeout:65000});
 await update();assert.equal(await t.locator('#jobRows tr').count(),0);
 await t.selectOption('#statusFilter','done');assert.match(await t.textContent('#jobRows'),/Completed.*Usability testing/);
 assert.match(await t.textContent('#jobTotals'),/1 of 1 complete · 0 need follow-up/);
 await t.click('#jobRows button');assert.equal(await t.locator('#seatPlan .seatStep[data-topic=design]').count(),0);
 assert.equal(await t.locator('#seatPlan .seatStep').first().getAttribute('data-topic'),'recursion');
 await t.click('#dismiss');
 await p.evaluate(()=>myRevision());
 await p.waitForSelector('.assignedCard[data-code=fr041]');assert.equal(await p.locator('.revCard[data-topic=design]').count(),0);
 await p.click('.assignedCard[data-code=fr041] .revReturn');await p.waitForSelector('.sigTiles');
 assert.match(p.url(),/#signals\/recursion\/2$/);
 const picks=await p.evaluate(()=>{
  const task=signalTask('recursion',1,signalBook.recursion.turn),labels=[...document.querySelectorAll('.sigTiles b')].map(n=>n.textContent);
  return task.answer.map(i=>labels.indexOf(task.tiles[i]))
 });
 for(const index of picks)await p.locator('.sigTiles button').nth(index).click();
 await p.click('.sigDeck .xTools .xRun');await p.click('.revBack');
 assert.equal(await p.locator('.revCard[data-topic=recursion]').count(),0);
 await p.click('.assignedCard[data-code=fq030] .revReturn');await p.waitForSelector('.prediction');
 const correct=await p.evaluate(()=>checks.loops[0]);
 await p.getByRole('button',{name:correct,exact:true}).click();
 await p.click('.revBack');assert.equal(await p.locator('.revCard').count(),0);
 await p.waitForFunction(()=>!syncBusy&&!syncSession.classBusy&&syncSession.room?.row?.score===classScore(syncSnapshot()),null,{timeout:65000});
 await update();await t.click('#jobRows button');
 assert.equal(await t.locator('#seatPlan .seatStep').count(),0);await t.click('#dismiss');
 console.log('Revision OK',local?'staged':'live','Firebase evidence restored, teacher and student plans aligned, practice isolated, stage, checkpoint and quiz resolved');
 assert.match(await t.textContent('#followStats'),/2 of 3 passed independently · 2 also solved/);
 await t.selectOption('#followFilter','open');assert.equal(await t.locator('#followRows tr').count(),1);
 assert.match(await t.textContent('#followRows tr'),/Assigned.*Solved/);
 await t.waitForFunction(()=>!session.reading);
 t.once('dialog',d=>d.accept());await t.locator('#followRows tr button').last().click();
 await t.waitForFunction(()=>!session.editing&&document.querySelectorAll('#followRows tr').length===0);
 await t.selectOption('#followFilter','passed');assert.equal(await t.locator('#followRows tr').count(),2);
 console.log('Follow-up tracker OK',local?'staged':'live','two skills independently passed and original tasks solved, one unattempted revision withdrawn');
 // Only the scheduling day is advanced. Authentication and Firebase keep real time.
 await ready();
 const baseDay=await p.evaluate(()=>myRecall().find(x=>x.code==='fs54').start);
 assert(Number.isInteger(baseDay));
 const checkCard='.recallCard[data-code=fs54]',memoryRow='#memoryRows [data-code=fs54]';
 const advance=async offset=>{
  const day=baseDay+offset;
  await t.evaluate(day=>{recallToday=()=>day;renderRecall()},day);
  await p.evaluate(day=>{recallToday=()=>day;myTasks()},day);
  await p.waitForSelector(checkCard,{state:'attached'})
 };
 await advance(0);
 assert.equal(await p.locator(checkCard+' .startRecall').count(),0);
 assert(await p.evaluate(()=>myRecall().some(x=>x.code==='m1'&&x.start)));
 assert(await p.evaluate(async()=>{
  const s=syncSession,w=await s.backend.identity(),v=s.work.fs54;
  const deny=async(k,token)=>{try{await classRequest(w,'rooms/'+s.room.code+'/evidence/'+w.uid+'/fs54/'+k,'PUT',token);return false}catch{return true}};
  return await deny('p4_20818',v)&&await deny('p1_20818','0000000000000000:00000000')
 }));
 await advance(1);
 assert(await p.evaluate(()=>{
  const b=document.querySelector('.recallCard[data-code=fs54] .startRecall');
  updateTaskLinks();
  return b?.isConnected
 }));
 await p.click(checkCard+' .startRecall');await p.waitForSelector('.xMain .xDial');
 await p.click('.xMain .lumiHint');await dial(0);
 await p.waitForSelector('.backFollow');await ready();await p.click('.backFollow');await update();
 await t.selectOption('#memoryFilter','retry');
 assert.match(await t.textContent(memoryRow),/Retry scheduled/);
 assert.equal(await p.locator(checkCard+' .startRecall').count(),0);
 await t.selectOption('#memoryFilter','');
 const advice='#supportList .supportAction[data-code=fs54]';
 assert.match(await t.textContent(advice),/Check in.*Usability testing.*1 day/);
 assert.equal(await t.locator(advice+' .guidedTask a').getAttribute('href'),'./#together/fs54');
 const progressBefore=await p.evaluate(()=>JSON.stringify(myRecall()));
 const adaptive='.apSkill[data-skill="fs54"]';
 assert.equal(await p.locator(adaptive).count(),1);
 await p.click(adaptive+'[data-level=rebuild] .apStart');
 for(const answer of ['0','3 of 4','It stays at 60%']){
  await p.locator('.apRound .pairChoice b').getByText(answer,{exact:true}).click();
  if(await p.locator('.apNext').count())await p.click('.apNext')
 }
 assert.match(await p.textContent('.apResult'),/scheduled memory check comes first/);
 await p.click('.apBack');
 assert.equal(await p.evaluate(()=>JSON.stringify(myRecall())),progressBefore);
 assert.equal(await p.locator(adaptive+' .apStart').count(),0);
 await p.click(checkCard+' .recallPractice');await p.waitForSelector('.together');
 assert.match(p.url(),/#together\/fs54$/);
 await p.click('.pairGo:visible');await p.click('.pairGo:visible');
 await p.locator('.pairChoice').filter({hasText:'It stays at 60%'}).click();
 await p.waitForSelector('.pairFeedback[data-done="yes"]');
 await p.click('.pairBack');await p.waitForSelector(checkCard,{state:'attached'});
 assert.equal(await p.evaluate(()=>JSON.stringify(myRecall())),progressBefore);
 await advance(2);
 assert.equal(await p.locator(adaptive).count(),0);
 console.log('Adaptive assignment OK',local?'staged':'live','personal practice, separate teacher evidence, due check priority');
 await p.click(checkCard+' .startRecall');await p.waitForSelector('.xMain .xDial');
 await p.click('.xMain .lumiHint');await dial(2);
 await p.waitForSelector('.backFollow');await ready();await p.click('.backFollow');await update();
 assert.match(await t.textContent(advice),/Reteach.*Usability testing.*2 days.*beginners/);
 assert.equal(await t.locator(advice+' a').last().getAttribute('href'),'./#mission/starfall-spires/5/2');
 // Record actual support on day 2, not when a recommendation or link appeared.
 assert.equal(await t.locator('#outList .outCard').count(),0);
 const log=advice+' .recordSupport';
 await t.click(log+' summary');await t.selectOption(log+' select','1');
 await t.click(log+' button');
 await t.waitForFunction(()=>!session.editing);
 assert.match(await t.textContent('#outMsg'),/Reteaching recorded/);
 assert.equal(await t.locator(advice+'[data-band=tracked]').count(),1);
 await t.selectOption('#supportFilter','repeat');
 assert.equal(await t.locator(advice).count(),0);
 await t.selectOption('#supportFilter','');
 await update();
 assert.match(await t.textContent('#outList'),/Usability testing.*Reteaching.*Needed help on 2 or more days/);
 assert.equal(await t.locator(log).count(),0);
 await p.waitForFunction(async()=>{
  const s=syncSession;if(s.sending||s.classBusy)return false;
  await fetchTasks(s,await s.backend.identity(),s.room);
  return myRecall().some(x=>x.support)
 },null,{timeout:60000,polling:1200});
 assert(await p.evaluate(()=>myRecall().some(x=>x.support&&!x.ready&&x.start===recallToday()&&x.due===recallToday()+1)));
 assert.equal(await t.locator('#altList .altItem').count(),0);
 for(const [day,v,band] of [[3,6,'watch'],[4,0,'change'],[5,2,'change']]){
  await advance(day);
  await p.click(checkCard+' .startRecall');await p.waitForSelector('.xMain .xDial');
  await p.click('.xMain .lumiHint');await dial(v);
  await p.waitForSelector('.backFollow');await ready();await p.click('.backFollow');await update();
  assert.equal(await t.locator('#altList .altItem[data-band='+band+']').count(),1);
  assert.match(await t.textContent('#altList'),/Usability testing.*Reteaching.*guided practice/);
  assert.equal(await t.locator('#altList .altAction a').getAttribute('href'),'./#together/fs54');
  assert.equal(await p.evaluate(()=>myRecall().find(x=>x.support).count),0)
 }
 for(const [day,v,count] of [[6,6,1],[12,0,2]]){
  await advance(day);
  await p.click(checkCard+' .startRecall');await p.waitForSelector('.xMain .xDial');
  await dial(v);await p.waitForSelector('.backFollow');await ready();
  await p.click('.backFollow');await update();
  assert((await t.textContent(memoryRow)).includes(count+' / 5 independent'));
  assert.equal(await t.locator('#outList .outPath .yes').count(),count-1);
  assert.equal(await t.locator('#altList .altItem').count(),0);
  assert.equal(await p.evaluate(()=>myRecall().find(x=>x.support).count),count);
  if(count<3)assert.match(await t.textContent('#outStats'),/No 30-day results yet/);
  assert.equal(await p.locator(checkCard+' .startRecall').count(),0);
  assert.equal(await t.locator(advice).count(),0);
  if(day===6){await advance(11);assert.equal(await p.locator(checkCard+' .startRecall').count(),0)}
 }
 await t.click('#peDash');await t.click('#peStart');
 await t.waitForFunction(()=>session.pe&&!session.peBusy);
 assert.match(await t.textContent('#peSave'),/Encrypted/);
 assert.match(await t.textContent('#thresholdSummary'),/Defaults in use/);
 // The original 30-day check needed a hint. Record a different intervention today.
 await advance(35);
 await p.click(checkCard+' .startRecall');await p.waitForSelector('.xMain .xDial');
 await p.click('.xMain .lumiHint');await dial(2);
 await p.waitForSelector('.backFollow');await ready();await p.click('.backFollow');await update();
 assert.match(await t.textContent('#ewList'),/Seat 17.*Usability testing.*First lapse.*23 days/);
 assert.match(await t.textContent('#peList'),/Seat 17.*Usability testing.*First lapse/);
 assert.match(await t.textContent('#peScoring'),/[1-9]\d* missed difficulties/);
 assert.match(await t.textContent('#outStats'),/0 of 1 independent/);
 const form='#altList .recordAlternative';
 await t.click(form+' summary');
 assert.equal(await t.locator(form+' option[value="1"]').count(),0);
 await t.selectOption(form+' select','2');await t.click(form+' button');
 await t.waitForFunction(()=>!session.editing);
 assert.match(await t.textContent('#compareMsg'),/Guided practice recorded/);
 assert(!/Usability testing/.test(await t.textContent('#ewList')));
 assert.match(await t.textContent('#peList'),/Usability testing.*New support series.*Guided practice/);
 await t.waitForFunction(()=>!session.peBusy);
 assert(await t.evaluate(async()=>{
  const saved=localStorage.getItem(session.peSlot),test={keys:session.keys};
  await peOpen(test);
  return saved&&!saved.includes(rows[0].id)&&!saved.includes('guided')&&
   [...test.pe.values()].some(e=>e.method==='guided'&&e.follow&&e.skill==='fs54'&&e.rule==='slip'&&e.value===23&&e.cut===null)
 }));
 console.log('Prediction storage OK',local?'staged':'live','opt-in, encrypted browser reload, linked support and no-warning miss');
 console.log('Synced first lapse and reset OK',local?'staged':'live');
 await update();
 assert.equal(await t.locator('#altList .altItem').count(),0);
 assert.match(await t.textContent('#compareStats'),/No matched.*1 awaiting/);
 assert.match(await t.textContent('#compareList'),/Usability testing.*Reteaching.*Guided practice.*Day 30.*Needed help/);
 await p.waitForFunction(async()=>{
  const s=syncSession;if(s.sending||s.classBusy)return false;
  await fetchTasks(s,await s.backend.identity(),s.room);
  return myRecall().some(x=>x.original)
 },null,{timeout:60000,polling:1200});
 assert(await p.evaluate(()=>{
  const items=myRecall().filter(x=>x.support);
  return items.length===1&&items[0].original.count===2&&items[0].count===0&&!items[0].ready
 }));
 const altCard='.recallCard[data-support=true]',pathCard='.recallCard[data-recovery=true]';
 async function independent(day,card,value){
  await advance(day);
  await p.click(card+' .startRecall');await p.waitForSelector('.xMain .xDial');
  await dial(value);await p.waitForSelector('.backFollow');await ready();await p.click('.backFollow');await update()
 }
 for(const [day,v,count] of [[36,6,1],[42,0,1],[43,2,2],[66,6,3]]){
  await advance(day);
  await p.click(altCard+' .startRecall');await p.waitForSelector('.xMain .xDial');
  if(day===42){
   assert.match(await t.textContent('#peList'),/Usability testing.*First spaced check after support · Independent/);
   await p.click('.xMain .lumiHint');await dial(0);await p.waitForSelector('.backFollow');await ready();
   await p.click('.backFollow');await update();
   assert.match(await t.textContent('#recoveryList'),/Usability testing.*Awaiting prerequisite check/);
   assert.equal(await t.locator('#recoveryList .review').count(),0);
   await p.click('.probeStart');await p.click('.probeLeave');await p.waitForSelector('.probeStart');
   assert(!await p.evaluate(()=>myRecall().find(x=>x.original).probes));
   await p.click('.probeStart');
   // A routine poll replaces the room object while a question is open.
   assert(await p.evaluate(()=>{
    const s=syncSession,room=s.room;
    s.room=structuredClone(room);
    return sameRecoverySeat(s,room)&&!sameRecoverySeat(s,{...room,row:{...room.row,seat:'different'}})&&
     !sameRecoverySeat(s,{...room,owner:'different'})&&!sameRecoverySeat(s,{...room,code:'different'})&&!sameRecoverySeat({...s},room)
   }));
   for(const answer of ['13','4/10','18','4 of 10']){
    await p.locator('.foundationQuiz .pairChoice b').getByText(answer,{exact:true}).click();
    await p.click('.probeNext')
   }
   await p.waitForSelector('.probeBack');await ready();await update();
   assert.match(await t.textContent('#recoveryList'),/Comparing counts0\/2.*Part and whole2\/2/);
   assert.equal(await t.locator('#recoveryList .review').count(),1);
   assert.equal(await t.locator('#recoveryList a').first().getAttribute('href'),'./#together/base-difference');
   const [pathwayFile]=await Promise.all([t.waitForEvent('download'),t.click('#recoveryCSV')]);
   const pathway=fs.readFileSync(await pathwayFile.path(),'utf8');
   assert.match(pathway,/"Comparing counts","0","Part and whole","2".*together\/fs54/);
   assert(!/[a-f0-9]{16}:\d{8}/.test(pathway));
   await p.click('.probeBack');
   await p.click('.recoverPath .foundationLink');
   await p.click('.pairGo:visible');await p.click('.pairGo:visible');
   await p.locator('.pairChoice b').filter({hasText:/^0$/}).click();
   await p.waitForSelector('.pairFeedback[data-done="yes"]');
   await p.click('.pairBack');await p.waitForSelector('.recoverPath .targetLink');
   await p.click('.beginRecovery');
   for(const answer of ['0','It stays at 60%']){
    await p.click('.pairGo:visible');await p.click('.pairGo:visible');
    await p.locator('.pairChoice b').getByText(answer,{exact:true}).click();
    await p.click('.nextRecovery')
   }
   for(const answer of ['5','6 of 10','8','4 of 5']){
    await p.locator('.foundationQuiz .pairChoice b').getByText(answer,{exact:true}).click();
    await p.click('.probeNext')
   }
   await p.waitForSelector('.probeBack');
   assert.match(await p.textContent('.foundationQuiz'),/Comparing counts.*0\/2 → 2\/2/);
   await p.click('.probeBack');
   assert(await p.evaluate(()=>{
    const path=myRecall().find(x=>x.recovery);
    return path?.scores.join()==='2,2'&&path.due===recallToday()+1&&path.count===0
   }));
   await ready();await update();
   assert.match(await t.textContent('#effectList'),/Insufficient evidence.*0\/2 → 2\/2.*Day 1/);
   assert.equal(await p.locator(pathCard+' .startRecall').count(),0);
   await p.waitForFunction(()=>!syncBusy&&!syncSession.classBusy&&!syncSession.sending);
   await p.evaluate(async()=>{const s=syncSession;s.stageHistory={};await fetchTasks(s,await s.backend.identity(),s.room)});
   assert(await p.evaluate(()=>{
    const x=myRecall().find(x=>x.original);
    return x.probes?.join()==='0,2'&&x.path?.scores.join()==='2,2'&&x.original.count===2&&x.count===1&&x.retry&&!x.ready
   }));
   continue
  }
  await dial(v);await p.waitForSelector('.backFollow');await ready();
  await p.click('.backFollow');await update();
  assert.equal(await t.locator('#outList .outPath .yes').count(),count===1?1:count-1);
  if(day===43){
   assert.match(await t.textContent('#effectList'),/Early recovery/);
   assert.equal(await t.locator('#recoveryList .pathway').count(),0);
   await t.selectOption('#recoveryFilter','cleared');
   assert.match(await t.textContent('#recoveryList'),/Independent retry passed/);
   await t.selectOption('#recoveryFilter','')
  }
  assert.equal(await p.evaluate(()=>myRecall().find(x=>x.original).count),count);
  assert(await t.evaluate(()=>{
   const [x]=tracked(rows[0]);
   return x.original.count===2&&!x.original.rounds[2].pass&&x.original.rounds[2].misses.length===1
  }));
  if(count<3)assert.match(await t.textContent('#compareStats'),/No matched/);
  assert.equal(await p.locator(altCard+' .startRecall').count(),0);
  if(day===43)await independent(49,pathCard,0)
 }
 assert.match(await t.textContent('#outStats'),/1 of 1 independent.*100%/);
 assert.match(await t.textContent('#compareStats'),/Original 0\/1.*Alternative 1\/1.*1 improved/);
 if(!await t.isVisible('#insSkill'))await t.click('#insights > summary');
 await t.selectOption('#insSkill','fs54');
 assert.match(await t.textContent('#insList'),/Reteaching.*0\/1/);
 await t.selectOption('#insMode','switch');
 assert.match(await t.textContent('#insList'),/Before 0\/1.*After 1\/1.*1 improved/);
 const [insDownload]=await Promise.all([t.waitForEvent('download'),t.click('#insCSV')]);
 const insText=fs.readFileSync(await insDownload.path(),'utf8');
 assert.equal(insText.trim().split('\n').length,2);
 assert.equal(insText.trim().split('\n')[1],'"Usability testing","30","All starting points","Reteaching","Guided practice","1","1","0","1","1","0","100","0","0"');
 await t.selectOption('#insDay','4');
 assert.match(await t.textContent('#insList'),/No matched attempts.*1 switched before this check/);
 await t.selectOption('#insDay','2');await t.click('#insights > summary');
 await t.selectOption('#compareFilter','improved');
 assert.equal(await t.locator('#compareList .pairCard').count(),1);
 const [comparison]=await Promise.all([t.waitForEvent('download'),t.click('#compareCSV')]);
 const report=fs.readFileSync(await comparison.path(),'utf8');
 assert.match(report,/Usability testing.*Reteaching.*Guided practice.*Needed help.*Independent.*Improved/);
 assert(!/[a-f0-9]{16}:\d{8}/.test(report));
 const [outFile]=await Promise.all([t.waitForEvent('download'),t.click('#outCSV')]);
 const outText=fs.readFileSync(await outFile.path(),'utf8');
 assert.match(outText,/Usability testing.*Guided practice.*Previously tried Reteaching.*Independent at 30/);
 assert(!/[a-f0-9]{16}:\d{8}/.test(outText));
 await t.selectOption('#memoryFilter','retained');
 assert.equal(await t.locator('#memoryRows tr').count(),1);
 assert.match(await t.textContent(memoryRow),/needed help.*Day 30\+.*passed/);
 await p.waitForFunction(()=>!syncBusy&&!syncSession.classBusy&&!syncSession.sending);
 await p.evaluate(async()=>{const s=syncSession;s.stageHistory={};await fetchTasks(s,await s.backend.identity(),s.room)});
 assert(await p.evaluate(()=>myRecall().find(x=>x.code==='fs54')?.count===4&&journey[5]===31));
 await t.selectOption('#memoryFilter','');
 assert(await p.evaluate(()=>myRecall().find(x=>x.support)?.count===3&&myRecall().find(x=>x.support)?.original.count===2));
 await independent(72,pathCard,2);
 await independent(96,altCard,0);
 await advance(101);assert.equal(await p.locator(pathCard+' .startRecall').count(),0);
 await independent(102,pathCard,6);
 assert.match(await t.textContent('#effectStats'),/Day 60\+ · 1\/1.*Day 90\+ · Awaiting results/);
 await independent(126,altCard,2);
 await advance(131);assert.equal(await p.locator(pathCard+' .startRecall').count(),0);
 await independent(132,pathCard,0);
 assert.match(await t.textContent('#effectStats'),/1 of 1 sustained recovery at 90.*100%/);
 await t.selectOption('#effectFilter','sustained');
 const [results]=await Promise.all([t.waitForEvent('download'),t.click('#effectCSV')]);
 const exported=fs.readFileSync(await results.path(),'utf8');
 assert.match(exported,/Sustained recovery.*Comparing counts","0","2","2".*Independent/);
 assert(!/[a-f0-9]{16}:\d{8}/.test(exported));
 await p.waitForFunction(()=>!syncBusy&&!syncSession.classBusy&&!syncSession.sending);
 await p.evaluate(async()=>{const s=syncSession;s.stageHistory={};await fetchTasks(s,await s.backend.identity(),s.room)});
 assert(await p.evaluate(()=>myRecall().filter(x=>x.code==='fs54'||x.recovery||x.support).map(x=>x.count).join()==='5,5,5'&&myRecall().find(x=>x.support).original.count===2));
 await t.selectOption('#memoryFilter','ninety');
 assert.match(await t.textContent(memoryRow),/Retained at 90/);
 await t.selectOption('#memoryFilter','');
 await t.click('#outList .trackHistory summary');
 t.once('dialog',d=>d.accept());await t.click('#outList .trackHistory button');
 await t.waitForFunction(()=>!session.editing&&!document.querySelector('#outList .outCard'));
 await update();
 assert.equal(await t.locator('#outList .outCard').count(),0);
 assert.match(await t.textContent(memoryRow),/Day 30\+.*passed/);
 assert.equal(await t.locator('#compareList .pairCard').count(),0);
 assert(!await t.isVisible('#recovery'));
 assert(!await t.isVisible('#effects'));
 assert(!await t.isVisible('#insights'));
 console.log('Intervention insights OK',local?'staged':'live','first approach, matched switch, missing results, aggregate export, removal');
 console.log('Recovery effectiveness OK',local?'staged':'live','guided pathway, new recheck, independent checks at days 1/7/30/60/90, shared attempts, reload, export, removal');
 console.log('Recovery pathways OK',local?'staged':'live','two interventions, incomplete exit, split diagnosis, guided practice, synced reload, filtered CSV, independent recovery');
 console.log('Intervention comparisons OK',local?'staged':'live','same skill, original 30-day hint, alternative independent, shared retry, reload, CSV and paired removal');
 console.log('Alternative interventions OK',local?'staged':'live','watch, repeated help, guided practice, independent recovery and clearance');
 console.log('Support outcomes OK',local?'staged':'live','recording, shared due checks, days 1/7/30, CSV, reload and removal with original results preserved');
 console.log('Interventions OK',local?'staged':'live','check-in, repeated difficulty, specific reteaching, recovery, separate access flags');
 console.log('Retention OK',local?'staged':'live','accelerated SGT dates, badge and follow-up, hint, retry, three independent checks, teacher history, restored data');
 const id=await t.locator('#jobSelect option').filter({hasText:'The Coral Watch'}).getAttribute('value');
 await t.selectOption('#jobSelect',id);await t.waitForFunction(()=>!session.reading);
 t.once('dialog',d=>d.accept());await t.click('#withdraw');await t.waitForFunction(()=>jobs().length===6);
 await p.evaluate(()=>myTasks());await p.waitForFunction(()=>document.querySelectorAll('.taskItem').length===5,null,{timeout:60000});
 assert.match(await p.textContent('.myTasks'),/2 of 5 missions complete/);
 await p.click('.taskSettings');await p.waitForSelector('.roomLeave');
 console.log('Assignments OK',local?'staged':'live','six realms, personal due date, privacy, hints, retry, completion, CSV and withdrawal')
}
function intelligenceCases(){
 const now=21010,token='aaaaaaaaaaaaaaaa:00000000';
 const one=(code,flags)=>recallPlan({[code]:token},{[code]:{pass:token,...Object.fromEntries(flags.map(key=>[key,token]))}},()=>true,now)[0];
 const run=(...checks)=>intelligenceForSeat(checks,[],[],now);
 const before=one('fs11',['base_21000','h1_21001']);
 const overlap=one('m1',['base_21000','h1_21001']);
 const retry=one('fs11',['base_21000','h1_21002']);
 const cleared=one('fs11',['base_21000','h1_21001','p1_21002']);
 const upcoming=n=>({...before,due:now+n});
 const noAttempt=one('fs11',['base_21006']);
 const tracked={...before,support:{method:'Check-in'}};
 const all=Object.keys(insightNames);
 return run(before,overlap).teach.length===1&&run(before,overlap).teach[0].label==='Check in'&&
  run(before,retry).teach[0].label==='Reteach'&&!run(cleared).teach.length&&
  !run(before,tracked).groups.length&&run(before,tracked).teach.length===1&&
  run(noAttempt).due[0].label==='Check access'&&!run(noAttempt).teach.length&&
  run(upcoming(0)).due.length===1&&run(upcoming(1),upcoming(7)).soon.length===1&&
  run(upcoming(7)).soon.length===1&&!run(upcoming(8)).soon.length&&
  run({...cleared,path:before}).teach[0].label==='Review recovery'&&
  all.length===53&&all.every(code=>{
   const pending=one(code,['base_21000','h1_21001','h1_21002']);
   const item=run(pending).teach[0];
   return item.skill===code&&item.action?.length>15&&item.practice===code
  })
}
async function testIntelligence(t,fit){
 const panel=t.locator('#intel');
 const mode=async name=>{await panel.locator('[data-mode="'+name+'"]').click();await fit(t)};
 assert(await t.evaluate(intelligenceCases));
 assert.match(await panel.locator('article').first().innerText(),/Majority vote[\s\S]*Seat 5[\s\S]*Counting categories 1\/2/);
 assert.equal(await panel.locator('article a').first().getAttribute('href'),'./#together/base-tally');
 await t.click('#intelMore');assert(await panel.locator('article').count()>4);
 await t.click('#intelSkills [data-skill="fs41"]');
 assert.match(await t.textContent('#intelList'),/Seat 2.*Try guided practice/);
 await t.evaluate(()=>render());
 assert.equal(await panel.locator('article').count(),1);
 await panel.locator('article button').first().click();
 assert.equal(await t.textContent('#who'),'Seat 2');await t.click('#dismiss');
 await mode('groups');
 assert.match(await t.textContent('#intelList'),/Integer division.*Seat 4.*Seat 1.*17 cakes/);
 assert.equal(await panel.locator('article a').getAttribute('href'),'./#together/fs13');
 const [download]=await Promise.all([t.waitForEvent('download'),t.click('#intelExport')]);
 const plan=fs.readFileSync(await download.path(),'utf8').trim();
 assert.equal(plan.split('\n').length,3);
 assert.match(plan,/"4","Integer division"/);
 assert(!/sample[0-9]|[a-f0-9]{16}:|https:/i.test(plan));
 assert(await t.evaluate(()=>{
  const old=rows;
  try{
   rows=[...old,{...old[0],id:'duplicate'}];renderIntelligence();
   return !$('intelList').querySelector('article')&&$('intelNotice').textContent.includes('duplicate')&&$('intelExport').disabled
  }finally{rows=old;renderIntelligence()}
 }));
 await mode('due');
 assert.match(await t.textContent('#intelList'),/Seat 1.*Check access/);
 await mode('soon');
 assert.match(await t.textContent('#intelList'),/Integer division.*Seat 1.*Independent retry/);
 await mode('teach');
 console.log('Teacher intelligence OK',t.viewportSize().width,'53 skills, priorities, groups, seat detail, CSV and Singapore schedule');
}
function knowledgeCases(){
 const codes=new Set(mapSkills),covered=new Set(),edges=new Set();
 for(const path of skillTrails()){
  for(const [i,k] of path.entries()){
   covered.add(k);
   if(i)edges.add(path[i-1]+'>'+k)
  }
 }
 if(codes.size!==53||covered.size!==53||edges.size!==teachingEdges.length||
    !teachingEdges.every(([a,b,why])=>codes.has(a)&&codes.has(b)&&a!==b&&edges.has(a+'>'+b)&&why.length>10))return false;
 for(const k of codes){
  const order=teachingRoute(k),ids=prerequisiteMap[k];
  if(!covered.has(k)||order.at(-1)!==k||new Set(order).size!==order.length||
     !insightNames[k]||!interventionPrompt(decodeFollow(k))||new Set(ids).size!==2||
     ids.some(id=>!foundationBank[id]?.[1]))return false;
  for(const [a,b] of teachingEdges)if(order.includes(b)&&(!order.includes(a)||order.indexOf(a)>=order.indexOf(b)))return false
 }
 const miss={retry:true,rounds:[{misses:[21001]}]};
 const caseFor=(code,scores)=>({...decodeFollow(code),...miss,probes:scores});
 const seat=(seat,...checks)=>({seat,checks});
 const target=caseFor('fs22',[1,2]),other=caseFor('fs23',[2,1]);
 const result=foundationOrder(mapEvidence([seat('1',target,target,other),seat('2',target),seat('3',caseFor('fs13',[2,0]))]));
 const recheck={...target,path:{...miss,scores:[2,2]}};
 const untested=caseFor('fs13',null);
 const unscored=foundationOrder(mapEvidence([seat('1',untested),seat('2',untested)]));
 const reopened=mapEvidence([seat('4',{...target,retry:false,path:{...miss,scores:[0,2]}})]);
 return result.length===2&&result[0].base==='multiply'&&result[1].base==='tally'&&result[1].seats===2&&
  result[1].breadth===2&&result[1].needs.length===3&&
  unscored.length===2&&unscored.every(o=>!o.observed)&&
  !foundationOrder(mapEvidence([seat('1',recheck)])).length&&
  !mapEvidence([seat('1',{...target,retry:false})]).length&&
  reopened[0].score===0&&reopened[0].source==='Review'&&
  teachingRoute('fr052').join(',')==='fs40,fs13,fr050,fr051,fr052'
}
async function testKnowledge(t,fit){
 assert(await t.evaluate(knowledgeCases));
 await t.click('#openKnowledge');await fit(t);
 assert.equal(await t.locator('#kmSkill option').count(),53);
 assert.match(await t.textContent('#kmPriority'),/Teach firstCounting categories.*1 seat below 2\/2/);
 assert.equal(await t.getAttribute('#kmPriority a','href'),'./#together/base-tally');
 await t.click('#kmPriority summary');
 await t.click('#kmPriority .kmProof button:first-child');
 assert.equal(await t.textContent('#who'),'Seat 5');await t.click('#dismiss');
 await t.selectOption('#kmOrder','groups');
 assert.match(await t.textContent('#kmPriority .kmPlan>div:last-child'),/Integer division.*3 seats.*2 skills/);
 await t.selectOption('#kmSeat','5');
 assert.equal(await t.inputValue('#kmSkill'),'fs22');
 assert.match(await t.textContent('#kmGraph .kmGap'),/Counting categories.*1 seat at 1\/2/);
 await t.click('#kmGraph .kmSides:first-child button');
 assert.equal(await t.inputValue('#kmSkill'),'fs21');
 await t.selectOption('#kmSkill','fr052');await t.click('#kmRoute summary');await fit(t);
 assert.match(await t.textContent('#kmRoute'),/Multiplication.*Integer division.*First probe.*Narrowing.*Stopping/);
 await t.click('#kmAll summary');await fit(t);
 await t.locator('#kmAll button').first().click();
 assert.equal(await t.inputValue('#kmSkill'),'fs00');
 await t.selectOption('#kmSeat','3');
 assert.match(await t.textContent('#kmPriority'),/No current foundation flags/);
 await t.selectOption('#kmSeat','1');
 assert.match(await t.textContent('#kmPriority'),/Check first/);
 assert(await t.evaluate(()=>{
  const prev=rows;
  try{
   rows=[...rows,{...rows[0],id:'dup'}];renderKnowledge();
   return !$('kmSeat').value&&!$('kmSeat').querySelector('option[value="1"]')&&$('kmNotice').textContent.includes('Duplicate')
  }finally{rows=prev;renderKnowledge()}
 }));
 await t.locator('#intelList .kmJump').first().click();await fit(t);
 assert.equal(await t.inputValue('#kmSkill'),'fs22');
 await t.click('#knowledge>summary');
 console.log('Knowledge map OK',t.viewportSize().width,'53 skills, 52 connections, 106 prerequisites, gap ordering, rechecks, seat isolation and duplicate exclusion')
}
function earlyWarningCases(){
 const token='aaaaaaaaaaaaaaaa:00000000',start=21000;
 const flags=events=>Object.fromEntries(events.map(([event,day])=>[event+'_'+(start+day),token]));
 const series=(skill,events,day)=>recallPlan({[skill]:token},{[skill]:{pass:token,base_21000:token,...flags(events)}},()=>true,start+day);
 const warn=(events,day=30,skill='fs13')=>retentionWarnings(series(skill,events,day),start+day);
 const passed=[['p1',1],['p2',7]],loss=[...passed,['h3',30]],retry=[...loss,['p3',32]];
 const first=warn(loss)[0],later=warn(retry,32)[0];
 if(first?.kind!=='slip'||first.gap!==23||first.due!==21031||later?.kind!=='gap'||
   later.act!==21043||later.due!==21062||later.recovered!==21032)return false;
 if(warn(passed).length||warn(loss,29).length||warn(loss,38).length||warn([['h1',1]],1).length||
    warn([...loss,['h3',31]],31).length||warn([...loss,['h3',31],['p3',32]],32).length||
    warn(retry,62).length||warn([...retry,['p3',62]],62).length||
    warn([...passed,['h3',40],['p3',41]],41).length)return false;
 // The first three mission checks sample different skills. Only later rounds repeat stage 5.
 if(warn(loss,30,'m1').length||warn([...passed,['p3',30],['h3',60]],60,'m1')[0]?.skill!=='fs14')return false;
 const screen=(...streams)=>retentionWarnings(streams.flat(),21030);
 const firstStream=series('fs13',loss,30);
 const same=series('fs13',[...passed,['p3',30]],30);
 const next=series('fs14',[['p1',1],['p2',10]],30);
 const other=series('fs41',[['p1',1],['p2',10]],30);
 const links=screen(firstStream,next,other);
 if(links.length!==2||links[1].kind!=='link'||links[1].skill!=='fs14'||links[1].practice!=='fs13'||
   screen(firstStream,same,firstStream).length!==1||screen(same,firstStream)[0]?.kind!=='slip'||
   screen(firstStream,series('fs14',[['p1',1],['p2',15]],30)).length!==1||
   screen(firstStream,series('fs14',[['p1',1],['p2',8]],30)).length!==1)return false;
 const fresh={...series('fs13',[],30)[0],support:{method:'Check-in'},start:21030};
 if(screen(firstStream,fresh).length||screen({...fresh,path:firstStream[0]})[0]?.kind!=='slip')return false;
 // Replay both possible outcomes with the same history up to day 32.
 const clean=[...retry,['p3',62]],relapse=[...retry,['h3',62]];
 if(JSON.stringify(warn(clean,32))!==JSON.stringify(warn(relapse,32)))return false;
 return mapSkills.length===53&&mapSkills.every(code=>{
  const a=warn(loss,30,code),b=warn(retry,32,code);
  return a.length===1&&a[0].skill===code&&a[0].kind==='slip'&&b.length===1&&b[0].kind==='gap'&&
   contrastCases[code].every(s=>s.length>5)
 })
}
function predictionCases(){
 const token='aaaaaaaaaaaaaaaa:00000000',r={id:'fictional',seat:'1'},base=21000;
 const plan=(events,offset,skill='fs13')=>recallPlan({[skill]:token},{[skill]:{
  pass:token,base_21000:token,p1_21001:token,p2_21007:token,
  ...Object.fromEntries(events.map(([name,d])=>[name+'_'+(base+d),token]))
 }},()=>true,base+offset);
 const loss=[['h3',30]],retry=[...loss,['p3',32]],clean=[...retry,['p3',62]],miss=[...retry,['h3',62],['p3',63]];
 const capture=(events,d,code)=>{
  const log=new Map(),checks=plan(events,d,code);
  peObserve(log,r,checks,base+d);
  if(peObserve(log,r,checks,base+d)||log.size!==1)throw Error('duplicate prediction');
  return [...log.values()][0]
 };
 const result=(a,events,method='watch',date=a.seen)=>peResult({...a,method,date},plan(events,93),21093);
 const first=capture(clean,30),gap=capture(clean,32),clear=capture(clean,7);
 if(JSON.stringify(first)!==JSON.stringify(capture(miss,30))||first.kind!=='slip'||gap.kind!=='gap'||clear.kind!=='clear')return false;
 if(result(first,loss).status!=='pending'||result(first,retry).delayed||result(first,clean).delayed?.day!==21062||
   result(first,clean,'talk',21032).status!=='timing'||result(first,clean,'').status!=='unknown'||
   result(first,[...loss,['h3',31],['p3',32]]).status!=='hit'||result(gap,miss).status!=='hit'||
   result(gap,clean,'recall').status!=='acted'||result({...gap,kind:'link'},clean).status!=='link'||
   result({...gap,scope:'different'},clean).status!=='changed'||result({...gap,due:21063},clean).status!=='changed')return false;
 const stats=peStats([result(gap,miss),result(gap,clean),result(clear,loss,''),result(clear,[['p3',30]],''),result(gap,clean,'talk'),result(first,loss)]);
 if(stats.total!==4||stats.hit!==1||stats.falseAlarm!==1||stats.miss!==1||stats.clear!==1)return false;
 const both=peAdjust([result(first,clean,'talk'),result(gap,clean)]);
 if(peStats(both).retained.join()!=='1,1'||peStats(both).total!==0)return false;
 const log=new Map();
 const next=recallPlan({fr101:token},{fr101:{pass:token,base_21000:token,p1_21001:token,p2_21010:token}},()=>true,21028);
 peObserve(log,r,next,21028);
 peObserve(log,r,[...plan(loss,30,'fr100'),...next],21030);
 if(log.size!==2||![...log.values()].some(a=>a.kind==='link'))return false;
 return mapSkills.every(code=>{
  const a=capture(clean,32,code);
  return peResult({...a,method:'watch'},plan(clean,62,code),21062).status==='false'&&
   peResult({...a,method:'watch'},plan(miss,63,code),21063).status==='hit'
 })
}
function thresholdCases(){
 const today=21000;
 const trial=(rule,value,help,count=18)=>Array.from({length:count},(_,i)=>{
  const flag=thresholdMatch(rule,value,adaptiveRules[rule].cuts[0]),day=today-count+i;
  return {rule,value,kind:flag?rule:'clear',help,seen:day-1,day,id:'s'+i,skill:'fs13',
   status:flag?(help?'hit':'false'):(help?'miss':'clear'),method:flag?'watch':'',date:day-1}
 });
 const replay=items=>refineWarnings(items,today);
 const slips=trial('slip',23,false),wide=trial('gap',110,false),narrow=trial('gap',85,true),long=trial('space',23,true);
 if(replay(slips).slip.cut!==7||replay(wide).gap.cut!==125||replay(narrow).gap.cut!==75||replay(long).space.cut!==23)return false;
 // Seventeen results, one date, duplicate evidence or just three students cannot move a threshold.
 for(const set of [wide.slice(1),wide.map(e=>({...e,day:today-1})),Array(20).fill(wide[0]),wide.map((e,i)=>({...e,id:String(i%3)})),
    wide.map(e=>({...e,method:'talk',status:'acted'})),wide.map(e=>({...e,method:'',status:'unknown'})),
    wide.map(e=>({...e,rule:undefined})),wide.map(e=>({...e,kind:'link'})),wide.map(e=>({...e,seen:today-230,day:today-200})),
    wide.map(e=>({...e,day:today})),wide.map(e=>({...e,status:'timing'}))]){
  if(replay(set).gap.cut!==100)return false
 }
 // Even five fewer false alarms must not buy a newly missed difficulty.
 const changed=wide.map((e,i)=>i===17?{...e,help:true,status:'hit'}:e);
 const guarded=replay(changed).gap;
 if(guarded.cut!==100||guarded.after?.misses!==1||guarded.before.falseAlarms!==5)return false;
 if(replay(trial('space',23,true,140)).space.n!==120)return false;
 return mapSkills.every(skill=>{
  const token='aaaaaaaaaaaaaaaa:00000000',row={id:'sample',seat:'1'},log=new Map();
  const checks=recallPlan({[skill]:token},{[skill]:{pass:token,base_20993:token,p1_20994:token,p2_21000:token}},()=>true,today);
  const profile=replay(long);
  peObserve(log,row,checks,today,profile);
  const issued=[...log.values()][0];
  if(issued.kind!=='space'||issued.cut!==23||peObserve(log,row,checks,today+1,replay([])))return false;
  if(retentionWarnings(checks,today+1,{row,log,profile:replay([])})[0]?.kind!=='space')return false;
  log.clear();peObserve(log,row,checks,today);
  return !retentionWarnings(checks,today+1,{row,log,profile}).length
 })
}
// A fictional class with time-separated, token-matched observations.
// Keep the teacher dashboard's actual observation and scoring code in the loop.
function thresholdClass(){
 const today=recallToday(),token='aaaaaaaaaaaaaaaa:00000000';
 const samples=sample();
 rows=Array.from({length:19},(_,i)=>({...samples[i%8],id:'trial'+i,seat:String(i+1)}));
 session={demo:true,pe:new Map(),tasks:{},evidence:{}};
 for(const [i,r] of rows.entries()){
  const work=session.tasks[r.id]={},data=session.evidence[r.id]={};
  for(const [skill,when,events] of [
   ['fs13',7,[['h3',30]]],['fs22',32,[['h3',30],['p3',32],['p3',62]]],['fs44',30,[['h3',30],['p3',31]]]
  ]){
   const start=today-(i===18?when:110-i);
   work[skill]=token;
   const list=[['base',0],['p1',1],['p2',7],...events];
   data[skill]={pass:token,...Object.fromEntries(list.filter(([,n])=>start+n<=today).map(([key,n])=>[key+'_'+(start+n),token]))};
   if(i<18)peObserve(session.pe,r,recallPlan({[skill]:token},data,()=>true,start+when),start+when)
  }
 }
 for(const a of session.pe.values())if(a.kind!=='clear'){a.method='watch';a.date=a.seen}
 renderWarnings();
 return Object.values(session.profile).map(x=>x.cut)
}
async function testThresholds(t,fit){
 assert(await t.evaluate(thresholdCases));
 await t.click('#peDash');await t.click('#thresholds>summary');
 assert.match(await t.textContent('#thresholdSummary'),/Defaults in use/);
 assert.deepEqual(await t.evaluate(thresholdClass),[7,150,23]);
 await fit(t);
 assert.match(await t.textContent('#thresholdSummary'),/3 adjusted/);
 assert.match(await t.textContent('#thresholdList'),/False alarms · 6 → 0.*Misses · 6 → 0/);
 await t.selectOption('#peSeat','19');await t.selectOption('#peView','all');
 assert.equal(await t.locator('#peList article').count(),3);
 assert.match(await t.textContent('#peList'),/Longer interval.*Next gap ≥ 23 days/);
 assert.match(await t.textContent('#thresholdSummary'),/3 adjusted/);
 await t.click('#ewDash');await t.selectOption('#ewKind','space');
 assert.match(await t.textContent('#ewList'),/Seat 19.*Integer division.*23-day interval/);
 assert.equal(await t.locator('#ewList article').count(),1);
 const [file]=await Promise.all([t.waitForEvent('download'),t.click('#ewCSV')]);
 const csv=fs.readFileSync(await file.path(),'utf8');
 assert.match(csv,/"19","Integer division","Longer interval"/);
 assert(!/1970-|trial[0-9]|[a-f0-9]{16}:/.test(csv));
 await t.locator('#ewList article button').first().click();
 assert.match(await t.textContent('#seatPlan'),/Longer interval/);await t.click('#dismiss');
 assert(await t.evaluate(()=>{
  const d=recallToday(),r=rows[18],a=session.evidence[r.id].fs44;
  a['h3_'+(d+1)]=session.tasks[r.id].fs44;
  const real=recallToday;
  try{
   recallToday=()=>d+1;
   const records=peTrack(session,d+1,[]);
   return records.some(e=>e.seat==='19'&&e.rule==='slip'&&e.kind==='clear'&&e.status==='miss')&&
    records.filter(e=>e.seat==='19').length===3
  }finally{recallToday=real}
 }));
 await t.click('#exit');assert.equal(await t.textContent('#thresholdList'),'');
 await fullDemo(t);assert.match(await t.textContent('#thresholdSummary'),/Defaults in use/);
 console.log('Adaptive thresholds OK',t.viewportSize().width,'53 skills, tighter and earlier alerts, holdout, missed retries, frozen forecasts, isolation, export')
}
async function testPredictions(t,fit){
 assert(await t.evaluate(predictionCases));
 await t.click('#exit');await fullDemo(t);await t.click('#peDash');await fit(t);
 assert.match(await t.textContent('#peMetrics'),/2 \/ 6.*1 \/ 1 · 100%.*16 \/ 21 · 76%/);
 assert.match(await t.textContent('#peScoring'),/2 false alarms.*3 missed difficulties.*16 correct clears/);
 await t.selectOption('#peView','false');assert.equal(await t.locator('#peList article').count(),2);
 const [file]=await Promise.all([t.waitForEvent('download'),t.click('#peCSV')]);
 const csv=fs.readFileSync(await file.path(),'utf8').trim();
 assert.equal(csv.split('\n').length,3);assert.match(csv,/"3","Median".*False alarm/);
 assert(!/sample[0-9]|[a-f0-9]{16}:|https:/.test(csv));
 await t.selectOption('#peView','miss');assert.equal(await t.locator('#peList article').count(),3);
 await t.selectOption('#peView','');await t.selectOption('#peSeat','8');
 await t.selectOption('#peSkill','fr102');
 await t.selectOption('#peList select','talk');await t.click('#peList .peDecision button');
 assert.match(await t.textContent('#peMetrics'),/1 \/ 1/);
 assert.match(await t.textContent('#ewList'),/Private check-in/);
 await t.click('#peList .peDecision button');await t.selectOption('#peList select','watch');
 await t.click('#peList .peDecision button');await fit(t);
 assert.match(await t.textContent('#peList'),/No intervention/);
 await t.evaluate(()=>{
  const r=rows[7],d=recallToday(),token=session.tasks[r.id].fr102;
  const today=recallToday;
  try{
   recallToday=()=>d+1;
   session.evidence[r.id].fr102['h3_'+(d+1)]=token;
   renderWarnings()
  }finally{recallToday=today;delete session.evidence[r.id].fr102['h3_'+(d+1)]}
 });
 assert.match(await t.textContent('#peList'),/Correct warning.*Needed help/);
 await t.click('#exit');await fullDemo(t);
 console.log('Predictive effectiveness OK',t.viewportSize().width,'53 skills, action, delayed retention, confusion matrix, dates, exclusions, privacy and CSV')
}
async function testEarlyWarnings(t,fit){
 assert(await t.evaluate(earlyWarningCases));
 await t.click('#ewDash');await fit(t);
 assert.equal(await t.locator('#ewList article').count(),2);
 assert.match(await t.textContent('#ewSummary'),/2 seats.*1 first lapse.*1 upcoming check/);
 const first=t.locator('#ewList [data-kind=slip]');
 assert.match(await first.innerText(),/Seat 8[\s\S]*Fixed references[\s\S]*23 days/);
 await first.locator('summary').first().click();await fit(t);
 assert.equal(await first.locator('a').getAttribute('href'),'./#together/fr102');
 await first.locator('.row button').last().click();
 assert.equal(await t.inputValue('#kmSeat'),'8');assert.equal(await t.inputValue('#kmSkill'),'fr102');
 await t.click('#knowledge>summary');
 await t.selectOption('#ewKind','gap');
 assert.match(await t.textContent('#ewList'),/Seat 5.*SQL · Filtering.*30 days.*23 days/);
 await t.locator('#ewList article button').first().click();
 assert.equal(await t.textContent('#who'),'Seat 5');await t.click('#dismiss');
 await t.selectOption('#ewSeat','8');assert(await t.isDisabled('#ewCSV'));
 await t.selectOption('#ewKind','');await t.evaluate(()=>render());
 assert.equal(await t.locator('#ewList article').count(),1);
 const [file]=await Promise.all([t.waitForEvent('download'),t.click('#ewCSV')]);
 const csv=fs.readFileSync(await file.path(),'utf8').trim();
 assert.equal(csv.split('\n').length,2);assert.match(csv,/"8","Fixed references","First lapse"/);
 assert(!/sample[0-9]|[a-f0-9]{16}:|https:/.test(csv));
 assert(await t.evaluate(()=>{
  const original=rows;
  try{
   rows=[...rows,{...rows[7],id:'duplicate'}];renderWarnings();
   return $('ewNotice').textContent.includes('Duplicate')&&!$('ewList').textContent.includes('Seat 8')&&!$('ewSeat').value
  }finally{rows=original;renderWarnings()}
 }));
 // Give a fictional seat one early lapse and a related check due in three days.
 await t.evaluate(()=>{
  const id=rows[0].id,token='efefefefefefefef:00000000',d=recallToday();
  const sampleCheck=(code,ago,miss)=>{
   session.tasks[id][code]=token;
   const start=d-ago;
   const flags={pass:token,['base_'+start]:token,['p1_'+(start+1)]:token,['p2_'+(start+7)]:token};
   if(miss)flags['h3_'+d]=token;
   session.evidence[id][code]=flags
  };
  sampleCheck('fr100',30,true);sampleCheck('fr101',27,false);renderWarnings()
 });
 await t.selectOption('#ewKind','link');
 assert.match(await t.textContent('#ewList'),/Seat 1.*Relative references.*Spreadsheet formulas/);
 assert.equal(await t.getAttribute('#ewList a','href'),'./#together/fr100');
 await t.evaluate(()=>{
  const id=rows[0].id;
  for(const k of ['fr100','fr101']){delete session.tasks[id][k];delete session.evidence[id][k]}
  renderWarnings()
 });
 assert(await t.isDisabled('#ewCSV'));await t.selectOption('#ewKind','');
 await t.click('#warnings>summary');
 console.log('Early warnings OK',t.viewportSize().width,'53 skills, first lapse, prospective retry gap, dependencies, expiry, seat history, CSV, duplicates');
}
function starterCases(){
 const a=trialDay('2028-02-28');
 for(const [course,base] of [['g3','2027-01-04'],['h2','2027-02-03']]){
  const core=trialSuggest(trialDay('2027-01-01'),course);
  if(recallDate(core[0])!==base||!trialCoreValid(core,core[6])||core.some(d=>trialClosed(d,course)))return false;
  if(![1,90].every(n=>!trialClosed(core[6]+n,course)))return false;
  if(!trialClosed(trialDay('2027-02-09'),course)||!trialClosed(trialDay('2027-06-18'),course))return false
 }
 if(trialDay('2027-02-29')!==null||trialDay('')!==null||trialDay('2028-02-29')!==a+1)return false;
 for(const n of [1,7,20,36,55,140]){
  const t={day:a,sizes:[n,23],done:Array(24).fill(null)};
  const e=trialEvents('g3',t);
  if(!validTrial(t)||e.length!==12||e[7].date!==a+1||e[11].date!==a+90||e[0].minutes!==20||
     trialEvents('h2',t)[11].minutes!==25||e.reduce((s,x)=>s+x.minutes,0)!==180)return false;
  if(trialChanges([n,10,16,14],n).join()!=='6,4,-2'||trialChanges([n+1,10,16,14],n))return false;
  t.done[0]=a-18;
  if(!trialSummary('g3',t,a-18).includes('Baseline'))return false;
  t.done[1]=a-18;
  if(!trialSummary('g3',t,a-17).includes('Lesson 1'))return false;
  t.done.fill(a);
  if(!trialSummary('g3',t,a+90).includes('complete'))return false
 }
 return !trialChanges([0,0,0,0],20)&&!trialChanges([2,0,20,21],20)&&!trialChanges([1.5,0,0,0],20)&&
 !trialChanges([1,0,NaN,0],20)&&starterUnits.g3.every(u=>['steps','python','decisions','loops'].includes(u[1])&&u[2]==='classroom/'+u[1])&&
 starterUnits.h2.every(u=>u[1]==='recursion')&&starterUnits.g3.length===6&&starterUnits.h2.length===6
}
async function fullDemo(t){
 await t.click('#demo');
 if(!await t.isVisible('#intel'))await t.click('#stFull')
}
async function testStarter(t,fit){
 assert(await t.evaluate(starterCases));
 await t.click('#demo');await fit(t);
 assert(await t.isVisible('#stPlan')&&!await t.isVisible('#intel'));
 assert.equal(await t.inputValue('#stPath'),'g3');
 await t.click('#stHelp summary');await fit(t);
 for(let i=0;i<6;i++){
  await t.selectOption('#stLesson',String(i));
  assert(!/recurs|countdown/i.test(await t.textContent('#stRoutine')));
  assert.equal(await t.getAttribute('#ssLink','href'),'./#student/g3/'+(i+1));
  assert.match(await t.getAttribute('#stLink','href'),/^\.\/#classroom\/(steps|python|decisions|loops)$/)
 }
 await t.selectOption('#stLesson','0');await t.click('#stNext');await t.click('#stAnswer summary');
 assert.match(await t.textContent('#stKey'),/Read.*double.*display/);
 await t.click('#stNext');await fit(t);
 assert.match(await t.textContent('#stSeats'),/Seat 5.*Checkpoint 2/);
 await t.click('#stSeats button');
 await t.waitForFunction(()=>!session.editing);
 assert.match(await t.textContent('#stFeedback'),/Sample only.*Assigned to seat 5/);
 assert(!await t.isVisible('#stSeats button'));
 await t.click('#stNext');assert.equal(await t.inputValue('#stLesson'),'1');
 await t.click('#stTrial');await fit(t);
 assert.equal(await t.inputValue('#trSize'),'20');assert(!await t.isVisible('#trOther'));
 await t.fill('#trSize','0');await t.click('#trStart');assert.match(await t.textContent('#trError'),/whole enrolment/);
 await t.fill('#trSize','17');await t.fill('#trBase','2027-01-04');
 assert.match(await t.textContent('#trPreview'),/5 Jan 2027/);
 await t.click('#trAdjust summary');await fit(t);
 await t.fill('#trL1','2027-01-04');await t.click('#trStart');
 assert.match(await t.textContent('#trError'),/later dates/);
 await t.fill('#trBase','2028-02-01');await t.fill('#trL1','2028-02-03');
 await t.fill('#trDate','2028-02-28');await t.click('#trStart');
 assert.match(await t.textContent('#trDates'),/2028-02-03/);
 assert.equal(await t.locator('#trDates .stBlock').count(),12);
 assert.match(await t.textContent('#trDates'),/2028-02-29.*20 min/);
 const download=async selector=>{
  const [file]=await Promise.all([t.waitForEvent('download'),t.click(selector)]);
  return fs.readFileSync(await file.path(),'utf8')
 };
 const calendar=await download('#trCalendar');
 assert.equal((calendar.match(/BEGIN:VEVENT/g)||[]).length,12);
 assert(calendar.includes('DTSTART;VALUE=DATE:20280203')&&calendar.includes('DTSTART;VALUE=DATE:20280229')&&!/sample[0-9]|passport|seat [0-9]/i.test(calendar));
 const scores=async values=>{
  const inputs=t.locator('#trInputs input');
  for(const [i,v] of values.entries())await inputs.nth(i).fill(String(v));
  await t.click('#trCompare');return t.textContent('#trResults')
 };
 await t.click('#trScores summary');
 assert.match(await scores([18,10,17,14]),/whole matched/);
 assert.match(await scores([15,10,17,14]),/15 of 17.*Day 90 gain \+4.00.*-3.00.*missing/);
 await t.click('#trEdit');await t.selectOption('#trDesign','2');await t.fill('#trOther','24');await t.click('#trStart');
 await t.click('#trNotes summary');await fit(t);
 assert.match(await t.textContent('#trArms'),/flip a coin/);
 await t.locator('#trDates button').first().click();
 assert.match(await t.textContent('#trToday'),/Baseline paper/);
 await t.locator('#trDates button').nth(1).click();
 assert.match(await t.textContent('#trToday'),/Lesson 1/);
 await t.click('#trScores summary');await fit(t);
 assert.match(await scores([16,10,17,14,21,9,14,11]),/21 of 24.*World minus comparison.*Day 90 gain \+2.00/);
 const log=await download('#trLog');
 assert.equal(log.trim().split('\n').length,25);
 assert(log.includes('"World","17"')&&log.includes('"Comparison","24"')&&!log.includes('sample0'));
 await t.selectOption('#stPath','h2');assert(await t.isVisible('#trStart'));
 assert.equal(await t.inputValue('#trSize'),'20');assert.equal(await t.textContent('#trResults'),'');
 await t.fill('#trBase','2027-02-03');assert.match(await t.textContent('#trPreview'),/4 Feb 2027/);
 await t.click('#trStart');assert.match(await t.textContent('#trDates'),/25 min.*Base case/);
 await t.locator('#trDates a').nth(1).click();
 assert.equal(await t.getAttribute('#stLink','href'),'./#trace');
 await t.selectOption('#stLesson','3');assert.equal(await t.getAttribute('#stLink','href'),'./#practice/countdown/4/python');
 assert.equal(await t.getAttribute('#ssLink','href'),'./#student/h2/4');
 await t.click('#stReminder');await t.selectOption('#stPath','g3');
 assert.match(await t.textContent('#trDescription'),/17 enrolled.*24 enrolled/);
 assert.match(await t.textContent('#trDates'),/2028-02-03/);
 assert.match(await t.textContent('#trToday'),/1\/12 complete/);
 t.once('dialog',d=>d.accept());await t.click('#trReset');
 assert(await t.isVisible('#trStart'));
 await t.click('#stFull');assert(await t.isVisible('#intel'));await t.click('#stSimple');assert(!await t.isVisible('#intel'));
 await t.click('#exit');assert.equal(await t.textContent('#stSeats'),'');assert.equal(await t.textContent('#trDates'),'');
 await t.selectOption('#stEntry','h2');await t.click('#demo');assert.equal(await t.inputValue('#stPath'),'h2');
 assert(!await t.isVisible('#stReminder'));await t.click('#exit');
 console.log('Teacher Starter Mode OK',t.viewportSize().width,'both pathways, revision, 1–2 classes, flexible sizes, school calendars, matched scores, calendar and privacy')
}
async function studentStarterTest(browser,url,width){
 const p=await browser.newPage({viewport:{width,height:790},reducedMotion:'reduce'});
 p.setDefaultTimeout(14000);
 p.on('pageerror',e=>errors.push(e.message));
 const fit=async()=>assert(await p.locator('#modal').evaluate(m=>m.scrollWidth<=m.clientWidth+2),'Starter overflow '+p.url());
 try{
  await p.goto(url+'#student');await p.waitForSelector('.ssPath');await fit();
  assert.equal(await p.locator('.ssPath').count(),2);
  for(const course of ['g3','h2']){
   if(course==='g3')await p.click('.ssPath[data-course=g3]');else await p.goto(url+'#student/h2');
   await p.waitForSelector('.ssGo');await fit();
   assert.equal(await p.locator('.ssUnit').count(),6);
   if(course==='g3')assert(!/recursion/i.test(await p.textContent('.ssSheet')));
   await p.click('.ssGo');await p.waitForSelector('.ssCheck');
   assert(p.url().endsWith('#student/'+course+'/1'));
   const correct=async step=>{
    const a=await p.evaluate(([course,step])=>ssQuestion(course,0,step).answer,[course,step]);
    for(const i of a)await p.click('.ssTiles button[data-tile="'+i+'"]');
    await p.click('.ssCheck');await p.waitForSelector('.ssNext')
   };
   await p.locator('.cfPick').first().click();await correct(0);
   assert.match(await p.textContent('.cfCoach'),/Unsure and correct/);await p.click('.ssNext');
   if(course==='g3'){
    await p.reload();await p.waitForSelector('.ssHint');
    const a=await p.evaluate(()=>ssQuestion('g3',0,1).answer);
    await p.locator('.cfPick').last().click();await p.click('.ssHint');
    assert.equal(await p.locator('.cfCoach,.cfPick').count(),0);
    for(const i of a)await p.click('.ssTiles button[data-tile="'+i+'"]');
    await p.click('.ssCheck');await p.waitForSelector('.ssRetry');await fit();
    assert(await p.evaluate(()=>!!(signalBook.steps.retry&1)));
    await p.click('.ssRetry')
   }
   for(const step of [1,2,3]){await correct(step);await fit();await p.click('.ssNext')}
   assert(await p.evaluate(c=>{
    const item=signalBook[ssUnits[c][0][1]];return item.bits===7&&!item.retry&&item.due>0
   },course));
   assert(await p.isDisabled('.ssCompare'));
   await p.fill('.ssAnswer','Synthetic independent explanation');
   await p.click('.ssCompare');await fit();
   assert(!await p.evaluate(()=>JSON.stringify(localStorage).includes('Synthetic independent explanation')));
   const [d]=await Promise.all([p.waitForEvent('download'),p.click('.ssDownload')]);
   assert.match(fs.readFileSync(await d.path(),'utf8'),/Synthetic independent explanation/);
   await p.click('.ssFinish');await p.click('.ssHome');await p.waitForSelector('.ssGo');
   assert.match(await p.textContent('.ssSheet'),/1 of 6 lessons completed/);
   await p.click('.ssGo');assert(p.url().endsWith('#student/'+course+'/2'));
   await p.click('.ssHome');await p.waitForSelector('.ssGo')
  }
  assert(await p.evaluate(()=>['g3','h2'].every(c=>ssProgress(c).done===1&&ssUnits[c].every((u,i)=>[0,1,2,3].every(j=>{
   const q=ssQuestion(c,i,j);return q.prompt&&q.why&&q.answer.every(n=>q.tiles[n]!==undefined)&&signalMatches(q,q.answer)
  })))));
  await p.goto(url+'#student/g3/6');await p.waitForFunction(()=>document.getElementById('modalTitle').textContent==='Sum selected values');
  assert(!/recursion/i.test(await p.textContent('.ssSheet')));
  await p.click('.ssHome');p.once('dialog',d=>d.accept());await p.click('.ssReset');
  assert(await p.evaluate(()=>!ssProgress('g3').done&&ssProgress('h2').done===1&&signalBook.steps.bits===7));
  console.log('Student Starter OK',width,'G3 and H2, 12 lessons, hint, independent retry, resume, ticket, privacy, isolated reset')
 }finally{await p.close()}
}
async function testFeedback(t,fit){
 await t.goto(t.url().split('#')[0]+'#feedback');await t.waitForSelector('#fbTitle');await t.click('#fbBack');
 const before=await t.evaluate(()=>JSON.stringify(localStorage));
 await t.click('#entryFeedback');await fit(t);
 await t.click('#fbAdd');await t.click('#fbSave');assert.match(await t.textContent('#fbError'),/Describe/);
 await t.fill('#fbNote','demo@example.org');await t.click('#fbSave');assert.match(await t.textContent('#fbError'),/Remove/);
 await t.selectOption('#fbLesson','5');await t.selectOption('#fbKind','1');
 await t.fill('#fbNote','=Synthetic issue');await t.fill('#fbDue',await t.inputValue('#fbWhen'));await fit(t);
 await t.click('#fbSave');await t.waitForSelector('.fbEdit');
 assert.match(await t.textContent('#fbList'),/Follow up now/);await t.click('#fbFiles summary');await fit(t);
 const download=async selector=>{
  const [d]=await Promise.all([t.waitForEvent('download'),t.click(selector)]);
  return fs.readFileSync(await d.path(),'utf8')
 };
 const csv=await download('#fbExport');
 assert(csv.includes("'=Synthetic issue")&&csv.includes('Loops'));
 const data=await download('#fbBackup');
 assert(!data.includes('teacher key'));assert.equal(JSON.parse(data).records.length,1);
 await t.click('.fbEdit');await t.selectOption('#fbStatus','2');await t.fill('#fbAction','Retested on a phone');await t.click('#fbSave');
 await t.selectOption('#fbFilter','due');assert.equal(await t.locator('#fbList article').count(),0);
 await t.selectOption('#fbFilter','2');assert.match(await t.textContent('#fbList'),/Retested/);
 await t.selectOption('#fbCourse','h2');assert.equal(await t.locator('#fbList article').count(),0);
 const upload=()=>t.setInputFiles('#fbFile',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(data)});
 await t.click('#fbFiles summary');await upload();
 await t.waitForFunction(()=>document.getElementById('fbNotice').textContent.includes('refused'));
 await t.click('#fbAdd');await t.selectOption('#fbLesson','2');await t.fill('#fbNote','Synthetic trace activity');
 await t.click('#fbSave');assert.match(await t.textContent('#fbList'),/Base case/);
 await t.selectOption('#fbCourse','g3');t.once('dialog',d=>d.accept());await t.click('.fbDelete');
 assert(!await t.isVisible('.fbEdit'));await t.click('#fbFiles summary');
 t.once('dialog',d=>d.accept());await upload();await t.waitForSelector('.fbEdit');
 await upload();await t.waitForFunction(()=>document.getElementById('fbNotice').textContent.includes('No new'));
 assert.equal(await t.locator('#fbList article').count(),1);
 await t.click('#fbBack');assert(await t.evaluate(s=>s===JSON.stringify(localStorage),before));
 await t.click('#demo');await t.click('#deskFeedback');assert.equal(await t.locator('#fbList article').count(),0);
 await t.click('#fbBack');await t.click('#exit');
 console.log('Teacher Feedback Centre OK',t.viewportSize().width,'G3 and H2, follow-ups, filters, privacy, exports, import and sample isolation')
}

async function testTeachingTools(t,fit){
 const dl=async (page,id)=>{
  const [d]=await Promise.all([page.waitForEvent('download'),page.click(id)]);
  return fs.readFileSync(await d.path(),'utf8')
 };
 const file=async(id,data)=>t.setInputFiles(id,{name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
 const start=await t.evaluate(()=>JSON.stringify(localStorage));
 await t.click('#entrySim');await fit(t);
 await t.fill('#simN','0');await t.click('#simRun');assert.match(await t.textContent('#simError'),/1–200/);
 await t.fill('#simN','17');await t.selectOption('#simArms','2');await t.fill('#simM','24');
 await t.selectOption('#simPolicy','watch');await t.click('#simRun');
 await t.waitForSelector('#simStats b');
 assert.match(await t.textContent('#simPapers'),/17 fictional.*24 fictional/);
 const log=await dl(t,'#simCSV');
 assert(log.includes('SIMULATED')&&log.includes('Forecast')&&log.includes('Comparison')&&!log.includes('Recursion'));
 await t.click('#simRun');assert.equal(await dl(t,'#simCSV'),log);
 await t.click('#simTicks button[data-day="0"]');
 assert.match(await t.textContent('#simHistory'),/first memory check is due tomorrow/);
 assert.deepEqual(await t.locator('#simStats b').allTextContents(),['0','0','0','0']);
 await t.click('#simTicks button[data-day="7"]');await fit(t);
 await t.selectOption('#kitCourse','h2');assert(!await t.isVisible('#simOutput'));
 await t.selectOption('#simPolicy','guided');await t.selectOption('#simScenario','gaps');await t.click('#simRun');
 assert((await dl(t,'#simCSV')).includes('Recursion'));
 await t.locator('details:has(#simAlt)>summary').click();await fit(t);
 assert(await t.locator('#simAlt tbody tr').count()>0);
 await t.selectOption('#simSeat','4');await t.click('#kitOther');
 assert(await t.isVisible('#examBuild'));await fit(t);
 for(const course of ['h2','g3']){
  await t.selectOption('#kitCourse',course);
  if(course==='g3'){
   await t.selectOption('#examArms','2');await t.fill('#examN','17');await t.fill('#examM','24');
   t.once('dialog',d=>d.accept());await t.click('#examNew')
  }
  const allocation=await dl(t,'#examRoster');
  assert.equal(allocation.trim().split('\n').length,course==='g3'?42:21);
  assert(allocation.includes('"1","A","B","C"')&&allocation.includes('"2","B","C","A"'));
  const book=JSON.parse(await dl(t,'#examSave'));
  assert.equal(book.course,course);
  for(const form of ['C','B','A']){
   await t.selectOption('#examForm',form);
   const text=await dl(t,'#examDownload');
   assert(!/Teacher guide|rubric|firebase|localStorage|\bfetch\(/i.test(text));
   if(course==='g3')assert(!/recurs/i.test(text));
   else assert(/recursive/i.test(text));
   if(form!=='A')continue;
   const guide=await t.locator('#examPaper details pre').allTextContents();
   const student=await t.context().browser().newPage({viewport:t.viewportSize()});
   try{
    await student.setContent(text);
    await fit(student);
    assert.equal(await student.locator('.answer').count(),11);
    await student.fill('#num','1');
    const values=guide.slice(0,2).flatMap(x=>x.split(' → '));
    assert.equal(values.length,8);
    for(const [j,v] of values.entries())await student.locator('.answer').nth(j).fill(v);
    await student.locator('textarea').first().fill('if n < 2: return 0');
    const response=JSON.parse(await dl(student,'#save'));
    assert.equal(response.set,book.set);assert.equal(response.course,course);
    await t.click('#examMark');
    await file('#examFile',{...response,set:1});
    await t.waitForFunction(()=>document.getElementById('examNotice').textContent.includes('Check the response'));
    await file('#examFile',response);
    await t.waitForSelector('#examScript .kitResponse');
    const scores=t.locator('#examScript input');
    for(const j of [0,1])assert.equal(await scores.nth(j).inputValue(),'4');
    assert(await t.isDisabled('#examRecord'));
    for(const j of [2,3,4])await scores.nth(j).fill('2');
    assert.match(await t.textContent('#examTotal'),/14 \/ 20/);
    await t.click('#examRecord');await fit(t)
   }finally{await student.close()}
  }
  for(const stage of ['1','2']){
   await t.selectOption('#examStage',stage);
   for(const x of await t.locator('#examScript input').all())await x.fill(stage==='1'?'4':'3');
   await t.click('#examRecord')
  }
  await t.selectOption('#examWho','2');await t.click('#examAbsent');await t.click('#examReview');await fit(t);
  assert.match(await t.textContent('#examResults'),/3 marked · 1 absent/);
  const marks=JSON.parse(await dl(t,'#examSave'));
  assert.deepEqual(marks.records[0][0],[[4,4,2,2,2],[4,4,4,4,4],[3,3,3,3,3]]);
  const csv=await dl(t,'#examCSV');assert(csv.includes('"absent"')&&csv.includes('"marked"'));
  assert(!await t.isVisible('#examTransfer'));
  t.once('dialog',d=>d.accept());await file('#examBackup',marks);
  await t.waitForFunction(()=>document.getElementById('examNotice').textContent.includes('Opened set'));
  // Space the restore verification out from the batch of paper downloads.
  await t.waitForTimeout(1100);
  assert.deepEqual(JSON.parse(await dl(t,'#examSave')),marks)
 }
 await t.click('#kitBack');assert(await t.isVisible('#entry'));
 assert(await t.evaluate(initial=>!session&&!rows.length&&JSON.stringify(localStorage)===initial,start));
 console.log('Simulation and assessment OK',t.viewportSize().width,'G3 and H2, replay, recovery, 6 papers, offline responses, marking, missing data, file restore, isolation')
}

function checkReadinessRules(){
 const a=fs.readFileSync('atlas.html','utf8'),t=fs.readFileSync('teacher.html','utf8');
 const bank=s=>s.slice(s.indexOf('const rdSkills='),s.indexOf('const ssUnits='));
 assert.equal(bank(a),bank(t));
 const logic=a.slice(a.indexOf('const readiness=(()=>'),a.indexOf('function ssPick()'));
 const store=new Map();
 const {rdSkills,rdLessons,readiness}=Function('localStorage','const resting=false,window={addEventListener(){}};'+bank(a)+logic+';return {rdSkills,rdLessons,readiness}')(store);
 store.getItem=k=>store.get(k);store.removeItem=k=>store.delete(k);
 let seen=0;
 for(const c of ['g3','h2']){
  assert.equal(rdSkills[c].length,5);assert.equal(rdLessons[c].length,6);
  if(c==='g3')assert(!/recurs|countdown/i.test(JSON.stringify([rdSkills[c],rdLessons[c]])));
  for(const [name,a,b,model,bridge] of rdSkills[c]){
   assert(name&&model&&a[0]!==b[0]&&bridge[3]);
   for(const [prompt,choices,answer] of [a,b,bridge])assert(prompt&&new Set(choices).size===3&&choices[answer])
  }
  const slot='world-learning-check-v1-'+c;
  for(const bad of ['invalid','{}','{"counts":[2,2,2,2,8]}']){
   readiness.clear(c);store.set(slot,bad);assert.equal(readiness.recommend(c,0).mode,2)
  }
  for(let n=0;n<243;n++){
   const counts=Array.from({length:5},(_,j)=>Math.floor(n/3**j)%3);
   readiness.clear(c);store.set(slot,JSON.stringify({counts}));
   rdLessons[c].forEach(([needs,steps,q],i)=>{
    assert(needs.length&&needs.every(j=>j>=0&&j<5)&&steps.length===3&&q[1][q[2]]&&q[3]);
    const suggested=readiness.recommend(c,i).mode;
    const lowest=Math.min(...needs.map(j=>counts[j]));
    const expected=lowest===0?1:lowest===2&&counts.reduce((a,b)=>a+b)>=9?3:2;
    assert.equal(suggested,expected);seen++
   })
  }
 }
 console.log('Learning readiness rules OK',seen,'G3 and H2 combinations, content parity and invalid local data')
}
checkReadinessRules();

async function visualiserJourney(p,t,c){
 const start=await p.evaluate(()=>JSON.stringify([signalBook,ssMemory]));
 const demo=await t.locator('#pvDemo').evaluate(a=>a.href);
 assert(demo.endsWith('#visualise/'+c+'/1/show'));
 await p.goto(demo);await p.waitForSelector('.pvNext');
 const visited=await p.evaluate(c=>{
  const sel=q=>document.querySelector(q),click=q=>sel(q).click(),choose=(q,value)=>{
   const field=sel(q);field.value=value;field.dispatchEvent(new Event('change'))
  };
  let count=0,stack=0,activeIndex=false;
  for(let i=0;i<6;i++){
   choose('.pvUnit',i);
   for(let j=0;j<3;j++){
    choose('.pvInput',j);
    const events=pyScenes[c][i][1][j][2];
    for(const [k,e] of events.entries()){
     if(sel('.cfPick,.cfHistory,.cfCoach'))throw Error('Private controls on demonstration');
     const frames=document.querySelectorAll('.pvFrame').length;
     stack=Math.max(stack,frames);activeIndex||=!!sel('.pvHere');
     if(e[3].length!==frames||sel('.pvStep').textContent!==k+' / '+(events.length-1))throw Error('Wrong trace state');
     if(k&&!sel('.pvCode [aria-current=step]'))throw Error('Missing active line');
     if(k===events.length-1){
      if(!sel('.pvNext').disabled||sel('.pvOut').textContent.trim()!=='Output   '+e[4][0])throw Error('Wrong output')
     }else click('.pvNext');
     count++
    }
    for(let k=1;k<events.length;k++)click('.pvBack');
    if(!sel('.pvBack').disabled||sel('.pvOut').textContent.includes('0'))throw Error('Failed rewind')
   }
  }
  return [count,stack,activeIndex]
 },c);
 assert(visited[0]>70);if(c==='h2')assert(visited[1]>=5);else assert(visited[1]===1&&visited[2]);
 await p.goto(home+'#visualise/'+c+(c==='g3'?'/4':'/1'));await p.waitForSelector('.pvPlay');
 await p.click('.pvPlay');await p.waitForSelector('.pvGuess');
 assert.equal(await p.textContent('.pvPlay'),'Play');
 const predict=async(level,correct)=>{
  const answer=await p.evaluate(c=>{
   const v=pyScenes[c][c==='g3'?3:0][1][0][2][+document.querySelector('.pvStep').textContent.split(' ')[0]+1][5][1];
   return typeof v==='boolean'?(v?'True':'False'):String(v)
  },c);
  await p.locator('.cfPick').nth(level-1).click();
  const opts=await p.locator('.pvGuess').allTextContents();
  await p.locator('.pvGuess').nth(opts.findIndex(s=>(s===answer)===correct)).click()
 };
 await predict(2,false);assert.match(await p.textContent('.cfCoach'),/Confident and incorrect/);
 await p.click('.cfCoach summary');await p.fill('.cfCoach textarea','Private trace thought');
 assert(await p.evaluate(()=>!JSON.stringify(localStorage).includes('Private trace thought')));
 await p.click('.pvBack');assert.equal(await p.locator('.pvGuess').count(),0);
 await p.click('.pvNext');
 for(const [level,ok] of [[1,true],[2,true],[1,false]]){
  for(let j=0;j<10&&!await p.locator('.pvGuess').count();j++)await p.click('.pvNext');
  await predict(level,ok)
 }
 assert(await p.evaluate(()=>document.querySelector('#modal').scrollWidth<=document.querySelector('#modal').clientWidth+2));
 await p.click('.pvReset');await p.click('.cfHistory');await p.reload();await p.waitForSelector('.cfValue');
 assert.deepEqual(await p.locator('.cfValue').allTextContents(),['1','1','1','1']);
 p.once('dialog',d=>d.accept());await p.click('.cfClear');
 assert.deepEqual(await p.locator('.cfValue').allTextContents(),['0','0','0','0']);
 assert.equal(await p.evaluate(()=>JSON.stringify([signalBook,ssMemory])),start);
 console.log('Python visualiser and metacognition OK',local?'staged':'production',c,visited[0],'offline states, rewind, calls, predictions, four outcomes, note privacy, reset and mastery isolation')
}

async function readinessJourney(p,t,c){
 const fit=async()=>assert(await p.locator('#modal').evaluate(m=>m.scrollWidth<=m.clientWidth+2),'Diagnostic overflow');
 const snapshot=()=>p.evaluate(c=>JSON.stringify([ssProgress(c),signalBook,!!syncSession]),c);
 const before=await snapshot();
 await t.goto(new URL('teacher.html#differentiate/'+c,home).href);
 await t.waitForSelector('#rdDefault');
 assert.equal(await t.inputValue('#lpCourse'),c);
 for(let i=0;i<6;i++){
  await t.selectOption('#lpUnit',''+i);
  assert.equal(await t.getAttribute('#rdCheck','href'),'./#diagnostic/'+c+'/'+(i+1));
  if(c==='g3')assert(!/recurs/i.test(await t.textContent('#rdPlan')));
  for(let m=1;m<=3;m++){
   await t.selectOption('#rdDefault',''+m);
   assert.equal(await t.getAttribute('#rdLesson','href'),'./#lesson/'+c+'/'+(i+1)+'/'+m);
   assert((await t.textContent('#rdPreview')).length>20)
  }
 }
 assert(await t.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await t.selectOption('#lpUnit','0');await t.selectOption('#rdDefault','1');
 await p.goto(await t.locator('#rdCheck').evaluate(a=>a.href));await p.waitForSelector('.rdBegin');await fit();
 const attempt=async gap=>{
  await p.click('.rdBegin');assert(await p.isDisabled('.rdNext'));
  const key=await p.evaluate(c=>[1,2].flatMap(k=>rdSkills[c].map(s=>s[k][2])),c);
  for(let j=0;j<10;j++){
   const choice=gap&&j%5===0?3:key[j];
   if(c==='g3')assert(!/recurs/i.test(await p.textContent('.ssSheet')));
   await p.locator('.rdPick').nth(choice).click();await p.click('.rdNext');
   if(j===0){
    await p.click('.rdBack');assert.equal(await p.locator('.rdPick').nth(choice).getAttribute('aria-pressed'),'true');
    await p.click('.rdNext')
   }
  }
  await p.waitForSelector('.rdSuggest');await fit()
 };
 await attempt(true);
 assert.deepEqual(await p.locator('.rdCount').allTextContents(),['0/2','2/2','2/2','2/2','2/2']);
 assert.match(await p.textContent('.rdSuggest'),/Supported/);
 await p.selectOption('.rdUnit','1');assert.equal(await p.inputValue('.rdUnit'),'1');
 await p.selectOption('.rdUnit','0');await p.reload();await p.waitForSelector('.rdFirst');
 await p.click('.rdGo');await p.waitForSelector('.rdPractice[data-mode="1"]');
 await p.click('.rdReveal');await p.click('.rdReveal');assert.equal(await p.locator('.rdTrace li').count(),3);
 await p.locator('.ssTiles button').first().click();
 await p.locator('.rdMode').nth(2).click();await p.waitForSelector('.rdPractice[data-mode="3"]');
 assert.equal(await p.locator('.ssTiles button[aria-pressed=true]').count(),1);
 await p.locator('.rdTry').nth(await p.evaluate(c=>rdLessons[c][0][2][2],c)).click();
 assert.match(await p.textContent('.rdFeedback'),/Correct/);await fit();
 await p.locator('.rdMode').nth(1).click();assert.equal(await p.locator('.rdTry').count(),0);
 await p.goto(home+'#diagnostic/'+c);await p.click('.rdFirst');
 const right=await p.evaluate(c=>rdSkills[c][0][4][2],c);
 await p.locator('.rdTry').nth((right+1)%3).click();assert.match(await p.textContent('.rdFeedback'),/Try again/);
 await p.locator('.rdTry').nth(right).click();await p.click('.rdReturn');
 assert.match(await p.textContent('.rdSuggest'),/Standard/);
 assert.equal(await p.locator('.rdCount').first().textContent(),'0/2');
 assert(await p.evaluate(c=>{
  const x=JSON.parse(localStorage.getItem('world-learning-check-v1-'+c));
  return x.bridges===1&&Object.keys(x).sort().join(',')==='bridges,counts'
 },c));
 await p.click('.rdRetake');await attempt(false);assert.match(await p.textContent('.rdSuggest'),/Extension/);
 await p.goto(await t.locator('#rdLesson').evaluate(a=>a.href));await p.waitForSelector('.rdPractice[data-mode="1"]');
 await p.goto(home+'#student/'+c);await p.click('.rdOpen');
 p.once('dialog',d=>d.accept());await p.click('.rdClear');await p.waitForSelector('.rdBegin');
 assert(await p.evaluate(c=>!localStorage.getItem('world-learning-check-v1-'+c),c));
 assert.equal(await snapshot(),before);
 console.log('Student learning diagnostic OK',local?'staged':'production',c,'offline questions, bridge, retake, lesson links, 3 modes, answer preserved, private reset and no mastery changes')
}

function checkMisconceptions(){
 const a=fs.readFileSync('atlas.html','utf8'),t=fs.readFileSync('teacher.html','utf8');
 const shared=s=>s.slice(s.indexOf('const mcBank='),s.indexOf('\n}',s.indexOf('function mcFeedback('))+2);
 assert.equal(shared(a),shared(t));
 const units=a.slice(a.indexOf('const ssUnits='),a.indexOf('const ssSlot='));
 const {mcItem,mcBank,mcEvidence,ssUnits}=Function(units+shared(a)+';return {mcItem,mcBank,mcEvidence,ssUnits}')();
 let cases=0;
 for(const c of ['g3','h2'])for(let i=0;i<6;i++){
  const rules=mcBank[c][i][0],right=ssUnits[c][i][5];
  assert.equal(rules[right],null);
  assert.equal(rules.filter(Boolean).length,2);
  if(c==='g3')assert(!/recurs|countdown/i.test(JSON.stringify(mcBank[c][i])));
  const qs=[0,1,2].map(j=>mcItem(c,i,j));
  assert.equal(new Set(qs.map(q=>q.prompt)).size,3);
  for(const q of qs)assert(q.why&&q.order[q.answer]===right&&new Set(q.choices).size===3);
  for(let n=0;n<64;n++){
   const votes=qs.map((q,j)=>(n>>(2*j))&3);
   const ids=votes.map((v,j)=>v?((v-1+j)%3):-1).filter(x=>x!==-1);
   const mistakes=ids.filter(x=>x!==right);
   const repeated=mistakes.find((v,k)=>mistakes.indexOf(v)!==k);
   const e=mcEvidence(c,i,votes);
   assert.equal(e.trail.length,ids.length);
   assert.equal(e.misses,mistakes.length);
   assert.equal(e.status,!ids.length?'No response':!mistakes.length?'Correct so far':ids.at(-1)===right?'Correct on latest check':repeated!==undefined?'Repeated pattern':mistakes.length>1?'Mixed errors':'Possible pattern');
   if(repeated!==undefined)assert.equal(e.id,repeated);
   cases++
  }
 }
 console.log('Misconception rules OK',cases,'G3 and H2 combinations including blanks, mixed choices, repeat and correction')
}
checkMisconceptions();
async function rehearsalScenarios(t,browser,url,fit){
 const before=await t.evaluate(()=>JSON.stringify(localStorage));
 const p=await browser.newPage({viewport:{width:390,height:810},reducedMotion:'reduce'});
 p.on('pageerror',e=>errors.push(e.message));
 try{
  await p.goto(url+'#check');
  await p.waitForSelector('.mcPath');
  const stored=await p.evaluate(()=>JSON.stringify(localStorage));
  for(const c of ['g3','h2']){
   await p.goto(url+'#check/'+c+'/'+(c==='g3'?4:2));
   await p.waitForSelector('.mcPick');
   for(const k of c==='g3'?[1,0,2]:[0,2,1])await p.locator('.mcPick').nth(k).click();
   await p.waitForSelector('.mcResult');assert.match(await p.textContent('.mcResult'),/repeated/);
   assert.match(await p.textContent('.ssSheet'),c==='g3'?/Including the stop value/:/Counting transitions/);
   assert(await p.evaluate(()=>document.querySelector('#modal').scrollWidth<=document.querySelector('#modal').clientWidth+2));
   assert(await p.evaluate(s=>JSON.stringify(localStorage)===s,stored))
  }
 }finally{await p.close()}
 await t.goto(t.url().split('#')[0]+'#rehearse');await t.reload();
 await t.waitForSelector('#rhCase');assert.equal(await t.locator('#rhCase option').count(),7);
 assert.equal(await t.inputValue('#rhCase'),'1');
 for(const c of ['g3','h2']){
  await t.selectOption('#lpCourse',c);
  await t.selectOption('#lpUnit',c==='g3'?'3':'1');
  await t.selectOption('#rhCase',c==='g3'?'1':'4');
  await t.fill('#lpSize','23');await t.click('#lpCreate');await fit(t);
  await t.click('#lpNext');await t.waitForSelector('.rhPick');
  assert(await t.isDisabled('#lpNext'));
  assert.match(await t.textContent('#mcEvidence'),/Possible pattern/);
  await t.locator('.rhPick').first().click();
  await t.waitForSelector('#lpNext:enabled');
  assert.match(await t.textContent('#lpSlide'),/Question 2/);
  assert(!/Seats |Private rehearsal|Repeated pattern|Decision/.test(await t.textContent('#lpSlide')));
  await t.click('#mcAsk');assert.match(await t.textContent('#lpSlide'),/Question 3/);
  await t.click('#lpNext');await t.click('#lpNext');
  await t.locator('.rhPick').nth(1).click();await t.click('#lpNext');await t.locator('.rhPick').last().click();
  await t.click('#lpNext');await t.waitForSelector('#rhReplay');await fit(t);
  assert.match(await t.textContent('#rhCoach'),/Your debrief.*Fictional outcomes.*Reflect/);
  await t.click('#rhReplay');await t.waitForSelector('#lpSlide canvas');
  assert(!await t.isVisible('#mcPanel'));assert.equal(await t.inputValue('#lpSize'),'23');
  await t.click('#lpClose');await t.click('#deskLaunch')
 }
 await t.click('#lpClose');await t.click('#exit');
 assert(await t.evaluate(s=>JSON.stringify(localStorage)===s,before));
 console.log('Teacher Rehearsal Mode OK',t.viewportSize().width,'both courses, decisions, follow-ups, debrief, replay, private student checks and isolation')
}

async function launchRehearsal(t,fit){
 const data=await t.evaluate(()=>JSON.stringify(localStorage));
 await t.goto(t.url().split('#')[0]+'#launch');
 await t.click('#demo');await t.waitForSelector('#lpSetup');await fit(t);
 assert(await t.evaluate(()=>{
  const r=launchpad.report([{seat:1,updated:100000,score:'11000'},{seat:1,updated:100000,score:'12000'},{seat:2,updated:0,score:'13111'}],4,0,100000);
  return r.dupes===1&&r.absent===2&&r.ready===0&&r.stale===1&&r.done===1&&r.votes===1&&r.miss[0]===2&&r.help[0]===2
 }));
 for(const c of ['g3','h2']){
  await t.selectOption('#lpCourse',c);
  assert.equal(await t.locator('#lpUnit option').count(),6);
  if(c==='g3')assert(!/recurs/i.test(await t.textContent('#lpUnit')));
  await t.selectOption('#lpUnit',c==='g3'?'3':'2');
  await t.fill('#lpSize','0');await t.click('#lpCreate');assert.match(await t.textContent('#lpNotice'),/whole number/);
  await t.fill('#lpSize','17');await t.click('#lpCreate');await t.waitForSelector('#lpSlide canvas');await fit(t);
  const [board]=await Promise.all([t.waitForEvent('popup'),t.click('#lpProject')]);
  await board.waitForSelector('canvas');assert(await board.evaluate(()=>!opener));await fit(board);
  await t.click('#lpNext');await t.click('#lpPause');await t.click('#lpMore');await fit(t);
  assert.equal(await t.textContent('#lpSlide time'),await board.textContent('time'));
  assert(!/✓|Seat \d+|Help requested|Check seats/i.test(await board.textContent('body')));
  assert.equal(await board.locator('.option strong').count(),0);
  await t.click('#lpShow');assert.equal(await board.locator('.option strong').count(),3);
  await t.click('#lpNext');await t.click('#lpStep');await board.waitForSelector('.trace');await fit(t);
  assert.match(await board.textContent('body'),/✓/);
  await t.click('#lpNext');await t.click('#lpNext');await t.click('#lpNext');await fit(t);
  await t.click('#lpClose');await t.waitForSelector('#deskLaunch');
  if(c==='g3')await t.click('#deskLaunch')
 }
 await t.click('#exit');await t.goto(t.url().split('#')[0]);await t.waitForSelector('#entry');
 assert(await t.evaluate(d=>JSON.stringify(localStorage)===d,data));
 console.log('Launchpad and projector OK',t.viewportSize().width,'G3 and H2, duplicate and stale seats, timer, aggregate reveal, sample isolation')
}
async function liveClassTest(browser,t,url,fit){
 const p=await browser.newPage({viewport:{width:390,height:800},reducedMotion:'reduce'});
 p.setDefaultTimeout(24000);p.on('pageerror',e=>errors.push(e.name));
 const stage=async()=>{await t.click('#lpNext');await t.waitForSelector('#lpNext:enabled')};
 try{
  for(const c of ['g3','h2']){
   await t.click('#deskLaunch');await t.selectOption('#lpCourse',c);await t.fill('#lpSize','23');
   await t.click('#rdPlan summary');await t.selectOption('#rdDefault','1');
   await t.click('#lpCreate');await t.waitForSelector('#lpSlide canvas');
   const id=await t.evaluate(()=>new URL(document.getElementById('lpUrl').href).hash.slice(6));
   assert(await t.evaluate(id=>id!==session.room&&id.length===16,id));
   await p.goto(url+'#live'+(c==='g3'?'':'/'+id));
   if(c==='g3'){await p.fill('.lsCode',id);await p.click('.lsFind')}
   await p.waitForSelector('.lsSeat');
   assert(await p.evaluate(async()=>{
    const unit=ssUnits[location.hash.slice(6)[0]==='3'?'g3':'h2'][0];
    return document.querySelector('.ssSheet').textContent.includes(unit[0])&&!syncSession
   }));
   assert.deepEqual(await p.evaluate(()=>ssUnits),await t.evaluate(()=>ssUnits));
   await p.evaluate(c=>{localStorage.setItem('world-catch-up-v1',JSON.stringify({[c+'0']:{step:3,turn:0,date:'2027-01-01'}}));window.dispatchEvent(new StorageEvent('storage',{key:'world-catch-up-v1'}))},c);
   await p.fill('.lsSeat','0');await p.click('.lsJoin');assert.match(await p.textContent('.lsError'),/9999/);
   await p.fill('.lsSeat','14');await p.click('.lsJoin');
   await p.waitForFunction(()=>document.querySelector('.lsState')||document.querySelector('.lsError')?.textContent.startsWith('Unable'));
   assert(await p.isVisible('.lsState'),'Live seat failed to join');
   await t.waitForFunction(()=>document.getElementById('lpCount').textContent==='1 / 23 ready');
   assert(await t.isHidden('#lpCatch'));
   p.once('dialog',d=>d.accept());await p.click('.lsCatch');await t.waitForSelector('#lpCaught');
   assert.match(await t.textContent('#lpCaught'),/Seat 14/);assert(!/Seat 14|Catch-up/.test(await t.textContent('#lpSlide')));
   t.once('dialog',d=>d.accept());await t.click('#lpConfirmCatch');
   await t.waitForFunction(c=>session.dayLog[c+'-0-14']?.[1]===1,c);
   assert(await t.evaluate(()=>!localStorage.getItem(todayDesk.slot(session)).includes('-0-14')));
   console.log('Catch-up sharing OK',local?'staged':'production',c,'explicit live flag, teacher confirmation, projector privacy');
   await p.click('.lsHelp');await t.waitForFunction(()=>document.getElementById('lpAdvice').textContent.includes('Help requested'));
   await stage();await p.waitForSelector('.lsVote');
   assert(!await p.isChecked('.cfShare'));await p.locator('.cfPick').last().click();await p.check('.cfShare');
   await p.locator('.lsVote').nth(2).click();
   await t.waitForFunction(()=>document.getElementById('lpAdvice').textContent.includes('C 1'));
   await t.click('#lpShow');assert.equal(await t.locator('#lpSlide .option strong').count(),0);
   assert(!/Seat 14|✓|Help requested/.test(await t.textContent('#lpSlide')));
   assert.match(await t.textContent('#mcEvidence'),/Possible pattern/);
   assert.match(await t.textContent('#cfRows'),/Confident and incorrect.*Seat 14/);
   assert(!/Confident|Unsure/.test(await t.textContent('#lpSlide')));
   await t.click('#mcAsk');
   await p.waitForFunction(()=>document.querySelector('.mcQuestion')?.textContent.includes('Question 2'));
   assert(!await p.isChecked('.cfShare'));await p.locator('.cfPick').last().click();await p.check('.cfShare');
   await p.locator('.lsVote').nth(1).click();
   await t.waitForFunction(()=>document.getElementById('mcEvidence').textContent.includes('Repeated pattern'));
   await t.locator('.mcGroup summary').first().click();
   assert.match(await t.textContent('#mcEvidence'),/Seat 14.*Q1.*Q2/);
   await t.selectOption('.mcReview','Different explanation');await t.click('#lpRefresh');
   assert.equal(await t.inputValue('.mcReview'),'Different explanation');
   assert(!/Seat 14|Repeated pattern|Misconception|Different explanation/.test(await t.textContent('#lpSlide')));
   await t.click('#mcAsk');
   await p.waitForFunction(()=>document.querySelector('.mcQuestion')?.textContent.includes('Question 3'));
   assert(!await p.isChecked('.cfShare'));await p.locator('.cfPick').first().click();
   await p.locator('.lsVote').nth(c==='g3'?1:2).click();
   await t.waitForFunction(()=>document.getElementById('mcEvidence').textContent.includes('Correct on latest check'));
   assert(!await t.isVisible('#mcAsk'));
   assert.match(await t.textContent('#cfSummary'),/0 shared ratings/);
   assert.match(await t.textContent('#cfRows'),/At least twice this lesson · Seat 14/);
   assert(!/Unsure/.test(await t.textContent('#cfRows')));
   assert(!/Confident|Unsure|Seat 14/.test(await t.textContent('#lpSlide')));
   console.log('Live misconception checks OK',local?'staged':'production',c,'possible, repeated, teacher review, corrected, projector privacy')
   await stage();await p.waitForSelector('.ssOK');await p.waitForSelector('.mcPersonal');
   assert.match(await p.textContent('.cfCoach'),/Unsure and correct/);
   console.log('Live confidence OK',local?'staged':'production',c,'opt-in per vote, repeated pattern, private reveal and projector isolation')
   if(c==='g3'){
    await t.context().setOffline(true);await t.click('#lpToLocal');await stage();
    await t.waitForSelector('#lcPrivate');assert(!await t.isVisible('#lpPrivate'));
    await t.context().setOffline(false);await t.click('#lpRestore');await t.waitForSelector('#lpPrivate')
   }else await stage();
   await p.click('.lsStart');
   await p.waitForSelector('.rdPractice[data-mode="1"]');
   await t.click('#rdRoom summary');await t.selectOption('#rdAudience',{label:'Seat 14'});
   await t.selectOption('#rdSendMode','3');await t.click('#rdSend');
   await p.waitForSelector('.rdPractice[data-mode="3"]');
   assert.match(await t.textContent('#rdStatus'),/Seat 14/);
   assert(!/Supported|Extension|Seat 14|learning check/i.test(await t.textContent('#lpSlide')));
   await p.locator('.rdMode').nth(1).click();await p.waitForSelector('.rdPractice[data-mode="2"]');
   await t.selectOption('#rdSendMode','-1');await t.click('#rdSend');
   await p.waitForSelector('.rdPractice[data-mode="1"]');
   await t.selectOption('#rdAudience','all');await t.selectOption('#rdSendMode','2');await t.click('#rdSend');
   await p.waitForSelector('.rdPractice[data-mode="2"]');
   assert(await p.evaluate(()=>!localStorage.getItem('world-learning-check-v1-g3')&&!localStorage.getItem('world-learning-check-v1-h2')));
   console.log('Differentiated classroom OK',local?'staged':'production',c,'class default, private seat change, student switch, reset, projector privacy')
   for(const step of [1,2,3]){
    const a=await p.evaluate(([c,step])=>ssQuestion(c,0,step).answer,[c,step]);
    for(const i of a)await p.click('.ssTiles button[data-tile="'+i+'"]');
    await p.click('.ssCheck');await p.click('.ssNext')
   }
   await p.fill('.ssAnswer','Private live explanation');assert(await p.isDisabled('.ssCompare'));
   await t.waitForFunction(()=>document.getElementById('lpStats').textContent.includes('1 finished'));
   await stage();await stage();await p.waitForSelector('.ssCompare:enabled');
   assert.equal(await p.inputValue('.ssAnswer'),'Private live explanation');
   assert(await t.evaluate(async()=>{const original=await teacherRoom(session);return !original.rows&&!original.tasks&&!original.evidence}));
   if(c==='g3'){
    await p.context().setOffline(true);
    p.once('dialog',d=>d.accept());await p.click('.lsLocal');await p.waitForSelector('.lsBar',{state:'detached'});
    assert.equal(await p.inputValue('.ssAnswer'),'Private live explanation');
    await p.waitForFunction(()=>sessionStorage.getItem('world-live-guest-v1-pending')==='yes');
    await p.context().setOffline(false);await p.waitForFunction(()=>!sessionStorage.getItem('world-live-guest-v1'));
    console.log('Mid-lesson continuity OK',local?'staged':'production','teacher slide restored, private writing preserved, temporary seat removed')
   }
   t.once('dialog',d=>d.accept());await t.click('#lpClose');await t.waitForSelector('#deskLaunch');
   if(c==='h2')await p.waitForSelector('.lsEnded');
   await p.waitForFunction(()=>!sessionStorage.getItem('world-live-guest-v1'));
   assert(await t.evaluate(()=>!rows.length&&!localStorage.getItem(session.stSlot+'-launch')));
  }
  console.log('Live classrooms OK',local?'staged':'production','G3 and H2, temporary seats, votes, help, practice, private exit writing, roster isolation and cleanup')
 }finally{
  await t.context().setOffline(false);await p.context().setOffline(false);
  await p.evaluate(async()=>{if(liveStudent.active())liveStudent.leave()}).catch(()=>{});
  await p.waitForFunction(()=>!sessionStorage.getItem('world-live-guest-v1'),null,{timeout:12000}).catch(()=>console.log('Live seat cleanup unconfirmed'));
  await p.close();await t.evaluate(()=>launchpad.cleanup(session)).catch(()=>console.log('Live room cleanup unconfirmed'))
 }
}

function catchUpRules(){
 const a=fs.readFileSync('atlas.html','utf8'),t=fs.readFileSync('teacher.html','utf8');
 const code=a.slice(a.indexOf('const catchUp=(()=>'),a.indexOf('const codingBank='));
 const store=new Map();
 const api=Function('window','localStorage','const resting=false;'+code.replace('return {menu,open,clear,challenge,state}','return {menu,open,clear,challenge,state,examples,support,write}')+';return catchUp')({addEventListener(){}},{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)});
 assert.deepEqual(api.examples,Function(t.slice(t.indexOf('const lessonExamples='),t.indexOf('const launchpad='))+';return lessonExamples')());
 for(const c of ['g3','h2'])for(let i=0;i<6;i++){
  const [tip,q,opts,right,why]=api.support[c][i];assert(tip&&q&&opts[right]&&why);
  if(c==='g3')assert(!/recurs|countdown/i.test(JSON.stringify([api.examples[c],api.support[c]])));
  const seen=new Set();
  for(let j=0;j<6;j++){
   const [task,result,explain]=api.challenge(c,i,j),n=j+3,a=2+j%3,b=2+j%2;
   const f=v=>v<=a?v:f(v-2);
   const values=[0,n,-3,6,3,a,5,j];
   const expected=c==='g3'?[(n+2)*3,n+n-1,11-n,1+(n-1)*2,values.reduce((s,v)=>s+(v>a),0),4+n+n]:
    [f(a+2*n-b%2),n+1,a+b*n,n,3*n+b,Array.from({length:n},(_,k)=>k+1).reduce((s,v)=>s+v)];
   assert.equal(result,expected[i]);assert(task&&explain&&!seen.has(task));seen.add(task)
  }
 }
 api.write('g3',1,{step:3,turn:0,date:'2027-01-01'});assert.equal(api.state('h2',1).step,0);assert.equal(api.state('g3',1).step,3);
 api.clear();assert.equal(api.state('g3',1).step,0);
 console.log('Catch-up rules OK 72 checks, worked examples, private storage and pathway isolation')
}
catchUpRules();

// Run the same editor sequence against CPython on staging and the deployed Pyodide worker live.
async function codingJourney(browser,url,width){
 const p=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce'});
 const issues=[];p.on('pageerror',e=>issues.push(e.message));p.setDefaultTimeout(16000);
 const defs=[
  ['g3','7','9','    return n * 2 + 4','    return n * 3 + 2',3,'    return (n + 2) * 3','    return (n + 1) * 2'],
  ['h2','8','0','    if n == 0: return 3\n    return 2 * solve(n - 1)','    if n == 0: return 2\n    return 3 * solve(n - 1)',3,
    '    if n == 0: return 1\n    return n * solve(n - 1)','    if n == 0: return 1\n    return (2 * n - 1) * solve(n - 1)']
 ];
 const code=body=>'def solve(n):\n'+body;
 const fit=async()=>assert(await p.locator('#modal').evaluate(m=>m.scrollWidth<=m.clientWidth+2),'Coding overflow '+p.url());
 try{
  if(local){
   // Generate only the fixed test cases below. There is no browser-to-host code execution.
   const script=`
from pathlib import Path
import sys,json
src=Path("atlas.html").read_text()
bank=json.loads(src.split("const codingBank=")[1].split("; // End coding activities")[0])
runner=Path("orchid-worker.js").read_text().split("const orchidRunner=String.raw"+chr(96))[1].split(chr(96)+";")[0]
out={}
for c,_,_,mod,make,_,fix,transfer in json.load(sys.stdin):
    u=bank[c][0]
    for key,body in (("model",None),("modify",mod),("make",make),("bug",None),("bug",fix),("transfer",transfer),("make","    return n +")):
        code="def solve(n):"+chr(10)+body if body else u[key]["source"]
        args=dict(name="solve",tests=u[key]["tests"],workshop=c,method=u["method"])
        env=dict(_level=5,_practice=json.dumps(args),_student=code)
        exec(runner,env)
        out[c+code]=json.loads(env["_result"])
print(json.dumps(out))
`;
   const samples=JSON.parse(require('node:child_process').execFileSync('python',['-c',script],{input:JSON.stringify(defs),encoding:'utf8'}));
   await p.addInitScript(results=>{
    const real=window.Worker;
    window.Worker=class extends real{
     postMessage(m,...other){
      if(!m?.args?.workshop)return super.postMessage(m,...other);
      const data=results[m.args.workshop+m.code];
      queueMicrotask(()=>this.onmessage({data:{kind:'done',...data}}))
     }
    }
   },samples)
  }
  async function predict(value){
   await p.fill('.labGuess',value);await p.click('.labPredict');
   await p.waitForSelector('.labStep',{timeout:75000});
   assert(await p.isDisabled('.labInvestigated'));
   await p.click('.labStep');await fit();await p.click('.labInvestigated')
  }
  async function solve(body){
   await p.fill('.labEditor',code(body));await p.click('.labRun');await p.waitForSelector('.labPass',{timeout:75000});
   assert.equal(await p.locator('.labCases .pass').count(),6);await fit();await p.click('.labPass')
  }
  for(const [c,v,w,mod,make,line,fix,transfer] of defs){
   await p.goto(url+'#workshop/'+c+'/1');await p.waitForSelector('.labGuess');await fit();
   if(c==='g3')assert(!/recurs/i.test(await p.textContent('.pyLab')));
   await predict(v);
   await p.click('.labBlock');await p.click('.labUndo');
   const count=await p.locator('.labBlock').count();
   for(let i=0;i<count;i++)await p.click('.labBlock[data-pos="'+i+'"]');
   await p.click('.labOrdered');assert((await p.inputValue('.labEditor')).includes('___'));
   await solve(mod);await p.fill('.labEditor',code('    return n +'));await p.click('.labRun');
   await p.waitForFunction(()=>document.querySelector('.labCue')?.textContent.includes('Syntax'));
   assert(await p.isHidden('.labPass'));await solve(make);await p.waitForSelector('.labToDebug');
   await p.click('.labToDebug');await predict(w);
   await p.click('.labLine[data-line="1"]');assert(await p.isHidden('.labLocated'));
   await p.click('.labLine[data-line="'+line+'"]');await p.click('.labLocated');await p.click('.labHint');await solve(fix);
   assert(await p.isDisabled('.labTransfer'));await p.fill('.labExplain','My private explanation of the first failing case');await p.click('.labTransfer');
   await solve(transfer);await p.waitForSelector('.labNext');
   assert(await p.evaluate(c=>{
    const x=pythonLab.history(c,0);
    return x.make===2&&x.bug===1&&x.transfer===2&&x.Syntax===1&&x.Diagnosis===1&&x.hints===1&&x.fixes===1&&
     !/private explanation|def solve/.test(localStorage.getItem('world-python-lab-v1'))&&!ssProgress(c).done&&!syncSession
   },c));
   await p.goto(url+'#debug/'+c+'/2');await p.waitForSelector('.labGuess');
   assert.equal(await p.evaluate(c=>pythonLab.history(c,1).runs,c),0);
   console.log('Workshop and coach OK',local?'staged CPython':'production Pyodide',c,width,'prediction, trace, reorder, modify, make, syntax, repair, hint tracking, explanation, transfer, isolation')
  }
  assert.deepEqual(issues,[])
 }catch(e){
  console.log('Coding journey',p.url(),issues.slice(0,2),await p.locator('.labStatus,.labCue').allTextContents().catch(()=>[]));throw e
 }finally{await p.close()}
}

async function todayJourney(browser,link,url,width){
 const opts={viewport:{width,height:830},reducedMotion:'reduce'};
 const t=await browser.newPage(opts),p=await browser.newPage(opts);
 for(const page of [p,t]){page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message))}
 try{
  for(const c of ['g3','h2']){
   await t.goto(link+'#today/'+c);await t.waitForSelector('#dayStart');
   assert.equal(await t.inputValue('#stPath'),c);
   assert(await t.evaluate(()=>session.demo&&todayDesk.summary([rows[0],...rows],'steps',recallToday()).entries.length===7));
   await t.selectOption('#stLesson','2');
   assert.equal(await t.getAttribute('#dayCatch','href'),'./#catch-up/'+c+'/3');
   assert.equal(await t.getAttribute('#wsStudent','href'),'./#workshop/'+c+'/3');
   assert.equal(await t.getAttribute('#dbStudent','href'),'./#debug/'+c+'/3');
   await t.click('#dayReview');await t.fill('#daySeat','0');await t.click('#dayRecord');
   assert.match(await t.textContent('#dayStatus'),/9999/);
   await t.fill('#daySeat','17');await t.selectOption('#dayWhy','1');await t.click('#dayRecord');
   assert.match(await t.textContent('#dayTally'),/1 pending/);
   await t.selectOption('#stLesson','3');assert.match(await t.textContent('#dayTally'),/No catch-up/);
   await t.selectOption('#stLesson','2');await t.click('#dayReview');await t.click('#dayList button:first-of-type');
   await t.selectOption('#dayDone','1');await t.click('#dayRecord');
   assert.match(await t.textContent('#dayTally'),/1 confirmed complete.*1 confirmed missed/);
   assert(await t.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Today overflow');
   await t.click('#dayPlan');await t.waitForSelector('#ipGenerate');await t.fill('#ipLength','35');await t.click('#ipGenerate');
   await t.click('#studioBack');assert.match(await t.textContent('#dayTitle'),/35 min/);
   await t.click('#dayStart');await t.waitForSelector('#lpSetup');
   assert.equal(await t.inputValue('#lpCourse'),c);assert.equal(await t.inputValue('#lpUnit'),'2');
   await t.click('#lpClose');await t.click('#exit');assert.equal(await t.textContent('#dayList'),'');
   await p.goto(url+'#catch-up/'+c);await p.waitForSelector('.cuLesson');
   assert.equal(await p.locator('.cuLesson').count(),6);await p.locator('.cuLesson').nth(2).click();
   if(c==='g3')assert(!/recurs/i.test(await p.textContent('.ssSheet')));
   for(let j=0;j<6&&await p.isVisible('.cuReveal');j++)await p.click('.cuReveal');
   await p.click('.cuPractice');await p.locator('.cuChoice').first().click();assert(await p.isHidden('.cuCheck'));
   await p.locator('.cuChoice').last().click();await p.click('.cuCheck');
   await p.click('.cuSubmit');assert.match(await p.textContent('.cuFeedback'),/whole number/);
   await p.fill('.cuInput','999');await p.click('.cuSubmit');assert(await p.isHidden('.cuDone'));
   await p.click('.cuAgain');await p.reload();await p.waitForSelector('.cuInput');
   assert(await p.locator('#modal').evaluate(m=>m.scrollWidth<=m.clientWidth+2),'Catch-up overflow');
   await p.fill('.cuInput',c==='g3'?'7':'15');await p.click('.cuSubmit');await p.waitForSelector('.cuDone');
   assert(await p.evaluate(c=>ssProgress(c).done===0&&catchUp.state(c,2).step===3&&!syncSession,c));
   await p.click('.cuMenu');await p.waitForSelector('.cuLesson');assert.match(await p.locator('.cuLesson').nth(2).textContent(),/Completed/);
   console.log('Today and catch-up OK',local?'staged':'production',c,width,'seat review, absence, planning, fresh question, resume, mastery isolation')
  }
 }finally{await p.close();await t.close()}
}

function testStudioRules(){
 const s=fs.readFileSync('teacher.html','utf8');
 const slice=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+a.length));
 const def=slice('const rdSkills=','const ssUnits=')+slice('const ssUnits=','\n};')+'\n};'+slice('const mcBank=','const launchpad=')+
  slice(' const blocks=[\'Retrieve\'',' function planner(c,unit)')+slice(' const waves=[\'Baseline\'',' function chart(p,series,title)');
 const sample=[];
 const api=Function('rows','const session=null,recordTotal=a=>a?.reduce((s,v)=>s+v,0)??null,sum=(a,f)=>a.reduce((s,v)=>s+f(v),0),num=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;'+def+';return {context,generate,validPlan,paired,analyse,newStudy,validStudy,fromBook}') (sample);
 let cases=0;
 for(const c of ['g3','h2'])for(let i=0;i<6;i++)for(let p=0;p<=3;p++)for(let minutes=15;minutes<=120;minutes++){
  const plan=api.generate(c,i,minutes%25+1,minutes,p,'Explain the trace');
  assert(api.validPlan(plan,c));assert(!api.validPlan(plan,c==='g3'?'h2':'g3'));
  assert.equal(plan.times.reduce((a,b)=>a+b),minutes);
  if(c==='g3')assert(!/recurs|countdown/i.test(JSON.stringify(plan)));
  cases++
 }
 for(let i=1;i<=3;i++)sample.push({seat:i,records:[{key:'steps',bits:7,retry:0}]});
 assert.equal(api.context('g3',0).profile,3);sample[1].records[0].retry=1;
 assert.equal(api.context('g3',0).profile,1);sample.push(sample[2]);assert.equal(api.context('g3',0).profile,2);
 const z=api.paired([[0,1],[5,7],[8,11],[4,null],['A',0]],0,1);
 assert.equal(z.n,3);assert.equal(z.d,2);assert.equal(z.dz,2);assert(Math.abs(z.hi-4.4842)<.001);
 assert.equal(api.paired([[0,0],[0,0]],0,1).lo,null);
 assert.equal(api.paired([[0,'A'],[null,2]],0,1).d,null);
 const study=api.newStudy('g3',[4,1]);assert(api.validStudy(study,'g3'));
 study.groups[0].rows[0][0]=-1;assert(!api.validStudy(study,'g3'));
 const book={course:'h2',sizes:[3],set:456789,records:[[[[0,0,0,0,0],[1,2,3,4,0],[2,2,2,2,2]],['absent',null,[2,2,2,2,2]],[[1,1,1,1,1],null,null]]]};
 const a=api.fromBook(book);a.groups[0].rows[0][3]=8;
 const b=api.fromBook(book,a),analysis=api.analyse(b.groups[0]);
 assert.equal(analysis.core.length,1);assert.equal(analysis.series[0].absent,1);
 assert.equal(analysis.series[3].fixed,8);assert.equal(analysis.series[6].gain.d,10);
 assert.equal(analysis.series[6].retention.d,0);
 assert.equal(api.fromBook({...book,set:234567},a).groups[0].rows[0][3],null);
 console.log('Lesson planner and research rules OK',cases,'timings, evidence, zero, missing, pairing, intervals, effects and set isolation')
}
testStudioRules();

async function studioJourney(browser,link,width){
 const p=await browser.newPage({viewport:{width,height:830},reducedMotion:'reduce'});
 const issues=[];p.on('pageerror',e=>issues.push(e.name+' '+e.message.slice(0,100)));p.setDefaultTimeout(16000);
 const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Workspace overflow '+p.url());
 const download=async id=>{
  const [d]=await Promise.all([p.waitForEvent('download'),p.click(id)]);
  return fs.readFileSync(await d.path(),'utf8')
 };
 const load=async(id,data)=>p.setInputFiles(id,{name:'study.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
 try{
  for(const c of ['g3','h2']){
   await p.goto(link+'#planner/'+c);await p.waitForSelector('#ipGenerate');await fit();
   assert.equal(await p.locator('.ipPrompt').count(),6);
   assert.equal(await p.inputValue('#studioCourse'),c);
   if(c==='g3')assert(!/recurs/i.test(await p.textContent('#studioWork')));
   await p.selectOption('#ipUnit','3');await p.fill('#ipSize','17');await p.fill('#ipLength','45');
   await p.selectOption('#ipProfile','1');await p.fill('#ipGoal','Explain a changed input');
   await p.click('#ipGenerate');assert.match(await p.textContent('#ipTotal'),/45 of 45/);
   const n=Number(await p.inputValue('#ipMin0'));await p.fill('#ipMin0',''+(n+1));assert(await p.isDisabled('#ipLaunch'));
   await p.fill('#ipMin0',''+n);await p.locator('.ipPrompt').first().fill('Private teacher cue');
   const plan=JSON.parse(await download('#ipSave'));assert.equal(plan.activity[0],'Private teacher cue');
   assert((await download('#ipText')).includes('Explain a changed input'));
   await load('#ipImport',{...plan,course:c==='g3'?'h2':'g3'});
   await p.waitForFunction(()=>document.querySelector('#studioInfo').textContent.includes('Cannot open'));
   p.once('dialog',d=>d.accept());await load('#ipImport',plan);
   await p.waitForFunction(()=>!document.querySelector('#studioInfo').textContent);
   await p.click('#ipLaunch');await p.waitForSelector('#lpSetup');await fit();
   assert.equal(await p.inputValue('#lpCourse'),c);assert.equal(await p.inputValue('#lpUnit'),'3');assert.equal(await p.inputValue('#lpSize'),'17');
   await p.click('#lpCreate');await p.click('#lpNext');
   assert.match(await p.textContent('#ipNote'),/Private teacher cue/);
   assert(!(await p.textContent('#lpSlide')).includes('Private teacher cue'));
   const time=await p.textContent('#lpSlide time');assert(time.includes(String(plan.times[0]+plan.times[1]).padStart(2,'0')+':'));
   await p.click('#mcAsk');assert(await p.evaluate(()=>document.querySelector('#ipNote').textContent.includes(mcItem(document.querySelector('#lpCourse').value,3,1).prompt)));
   await p.click('#lpNext');await p.click('#lpStep');
   assert((await p.textContent('#ipNote')).includes(await p.textContent('#lpSlide .trace')));
   await p.click('#lpClose');
   await p.goto(link+'#planner/'+c+'/1');await p.waitForSelector('#ipGenerate');
   await p.selectOption('#ipUnit','3');assert.equal(await p.locator('.ipPrompt').first().inputValue(),'Private teacher cue');
   await p.click('#ipLaunch');await p.fill('#lpSize','1');assert.match(await p.textContent('#ipNote'),/Work individually/);
   await p.click('#lpCreate');for(let j=0;j<3;j++)await p.click('#lpNext');
   assert.match(await p.textContent('#lpSlide'),/Work independently/);
   assert(!/7 pairs/.test(await p.textContent('#ipNote')));
   await p.click('#lpClose');
   await p.goto(link+'#research/'+c);await p.waitForSelector('#rsCreate');
   assert.equal(await p.inputValue('#studioCourse'),c);
   assert.equal(await p.inputValue('#rsSize'),'20');
   await p.fill('#rsSize','0');await p.click('#rsCreate');assert.match(await p.textContent('#studioInfo'),/1–500/);
   await p.fill('#rsSize','5');if(c==='h2'){await p.selectOption('#rsDesign','1');await p.fill('#rsOther','3')}
   await p.click('#rsCreate');await p.waitForSelector('#rsResults');await fit();
   await p.fill('#rs-0-0-0','21');assert(await p.isDisabled('#rsSave'));assert(await p.isDisabled('#rsCalculate'));
   for(const [k,value] of [0,10,9,8,7,6,5,6].entries())await p.fill('#rs-0-0-'+k,''+value);
   await p.fill('#rs-0-1-0','A');await p.fill('#rsprep0','40');await p.fill('#rsminutes0','150');
   await p.click('#rsCalculate');assert.match(await p.textContent('#rsResults'),/1 \/ 5.*\+10.00.*\+5.00.*-5.00/);
   assert.equal(await p.locator('#rsResults .trialChart').count(),2);
   await p.click('#rsIndividual summary');await p.fill('#rsWho','2');assert.match(await p.textContent('#rsIndividual'),/Absent/);
   await fit();
   const study=JSON.parse(await download('#rsSave'));assert.equal(study.groups.length,c==='h2'?2:1);
   const csv=await download('#rsCSV');assert(!/Private teacher cue|Study number|Seat |10\.00/.test(csv));
   assert.equal(csv.trim().split('\n').length,c==='h2'?15:8);
   if(c==='h2')assert.match(await p.textContent('#rsResults'),/Difference in gains/);
   p.once('dialog',d=>d.accept());await p.click('#rsClear');
   await load('#rsImport',study);await p.waitForSelector('#rsSave');
   assert.equal(await p.inputValue('#rs-0-0-3'),'8');
   assert.equal(await p.inputValue('#rs-0-1-0'),'A');
   assert.equal(await p.inputValue('#rs-0-2-0'),'');
   await p.click('#studioBack');assert(await p.isVisible('#entry'));
   assert(await p.evaluate(()=>!session&&!rows.length&&!JSON.stringify(localStorage).includes('Private teacher cue')));
   console.log('Planner and research OK',local?'staged':'production',c,width,'editable plan, file restore, Launchpad timing, private cues, retention, absence, attendance, CSV')
  }
  assert.deepEqual(issues,[])
 }finally{if(issues.length)console.log('Studio errors',issues);await p.close()}
}

async function teacherCheck(browser,url,real){
 const link=new URL('teacher.html',url);link.search=new URL(url).search;
 const open=async(width,path)=>{
  const page=await browser.newPage({viewport:{width,height:800},reducedMotion:'reduce'});
  page.setDefaultTimeout(30000);
  page.on('pageerror',e=>errors.push(e.name));await page.goto(path);return page
 };
 const t=await open(real?1280:390,link.href);
 let learner,created=false,passport=false;
 const fit=async p=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 const stop=async p=>{
  p.once('dialog',d=>d.accept());await p.locator('#manage summary').click();
  await p.click('#closeClass');await p.waitForSelector('#entry');
  assert((await p.textContent('#msg')).includes('Class closed.'))
 };
 try{
  if(local)await studentStarterTest(browser,url,real?1280:390);
  await rehearsalScenarios(t,browser,url,fit);
  await launchRehearsal(t,fit);
  await testFeedback(t,fit);
  await codingJourney(browser,url,real?1280:390);
  await todayJourney(browser,link.href,url,real?1280:390);
  await studioJourney(browser,link.href,real?1280:390);
  await testTeachingTools(t,fit);
  await testStarter(t,fit);
  await fullDemo(t);await fit(t);
  await testIntelligence(t,fit);await testKnowledge(t,fit);await testEarlyWarnings(t,fit);await testPredictions(t,fit);await testThresholds(t,fit);
  assert(await t.isVisible('#insList'));
  await t.selectOption('#insSkill','fs44');await fit(t);
  assert.match(await t.textContent('#insStats'),/7 of 8/);
  assert.equal(await t.locator('#insList .insRow').count(),3);
  assert.match(await t.textContent('#insList'),/Check-in.*1\/3.*33%.*Small sample.*Reteaching.*2\/2.*Guided practice.*1 awaiting/);
  assert.equal(await t.getAttribute('#insList .insPrompt a','href'),'./#together/fs44');
  await t.locator('#insList .insProof summary').first().click();
  assert.equal(await t.locator('#insList .insHistory>div:visible').count(),5);
  await t.locator('#insList .insSeats button').first().click();
  assert.match(await t.textContent('#seatPlan'),/Median/i);await t.click('#dismiss');
  await t.selectOption('#insDay','4');
  assert.match(await t.textContent('#insList'),/Reteaching.*1\/2.*50%/);
  await t.selectOption('#insBase','repeat');
  assert.match(await t.textContent('#insStats'),/3 of 4/);
  await t.selectOption('#insBase','');await t.selectOption('#insDay','2');
  await t.selectOption('#insMode','switch');
  assert(await t.isDisabled('#insCSV'));
  await t.selectOption('#insSkill','fr060');await fit(t);
  assert.match(await t.textContent('#insList'),/Before 0\/1.*After 1\/1.*\+100 percentage points.*1 improved/);
  await t.selectOption('#insDay','4');
  assert.match(await t.textContent('#insList'),/No matched attempts/);
  await t.selectOption('#insMode','first');await t.selectOption('#insDay','2');await t.selectOption('#insSkill','');
  assert(await t.evaluate(()=>{
   const rec=value=>({rounds:[value===null?{misses:[]}:value?{misses:[],pass:1}:{misses:[1],pass:2}]});
   const items=[[0,1],[1,0],[1,1],[0,0],[1,null],[null,1]].map(([a,b])=>({x:{...rec(b),original:rec(a)}}));
   const c=insightCounts(items,0,true);
   const groups=[5,5].map(n=>({counts:{observed:n,before:1,after:4}}));
   for(let k=0;k<66;k++){
    const x=decodeFollow('fr'+String(Math.floor(k/3)).padStart(2,'0')+k%3);
    if(!insightNames[togetherCode(x)])return false
   }
   return c.observed===4&&c.before===2&&c.after===2&&c.improved===1&&c.declined===1&&c.waiting===1&&c.unavailable===1&&
    insightDifference(c)==='No net change'&&insightFinding(groups,true).includes('share the highest')
  }));
  assert.equal(await t.locator('#supportList .supportCard').count(),3);
  assert.match(await t.textContent('#outStats'),/7 of 12 independent.*58%.*5 awaiting/);
  assert.match(await t.textContent('#altSummary'),/2 students to review.*1 on watch/);
  assert.equal(await t.locator('#altList [data-band=change].altItem').count(),2);
  assert.match(await t.textContent('#altList .altItem[open]'),/Seat 8.*Guided practice.*Try a check-in next.*day 30/);
  await t.click('#altList .altItem[open] .altAction button');
  assert.match(await t.textContent('#seatPlan .altAction'),/Try a check-in next/);
  await t.click('#dismiss');
  await t.selectOption('#altFilter','watch');
  assert.equal(await t.locator('#altList .altItem').count(),1);
  assert.match(await t.textContent('#altList'),/Seat 7.*If difficulty continues, try reteaching/);
  await t.selectOption('#altFilter','');
  assert(await t.evaluate(()=>{
   const seat=rows.find(r=>Number(r.seat)===8);
   const original=decodeFollow('fr102'),plan=[{x:original,days:2,band:'repeat'}];
   const group=document.createElement('div'),single=document.createElement('div');
   supportCard(group,seat,plan);
   supportCard(single,seat,plan,true);
   if(!group.querySelector('.altJump')||single.querySelector('.altJump')||
    !single.textContent.includes('Support recorded'))return false;
   const pair=[{r:seat,plan:[{x:original,band:'tracked'}]},{r:rows[0],plan}];
   if(sharedPractice(pair,rows).length)return false;
   rows.push({...seat,id:'duplicate'});
   try{
    renderAlternatives();
    return insightRecords().list.every(e=>e.r.seat!==seat.seat)&&!document.querySelector('#altList').textContent.includes('Seat 8')&&
     document.querySelector('#altSummary').textContent.includes('duplicate seat')&&
     !adviceFor(seat,tracked(seat)[0])
   }finally{rows.pop();renderAlternatives()}
  }));
  await t.selectOption('#outFilter','change');
  assert.equal(await t.locator('#outList .outCard').count(),2);
  const [altFile]=await Promise.all([t.waitForEvent('download'),t.click('#outCSV')]);
  const altText=fs.readFileSync(await altFile.path(),'utf8');
  assert.equal(altText.trim().split('\n').length,3);
  assert.match(altText,/"2",.*"Reteaching".*"Try another approach".*"Guided practice"/);
  assert.match(altText,/"8",.*"Guided practice".*"Try another approach".*"Check-in"/);
  assert(!/[a-f0-9]{16}:\d{8}/.test(altText));
  await t.selectOption('#outFilter','watch');
  assert.equal(await t.locator('#outList .outCard').count(),1);
  await t.selectOption('#outFilter','help');
  assert.equal(await t.locator('#outList .outCard').count(),5);
  assert.match(await t.textContent('#outList'),/Recovered after help/);
  assert.match(await t.textContent('#outStats'),/7 of 12 independent/);
  await t.selectOption('#outFilter','');
  await t.selectOption('#outMethod','Reteaching');
  assert.match(await t.textContent('#outStats'),/3 of 3 independent/);
  await t.selectOption('#outMethod','');
  assert(await t.evaluate(()=>{
   const all=reviewKeys.flatMap((row,i)=>row.map((_,j)=>'fs'+i+j));
   for(const key of followKeys)for(let j=0;j<3;j++)all.push(followCode({kind:'retry',key,j}));
   return all.every(code=>{
    const item=decodeFollow(code),slot=togetherCode(item),token='dddddddddddddddd:'+supportStamp(item,2,false,21000);
    const work={[slot]:token},hist={[slot]:{p1_21001:token,p2_21007:token,p3_21030:token,h3_21030:token,p3_21031:token}};
    const at=day=>recallPlan(work,hist,()=>false,day)[0];
    const plan=nextSupport(at(21030));
    const other=[0,1,2].map(j=>followCode({kind:'quiz',key:decodeFollow(slot).key,j})).find(c=>c!==slot);
    const second='dddddddd11111111:'+supportStamp(item,0,false,21030,true);
    const pair=(a,b,marker=second)=>recallPlan({...work,[other]:marker},{[slot]:a,[other]:b},()=>false,21061);
    const passed={p1_21031:second,p2_21037:second,p3_21060:second};
    const helped={...passed,h3_21060:second,p3_21061:second};
    const original=hist[slot],success={...original};delete success.h3_21030;
    const [record]=pair(original,passed);
    const signal={p1_21031:second,h2_21037:second};
    const pending=pair(original,signal)[0];
    if(recoveryPlan(record)||recoveryPlan(pair(original,{})[0])||recoveryPlan(pair(success,signal)[0])||
      recoveryPlan(pending)?.band!=='check'||recoveryPlan(pair(original,helped)[0])?.band!=='cleared')return false;
    const both=pair({...original,started:token,pass:token},{...signal,started:second,pass:second})[0];
    const missedBoth=pair({...original,started:token,help:token,pass:token},{...signal,started:second,help:second})[0];
    if(recoveryPlan(both)?.band!=='transfer'||recoveryPlan(missedBoth)?.gaps.map(p=>p.score).join()!=='0,1'||
      recoveryPlan(pair({...original,started:'old',help:'old'},{...signal,started:second,help:second})[0])?.band!=='check')return false;
    if(!record.original||record.original.count!==2||record.count!==3||compareStep(record,2)!=='improved'||
      compareStep(pair(original,helped)[0],2)!=='help'||compareStep(pair(success,passed)[0],2)!=='steady'||
      compareStep(pair(success,helped)[0],2)!=='declined'||compareStep(pair(original,{})[0],2)!=='waiting'||
      compareStep(pair({h1_21001:token},passed)[0],2)!=='missing'||nextSupport(record)||
      pair(original,passed,'aaaaaaaa'+second.slice(8))[0]?.original||
      followList({...work,[other]:second},hist).length!==0)return false;
    const missed=events=>nextSupport(recallPlan(work,{[slot]:events},()=>false,21032)[0]);
    return plan?.band==='change'&&plan.method==='Check-in'&&plan.transfer.length>8&&plan.answer&&
     !nextSupport(at(21029))&&!nextSupport(at(21031))&&
     !missed({})&&!missed({h1_21000:token,h1_21001:'obsolete'})&&
     missed({h1_21001:token,p1_21001:token})?.band==='watch'&&
     missed({h1_21001:token,h1_21002:token})?.band==='change'&&
     missed({p1_21001:token,h2_21007:token})?.band==='change'&&
     followList(work,hist).length===0&&supportSkill(at(21001))===supportSkill(item)&&
     outcome(at(21029))==='pending'&&outcome(at(21030))==='help'&&at(21030).count===2&&
     outcome(at(21031))==='help'&&at(21031).count===3
   })
  }));
  assert.match(await t.textContent('#effectStats'),/1 of 1 sustained recovery.*1 of 2 reviews/);
  await t.selectOption('#effectFilter','sustained');await fit(t);
  assert.match(await t.textContent('#effectList'),/Seat 3.*0\/2 → 2\/2.*Day 60.*Day 90/);
  await t.selectOption('#effectFilter','persistent');assert(await t.isDisabled('#effectCSV'));
  await t.selectOption('#effectFilter','');
  await t.selectOption('#compareDay','4');
  assert.match(await t.textContent('#compareStats'),/No matched 90-day results/);
  await t.selectOption('#compareDay','2');
  assert(await t.evaluate(()=>{
   const path=days=>retentionSchedule(21000,days,21200);
   const passed={p1:[21001],p2:[21007],p3:[21030,21060,21090]};
   return effectState(null)==='waiting'&&effectState(path({}))==='waiting'&&
    effectState(path({h1:[21001]}))==='persistent'&&effectState(path({p1:[21001]}))==='early'&&
    effectState(path({...passed,h3:[21090]}))==='fragile'&&
    effectState(path({...passed,h3:[21060],p3:[21030,21061,21091]}))==='fragile'&&
    effectState(path(passed))==='sustained'
  }));
  assert.equal(await t.locator('#recoveryList .pathway').count(),1);
  assert.match(await t.textContent('#recoveryList'),/Seat 5.*Majority vote.*Counting categories1\/2.*Comparing numbers2\/2/);
  assert.equal(await t.locator('#recoveryList .pathway a').first().getAttribute('href'),'./#together/base-tally');
  await t.click('#recoveryList .pathway button');
  assert.match(await t.textContent('#seatPlan .pathway'),/Review prerequisites/);await fit(t);
  await t.click('#dismiss');
  await t.selectOption('#recoveryFilter','check');
  assert(await t.isDisabled('#recoveryCSV'));
  await t.selectOption('#recoveryFilter','');
  assert.match(await t.textContent('#compareStats'),/2 matched.*Original 0\/2.*Alternative 1\/2.*1 improved.*1 still needed help.*1 awaiting/);
  assert.equal(await t.locator('#compareList .pairCard').count(),3);
  await t.selectOption('#pairMethod','Reteaching → Guided practice');
  assert.match(await t.textContent('#compareStats'),/1 matched.*Alternative 1\/1/);
  await t.selectOption('#compareFilter','improved');await fit(t);
  assert.equal(await t.locator('#compareList .pairCard').count(),1);
  await t.click('#compareList button');
  assert.match(await t.textContent('#seatPlan .pairGrid'),/Reteaching.*Guided practice.*Day 30.*Improved/);
  await t.click('#dismiss');
  await t.selectOption('#compareFilter','help');
  assert(await t.isDisabled('#compareCSV'));
  await t.selectOption('#pairMethod','');
  assert.match(await t.textContent('#compareList'),/Seat 5.*Still needed help/);
  await t.selectOption('#compareFilter','');
  await t.click('#practiceTitle');await fit(t);
  const group=t.locator('#practiceList .supportCard');
  assert.equal(await group.count(),1);
  assert.match(await group.textContent(),/Integer division.*2 students.*ReteachSeat 4.*Check inSeat 1.*17 cakes/);
  assert.equal(await group.locator('a').count(),3);
  assert.equal(await group.locator('.guidedTask a').getAttribute('href'),'./#together/fs13');
  assert.equal(await t.locator('#supportList .guidedTask a').count(),3);
  await group.locator('button').first().click();
  assert.match(await t.textContent('#seatPlan .supportCard'),/Integer division/);
  await t.click('#dismiss');
  const first=t.locator('#supportList .supportCard').first();
  assert.match(await first.textContent(),/Seat 4.*Reteach.*Integer division.*2 days.*17 cakes/);
  await t.selectOption('#supportFilter','access');
  assert(!await t.isVisible('#practiceGroups'));
  assert.equal(await t.locator('#supportList .supportPrompt').count(),0);
  await t.selectOption('#supportFilter','check');
  assert.match(await first.textContent(),/Seat 7.*Loops/);
  await t.selectOption('#supportFilter','repeat');await first.getByRole('button',{name:'Seat 4 →'}).click();
  assert.match(await t.textContent('#seatPlan .supportCard'),/Integer division/);
  await fit(t);await t.click('#dismiss');await t.selectOption('#supportFilter','');
  assert(await t.evaluate(()=>{
   const token='aaaaaaaaaaaaaaaa:00000000',today=21010;
   const run=(code,dates,extra={})=>recallPlan({[code]:token},{[code]:{pass:token,base_21000:token,...Object.fromEntries(dates.map(d=>['h1_'+d,token])),...extra}},()=>true,today);
   const one=run('fs11',[21001]),same=run('m1',[21001]),other=run('fs03',[21002]);
   const cases=reviewKeys.flatMap((l,i)=>l.map((k,j)=>'fs'+i+j));
   for(const key of followKeys)for(let j=0;j<3;j++)cases.push(followCode({kind:'retry',key,j}),followCode({kind:'quiz',key,j}));
   const plan=checks=>supportPlan(checks,today);
   const group=(a,b,duplicate=false)=>{
    const students=[{seat:1},{seat:2}];
    return sharedPractice([{r:students[0],plan:plan(a)},{r:students[1],plan:plan(b)}],
      duplicate?[...students,{seat:2}]:students).length
   };
   return group([...one,...same],same)===1&&group(one,other)===0&&group(one,same,true)===0&&
    group(one,run('m1',[]))===0&&group(one,run('m1',[21001],{p1_21003:token}))===0&&
    cases.every(c=>interventionPrompt(run(c,[21001])[0])?.length>20)&&
    plan([...one,...same]).length===1&&plan([...one,...same])[0].band==='check'&&
    plan([...one,...other]).length===2&&plan(run('fs11',[21001,21002]))[0].band==='repeat'&&
    plan(run('fs11',[21001,21002],{p1_21003:token})).length===0&&
    plan(run('m1',[21001,21002],{p1_21003:token,h2_21009:token}))[0].band==='check'&&
    plan(run('m1',[],{base_21000:'old'})).length===0&&plan(run('m1',[]))[0].band==='access'
  }));
  await testBuilder(t);
  assert.equal(await t.locator('#overview button').count(),6);
  assert.equal(await t.locator('#body tr').count(),8);
  await t.locator('#body button').first().click();
  assert.equal(await t.locator('#profile a').count(),22);
  assert.equal(await t.locator('#seatPlan .seatStep').count(),0);
  assert.match(await t.textContent('#profile p'),/30 \/ 30 stages.*66 \/ 66/);
  await t.click('#dismiss');await t.locator('#body button').nth(1).click();await t.waitForSelector('#seatPlan .seatStep');await fit(t);
  await t.locator('#seatPlan .seatStep button').first().click();await t.waitForSelector('.followHistory [data-code]');await fit(t);
  await t.click('#dismiss');assert.equal(await t.locator('#followRows tr').count(),2);
  await t.selectOption('#realm','1');await t.selectOption('#filter','retry');
  assert((await t.locator('#body tr').count())<8);
  await t.click('#reset');await t.fill('#search','8');assert.equal(await t.locator('#body tr').count(),1);
  await t.click('#exit');assert.equal(await t.locator('#body tr').count(),0);
  assert.equal(await t.textContent('#kmGraph'),'');assert.equal(await t.textContent('#kmPriority'),'');
  assert.equal(await t.textContent('#kmSeat'),'');assert(!await t.locator('#knowledge').evaluate(n=>n.open));
  assert.equal(await t.textContent('#peList'),'');assert.equal(await t.textContent('#peMetrics'),'');assert(await t.isDisabled('#peCSV'));
  assert.equal(await t.textContent('#ewList'),'');assert.equal(await t.textContent('#ewSeat'),'');
  assert(await t.isDisabled('#ewCSV'));assert.equal(await t.textContent('#ewSummary'),'');
  assert.equal(await t.textContent('#intelList'),'');
  assert.equal(await t.textContent('#intelSkills'),'');
  assert.equal(await t.textContent('#insList'),'');
  assert.equal(await t.textContent('#insStats'),'');
  assert.equal(await t.locator('#supportList .supportCard').count(),0);
  assert.equal(await t.locator('#practiceList button').count(),0);
  assert.equal(await t.locator('#outList .outCard').count(),0);
  assert.equal(await t.locator('#compareList .pairCard').count(),0);
  assert.equal(await t.locator('#recoveryList .pathway').count(),0);
  if(!real){console.log('Teacher dashboard sample OK, phone layout, filters, six realms and 22 lessons');return}
  await t.click('#newClass');const key=await t.inputValue('#secret');
  await t.click('#create');await t.waitForSelector('#desk');created=true;
  const room=await t.textContent('#roomKey');
  await liveClassTest(browser,t,url,fit);
  await t.click('#stTrial');await t.fill('#trSize','23');await t.click('#trStart');
  await t.locator('#trDates button').first().click();
  assert(await t.evaluate(()=>{
   const data=JSON.parse(localStorage.getItem(session.stSlot));
   return data.trials.g3.sizes[0]===23&&!JSON.stringify(data).includes(session.room)&&!data.trials.h2
  }));

  await t.click('#trialFeedback');await t.click('#fbAdd');
  await t.fill('#fbNote','Fictional test observation');await t.click('#fbSave');
  await t.waitForSelector('#fbList article');
  assert(await t.evaluate(()=>{
   const blob=localStorage.getItem(feedbackCentre.slot(session));
   return !!blob&&!JSON.stringify(localStorage).includes('Fictional test observation')&&!rows.length
  }));
  await t.click('#fbBack');

  await t.click('#trialSim');assert.equal(await t.inputValue('#simN'),'23');
  await t.click('#simRun');await t.waitForSelector('#simStats b');await t.click('#kitOther');
  assert.equal(await t.inputValue('#examN'),'23');
  await t.click('#examMark');
  for(const [stage,mark] of [['0',0],['1',4],['2',3]]){
   await t.selectOption('#examStage',stage);
   for(const input of await t.locator('#examScript input').all())await input.fill(String(mark));
   await t.click('#examRecord')
  }
  await t.click('#examReview');await t.click('#examResearch');await t.waitForSelector('#rsSave');
  assert.equal(await t.inputValue('#rsSize'),'23');
  assert.deepEqual(await t.evaluate(()=>[0,1,6].map(j=>document.getElementById('rs-0-0-'+j).value)),['0','20','15']);
  assert.match(await t.textContent('#rsResults'),/1 \/ 23.*\+15.00/);
  await t.click('#studioBack');await t.click('#trialExam');await t.click('#examReview');
  t.once('dialog',d=>d.accept());await t.click('#examTransfer');
  assert.match(await t.textContent('#trResults'),/1 of 23.*Day 90 gain \+15.00/);
  assert(await t.evaluate(()=>!localStorage.getItem(session.stSlot).includes('records')&&rows.length===0));
  console.log('Trial integration OK',local?'staged':'live','one matched learner including zero, class-size import and no learner writes')
  assert.equal(room.length,19);assert(!t.url().includes(key));
  await t.click('#exit');await t.fill('#key',key);await t.click('#openClass');await t.waitForSelector('#desk');
  assert((await t.textContent('#roomKey'))===room);
  assert(await t.evaluate(()=>['g3','h2'].every(c=>session.dayLog[c+'-0-14']?.[1]===1)));
  assert.match(await t.textContent('#stReminder'),/1\/12 complete/);
  await t.click('#stReminder');assert.match(await t.textContent('#trDescription'),/23 enrolled/);
  await t.click('#trialFeedback');await t.waitForSelector('#fbList article');
  assert.match(await t.textContent('#fbList'),/Fictional test observation/);await t.click('#fbBack');
  console.log('Feedback restored in isolated class',local?'staged':'live')
  await t.click('#stFull');
  console.log('Starter trial reload OK',local?'staged':'live','class-scoped planner and completion history')

  learner=await open(390,url+'#sync');
  await learner.click('.syncNew');await learner.click('.syncReady');await learner.click('.syncConfirm');
  await learner.waitForSelector('.syncDisconnect');passport=true;
  await learner.waitForSelector('.roomJoin');
  await t.click('#refresh');await t.waitForFunction(()=>!document.querySelector('#refresh').disabled);
  assert.equal(await t.locator('#body tr').count(),0);
  await learner.click('.roomJoin');
  await learner.locator('.roomForm input').first().fill(room);
  await learner.locator('.roomForm input').last().fill('17');
  await learner.click('.roomShare');
  await learner.waitForFunction(()=>document.querySelector('.roomLeave')||document.querySelector('.roomForm .syncError')?.textContent.startsWith('Could not'));
  assert(await learner.isVisible('.roomLeave'),'Class join failed');
  await learner.waitForFunction(()=>!syncBusy&&!syncSession.classBusy);
  const expected=await learner.evaluate(()=>{
   journey.splice(0,6,0,31,1,3,7,15);rescueLevel=5;rescued=false;marks.add(2);solved.add('python');again.add('loops');
   for(let j=0;j<3;j++)signalBook.sql=markSignal(signalBook.sql,j,true,Date.now());
   signalBook.recursion=markSignal(null,1,false,Date.now());remember();
   return classScore(syncSnapshot())
  });
  await learner.waitForFunction(score=>syncSession.room?.row?.score===score,expected,{timeout:65000});
  if(local)await t.click('#refresh');
  // A background refresh may already have shown the new seat with its empty score.
  await t.waitForFunction(()=>rows.some(r=>Number(r.seat)===17&&totals(r).bits===3)&&document.querySelector('#body')?.textContent.includes('Seat 17'),null,{timeout:55000});
  assert.match(await t.textContent('#intelList'),/Seat 17/);
  await t.locator('#body button').first().click();
  assert.match(await t.textContent('#profile p'),/20 \/ 30 stages · 1 badge · 1 stamp · 1 star · 3 \/ 66/);
  assert.match(await t.textContent('#profile'),/Launch pending/);
  assert.equal(await t.locator('#profile section').count(),6);
  await t.click('#dismiss');
  const [download]=await Promise.all([t.waitForEvent('download'),t.click('#csv')]);
  const csv=fs.readFileSync(await download.path(),'utf8');
  assert.equal(csv.split('\n').length,23);
  assert(csv.includes('Python basics')&&csv.includes('Databases and SQL')&&!csv.includes(key)&&!csv.includes(room));
  const own=await learner.evaluate(async()=>{
   const s=syncSession,w=await s.backend.identity(),r=s.room;
   const row=await classRequest(w,'rooms/'+r.code+'/rows/'+w.uid);
   const denied=async(path,method='GET',body)=>{
    try{await classRequest(w,path,method,body);return false}catch{return true}
   };
   return [Object.keys(row).sort().join(','),await denied('rooms/'+r.code),await denied('rooms/'+r.code+'/rows'),
    await denied('rooms/'+r.code+'/rows/'+w.uid,'PUT',{...row,updated:{'.sv':'timestamp'},privateText:'excluded'}),
    await denied('rooms/'+r.code+'/rows/'+r.owner,'PUT',{...row,updated:{'.sv':'timestamp'}})]
  });
  assert.deepEqual(own,['rev,score,seat,updated',true,true,true,true]);
  const isolated=await t.evaluate(async()=>{
   const other=await worldIdentity(syncKeys(syncHex(crypto.getRandomValues(new Uint8Array(24)))),true);
   const owner=await teacherAuth(session),id=rows[0].id;
   const deny=async(path,token)=>[401,403].includes((await cloudFetch(worldDB+'/'+path+'.json?auth='+encodeURIComponent(token),{})).status);
   try{
    return await Promise.all([deny('rooms',owner.idToken),deny('passports/'+id,owner.idToken),
     deny('rooms/'+session.room,other.idToken),deny('rooms/'+session.room+'/rows/'+id,other.idToken),
     deny('enrolled/'+id,owner.idToken)])
   }finally{await firebaseAccount('delete',{idToken:other.idToken})}
  });
  assert.deepEqual(isolated,[true,true,true,true,true]);
  await testAssignments(t,learner);
  await learner.waitForFunction(()=>!syncBusy&&!syncSession.classBusy);
  await learner.click('.roomLeave');await learner.waitForSelector('.roomJoin');
  assert(await t.evaluate(async()=>{const data=await teacherRoom(session);return !data.evidence&&!Object.keys(data.tasks||{}).some(k=>k!=='all')}));
  await t.click('#refresh');await t.waitForFunction(()=>!document.querySelector('#body tr'));
  assert(await learner.evaluate(async()=>{const s=syncSession;return !(await classLookup(await s.backend.identity()))&&(await s.backend.read()).data.lumi.solved.includes('python')}));
  await learner.waitForFunction(()=>!syncBusy&&!syncSession.classBusy);
  await learner.evaluate(async()=>{const s=syncSession;syncSession=null;await s.backend.remove()});passport=false;
  assert(await t.evaluate(()=>session.pe.size===0));
  await stop(t);created=false;
  assert(await t.evaluate(()=>!Object.keys(localStorage).some(k=>k.startsWith('world-forecasts-v1-')||k.startsWith('world-teaching-v1-'))));
  console.log('Teacher dashboard OK',local?'staged':'production','Firebase opt-in, isolation, six realms, 22 topics, 66 checkpoints, CSV, withdrawal, cleanup')
 }finally{
  if(passport&&learner)await learner.evaluate(async()=>{const s=syncSession;syncSession=null;await s.backend.remove()}).catch(()=>console.log('Test passport cleanup unconfirmed'));
  if(created)await t.evaluate(async()=>{if(!session)return;const s=session,a=await teacherAuth(s);await teacherRoom(s,'DELETE');await firebaseAccount('delete',{idToken:a.idToken})}).catch(()=>console.log('Test class cleanup unconfirmed'));
  if(learner)await learner.close();await t.close()
 }
}
async function passportCheck(browser,url,width=390){
 const open=async()=>{
  const p=await browser.newPage({viewport:{width,height:760},reducedMotion:'reduce'});
  p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url+'#passport');await p.click('.ptOpen');await p.waitForSelector('.ptInput');
  return p
 };
 const read=p=>p.evaluate(()=>passportData());
 const download=async p=>{
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('.ptDownload')]);
  return fs.readFileSync(await file.path())
 };
 const source=await open(),dest=await open();
 try{
  await source.evaluate(()=>{
   marks.add(3);beacons.add(2);medals.add(1);found.add(4);litStops=3;journey[4]=7;
   trail=['steps','python'];solved.add('python');again.add('loops');visited.add('data');lastTopic='python';lastPath=trail.slice();
   signalBook.sql=markSignal(null,1,false,Date.now());
   for(let j=0;j<3;j++)signalBook.python=markSignal(signalBook.python,j,true,Date.now());
   mailLog.done=1;mailLog.programs[0]='R';crossings.echo.won=true;bookmarks.add(catalogue[0].path);
   riverBook=voyageRead({search:3,python:true,step:2});relay=relayRead({stage:4});
   round.queue.shift();round.tries[0]=1;rescueLevel=4;
   localStorage.setItem('another-site','PRIVATE');crossings.echo.draft='PRIVATE'
  });
  const file=await download(source);
  assert(!file.toString().includes('PRIVATE'));
  assert.deepEqual(JSON.parse(file),await read(source));
  const upload=async buffer=>dest.setInputFiles('.ptInput',{name:'passport.json',mimeType:'application/json',buffer});
  const before=await read(dest);
  await upload(Buffer.from('{"invalid":1}'));
  await dest.waitForSelector('.ptStatus:not(:empty)');
  assert.equal(await dest.locator('.ptConfirm').count(),0);
  await upload(file);await dest.waitForSelector('.ptConfirm');
  assert.deepEqual(await read(dest),before);
  assert(await dest.locator('#modal').evaluate(m=>m.scrollWidth<=m.clientWidth+2));
  await dest.click('.ptCancel');assert.deepEqual(await read(dest),before);
  await upload(file);await dest.click('.ptConfirm');await dest.waitForSelector('.ptDone');
  assert.deepEqual(await read(dest),await read(source));
  await dest.reload();await dest.waitForSelector('.ptInput');
  assert.deepEqual(await read(dest),await read(source));
  await dest.evaluate(()=>{
   marks.add(5);solved.add('design');trail=['design'];resting=true;journey[4]=8;
   mailLog.programs[0]='U';localStorage.setItem('another-site','keep')
  });
  await upload(file);await dest.waitForSelector('.ptChoice');
  await dest.click('.ptConfirm');await dest.waitForSelector('.ptDone');await dest.reload();
  const combined=await read(dest);
  assert.deepEqual(combined.stamps,[3,5]);assert.deepEqual(combined.trail,['design']);
  assert.equal(combined.journey[4],15);assert.equal(combined.mail.programs[0],'U');
  assert.deepEqual(combined.lumi.solved,['python','design']);
  assert(await dest.evaluate(()=>resting&&localStorage.getItem('another-site')==='keep'));
  await upload(file);await dest.check('.ptChoice input');await dest.click('.ptConfirm');await dest.waitForSelector('.ptDone');
  assert.deepEqual((await read(dest)).trail,['steps','python']);
  console.log('Portable passport OK',width,'px, two isolated profiles, preview, cancel, restore, merge, persistence')
 }finally{await source.close();await dest.close()}
}
async function lessons(p,visit,fit){
 const keys=await p.evaluate(()=>topics.map(t=>t[0]));
 assert.equal(keys.length,22);
 await visit('classroom','.classGroup');
 await fit();
 for(const k of keys){
  await visit('classroom/'+k,'.classStart');
  await p.waitForFunction(key=>document.querySelector('.classShare input')?.value.endsWith('#classroom/'+key),k);
  assert(await p.locator('.classSheet .resource').count()>0,k);
  await fit()
 }
 const download=async selector=>{
  const [d]=await Promise.all([p.waitForEvent('download'),p.click(selector)]);
  return fs.readFileSync(await d.path(),'utf8')
 };
 await visit('classroom','.classRow');
 const command=async words=>{await p.click('#mic2');await p.fill('#heard',words);await p.click('#go')};
 await command('lesson recursion');await p.waitForSelector('.classStart');
 assert.match(p.url(),/#classroom\/recursion$/);
 await p.click('.classShare summary');await fit();
 assert.match(await download('.classPlan'),/glow\(2\)/);
 await command('start lesson');
 for(let j=0;j<3;j++){
  await p.waitForFunction(j=>document.querySelector('.sigStages [aria-current=step]')?.textContent.includes('Stage '+(j+1)),j);
  await fit();
  const picks=await p.evaluate(j=>{
   const task=signalTask('recursion',j,0),names=[...document.querySelectorAll('.sigTiles b')].map(b=>b.textContent);
   return task.answer.map(i=>names.indexOf(task.tiles[i]))
  },j);
  for(const i of picks)await p.locator('.sigTiles button').nth(i).click();
  await p.click('.sigDeck .xTools .xRun');await p.click('.sigDeck .xMain .xRun')
 }
 await p.waitForSelector('.classNote');await fit();
 await p.fill('.classNote','Synthetic exit ticket');
 assert.match(await download('.classSave'),/Synthetic exit ticket/);
 await p.click('.classSheet .lumiText');
 const report=await download('.classReport');
 assert.match(report,/Recursion · 3 \/ 3 solved independently/);
 assert(!report.includes('Synthetic exit ticket'));
 await command('lesson python');await p.waitForSelector('.classNote');
 await p.fill('.classNote','Discard on close');await p.click('#close');
 await p.waitForFunction(()=>!document.querySelector('.classNote')?.value);
 await visit('signals','.sigList');await p.click('#mic2');await p.fill('#heard','signal twenty two');await p.click('#go');
 await p.waitForSelector('.sigDeck');assert.match(p.url(),/#signals\/design\/1$/);
 console.log('Classroom OK',keys.length,'topics, 3 downloads, voice selection')
}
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
 await lessons(p,visit,fit);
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
  await p.addInitScript(()=>{
   const now=Date.now,offset=Math.max(0,Date.parse('2027-01-01T00:00:11+08:00')-now());
   Date.now=()=>now()+offset
  });
  await p.goto(home,{timeout:90000});
  await p.click('#nyPlay');
  await p.waitForSelector('#nyWorld > #scene');
  await p.click('#nyClose');
  await p.waitForSelector('#app > #scene');
  await p.click('#launch');await p.waitForSelector('body.flying:not(.inTransit)',{state:'attached',timeout:90000});
  await p.click('#exitFlight');await p.waitForSelector('body:not(.flying):not(.inTransit)',{state:'attached',timeout:90000});
  await p.click('#next');await p.waitForSelector('#jump:not([hidden])');
  await p.waitForSelector('#jump[hidden]',{state:'attached',timeout:90000});
  assert.equal(await p.textContent('#who'),'Kopi');
  console.log('WebGL flight and arrival OK')
 }finally{await gl.close()}
}
// Check public pages once per release, separately from the branch timer.
async function checkLinks(p){
 const raw=await p.evaluate(()=>[...catalogue.map(r=>r.path),...topics.flatMap(t=>linksFor(t).map(r=>r[0]))]);
 const paths=[...new Set(raw.map(s=>s.split('#')[0]))];
 assert(paths.length>0&&paths.every(s=>/^(?:[A-Za-z0-9][A-Za-z0-9_-]*\/)*(?:[A-Za-z0-9][A-Za-z0-9_-]*\.html?)?$/.test(s)));
 const bad=[],queue=paths.slice(),deadline=Date.now()+180000;
 async function probe(path){
  let url=new URL(path,'https://computing.sg/');
  for(let hops=0;hops<5;hops++){
   if(url.origin!=='https://computing.sg'||url.username||url.password||url.search)return 'redirect outside catalogue';
   if(/\.pdf\b/i.test(decodeURIComponent(url.pathname))||url.pathname!=='/'&&!projects.includes(url.pathname.split('/')[1]))return 'unlisted or document redirect';
   const options={redirect:'manual',signal:AbortSignal.timeout(8000)};
   let r=await fetch(url,{...options,method:'HEAD'});
   if([405,501].includes(r.status)){
    r=await fetch(url,options);await r.body?.cancel()
   }
   const mime=r.headers.get('content-type')||'';
   if(r.ok)return /^text\/html\b/i.test(mime)&&!/attachment|\.pdf\b/i.test(r.headers.get('content-disposition')||'')?'':'expected an online HTML page';
   if(r.status>=300&&r.status<400&&r.headers.has('location')){
    url=new URL(r.headers.get('location'),url);continue
   }
   return 'HTTP '+r.status
  }
  return 'redirect loop'
 }
 async function worker(){
  while(queue.length&&Date.now()<deadline){
   const path=queue.shift();
   let result;
   for(let n=0;n<3;n++){
    await new Promise(resolve=>setTimeout(resolve,[180,1400,5000][n]));
    result=await probe(path).catch(()=>'network failure');
    if(!result)break
   }
   if(result)bad.push([path,result])
  }
 }
 await Promise.all(Array.from({length:4},worker));
 const message='Resource links OK '+(paths.length-bad.length-queue.length)+' / '+paths.length+' · unchecked '+queue.length;
 console.log(message,JSON.stringify(bad));
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
  ['### ComputingSG resource check',message,...bad.map(([path,why])=>'- '+(path||'/')+' · '+why),''].join('\n'));
 assert.equal(bad.length+queue.length,0,'Resource links failed or not checked')
}
// Pages updates and CDN edges do not all change at once. Require both
// public snapshots, then verify what the dashboard actually rendered.
async function waitForRelease(p,expected){
 assert.match(expected,/^[0-9a-f]{64}$/);
 const until=Date.now()+150000;
 for(let attempt=0;Date.now()<until;attempt++){
  const url=home+'?release='+expected+'&probe='+attempt;
  try{
   const [site,summary]=await Promise.all([url,home+'summary.json?release='+expected+'&probe='+attempt].map(uri=>
    p.request.get(uri,{timeout:12000,headers:{'cache-control':'no-cache'}})));
   try{
    if(site.ok()&&summary.ok()&&(await summary.json()).revision===expected&&
       (await site.text()).includes('<meta name="world-revision" content="'+expected+'">')){
     console.log('Production snapshots matched on probe',attempt+1);
     return url
    }
   }finally{await Promise.all([site.dispose(),summary.dispose()])}
  }catch(e){console.warn('Release probe failed',e.message.slice(0,100))}
  await p.waitForTimeout(6000)
 }
 throw Error('Production did not serve both snapshots for '+expected)
}
async function continuityCheck(browser,url){
 const ctx=await browser.newContext({viewport:{width:390,height:820},reducedMotion:'reduce',serviceWorkers:'allow'});
 const p=await ctx.newPage(),issues=[];
 const watch=tab=>{tab.setDefaultTimeout(22000);tab.on('pageerror',e=>issues.push(e.name+' '+e.message.slice(0,90)))};
 watch(p);
 const packStatus=async()=>p.waitForFunction(()=>/Offline lessons saved|No copy saved|Could not|restricted|Cannot save/.test(document.querySelector('.lcSaved')?.textContent));
 const run=async(skip)=>{
  if(skip)await p.uncheck('.lcOpt input');
  await p.click('.lcRun');await p.waitForSelector('.lcOutcome[data-state=done]',{timeout:85000});
  assert.equal(await p.locator('.lcTest').count(),skip?9:10);
  assert.equal(await p.locator('.lcTest[data-test=lesson][data-result=pass]').count(),1);
  assert.equal(await p.locator('.lcTest[data-test=local][data-result=pass]').count(),3)
 };
 try{
  await p.goto(url+'#ready/g3');await packStatus();
  assert.match(await p.textContent('.lcSaved'),/No copy saved/);
  await p.click('.lcSave');await packStatus();
  assert.match(await p.textContent('.lcSaved'),/Offline lessons saved/);
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  for(const c of ['g3','h2']){
   await p.goto(home+'#ready/'+c);await p.waitForSelector('.lc'+c+'[aria-pressed=true]');
   await run(local);
   console.log('Readiness',local?'staged':'production',c,await p.textContent('.lcOutcome'),await p.locator('.lcTest[data-result=warn] b').allTextContents());
   if(!local)assert.equal(await p.locator('.lcTest[data-test=python][data-result=pass]').count(),1);
   const [download]=await Promise.all([p.waitForEvent('download'),p.click('.lcReport')]);
   assert.equal(download.suggestedFilename(),'ComputingSG-readiness-'+c+'.txt');
   const report=fs.readFileSync(await download.path(),'utf8');
   assert(!/AIza|auth=|idToken|@/.test(report));assert.match(report,/Classroom Readiness Checker/);
   assert(await p.evaluate(()=>document.querySelector('#modal').scrollWidth<=document.querySelector('#modal').clientWidth+2));
   await ctx.setOffline(true);
   await p.click('.lcLocal');await p.reload({waitUntil:'domcontentloaded'});
   await p.waitForSelector('.lcStart');
   assert.equal(await p.locator('meta[name=world-fallback]').count(),1);
   assert.equal(await p.locator('.lcStart').count(),6);
   if(c==='g3')assert(!/recurs/i.test((await p.locator('.lcStart').allTextContents()).join(' ')));
   const link=await p.locator('.lcTeacher').first().evaluate(a=>a.href);
   await p.locator('.lcStart').first().click();
   const answer=await p.evaluate(c=>ssQuestion(c,0,0).answer,c);
   for(const i of answer)await p.click('.ssTiles button[data-tile="'+i+'"]');
   await p.click('.ssCheck');await p.click('.ssNext');await p.waitForSelector('.ssHint');
   await p.reload();await p.waitForSelector('.ssHint');await p.waitForSelector('.lcBanner');
   assert.equal(await p.evaluate(c=>ssProgress(c).step,c),1);
   const t=await ctx.newPage();watch(t);await t.goto(link);await t.waitForSelector('#lpSetup');
   assert.equal(await t.locator('meta[name=world-fallback]').count(),1);
   assert.equal(await t.inputValue('#lpCourse'),c);assert.equal(await t.locator('#lpUnit option').count(),6);
   assert.equal(await t.inputValue('#lpSize'),'20');await t.fill('#lpSize','13');
   await t.click('#lpCreate');await t.waitForSelector('#lcPrivate');
   assert(await t.evaluate(()=>!session));assert(!await t.isVisible('#lpCopy'));
   const [board]=await Promise.all([t.waitForEvent('popup'),t.click('#lpProject')]);
   await t.click('#lpNext');await t.click('#lpPause');await t.click('#lpMore');
   const count=t.locator('#lcTally input').first();
   await count.fill('14');await t.click('#lcApply');assert.match(await t.textContent('#lcIssue'),/whole numbers/);
   await count.fill('2');await t.click('#lcApply');await t.click('#lpShow');
   assert.equal(await board.locator('.option strong').count(),0);
   await count.fill('5');await t.click('#lcApply');await board.waitForSelector('.option strong');
   assert.equal(await board.locator('.option strong').count(),3);
   await t.click('#mcAsk');assert.equal(await board.locator('.option strong').count(),0);
   await t.click('#lpNext');await t.click('#lpStep');await board.waitForSelector('.trace');
   await t.click('#lpNext');await t.click('#lpNext');await t.click('#lpNext');await board.waitForSelector('.work');
   await t.click('#lpClose');await t.waitForSelector('#lp',{state:'hidden'});await readinessJourney(p,t,c);await visualiserJourney(p,t,c);await t.close();
   await p.goto(home+'#ready/'+c);await run(true);assert.match(await p.textContent('.lcOutcome'),/Lesson Continuity Mode/);
   await ctx.setOffline(false);await p.reload();await packStatus();
   assert.equal(await p.locator('meta[name=world-fallback]').count(),0);
   console.log('Lesson continuity OK',local?'staged':'production',c,'offline reload, local progress, slides, projector, private counts, reconnection')
  }
  p.once('dialog',d=>d.accept());await p.click('.lcDelete');await packStatus();
  assert.match(await p.textContent('.lcSaved'),/No copy saved/);
  assert(await p.evaluate(async()=>!(await caches.keys()).some(k=>k.startsWith('world-lessons-v1:'))&&['g3','h2'].every(c=>ssProgress(c).step===1)));
  assert.deepEqual(issues,[])
 }finally{if(issues.length)console.log('Continuity errors',issues.slice(0,3));await ctx.close()}
}

async function live(){
 const b=await chromium.launch({channel:'chrome',args:['--disable-webgl','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+process.cwd()+'/command.wav']});
 try{
  const p=page=await b.newPage({permissions:['microphone']});p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>console.log('Failed request',r.url().slice(0,160),r.failure()?.errorText));
  p.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url().slice(0,150))});
  p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log(m.text().slice(0,160))});
  const release=await waitForRelease(p,process.env.REVISION);
  const response=await p.goto(release+'#world-map');
  console.log('Production',p.url(),response.status(),await p.title());
  assert(response.ok());
  assert.equal(await p.locator('meta[name=world-revision]').getAttribute('content'),process.env.REVISION);
  const dashboard=await p.goto(home+'dashboard.html?release='+process.env.REVISION);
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

  await p.goto(release+'#world-map');
  await p.waitForSelector('.wmNext');
  console.log('Production library',await p.evaluate(()=>[selectedProjects.length,pageIndex.length,catalogue.length]));
  await p.click('#close');await p.click('#startHere');
  await p.locator('video').evaluate(v=>{v.muted=true;v.play().catch(()=>{})});
  await p.waitForFunction(()=>document.querySelector('video')?.currentTime>0.3,null,{timeout:30000});
  console.log('Video playback OK, duration',await p.locator('video').evaluate(v=>v.duration));
  await p.goto(release+'#orchid-relay/python');await p.waitForSelector('.dpDeck');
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
  await p.goto(release+'#classroom');
  await p.waitForSelector('.classReport');
  assert.equal(await p.evaluate(()=>signalMax),66);
  await p.locator('.classRow').filter({hasText:'Recursion'}).first().click();
  await p.click('.classStart');await p.waitForSelector('.sigDeck');
  assert.match(p.url(),/#classroom\/recursion\/1$/);
  console.log('Production classroom and 66 checkpoints OK');
  await continuityCheck(b,release);
  await studentStarterTest(b,release,390);
  await passportCheck(b,release);
  await cloudCheck(b,release);
  await celebrationCheck(b,release);
  await revisionCheck(b,release,390);
  await adaptiveCheck(b,release,390);
  await teacherCheck(b,release,true);
  await checkLinks(p);
 }finally{await b.close()}
}
(async()=>{
 if(process.argv[2]==='flight')await flight();
 else if(!local)await live();
 else{
  const b=await chromium.launch({channel:'chrome',args:['--disable-webgl']});
  try{await continuityCheck(b,home);await check(b,390,760);await check(b,1280,960);await passportCheck(b,home,1280);await passportCheck(b,home);await celebrationCheck(b,home);await revisionCheck(b,home,390);await revisionCheck(b,home,1280);await adaptiveCheck(b,home,390);await adaptiveCheck(b,home,1280);await teacherCheck(b,home,false);await cloudCheck(b,home,true);await cloudCheck(b,home);
   if(process.env.GITHUB_ACTIONS==='true'&&process.env.GITHUB_EVENT_NAME==='push'&&process.env.GITHUB_REPOSITORY==='computingsg/world'){await cloudCheck(b,home,false,true);await teacherCheck(b,home,true)}
  }finally{await b.close()}
 }
 assert.deepEqual(errors,[])
})().catch(e=>{console.error(page?.url(),errors,e);process.exitCode=1});
