"""Privacy, coverage, caching and update tests for the public report."""
import json
import re
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import publish as p

HEAD={'sha':'a'*40,'date':'2026-12-30T00:00:00+00:00'}

class PublicChecks(unittest.TestCase):
    def test_coding_workshop(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        bank=json.loads(page.split('const codingBank=')[1].split('; // End coding activities')[0])
        worker=(p.ROOT/'orchid-worker.js').read_text(encoding='utf8')
        runner=worker.split('const orchidRunner=String.raw`',1)[1].split('`;',1)[0]
        # One working repair, modification, independent solution and transfer per unit.
        solutions=[
            ['def solve(n):\n    x = n + 2\n    x = x * 3\n    return x', 'def solve(n):\n    x = n * 2\n    x = x + 4\n    return x', 'def solve(n):\n    x = n * 3\n    x = x + 2\n    return x', 'def solve(n):\n    x = n + 1\n    x = x * 2\n    return x'],
            ['def solve(n):\n    x = n + 4\n    x = x - 1\n    return x', 'def solve(n):\n    x = n + 5\n    x = x * 2\n    return x', 'def solve(n):\n    x = n + 4\n    x = x * 3 - 2\n    return x', 'def solve(n):\n    x = n + 6\n    x = x - x // 2\n    return x'],
            ['def solve(n):\n    if n >= 10:\n        return 1\n    return 0', 'def solve(n):\n    if n > 10:\n        return 1\n    return 0', 'def solve(n):\n    if 9 <= n <= 12:\n        return 1\n    return 0', 'def solve(n):\n    if n < 10 or n > 12:\n        return 1\n    return 0'],
            ['def solve(n):\n    total = 0\n    for i in range(1, n + 1):\n        total += i\n    return total', 'def solve(n):\n    total = 1\n    for i in range(1, n + 1):\n        total += 3\n    return total', 'def solve(n):\n    total = 2\n    for i in range(1, n + 1):\n        total = total * 2\n    return total', 'def solve(n):\n    total = 3\n    for i in range(1, n + 1):\n        total += 2 * i\n    return total'],
            ['def solve(n):\n    total = 0\n    for i in range(1, n + 1):\n        if i > 2:\n            total += 1\n    return total', 'def solve(n):\n    total = 0\n    for i in range(1, n + 1):\n        if i % 2 == 1:\n            total += 1\n    return total', 'def solve(n):\n    total = 0\n    for i in range(1, n + 1):\n        if i % 3 == 0:\n            total += 1\n    return total', 'def solve(n):\n    total = 0\n    for i in range(1, n + 1):\n        if i % 3 == 1:\n            total += 1\n    return total'],
            ['def solve(n):\n    total = 0\n    for i in range(1, n + 1):\n        if i > 3:\n            total += i\n    return total', 'def solve(n):\n    total = 0\n    for i in range(1, n + 1):\n        if i % 2 == 1:\n            total += i\n    return total', 'def solve(n):\n    total = 0\n    for i in range(1, n + 1):\n        if i % 3 == 0:\n            total += i\n    return total', 'def solve(n):\n    total = 0\n    for i in range(1, n + 1):\n        if i % 3 != 0:\n            total += i\n    return total'],
            ['def solve(n):\n    if n == 0:\n        return 1\n    return n * solve(n - 1)', 'def solve(n):\n    if n == 0:\n        return 3\n    return 2 * solve(n - 1)', 'def solve(n):\n    if n == 0:\n        return 2\n    return 3 * solve(n - 1)', 'def solve(n):\n    if n == 0:\n        return 1\n    return (2 * n - 1) * solve(n - 1)'],
            ['def solve(n):\n    if n == 0:\n        return 1\n    return solve(n - 1) + 1', 'def solve(n):\n    if n == 0:\n        return 0\n    return solve(n - 1) + 1', 'def solve(n):\n    if n <= 0:\n        return 1\n    return 1 + solve(n - 2)', 'def solve(n):\n    if n <= 0:\n        return 1\n    return 1 + solve(n - 3)'],
            ['def solve(n):\n    if n == 0:\n        return 5\n    return solve(n - 1) + 2', 'def solve(n):\n    if n == 0:\n        return 0\n    return solve(n - 1) + n', 'def solve(n):\n    if n == 0:\n        return 0\n    return n * n + solve(n - 1)', 'def solve(n):\n    if n == 0:\n        return 1\n    return 2 * solve(n - 1) + 1'],
            ['def solve(n):\n    if n == 0:\n        return 0\n    return solve(n - 1) + 1', 'def solve(n):\n    if n <= 0:\n        return 0\n    return 1 + solve(n - 2)', 'def solve(n):\n    if n == 0:\n        return 0\n    return 1 + solve(n // 2)', 'def solve(n):\n    if n == 0:\n        return 0\n    return 1 + solve(n - 1 if n % 2 else n // 2)'],
            ['def solve(n):\n    total = 4\n    for i in range(1, n + 1):\n        total += i\n    return total', 'def solve(n):\n    total = 1\n    for i in range(1, n + 1):\n        total = 2 * total\n    return total', 'def solve(n):\n    total = 1\n    for i in range(1, n + 1):\n        total = total * i\n    return total', 'def solve(n):\n    total = 2\n    for i in range(1, n + 1):\n        total = 2 * total + 1\n    return total'],
            ['def solve(n):\n    if n == 0:\n        return 0\n    return n % 10 + solve(n // 10)', 'def solve(n):\n    if n == 0:\n        return 0\n    return (n % 10) * (n % 10) + solve(n // 10)', 'def solve(n):\n    if n == 0:\n        return 0\n    return n % 2 + solve(n // 10)', 'def solve(n):\n    if n == 0:\n        return 0\n    return max(n % 10, solve(n // 10))'],
        ]
        def check(source,tests,course,method):
            args=dict(name='solve',tests=tests,workshop=course,method=method)
            scope={'_level':5,'_student':source,'_practice':json.dumps(args)}
            exec(runner,scope)
            return json.loads(scope['_result'])
        for j,c in enumerate(('g3','h2')):
            self.assertEqual(len(bank[c]),6)
            for i,u in enumerate(bank[c]):
                self.assertNotRegex(json.dumps(u) if c=='g3' else '',r'(?i)recurs|countdown')
                keys=['model','bug','modify','make','transfer']
                for k,source in zip(keys,[u['model']['source']]+solutions[j*6+i],strict=True):
                    x=u[k]
                    self.assertEqual(len({v[0][0] for v in x['tests']}),6)
                    result=check(source,x['tests'],c,u['method'])
                    self.assertNotIn('error',result)
                    self.assertEqual(len(result['rows']),6)
                    self.assertTrue(all(r['pass'] and r['trace'][-1][1].startswith('Return ') for r in result['rows']))
                    if u['method']:
                        self.assertTrue(any(r[u['method']] for r in result['rows']))
                    if k=='bug':
                        original=check(x['source'],x['tests'],c,u['method'])['rows'][0]
                        self.assertFalse(original['pass'])
                        self.assertIn(x['line'],[event[0] for event in original['trace']])
                        self.assertNotEqual(x['source'].splitlines()[x['line']-1],source.splitlines()[x['line']-1])
                    if k=='modify':
                        self.assertIn('___',x['source'])
        def probe(body,c='g3'):
            return check('def solve(n):\n    '+body,[[[2],2]],c,'')
        self.assertIn('error',probe('import math'))
        self.assertIn('error',probe('return n +'))
        self.assertIn('Call limit',probe('return solve(n)','h2')['rows'][0]['got'])
        self.assertIn('instead of calling',probe('return solve(n)')['rows'][0]['got'])
        self.assertIn('Step limit',probe('while True: pass')['rows'][0]['got'])
        self.assertIn('None',probe('print(n)')['rows'][0]['got'])
        self.assertFalse(probe('return 1')['rows'][0]['pass'])

    def test_python_visualiser(self):
        import lesson_traces
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        traces=json.loads(page.split('const pyScenes=')[1].split('; // End Python scenes')[0])
        self.assertEqual(traces,lesson_traces.build())
        self.assertEqual(set(traces),{'g3','h2'})
        for course,lessons in traces.items():
            self.assertEqual(len(lessons),6)
            for question,examples in lessons:
                self.assertEqual(len(examples),3)
                for label,lines,events in examples:
                    self.assertTrue(question and label)
                    self.assertEqual(events[0][1],'Ready')
                    self.assertEqual(events[-1][1],'Output')
                    self.assertTrue(any(e[5] for e in events[:-1]))
                    depth=1
                    for line,action,_,stack,_,_ in events:
                        self.assertIn(line,range(len(lines)+1))
                        depth+=int(action=='Call')-int(action=='Return')
                        self.assertEqual(len(stack),depth)
                        if course=='g3':
                            self.assertEqual(depth,1)
                    self.assertEqual(depth,1)

    def test_passport_validation_and_merge(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('const passportLimit='):page.index('function passportData()')]
        script="""
const assert=require('node:assert/strict');
const signalKeys=['python','testing'],topics=signalKeys,topicKey=k=>topics.includes(k);
const mailRoutes=Array(6).fill({size:4}),crossings={tides:{}},paths=new Set(['','ctva/']);
"""+model+"""
const blank=()=>({bits:0,retry:0,level:0,due:0,turn:0});
const a={format:'ComputingSG World',version:1,stamps:[0],fields:[],finds:[],lights:[2],visited:[],
 trail:['python'],saved:['','gone/'],labs:[],lanterns:1,journey:[0,1,4,7,0,0],rescue:{level:1,launched:false},
 lumi:{solved:[],again:['testing'],last:'python',path:['python'],signals:{python:{...blank(),bits:3},testing:{...blank(),retry:2}}},
 flight:{seed:[0,0,0,0,0,0],queue:[1,2,3,4,5],tries:[1,0,0,0,0,0]},mail:{done:0,programs:['R','','','','','']},
 relay:{stage:2,round:0,blooms:2,retry:1},river:{races:1,python:false,search:4,won:0,step:2,trip:1,retry:0}};
assert.deepEqual(checkPassport(a,paths).saved,['']);
for(const mutate of [
 d=>d.version++,d=>d.storage={},d=>d.saved=[3],d=>d.stamps=[false],d=>d.finds=[6],
 d=>d.fields=[1,1],d=>d.journey[1]=32,d=>d.trail=['__proto__'],d=>d.lumi.solved=['constructor'],
 d=>d.lumi.signals.python.retry=8,d=>d.lumi.signals.testing.due=100,d=>d.lumi.signals.testing.level=3,
 d=>d.flight.tries[0]=0,d=>d.flight.tries[3]=Number.MAX_SAFE_INTEGER,d=>d.mail.programs[2]='print(1)',
 d=>d.relay.blooms=0,d=>d.river.retry=63,d=>d.labs=['echo'],d=>d.river.step=6
]){
 const t=structuredClone(a);mutate(t);assert.throws(()=>checkPassport(t,paths))
}
const b=structuredClone(a);
b.lumi.signals.python.bits=4;b.lumi.signals.testing.bits=1;b.lumi.signals.testing.retry=0;
b.lumi.solved=['testing'];b.trail=['testing'];b.lanterns=6;b.relay={stage:4,round:0,blooms:4,retry:4};
b.river.races=2;b.river.won=1;b.river.python=true;b.journey[1]=4;
b.flight.queue=[0,2,3,4,5];b.flight.tries=[0,1,0,0,0,0];
const c=checkPassport(combinePassports(a,b),paths);
assert.equal(c.lumi.signals.python.bits,7);assert(c.lumi.signals.python.due<=Date.now());
assert.equal(c.lumi.signals.testing.retry,2);assert.equal(c.lumi.signals.testing.due,0);
assert.deepEqual(c.flight.queue,[2,3,4,5]);assert.deepEqual(c.flight.tries,[1,1,0,0,0,0]);
assert.deepEqual(c.trail,a.trail);assert.deepEqual(combinePassports(a,b,true).trail,b.trail);
assert.equal(c.journey[1],5);assert.equal(c.relay.retry,5);assert.equal(c.lanterns,7);
assert.equal(c.river.races,3);assert.equal(c.river.won,1);assert(c.river.python);
assert.deepEqual(combinePassports(c,c),c);
b.lumi.signals.python={bits:7,retry:0,turn:2,level:3,due:900};
a.lumi.signals.python={bits:7,retry:0,turn:1,level:1,due:400};
assert.equal(combinePassports(a,b).lumi.signals.python.due,400);
"""
        subprocess.run(['node'],input=script.encode('utf8'),check=True)

    def test_passport_failed_write_rolls_back(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        script=page[page.index('function writePassport('):page.index('function passportData()')]+"""
const assert=require('node:assert/strict');
const values=new Map([['a','saved'],['z','untouched']]);
const storage={
 getItem:k=>values.get(k)??null,
 setItem:(k,v)=>{if(k==='c')throw Error('quota');values.set(k,v)},
 removeItem:k=>values.delete(k)
};
assert.throws(()=>writePassport(storage,[['b',1],['a',2],['c',3]]),/quota/);
assert.deepEqual([...values],[['a','saved'],['z','untouched']]);
"""
        subprocess.run(['node'],input=script.encode('utf8'),check=True)


    def test_release_waits_for_both_snapshots(self):
        smoke=(p.ROOT/'world-smoke.cjs').read_text(encoding='utf8')
        probe=smoke[smoke.index('async function waitForRelease'):smoke.index('async function live()')]
        script="""const assert=require('node:assert/strict'),home='https://computing.sg/world/';
"""+probe+"""
(async()=>{
 const expected='a'.repeat(64);
 let tick=0,disposed=0;
 const browser={waitForTimeout:async()=>{tick++;assert(tick<4)},request:{
  async get(url){
   return {
    ok:()=>true,dispose:async()=>disposed++,
    json:async()=>({revision:tick===1?'old':expected}),
    text:async()=>'<meta name="world-revision" content="'+(tick===0?'old':expected)+'">'
   }
  }
 }};
 const url=await waitForRelease(browser,expected);
 assert.equal(url,home+'?release='+expected+'&probe=2');
 assert.equal(disposed,6);
 await assert.rejects(waitForRelease(browser,'invalid'))
})().catch(err=>{console.error(err);process.exitCode=1})
"""
        subprocess.run(['node'],input=script.encode('utf8'),check=True,timeout=10)

    def test_world_navigation(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        site=page[page.index('const islands='):page.index('const marks=')]
        site=site.replace('/*PUBLIC_PROJECTS*/null',json.dumps(p.CATALOG))
        site+=page[page.index('const topics='):page.index('const pageIndex=')]
        site+=page[page.index('const starter='):page.index('const starter=')+page[page.index('const starter='):].index(';')+1]
        site+=page[page.index('const worldPaths='):page.index('function nextWorldStep')]
        site+=page[page.index('function catalogueText'):page.index('const catalogue=catalogueRows')]
        script='const document={};'+site+"""
const assert=require('node:assert/strict');
assert.deepEqual(new Set(worldPaths.flatMap(p=>p[1])),new Set(topics.map(t=>t[0])));
assert.ok(worldPaths.every(p=>p[1].length<=8));
const rows=catalogueRows(islands,[['h2book/','H2','New heading'],['h2book/rain/','Tropical rain','Rainfall'],['about.html','Main site',''],['community/','Meet us','']]);
assert.deepEqual(new Set(rows.map(r=>r.site)),new Set(selectedProjects));
assert.equal(rows.filter(r=>r.path==='h2book/').length,1);
assert.ok(!rows.some(r=>r.path==='community/'));
assert.ok(!rows.some(r=>r.path==='about.html'));
assert.ok(rows.find(r=>r.path==='h2book/').search.includes('new heading'));
assert.equal(catalogueText('  H2 / Python  学习 '),'h2 python 学习');
assert.ok(rows.some(r=>r.search.includes('rainfall')));
"""
        subprocess.run(['node'],input=script.encode('utf8'),check=True)

    def test_monitor_status(self):
        page=(p.ROOT/'index.html').read_text(encoding='utf8')
        script=page[page.index('function timerHistory'):page.index('async function monitor()')]+"""
const assert=require('node:assert/strict'),when=s=>s;
const good={status:'completed',conclusion:'success',updated_at:'2026-11-01T00:00:00Z'};
const t=Date.parse(good.updated_at);
assert.equal(monitorState([good],t+60000)[0],'current');
assert.equal(monitorState([good],t+15*60000)[0],'current');
assert.equal(monitorState([good],t+15*60000+1)[0],'late');
assert.equal(monitorState([{status:'completed',conclusion:'failure'},good],t)[0],'failed');
assert.match(monitorState([{status:'queued'},good],t)[1],/progress/);
assert.throws(()=>monitorState([],t));
const tick=s=>({...good,scan:new Date(t+s*1000).toISOString(),actor:{login:'github-actions[bot]'},event:'workflow_dispatch'});
assert.equal(timerHistory([tick(1),good]),'');
assert.equal(timerHistory([tick(0),tick(790),{...tick(5),scan:null}]),'');
assert.equal(timerHistory([tick(0),tick(900),tick(1801),{...tick(1000),event:'push'},{...tick(1200),conclusion:'failure'},{...tick(1500),actor:{login:'owner'}}]),'Automatic checks · Last gap 15m 01s · Longest 15m 01s · 1 of 2 gaps over 15 minutes');
assert.match(knownCheck(t,0,t+60_000)[1],/Published report/);
assert.match(knownCheck(t,t+60_000,t+120_000)[1],/Last confirmed run/);
assert.equal(knownCheck(t,0,t+16*60_000)[0],'late');
assert.equal(knownCheck(t,t+3_600_000,t+16*60_000)[0],'late');
assert.equal(knownCheck(0,0,t)[0],'unknown');
"""
        subprocess.run(['node'],input=script.encode('utf8'),check=True)

    def test_river_journey(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('const relayKey='):page.index('let relay,relayStored')]
        script=model+"""
const assert=require('node:assert/strict');
let book=voyageRead(null);
assert.deepEqual(voyageRead({trip:-1,step:7,won:42,python:1,races:8,retry:'2',search:64}),book);
assert.equal(voyageStatus(book,relayRead()).next,0);
assert.equal(voyageStatus(book,relayRead({blooms:6})).next,1);
for(const [trip,expected] of [[8,32,27,5,13,7],[9,36,31,5,17,11],[10,40,37,5,16,10]].entries()){
 const {jobs,args}=crossingCase(trip);
 const [n,r,s,k,t]=args;
 assert.deepEqual(jobs.map(j=>j[2]),expected);
 const travel=c=>Math.min(Math.ceil(n/c)*r,s+Math.ceil(n/c)*k);
 assert.equal(travel(6+trip),expected[4]);
 assert(travel(expected[5])<=t && travel(expected[5]-1)>t);
 assert(travel(6+trip)>t);
 book=voyageRead({...book,step:0,retry:0,trip});
 for(let i=0;i<6;i++){
  assert.deepEqual(crossingAdvance(book,i+1,true),book);
  if(i%2===0)book=crossingAdvance(book,i,false);
  assert.equal(book.step,i);
  book=crossingAdvance(book,i,true);
  assert.deepEqual(voyageRead(JSON.parse(JSON.stringify(book))),book);
 }
 assert.equal(book.retry,21);
 assert.equal(book.won,(1<<(trip+1))-1);
}
assert.equal(voyageStatus(book,relayRead()).count,1);
book=voyageRead({...book,races:4,python:true,search:32});
assert.deepEqual(voyageStatus(book,relayRead({blooms:6})),{flags:[true,true,true,true,true],count:5,next:-1});
"""
        subprocess.run(['node'],input=script.encode(),check=True)

    def test_lantern_quay(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('const relayKey='):page.index('let relay,relayStored')]
        script=model+"""
const assert=require('node:assert/strict');
for(let answer=3;answer<=14;answer++){
 const plans=Array.from({length:11},(_,i)=>({c:i+3,ok:i+3>=answer}));
 let step=0,state=quayState(plans);
 while(state.mid!==null){
  assert(step<4);
  const prev=state;
  state=quayState(plans,++step);
  assert(state.hi-state.lo<prev.hi-prev.lo);
  if(prev.mid>=answer)assert.equal(state.best,prev.mid);
  else assert.equal(state.lo,prev.mid+1);
 }
 assert.equal(state.best,answer===14?0:answer);
 assert.equal(state.linear,Math.min(11,answer-2));
}
const traces=dispatchTests().map(([args])=>quayState(dispatchPlans(args),4).trace.map(v=>[v.lo,v.c,v.hi].join(' ')).join('\\n'));
console.log(JSON.stringify([quayPython,dispatchTests(),traces]));
"""
        source,tests,traces=json.loads(subprocess.check_output(['node'],input=script.encode()))
        worker=(p.ROOT/'orchid-worker.js').read_text(encoding='utf8')
        runner=worker.split('const orchidRunner=String.raw`',1)[1].split('`;',1)[0]
        scope={'_level':5,'_student':source,'_practice':json.dumps({'name':'dispatch','tests':tests})}
        exec(runner,scope)
        rows=json.loads(scope['_result'])['rows']
        self.assertTrue(all(row['pass'] for row in rows))
        self.assertEqual([row['output'] for row in rows],traces)


    def test_python_harbour(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('const relayKey='):page.index('let relay,relayStored')]
        script=model+"""
const assert=require('node:assert/strict');
for(const order of [[0,1,2],[2,1,0],[1,0,2]]){
 let source=dispatchStarter;
 for(const i of [...order,...order]){
  const [,from,to]=dispatchEdits[i],v=dispatchRule(source,from,to);
  assert(!v.custom);
  source=source.replace(v.on?v.after:v.before,v.on?v.before:v.after);
 }
 assert.equal(source,dispatchStarter);
}
assert(dispatchRule('p = 1','n // c','(n + c - 1) // c').custom);
console.log(JSON.stringify([dispatchStarter,dispatchEdits,dispatchTests()]));
"""
        source,edits,tests=json.loads(subprocess.check_output(['node'],input=script.encode()))
        self.assertEqual([answer for args,answer in tests],[9,8,8,13,3,0])
        worker=(p.ROOT/'orchid-worker.js').read_text(encoding='utf8')
        runner=worker.split('const orchidRunner=String.raw`',1)[1].split('`;',1)[0]
        for mask in range(8):
            program=source
            for i,(_,before,after,_) in enumerate(edits):
                if mask & (1<<i):
                    program=program.replace(before,after)
            scope={'_level':5,'_student':program,
                   '_practice':json.dumps({'name':'dispatch','tests':tests})}
            exec(runner,scope)
            result=json.loads(scope['_result'])
            self.assertNotIn('error',result)
            self.assertEqual(len(result['rows']),6)
            self.assertEqual(all(r['pass'] for r in result['rows']),mask==7)


    def test_midnight_regatta(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('const relayKey='):page.index('let relay,relayStored')]
        tests="""
const assert=require('node:assert/strict');
for(const [round,minimum] of [9,8,8].entries()){
 const d=relayData(round),goal=riverGoal(round),base=riverPlan(round,d.size);
 assert.equal(base.last,d.last);
 assert.equal(base.count,d.packets);
 assert.equal(base.reef,d.fast);
 assert.equal(base.sky,d.slow);
 assert.equal(goal.minimum,minimum);
 const plus=riverPlan(round,d.size+1);
 assert.equal(plus.route,['Reef','Reef','Sky'][round]);
 assert.equal(plus.last,[48,44,47][round]);
 for(let size=3;size<=13;size++){
  const v=riverPlan(round,size);
  assert.equal(v.loads.reduce((a,b)=>a+b),d.healthy);
  assert(v.loads.every(n=>n>0&&n<=size));
  assert.equal(v.count,v.loads.length);
  assert.equal(v.last>=goal.minute,size>=minimum);
  assert.equal(v.last,60-Math.min((d.x+d.y)*v.count,d.u+d.w+d.z*v.count));
  assert.notEqual(v.route,'Either');
  assert.deepEqual(riverRaceFrame(v,0),[0,0]);
  assert.equal(riverRaceFrame(v,v.setup)[1],0);
  assert.equal(riverRaceFrame(v,v.reef)[0],1);
  assert.equal(riverRaceFrame(v,v.sky)[1],1);
  assert.deepEqual(riverRaceFrame(v,100),[1,1]);
 }
}
"""
        subprocess.run(['node'],input=(model+tests).encode('utf8'),check=True)

    def test_orchid_relay(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('const relayKey='):page.index('let relay,relayStored')]
        tests="""
const assert=require('node:assert/strict');
const answers=[[7,28,25,5,14,46],[8,32,29,5,20,40],[9,36,32,7,14,46]];
let progress=relayRead(null);
assert.deepEqual(relayRead({stage:8,round:'1',retry:64,blooms:-1}),progress);
for(const [round,expected] of answers.entries()){
 const data=relayData(round);
 assert.equal(data.duration+data.last,60);
 assert.equal(data.packets,Math.ceil(data.healthy/data.size));
 assert.equal(data.healthy,data.grown-(data.flag-data.falseAlarm));
 assert.equal(data.duration,Math.min(data.slow,data.fast));
 assert.equal(progress.round,round);
 assert.deepEqual(relayNext(progress),progress);
 for(const [i,n] of expected.entries()){
  const task=relayTask(round,i);
  assert.equal(task.target,n);
  assert(task.miss(n+1)&&task.hint&&task.why);
  assert.deepEqual(relayAdvance(progress,i+1,true),progress);
  progress=relayAdvance(progress,i,false);
  assert.equal(progress.stage,i);
  assert(progress.retry&(1<<i));
  progress=relayAdvance(progress,i,true);
  assert.equal(progress.stage,i+1);
  assert.deepEqual(relayRead(JSON.parse(JSON.stringify(progress))),progress);
  assert.deepEqual(relayAdvance(progress,i,false),progress);
 }
 assert.equal(progress.retry,63);
 progress=relayNext(progress);
 assert.deepEqual(progress,{stage:0,round:(round+1)%3,blooms:6,retry:0});
}
for(const [s,v] of Object.entries({'zero':0,'seventeen':17,'twenty five':25,'forty':40,'99':99,
 'twenty eleven':-1,'ten six':-1,'100':-1,'one two three':-1}))assert.equal(relayNumber(s),v);
"""
        subprocess.run(['node'],input=(model+tests).encode('utf8'),check=True)

    def test_signal_run(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('const signalKeys='):page.index('// Lumi stores quiz')]
        model+=page[page.index('const topics='):page.index('const pageIndex=')]
        model+=page[page.index('const outcomes='):page.index('function saveText')]
        tests="""
const assert=require('node:assert/strict');
assert.equal(signalKeys.length,22);
assert.equal(signalMax,66);
assert.deepEqual(new Set(signalKeys),new Set(topics.map(t=>t[0])));
assert.deepEqual(new Set(signalKeys),new Set(Object.keys(outcomes)));
assert.equal(new Set(signalTitles).size,signalKeys.length);
for(let turn=0;turn<21;turn++)for(const k of signalKeys)for(let j=0;j<3;j++){
 const t=signalTask(k,j,turn);
 assert(t.hint&&t.why&&t.prompt&&t.data);
 assert(t.answer.length&&t.answer.every(i=>i>=0&&i<t.tiles.length));
 assert.equal(new Set(t.tiles).size,t.tiles.length);
 assert(signalMatches(t,t.answer));
 assert(!signalMatches(t,t.answer.slice(1)));
 if(t.answer.length>1)assert.equal(signalMatches(t,[...t.answer].reverse()),['formula','set'].includes(t.mode));
 const check=t.answer.map(i=>t.tiles[i]),x=3+turn%7,v=turn%3;
 const eq=(...args)=>assert.deepEqual(check,args.map(String),k+' / '+j+' / '+turn);
 if(k==='python')eq([x+2,x,String(x)+x][j]);
 if(k==='loops'){
  if(!j)eq(...Array.from({length:3},(_,i)=>x+2*i));
  if(j===1)eq([x,2,1].reduce((a,b)=>a+b,1));
  if(j===2){let fuel=2*x+1,flashes=0;while(fuel>0){flashes++;fuel-=2}eq(flashes)}
 }
 if(k==='recursion'){
  const glow=(a,b)=>a===0?x:b+glow(a-1,b);
  if(!j)eq(2,1,0);
  if(j===1)eq(...[0,1,2].map(a=>glow(a,2)));
  if(j===2)eq(glow(3,3))
 }
 if(k==='numbers'){
  const capacity=4+v,group=x*capacity+1+v;
  eq([Math.floor(group/capacity),group%capacity,Math.ceil(group/capacity)][j])
 }
 if(k==='data'){
  const row=[x+1,x+10,x-1,x,x].sort((a,b)=>a-b);
  if(!j)eq(row[2]);
  if(j===1)eq(row.reduce((a,b)=>a+b)/row.length);
  if(j===2)eq('Mean','Range')
 }
 if(k==='knn'){
  const readings=[x,x+4,x+5,x+9],d=a=>Math.abs(x+3-a);
  const labels=['Sun','Rain','Mist'];
  if(!j)eq(...readings.sort((a,b)=>d(a)-d(b)).slice(0,3));
  else eq(labels[(v+(j===1?1:0))%3])
 }
 if(k==='evaluation')eq([x+'/'+(x+2),x+'/'+(x+3),(x+5)+'/'+(x+2+3+5)][j]);
 if(k==='graphs'){
  const [a,b,c,d,e]=['ABCDE','PQRST','KLMNO'][v];
  eq(...[[b,c],[a,b,c,d,e],[a,c,d,e]][j])
 }
 if(k==='decisions'){
  if(!j)eq(x+3,x+4,x+5);
  if(j===1)eq(x+3,x+4);
  if(j===2)eq('Amber')
 }
 if(k==='testing'&&!j)eq(x+4,x+5);
 if(k==='networks'&&j===2)eq(x+2);
 if(k==='steps'&&j===1)eq(x+x-1);
 if(k==='sql'){
  const rows=t.tiles.map(row=>row.trim().split(/ +/));
  const ships=t.answer.map(i=>rows[i][0]);
  assert.deepEqual(ships.sort(),[['Dove','Ibis','Kite'],['Dove'],['Dove','Ibis','Myna']][j]);
  if(j===2)assert.deepEqual(t.answer.map(i=>rows[i][0]),['Myna','Ibis','Dove']);
 }
 if(k==='search'&&j===2)assert.equal(t.tiles[t.answer[0]],t.data.split(' ')[1]);
}
const now=1000000,book={};
assert.deepEqual(signalPlan(book,now),['order',0,'start']);
book.web=markSignal(null,0,true,now);
assert.deepEqual(signalPlan(book,now),['web',1,'resume']);
for(const j of [0,1,2])book.sql=markSignal(book.sql,j,true,now);
assert.equal(book.sql.due,now+signalDay);
assert.equal(signalPlan(book,now+signalDay-1)[2],'resume');
assert.equal(signalPlan(book,now+signalDay)[2],'review');
book.web=markSignal(book.web,1,false,now);
assert.deepEqual(signalPlan(book,now+signalDay),['web',1,'retry']);
book.web=markSignal(book.web,1,true,now);
assert.equal(book.web.retry,0);
let r=book.sql;
for(const days of [3,7,7]){
 const at=r.due;
 r=markSignal(r,0,true,at-1);
 assert.equal(r.due,at);
 r=markSignal(r,0,true,at);
 assert.equal(r.due,at+days*signalDay);
}
assert.equal(markSignal(r,1,false,now).due,0);
assert.deepEqual(signalRecord({turn:-1,level:99,due:'4',bits:[],retry:null}),signalRecord(null));
"""
        subprocess.run(['node'],input=(model+tests).encode('utf8'),check=True)

    def test_echo_strait(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('const mailKey='):page.index('let mailCamera=')]
        worker=(p.ROOT/'orchid-worker.js').read_text(encoding='utf8')
        runner=worker.split('const orchidRunner=String.raw`',1)[1].split('`;',1)[0]
        setup=model+'console.log(JSON.stringify([echoStarter,crossings.echo.maps]));'
        starter,maps=json.loads(subprocess.check_output(['node'],input=setup.encode()))
        def run(source):
            scope={'_level':9,'_student':source,'_practice':json.dumps({'maps':maps})}
            exec(runner,scope)
            return json.loads(scope['_result'])['rows']
        good=starter.replace('return 1','return 0',1)
        rows=run(good)
        for j,row in enumerate(rows):
            self.assertEqual(len(row['moves']),4+j)
            self.assertEqual(row['returns'],[[0,3]]+[[n,8] for n in range(1,5+j)])
        for bad in ['return echo()', 'pass','return True','right(); right()']:
            self.assertIn('error',run('def echo():\n    '+bad)[0])
        alt=good.replace('return 1 + echo()', 'rest = echo()\n    return rest + 1')
        self.assertEqual(run(alt)[0]['returns'][-1],[4,9])
        tests=[rows,run(starter),run(good.replace('1 + echo()', '2 + echo()')),
               run('def echo():\n    for i in range(4): right()\n    return 4'),
               run('def echo():\n    right()\n    return echo()'),
               run(good.replace('return 1 + echo()', 'if docked(): return 1\n    return 1 + echo()'))]
        script=model+'const data='+json.dumps(tests)+';'+"""
const assert=require('node:assert/strict');
const [good,starter,wrong,loop,crash,early]=data.map(rows=>tideResults(rows,crossings.echo.maps));
for(const [j,r] of good.entries()){
 const n=4+j,route=crossings.echo.maps[j];
 assert(r.passed);
 assert.equal(r.frames.length,2*n+1);
 assert(!r.frames[n-1].won);
 const origins=[route.start,...r.frames.slice(0,n).map(f=>f.pos)].reverse();
 assert.deepEqual(r.frames.slice(n).map(f=>f.origin),origins);
 assert(r.frames.slice(n).every(f=>f.pos===route.end));
 assert(!starter[j].passed&&starter[j].fixLine===3);
 assert(!wrong[j].passed&&wrong[j].fixLine===8);
 assert(!early[j].passed&&early[j].issue.includes('base case'))
}
assert(loop.every(t=>!t.passed));
// Map 3 hits a reef on the first move, before the loop can try a second one.
assert.equal(loop[2].frames[0].error,'rock');
for(const j of [0,1,3,4])assert.match(loop[j].error,/Move once per call/);
assert.equal(crash[1].frames.at(-1).error,'rock');
"""
        subprocess.run(['node'],input=script.encode('utf8'),check=True)

    def test_reef_radar(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('const mailKey='):page.index('let mailCamera=')]
        worker=(p.ROOT/'orchid-worker.js').read_text(encoding='utf8')
        runner=worker.split('const orchidRunner=String.raw`',1)[1].split('`;',1)[0]
        # Enumerate every distribution of zero to four climbs across four columns.
        build=model+"""
const maps=[];
for(let a=0;a<=4;a++)for(let b=0;b<=4-a;b++)
 for(let c=0;c<=4-a-b;c++)for(let d=0;d<=4-a-b-c;d++)
  maps.push(radarMap([a,b,c,d]));
console.log(JSON.stringify([radarStarter,crossings.radar.maps,maps]));
"""
        starter,initial,maps=json.loads(subprocess.check_output(['node'],input=build.encode()))
        self.assertEqual(len(maps),70)
        def run(source,charts):
            scope={'_level':8,'_student':source,'_practice':json.dumps({'maps':charts})}
            exec(runner,scope)
            return json.loads(scope['_result'])['rows']
        good=starter.replace('for step in range(4):','while not docked():')
        good=good.replace('        if clear_right():','        print(clear_right(), docked())\n        if clear_right():')
        cases=[]
        for i in range(0,len(maps),5):
            charts=maps[i:i+5]
            cases.append([charts,run(good,charts)])
        data=[cases,run(starter,initial),run('def pilot():\n    for i in range(8): right()',initial),
              run('def pilot():\n    pass',initial)]
        script=model+'const [cases,starter,blocked,empty]='+json.dumps(data)+';'+"""
const assert=require('node:assert/strict'),base=crossings.radar.maps;
assert.deepEqual(tideResults(starter,base).map(t=>t.passed),[true,false,false,false,false]);
assert.equal(tideResults(blocked,base)[1].frames.at(-1).error,'rock');
assert.equal(tideResults(blocked,base)[0].frames.at(-1).error,'edge');
assert(tideResults(empty,base).every(t=>t.error.includes('pilot')));
for(const [maps,rows] of cases){
 for(const [j,t] of tideResults(rows,maps).entries()){
  const r=maps[j];let pos=r.start;
  assert(t.passed);
  assert.equal(t.frames.length,4+r.rocks.length);
  const readings=t.frames.map(f=>{
   const sensor=radarScan(r,pos);
   pos=f.pos;
   return (sensor.clear?'True':'False')+' '+(sensor.docked?'True':'False')
  });
  assert.equal(t.output,readings.join('\\n'));
  assert(radarScan(r,pos).docked);
 }
}
for(const [i,r] of shuffleRadar(base).entries()){
 assert.equal(r.end,base[i].end);
 if(i)assert.notDeepEqual(r.rocks,base[i].rocks)
}
"""
        subprocess.run(['node'],input=script.encode('utf8'),check=True)

    def test_changing_tides(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('const mailKey='):page.index('let mailCamera=')]
        worker=(p.ROOT/'orchid-worker.js').read_text(encoding='utf8')
        runner=worker.split('const orchidRunner=String.raw`',1)[1].split('`;',1)[0]
        def run(source):
            scope={'_level':7,'_student':source,'_practice':'null'}
            exec(runner,scope)
            return json.loads(scope['_result'])['rows']
        starter=subprocess.check_output(['node'],input=(model+'console.log(tideStarter)').encode()).decode()
        solution="""def deliver(gap):
    print(gap)
    for i in range(3-gap): up()
    for i in range(gap-3): down()
    for i in range(4): right()
    for i in range(3-gap): down()
    for i in range(gap-3): up()
"""
        tests=[run(starter),run(solution),run('def deliver(gap):\n    pass'),
               run('def deliver(gap):\n    print(1//(gap-2))\n    right()')]
        script=model+'const data='+json.dumps(tests)+';'+"""
const assert=require('node:assert/strict');
const [start,good,empty,fail]=data.map(rows=>tideResults(rows));
assert.deepEqual(start.map(t=>t.passed),[false,true,true,false,false]);
assert.equal(start[0].frames.at(-1).error,'rock');
assert.equal(start[0].frames.at(-1).line,5);
for(const [j,t] of good.entries()){
 assert(t.passed);
 assert.equal(t.output,String(j+1));
 assert.equal(t.frames.length,4+2*Math.abs(j-2));
 assert.equal(t.frames.find(f=>f.stamp).pos,j*10+2);
 assert.equal(t.frames.at(-1).pos,24)
}
assert(empty.every(t=>!t.passed&&t.error));
assert(fail[1].error.includes('zero'));
assert.equal(fail[2].code,'R');
"""
        subprocess.run(['node'],input=script.encode('utf8'),check=True)

    def test_night_mail_python(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('const mailKey='):page.index('let mailCamera=')]
        worker=(p.ROOT/'orchid-worker.js').read_text(encoding='utf8')
        runner=worker.split('const orchidRunner=String.raw`',1)[1].split('`;',1)[0]
        def run(source,laps):
            scope={'_level':6,'_student':source,'_practice':json.dumps({'laps':laps})}
            exec(runner,scope)
            return json.loads(scope['_result'])
        solutions=['UU','UURR','RRUUUURR','RRUU','RU','UULDLU']
        generator=model+"""
console.log(JSON.stringify(mailRoutes.map((r,i)=>[r.laps,
 mailSource(i,solutions[i]),mailStarter(i)])))
"""
        cases=json.loads(subprocess.check_output(['node'],input=(
            'const solutions='+json.dumps(solutions)+';'+generator).encode('utf8')))
        rows=[]
        for laps,solution,starter in cases:
            result=run(solution,laps)['rows']
            if laps>1:
                self.assertEqual(result[1]['moves'],[])
                self.assertEqual(result[2]['moves']*laps,result[0]['moves'])
            self.assertEqual(result[0]['moves'][0][1],3 if laps>1 else 2)
            rows.append([result,run(starter,laps)['rows']])
        constant=run(cases[4][1].replace('range(laps)','range(3)'),3)['rows']
        self.assertIn('error',run('def deliver():\n    east()',1))
        self.assertIn('error',run('def deliver():\n    import os',1))
        self.assertIn('error',run('def deliver():\n    for i in range(14):\n        up()',1)['rows'][0])
        self.assertIn('error',run('def deliver():\n    up()',4))
        script=model+'const results='+json.dumps(rows)+';const fixed='+json.dumps(constant)+';'+"""
const assert=require('node:assert/strict');
for(const [i,[solution,starter]] of results.entries()){
 const r=mailRoutes[i],good=mailReplay(r,solution),bad=mailReplay(r,starter);
 assert(good.frames.at(-1).won);
 assert.equal(good.frames.length,r.size*r.laps);
 assert(!bad.frames.at(-1).won);
 assert(good.frames.every(f=>f.line>1))
}
const wrong=mailReplay(mailRoutes[4],fixed);
assert(!wrong.frames.at(-1).won);
assert(wrong.issue.includes('deliver(0)'));
assert(mailReplay(mailRoutes[0],[{moves:[]}]).error);
"""
        subprocess.run(['node'],input=script.encode('utf8'),check=True)

    def test_night_mail(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('const mailKey='):page.index('let mailCamera=')]
        script=model+"""
const assert=require('node:assert/strict');
const solutions=['UU','UURR','RRUUUURR','RRUU','RU','UULDLU'];
assert.equal(mailRoutes.length,6);
for(const [i,r] of mailRoutes.entries()){
 const route=[r.start,r.end,...r.mail,...r.rocks];
 assert.equal(new Set(route).size,route.length);
 assert(route.every(v=>v>=0&&v<=44&&v%10<5));
 const code=solutions[i],trace=mailTrace(r,code);
 assert.equal(trace.length,r.size*r.laps);
 assert.equal(trace.at(-1).pos,r.end);
 assert(trace.at(-1).won);
 assert.equal(trace.filter(f=>f.stamp).length,r.mail.length);
 assert(trace.every((f,j)=>!f.error&&f.lap===1+Math.floor(j/code.length)&&f.index===j%code.length));
 assert(!mailTrace(r,code.slice(1)).at(-1).won);
 assert.deepEqual(mailTrace(r,code+'U'),[]);
}
const first=mailRoutes[0];
assert.deepEqual(mailTrace(first,'X'),[]);
assert.deepEqual(mailTrace(first,''),[]);
assert.equal(mailTrace(first,'UR').at(-1).error,'rock');
assert.equal(mailTrace(first,'DU').length,1);
assert.equal(mailTrace(first,'DU')[0].error,'edge');
assert.equal(mailTrace({...first,mail:[10]},'UU').at(-1).won,false);
assert.equal(mailTrace(mailRoutes[1],'L')[0].pos,40);
assert.equal(mailAddress(44),'E5');
assert.equal(nextMail(63),-1);
assert.equal(nextMail(15),4);
assert.equal(nextMail(62,5),0);
assert.deepEqual(readMail('{'),readMail(null));
assert.deepEqual(readMail('{"done":78,"programs":["UDD",2,"X"]}'),readMail(null));
const saved={done:31,programs:solutions};
assert.deepEqual(readMail(JSON.stringify(saved)),saved);
"""
        subprocess.run(['node'],input=script.encode('utf8'),check=True)

    def test_return_flight(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('const returnKey='):page.index('let round=newRound()')]
        script=model+"""
const assert=require('node:assert/strict');
const answers=[
 ['Take photo','Scan','Lower ramp'],
 ['14','11','17'],
 ['5','3','8'],
 ['Flag for review','No flag under this rule','Flag for review'],
 ['4','4','0'],
 ['8 and 9','3 and 4','5 and 6']
];
for(let i=0;i<6;i++){
 const data=new Set();
 for(let v=0;v<3;v++){
  const card=prediction(i,v);
  data.add(card.data);
  assert.equal(new Set(card.options).size,3);
  assert.equal(card.options[card.right],answers[i][v]);
  assert(card.why);
  for(const k of [0,1,2])if(k!==card.right)assert(card.notes[k]);
 }
 assert.equal(data.size,3);
}
const r=newRound();
assert.equal(markPrediction(r,4),null);
for(let i=0;i<6;i++){
 assert.equal(r.queue[0],i);
 assert(!markPrediction(r,(prediction(i,0).right+1)%3).ok);
 assert.equal(r.queue.at(-1),i);
 assert.deepEqual(readRound(JSON.stringify(r)),r);
}
for(let i=0;i<6;i++){
 assert.equal(roundCase(r,i),1);
 assert(markPrediction(r,prediction(i,1).right).ok);
 assert.deepEqual(readRound(JSON.stringify(r)),r);
 assert.equal(roundCase(r,i),2);
}
assert.equal(r.queue.length,0);
assert.equal(markPrediction(r,1),null);
for(const bad of [null,'{','{}',JSON.stringify({...r,queue:[2,2]}),
 JSON.stringify({...r,queue:[6]}),JSON.stringify({...r,seed:[0]}),
 JSON.stringify({...r,tries:[0,0,0,0,0,0]})])assert.deepEqual(readRound(bad),newRound());
"""
        subprocess.run(['node'],input=script.encode('utf8'),check=True)

    def test_first_flight(self):
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('const expeditions='):page.index('const missionKey=')]
        flight=page[page.index('const flightStops='):page.index('function flightEntry(')]
        script=model+"""
const assert=require('node:assert/strict');
const db=new Map(),localStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)};
"""+flight+"""
assert.equal(flightStops.length,6);
assert.equal(nextLight(),0);
assert.equal(flightStops[0][0],0);
assert.deepEqual(flightStops.slice(1).map(([k],i)=>voyages[i+1][k].name),
                 ['bake','near','flag','trips','edges']);
for(let mask=0;mask<64;mask++){
 litStops=readLights(String(mask));
 const left=Array.from({length:6},(_,i)=>i).filter(i=>!(mask&(1<<i)));
 assert.equal(nextLight(),left[0]??-1);
 assert.equal(lightCount(),6-left.length);
}
for(const invalid of [null,'','-1','64','x','2.2','[1]'])assert.equal(readLights(invalid),0);
litStops=0;
for(const i of [3,3,0,4,1,5,2]){
 lightStop(i);
 assert.equal(flightPath(i,true),'first-flight/'+(i+1)+'/python');
 assert.equal(flightPath(i),'first-flight/'+(i+1));
 assert.equal(readLights(db.get(lightKey)),litStops);
}
assert.equal(nextLight(),-1);
assert.deepEqual([...db.keys()],['atlas-lanterns-v1']);
localStorage.getItem=()=>{throw Error('storage blocked')};
litStops=0;lightStop(0);
assert.equal(nextLight(),1);
assert.equal(lightStored,false);
"""
        subprocess.run(['node'],input=script.encode('utf8'),check=True)

    def test_realm_expeditions(self):
        """Exercise every practice case, both engines and the actual Python starters."""
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('const expeditions='):page.index('const missionKey=')]
        routes=re.search(r'const routeNames=\[.*?\];',page).group()
        script=routes+model+"""
const assert=require('node:assert/strict');
const results=[];
for(let i=1;i<=5;i++){
 assert.equal(voyages[i].length,5);
 for(const [j,t] of voyages[i].entries()){
  assert(t.cases.length>=4);
  for(let s=0;s<4;s++){
   const v=t.cases[s],g=expeditionGame(t,v,s);
   const {kind,answer,labels}=g;
   assert.deepEqual(readExpedition(expeditionRoute(i,j,s,true)),{i,k:j,s,python:true});
   assert(t.trace(v).length);
   let candidates=[];
   if(kind==='dial')candidates=Array.from({length:g.max+1},(_,k)=>[k]);
   else if(kind==='choice')candidates=labels.map((_,k)=>[k]);
   else if(kind==='sequence'){
    assert(answer.every(k=>labels[k]));
    candidates=[[],answer];
   }else{
    for(let mask=0;mask<2**labels.length;mask++)candidates.push(labels.flatMap((_,k)=>mask&(1<<k)?[k]:[]));
   }
   const matches=candidates.filter(x=>expeditionScore(t,v,g,x)[0]);
   assert(matches.length&&matches.length<candidates.length,t.name+' sample '+s);
  }
  results.push({name:t.name,starter:expeditionStarter(t),tests:t.cases.map(v=>[v,t.target(...v)])});
 }
}
for(const route of ['mission/parcel-moon','mission/starfall-spires/0/1','mission/cloud-armada/1/7','mission/nope','mission/sunken-keep/4/1/other'])assert.equal(readExpedition(route),null);
console.log(JSON.stringify(results));
"""
        exercises=json.loads(subprocess.check_output(['node'],input=script.encode('utf8')))
        self.assertEqual(len(exercises),25)
        worker=(p.ROOT/'orchid-worker.js').read_text(encoding='utf8')
        runner=worker.split('const orchidRunner=String.raw`',1)[1].split('`;',1)[0]
        solutions=[
            'jade + gold','pieces',
            'tray + gifts','cakes // capacity','cakes % tables',
            'abs(fruit - sample)','middle(abs(target-a),abs(target-b),abs(target-c),abs(target-d),abs(target-e))',
            'mangoes > pears','total-errors','100*correct // total',
            'last-first+1','expected_sum-received_sum','asks_code==1 or login_link==1',
            'roster==1 and cleared==1','seats-booked',
            'ferries*size','(people+seats-1)//seats','limit-used','a1+a2<b1+b2','middle(a,b,c,d,e)',
            'beginners==2 and experts==2','1<=group<=limit',
            'value==low-1 or value==low or value==high or value==high+1',
            '(reading>=threshold)!=(lit==1)','after-before'
        ]
        for spec,answer in zip(exercises,solutions,strict=True):
            starter=spec.pop('starter')
            code=starter.splitlines()[0]+'\n    return '+answer
            if spec['name']=='grow':
                code=starter.replace('pieces + 2','pieces * 2')
            if spec['name']=='bake':
                code=starter.replace('2 + gifts','2').replace('return tray','return tray + gifts')
            for program,expected in [(starter,False),(code,True)]:
                scope={'_level':5,'_student':program,'_practice':json.dumps(spec)}
                exec(runner,scope)
                result=json.loads(scope['_result'])
                self.assertIn('rows',result,(program,result))
                self.assertEqual(all(row['pass'] for row in result['rows']),expected,program)


    def test_orchid_python(self):
        page=(p.ROOT/'orchid-worker.js').read_text(encoding='utf8')
        runner=page.split('const orchidRunner=String.raw`',1)[1].split('`;',1)[0]
        def run(level, source, inputs=None):
            scope={'_level':level,'_student':source,'_practice':json.dumps(inputs)}
            exec(runner,scope)
            return json.loads(scope['_result'])
        solutions=[
            'def radio():\n    scan()\n    lock()\n    send()',
            'def charge(stored, cells):\n    units = cells + stored\n    return units',
            'def ready(power):\n    return not power < 8',
            'def ignite(total):\n    i = 0\n    while i < total:\n        light(i)\n        i += 1',
            'def count(n):\n    print(n)\n    ping(n)\n    if n:\n        count(n-1)'
        ]
        for level, source in enumerate(solutions):
            rows=run(level,source)['rows']
            self.assertTrue(rows and all(r['pass'] for r in rows),rows)
        self.assertEqual(rows[0]['output'],'3\n2\n1\n0')
        for level,inputs in enumerate([[3],[12,0],[16],[8],[8]]):
            source=solutions[level]
            if level==0:
                self.assertFalse(run(level,source,inputs)['rows'][0]['pass'])
                source=source.replace('scan()', 'for i in range(3): scan()')
            rows=run(level,source,inputs)['rows']
            self.assertTrue(all(r['pass'] for r in rows),rows)
            self.assertEqual(rows[0]['name'],['radio()','charge(12, 0)','ready(16)','ignite(8)','count(8)'][level])
            self.assertEqual(len(set(r['name'] for r in rows)),len(rows))
        self.assertFalse(all(r['pass'] for r in run(2,'def ready(p): return p>8',[10])['rows']))
        for invalid in [[9],[-1],[True],['3'],[2,3],[]]:
            self.assertIn('error',run(4,solutions[4],invalid))
        for level,source in enumerate([
            'def radio():\n    lock()\n    scan()\n    send()',
            'def charge(a,b): print(a+b)',
            'def ready(p): return p > 8',
            'def ignite(n):\n    for i in range(n+1): light(i)',
            'def count(n):\n    ping(n)\n    count(n)'
        ]):
            rows=run(level,source)['rows']
            self.assertFalse(all(r['pass'] for r in rows))
        for bad in ['import js','return scan.__class__','open(1)','def radio( pass','while']:
            self.assertIn('error',run(0,'def radio(): '+bad))
        self.assertIn('Line 1',run(0,'def radio() scan()')['error'])

    def test_orchid_repairs(self):
        """Check that exactly one preset repairs each system and equivalent expressions work."""
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('const repairs=['):page.index('function rescueScene(')]
        script=model+"""
const assert=require('node:assert/strict');
assert.deepEqual(repairs.map(r=>r.topic),['steps','python','decisions','loops','recursion']);
const success=(i,expr)=>testRepair(i,expr).every(row=>row.pass);
for(const bad of ['practice/unknown','practice/countdown/9','practice/antenna/0','practice/shield/-1',
  'practice/power/3','practice/engines/1,2','practice/power/1,13','practice/shield/5/python/script'])
  assert.equal(readDrill(bad),null);
for(const [i,args] of [[0,[3]],[1,[12,0]],[2,[8]],[3,[0]],[4,[8]]]){
  const spec=drillSpec(i,args);
  for(const python of [false,true])
    assert.deepEqual(readDrill(drillRoute(i,args,python)),{id:i,args,python});
  assert.equal(spec.picks.filter(s=>testRepair(i,s,spec).every(r=>r.pass)).length,1);
  if(i)assert.deepEqual(spec.tests[0],args);
}
assert.equal(drillSpec(0,[2]).picks[2],'scan()|scan()|lock()|send()');
assert.deepEqual(readDrill('practice/countdown/python'),{id:4,args:[4],python:true});
const repairsMade=repairs.map((r,i)=>r.picks.filter(s=>success(i,s)));
assert.deepEqual(repairsMade,[['scan()|lock()|send()'],['stored + cells'],['power >= 8'],['total'],['n - 1']]);
assert(success(1,'(cells + stored)'));
assert(success(2,'7 < power'));
assert(success(3,'total * 1'));
assert(success(4,'-1+n'));
assert(!success(4,'n - 2'));
assert(!success(4,'n + 1'));
assert(testRepair(4,'n').some(row=>row.got.includes('stopped')));
assert(success(2,'power > 7'));
assert(!success(2,'power > 8'));
for(const s of ['','(n','n ** 2','foo()','n; n','invalid','n / 0','n = 1','n'.repeat(49)])
  assert.throws(()=>flightExpression(s,{n:1}));
assert.throws(()=>testRepair(3,'99'));
console.log(JSON.stringify(repairs.map((r,i)=>testRepair(i,repairsMade[i][0]))));
"""
        logs=json.loads(subprocess.check_output(['node'],input=script.encode('utf8')))
        self.assertEqual([r['got'] for r in logs[1]],[str(s+c) for s,c in [(3,2),(4,0),(1,5)]])
        self.assertEqual([r['got'] for r in logs[2]],[str(p>=8) for p in (7,8,9)])
        self.assertEqual([r['got'] for r in logs[3]],[str(list(range(n))) for n in (3,1,4)])
        self.assertEqual([r['got'] for r in logs[4]],[str(list(range(n,-1,-1))) for n in (3,1,0,5)])

    def test_python_trace(self):
        """Compare every displayed trace with the calls and returns of its Python example."""
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        model=page[page.index('function traceCount('):page.index('function traceLink(')]
        script=model+"""
const runs=[];
for(const step of [1,2]){
  for(let n=0;n<=5;n++)runs.push(traceCount(n,step));
}
for(const args of [[-1,1],[2.5,1],[6,1],[3,0]])require('node:assert/strict').throws(()=>traceCount(...args),RangeError);
console.log(JSON.stringify(runs))
"""
        traces=json.loads(subprocess.check_output(['node'],input=script.encode('utf8')))
        for step in [1,2]:
            for start in range(6):
                with self.subTest(step=step,start=start):
                    stack=[]
                    expected=[]
                    def record(action,n,line,value=None):
                        expected.append((action,n,line,value,stack.copy()))
                    def count(n):
                        stack.append(n)
                        record('call',n,2)
                        if n==0:
                            record('base',n,3,0)
                            stack.pop()
                            return 0
                        record('wait',n,4)
                        answer=step+count(n-1)
                        record('return',n,4,answer)
                        stack.pop()
                        return answer
                    record('start',start,5)
                    result=count(start)
                    record('print',start,5,result)
                    actual=traces.pop(0)
                    self.assertEqual(expected,[(e['action'],e['n'],e['line'],e['value'],e['stack']) for e in actual])
                    self.assertEqual(result,step*start)
        self.assertFalse(traces)

    def test_companion_coverage(self):
        """Each topic has distinct choices and two clues. Each realm has two kinds of support."""
        page=(p.ROOT/'atlas.html').read_text(encoding='utf8')
        data=[]
        for name in ['topics','checks','miniHints','labHints','insights']:
            declaration=re.search(r'^const '+name+r'=.*?;\s*$',page,re.M|re.S)
            self.assertIsNotNone(declaration,name)
            data.append(declaration.group())
        script='\n'.join(data)+"""
const assert=require('node:assert/strict');
assert.deepEqual(Object.keys(checks).sort(),topics.map(t=>t[0]).sort());
for(const [key,choices] of Object.entries(checks)){
  assert.equal(choices.length,5,key);
  assert.equal(new Set(choices).size,5,key);
  assert(choices.every(s=>typeof s==='string'&&s.trim()),key);
}
for(const list of [miniHints,labHints,insights])assert.equal(list.length,6);
for(const pair of labHints)assert.equal(new Set(pair).size,2);
"""
        subprocess.run(['node'],input=script.encode('utf8'),check=True)

    def test_catalog(self):
        for name in p.CATALOG:
            self.assertRegex(name,p.NAME)
            self.assertNotEqual('world',name)

    def test_exclusions(self):
        self.assertTrue(p.selected('ch01/index.html',100))
        for filename in ['answer.pdf','_build/old.html','foo.docx','vendor/module.js','private.md']:
            self.assertFalse(p.selected(filename,120))
        self.assertFalse(p.selected('huge.js',500001))

    def test_sanitised_summary(self):
        with tempfile.TemporaryDirectory() as folder,patch.object(p,'CATALOG',['example']):
            f=Path(folder)/'sample.html'
            f.write_text('<html lang="en"><title>Private passage</title><a href="missing.html">Wrong</a></html>')
            report=p.summarise({'example':HEAD},[('example','sample.html',f)],'demo')
            self.assertEqual(report['projects'][0]['error'],1)
            self.assertEqual(set(report['projects'][0]),{'sha','name','date','files','html','review','dynamic','error'})
            p.publish(report,Path(folder)/'site')
            site=Path(folder)/'site'
            self.assertEqual({x.name for x in site.iterdir()},
                             {'index.html','dashboard.html','summary.json','world-2027.mp3','python-to-recursion.mp4','trail-poster.jpg','share.jpg','orchid-worker.js','lesson-worker.js','teacher.html'})
            atlas=(site/'index.html').read_text(encoding='utf8')
            self.assertIn('<meta name="world-revision" content="demo">',atlas)
            self.assertIn('const selectedProjects=["example"]',atlas)
            for name in p.PUBLIC_ASSETS:
                self.assertIn(name,atlas)
                self.assertEqual((p.ROOT/name).read_bytes(),(site/name).read_bytes())
            self.assertIn("video.preload='none'",atlas)
            self.assertIn("media-src 'self'",atlas)
            self.assertIn("if(route==='start')return startTour()",atlas)
            self.assertNotIn('dashboard.html',atlas)
            self.assertEqual((site/'dashboard.html').read_bytes(),(p.ROOT/'index.html').read_bytes())
            self.assertIn('href="./"',(site/'dashboard.html').read_text(encoding='utf8'))
            for private in ['sample.html','missing.html','Private passage',str(folder)]:
                self.assertNotIn(private,json.dumps(report))

    def test_unselected_atlas_entry_refused(self):
        with tempfile.TemporaryDirectory() as folder, self.assertRaises(ValueError):
            p.publish({'projects':[{'name':'unselected'}]}, Path(folder))

    def test_topics_stay_with_selected_repositories(self):
        with tempfile.TemporaryDirectory() as folder:
            f=Path(folder)/'index.html'
            f.write_text('<title>Welcome</title>')
            paths=['index.html','goto/invite/index.html','other/index.html','staffa.html']
            self.assertEqual(p.learning_pages([('computingsg.github.io',path,f) for path in paths]),[['','Welcome','']])
            f.write_text('<title>Invite</title><meta http-equiv="refresh" content="0">')
            self.assertEqual(p.learning_pages([('h2book','start/index.html',f)]),[])


    def test_online_lessons_only(self):
        with tempfile.TemporaryDirectory() as folder:
            f=Path(folder)/'lesson.html'
            for tag in ['<iframe src="book.PDF#page=3"></iframe>','<object type="application/pdf"></object>',
                        '<script>location.replace("book.pdf")</script>','<embed src="book.pdf">']:
                f.write_text('<title>Book</title>'+tag)
                self.assertEqual(p.learning_pages([('h2book','lesson.html',f)]),[])
            f.write_text('<title>Online lesson</title><button>Try it</button>')
            self.assertEqual(p.learning_pages([('h2book','lesson.html',f),('h2book','book.pdf',f)]),
                             [['h2book/lesson.html','Online lesson','']])


    def test_map_metadata_only(self):
        with tempfile.TemporaryDirectory() as folder,patch.object(p,'CATALOG',['example']):
            f=Path(folder)/'page.html'
            f.write_text('<title>Card tricks</title><h1>Count <b>cards</b></h1>Detailed solution')
            inputs=[('example',path,f) for path in ['play/index.html','answers.html',
                'staff/index.html','draft/demo.html','../bad.html','admin/index.html','notes.pdf','keys/a.html']]
            inputs.append(('unselected','index.html',f))
            self.assertEqual(p.learning_pages(inputs),[['example/play/','Card tricks','Count cards']])
            f.write_text('<meta name="robots" content="noindex"><title>Hidden</title>')
            self.assertEqual(p.learning_pages(inputs),[])

    def test_map_escapes_title_in_script(self):
        with tempfile.TemporaryDirectory() as folder,patch.object(p,'CATALOG',['example']):
            f=Path(folder)/'page.html'
            f.write_text('<title>&lt;/script&gt;Card game</title>')
            site=Path(folder)/'site'
            p.publish({'projects':[{'name':'example'}]},site,[('example','play.html',f)])
            page=(site/'index.html').read_text(encoding='utf8')
            self.assertNotIn('</script>Card game',page)
            self.assertIn(r'\u003c/script>Card game',page)
            self.assertNotIn('dashboard.html',page)

    def test_partial_report_refused(self):
        with self.assertRaises(ValueError):
            p.summarise({},[],'bad')

    def test_update_fingerprint(self):
        first=p.fingerprint({'example':HEAD},'one')
        self.assertNotEqual(first,p.fingerprint({'example':dict(HEAD,sha='b'*40)},'one'))
        self.assertNotEqual(first,p.fingerprint({'example':HEAD},'two'))

    def test_reuse_and_refresh(self):
        with tempfile.TemporaryDirectory() as folder,patch.object(p,'CACHE',Path(folder)):
            def fake(name,sha,root):
                root.mkdir()
                src=b'<p>page</p>'
                key=p.sources.gitid(src)
                (root/key).write_bytes(src)
                p.sources.dump(root/'files.json',[['index.html',key]])
            with patch.object(p,'download',side_effect=fake) as get:
                p.obtain(('example',HEAD))
                p.obtain(('example',HEAD))
                self.assertEqual(get.call_count,1)
                p.obtain(('example',dict(HEAD,sha='c'*40)))
                self.assertEqual(get.call_count,2)

    def test_schedule_skips_identical_publication(self):
        from io import BytesIO
        import os
        with tempfile.TemporaryDirectory() as folder,patch.object(p,'CATALOG',['example']),patch.object(p,'PLAN',Path(folder)/'plan.json'),patch.object(p,'public_head',return_value=HEAD):
            dst=Path(folder)/'outputs'
            old={'projects':[dict(HEAD,name='example')],'revision':p.fingerprint({'example':HEAD},'code')}
            with patch.dict(os.environ,GITHUB_SHA='code',GITHUB_EVENT_NAME='schedule',GITHUB_OUTPUT=str(dst)):
                with patch('urllib.request.urlopen',return_value=BytesIO(json.dumps(old).encode())):
                    p.plan()
                    self.assertIn('update=no',dst.read_text())

    def test_timer_change_detection(self):
        from io import BytesIO
        import os
        with tempfile.TemporaryDirectory() as folder,patch.object(p,'CATALOG',['example']),patch.object(p,'PLAN',Path(folder)/'plan.json'),patch.object(p,'public_head',return_value=HEAD):
            dst=Path(folder)/'outputs'
            old={'projects':[dict(HEAD,name='example')],'revision':p.fingerprint({'example':HEAD},'code')}
            for timer,summary,update in [('true',old,'no'),('true',dict(old,revision='stale'),'yes'),('true',{},'yes'),('false',old,'yes')]:
                with self.subTest(timer=timer,update=update),patch.dict(os.environ,GITHUB_SHA='code',GITHUB_EVENT_NAME='workflow_dispatch',WORLD_TIMER=timer,GITHUB_OUTPUT=str(dst)):
                    dst.write_text('')
                    with patch('urllib.request.urlopen',return_value=BytesIO(json.dumps(summary).encode())) as read:
                        p.plan()
                        self.assertEqual(read.called,timer=='true')
                        self.assertIn('update='+update,dst.read_text().splitlines())

    def test_timer_replays_real_ibcs_change_and_repairs_inconsistent_report(self):
        from io import BytesIO
        import os
        before={'sha':'591752e13b790fb1c8193c306ad4221f7af18f88','date':'2026-12-31T05:08:52+00:00'}
        after={'sha':'3c3d42489c1e0565945b1aae3193d0fedda99d7f','date':'2026-12-31T07:50:09+00:00'}
        heads={'ibcs':before,'other':HEAD}
        with tempfile.TemporaryDirectory() as folder,patch.object(p,'CATALOG',list(heads)),patch.object(p,'PLAN',Path(folder)/'plan.json'),patch.object(p,'public_head',side_effect=heads.get):
            dst=Path(folder)/'outputs'
            def snapshot():
                return {'projects':[dict(v,name=k) for k,v in heads.items()],'revision':p.fingerprint(heads,'code')}
            def check(report,expected):
                dst.write_text('')
                with patch.dict(os.environ,GITHUB_SHA='code',GITHUB_EVENT_NAME='workflow_dispatch',WORLD_TIMER='true',GITHUB_OUTPUT=str(dst)),patch('urllib.request.urlopen',return_value=BytesIO(json.dumps(report).encode())):
                    p.plan()
                self.assertIn('update='+expected,dst.read_text().splitlines())
                self.assertEqual(json.loads(p.PLAN.read_text())['heads'],heads)
            old=snapshot()
            check(old,'no')
            heads['ibcs']=after
            check(old,'yes')
            current=snapshot()
            check(current,'no')
            check(dict(current,projects=old['projects']),'yes')
            check(dict(current,projects=[current['projects'][0]]*2),'yes')

    def test_timer_guard_and_recovery(self):
        timer=(p.ROOT/'.github/workflows/world-timer.yml').read_text(encoding='utf8')
        monitor=(p.ROOT/'.github/workflows/monitor.yml').read_text(encoding='utf8')
        self.assertIn('deployment: false',timer)
        self.assertIn('world-monitor-timer',timer)
        self.assertLess(timer.index('age < 720'),timer.index('world-timer.yml/dispatches'))
        self.assertEqual(timer.count('world-timer.yml/dispatches'),1)
        self.assertIn('inputs[timer]=true',timer)
        self.assertIn('WORLD_TIMER: ${{ inputs.timer }}',monitor)
        self.assertNotIn('!inputs.timer',monitor.split('  recover-timer:')[1])
        self.assertIn('7,22,37,52 * * * *',monitor)

    def test_timer_recovery_scenarios(self):
        from textwrap import dedent
        from unittest.mock import Mock
        monitor=(p.ROOT/'.github/workflows/monitor.yml').read_text(encoding='utf8')
        code=dedent(monitor.split('  recover-timer:')[1].split('run: |',1)[1])
        scope={'__name__':'test'}
        exec(compile(code,'recovery','exec'),scope)
        done={'status':'completed','created_at':'1970-01-01T00:00:00Z'}
        old=[done]
        running=[{'status':'in_progress'}]
        waiting=[{'status':'waiting'}]
        for history,n_calls,fail in [
            ([waiting],0,False),([running,waiting],0,False),
            ([running,old,old],1,False),([[],[]],1,False),
            ([old,waiting],0,False),([ValueError(),waiting],0,False),
            ([running]*5,0,True),([ValueError()]*5,0,True),
            ([[dict(done,created_at='1970-01-01T00:14:59Z')]],0,True),
        ]:
            with self.subTest(history=history):
                post=Mock()
                args=(Mock(side_effect=history),post,Mock(),lambda:900)
                if fail:
                    with self.assertRaises((ValueError,RuntimeError)):
                        scope['recover'](*args)
                else:
                    scope['recover'](*args)
                self.assertEqual(post.call_count,n_calls)

    def test_only_deployment_is_serialised(self):
        workflow=(p.ROOT/'.github/workflows/monitor.yml').read_text(encoding='utf8')
        before,after=workflow.split('\n  deploy:',1)
        deploy,verify=after.split('\n  verify-live:',1)
        self.assertNotIn('concurrency:',before+verify)
        self.assertIn('concurrency:',deploy)
        self.assertIn('"$current" == "$GITHUB_SHA"',deploy)
        self.assertIn('"$revision" == "$PLANNED"',deploy)
        self.assertIn("if: steps.fresh.outputs.publish == 'true'",deploy)
        self.assertIn("if: needs.deploy.outputs.published == 'true'",verify)
