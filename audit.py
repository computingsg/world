"""Computing.sg quality checks. Run with --help for collection and release modes."""
from pathlib import Path
import argparse, json, hashlib, csv, sys, re, subprocess, collections
from datetime import date
from zipfile import BadZipFile
from xml.etree.ElementTree import ParseError
import sources, books, webchecks, assessment, curriculum, verify

def digest(b):return hashlib.sha256(b).hexdigest()
def fingerprint(item):
    return digest(json.dumps([item[k] for k in ('collection','path','rule','location','evidence')],ensure_ascii=False).encode())[:20]
def compare(r,old):
    before={x['id']:x for x in old['issues']}
    current={x['id'] for x in r['issues']}
    for x in r['issues']:x['state']='existing' if x['id'] in before else 'new'
    key=lambda x:(x['collection'],x['path'])
    a={key(x):x['sha256'] for x in old['resources']}
    b={key(x):x['sha256'] for x in r['resources']}
    return dict(added=['/'.join(k) for k in sorted(b.keys()-a.keys())],
                changed=['/'.join(k) for k in sorted(a.keys()&b.keys()) if a[k]!=b[k]],
                removed=['/'.join(k) for k in sorted(a.keys()-b.keys())],
                not_seen=[x for k,x in before.items() if k not in current and key(x) in b],
                unverified=[x for k,x in before.items() if key(x) not in b],
                checked_less={k:[v,r['stats'].get(k,0)] for k,v in old['stats'].items()
                              if k not in ('unchecked_links','scripts_skipped','cells_skipped') and r['stats'].get(k,0)<v})
def scan(args):
    lock=json.loads(args.lock.read_text(encoding='utf8')) if args.snapshot else None
    files,site,meta,missing=sources.collect(args.books,args.repos,args.scope,lock)
    if not files and not any(p for _,_,p in site):raise ValueError('No content found. Check --books or --repos.')
    issues=[];stats={}
    def emit(n,p,rule,severity,loc,evidence,fix):
        x=dict(collection=n,path=p,rule=rule,severity=severity,location=loc,evidence=evidence,fix=fix,state='baseline')
        x['id']=fingerprint(x);issues.append(x)
    print('Reading books',flush=True)
    pages=books.scan_books([a for a in files if a[2].suffix.lower()=='.pdf'],emit)
    stats.update(books.last_stats)
    stats['pdf_files']=len(pages);stats['pdf_pages']=sum(map(len,pages.values()))
    for n,p,f in files:
        if f.suffix.lower()=='.docx':
            try:pages[n,p]=curriculum.docx(f)
            except (ValueError,KeyError,ParseError,BadZipFile,OSError) as e:
                emit(n,p,'DOCX.read','error','Document',type(e).__name__,'Check the manuscript file and export again.')
    outcomes=curriculum.crosswalk(pages,emit)
    stats['h2_mapped']=sum(1 for r in outcomes if r['syllabus'] and r['objectives'] and r['index'])
    print('Checking links and assessment banks',flush=True)
    pages.update(webchecks.scan_web(site,emit,complete={k for k,v in meta.items() if v['complete']},stats=stats))
    stats.update(assessment.scan_assessment(site,emit))
    print('Testing source files',flush=True)
    stats.update(verify.scan(site,emit))
    if stats.get('scripts_skipped'):missing.append('JavaScript syntax checks require Node.js')
    index=curriculum.indexer();resources=[]
    print('Indexing topic evidence',flush=True)
    for n,p,f in files+site:
        if not f:continue
        with f.open('rb') as stream:h=hashlib.file_digest(stream,'sha256').hexdigest()
        units=pages.get((n,p),[])
        resources.append(dict(collection=n,path=p,role=curriculum.role(p),sha256=h,
                              pages=len(units) if p.lower().endswith('.pdf') else 0,
                              topics=index(units)))
    stats['html_files']=sum(x['path'].lower().endswith(('.htm','.html')) for x in resources)
    stats['site_files']=sum(1 for n,p,f in site if f)
    stats['site_paths']=len(site)
    stats['manuscripts']=sum(x['path'].lower().endswith('.docx') for x in resources)
    browser=None
    if args.browser:
        tmp=args.out/'static.json';sources.dump(tmp,issues)
        target=args.out/'browser.json'
        subprocess.run(['node',str(sources.BASE/'browser.cjs'),str(args.repos),str(tmp),str(target)],check=True,timeout=240)
        browser=json.loads(target.read_text(encoding='utf8'))
        if not browser['test']['passed']:
            emit('h2book','ch05/index.html','UI.recursion','review','Controls','Recursion trace did not pass the four actions.','Check browser.json for missing scripts and disabled state transitions.')
        resolved={f'No static anchor "{i}" in {row["page"]}.' for row in browser['records'] for i in row['matched']}
        distinct={f'No static anchor "{i}" in {row["page"]}.' for row in browser['records'] for i in row.get('distinct',[])}
        stats['distinct_route_links']=sum(x['rule']=='WEB.ANCHOR' and x['evidence'] in distinct for x in issues)
        stats['rendered_anchor_links']=sum(x['rule']=='WEB.ANCHOR' and x['evidence'] in resolved for x in issues)
        issues=[x for x in issues if x['rule']!='WEB.ANCHOR' or x['evidence'] not in resolved|distinct]
    issues.sort(key=lambda x:('error review info'.index(x['severity']),x['collection'],x['path'],x['rule'],x['location']))
    return dict(version=1,date=args.date,collections=meta,resources=resources,issues=issues,stats=stats,
                outcomes=outcomes,missing=missing,browser=browser,delta=None)

def output(data,out):
    sources.dump(out/'report.json',data)
    for group in ('issues','resources','outcomes'):
        with (out/(group+'.csv')).open('w',newline='',encoding='utf-8-sig') as f:
            if data[group]:
                fields=sorted(data[group][0])
                w=csv.DictWriter(f,fieldnames=fields);w.writeheader()
                for row in data[group]:
                    def cell(v):
                        s=json.dumps(v,ensure_ascii=False,sort_keys=True) if isinstance(v,(dict,list)) else str(v)
                        return "'"+s if s.lstrip().startswith(('=','+','-','@')) else s
                    w.writerow({k:cell(v) for k,v in row.items()})
    template=(sources.BASE/'dashboard.html').read_text(encoding='utf8')
    payload=json.dumps(data,sort_keys=True,ensure_ascii=True,separators=(',',':')).replace('<',r'\u003c')
    (out/'dashboard.html').write_text(template.replace('/*DATA*/',payload),encoding='utf8',newline='\n')
    counts=collections.Counter(x['rule'] for x in data['issues'])
    print(dict(counts),data['stats'],len(data['missing']),'missing',flush=True)

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--scope',choices=('books','sites','all'),default='all')
    ap.add_argument('--books',type=Path,default=Path.home()/'Downloads',help='Parent of the four book directories')
    ap.add_argument('--repos',type=Path,default=Path('repos'),help='Parent directory of site checkouts')
    ap.add_argument('--snapshot',action='store_true',help='Use the included frozen inventory and verify selected Git blobs')
    ap.add_argument('--lock',type=Path,default=sources.LOCK,help='Inventory file used by --snapshot and --restore')
    ap.add_argument('--restore',action='store_true',help='Fetch public snapshot into --repos and exit')
    ap.add_argument('--browser',action='store_true',help='Run optional Playwright checks on trusted local site sources')
    ap.add_argument('--out',type=Path,default=Path('run'))
    ap.add_argument('--render',type=Path,help='Rebuild outputs from an existing report without scanning')
    ap.add_argument('--baseline',type=Path,help='Previous report.json')
    ap.add_argument('--date',default=date.today().isoformat(),type=lambda d:date.fromisoformat(d).isoformat())
    ap.add_argument('--gate',action='store_true',help='Return 1 for new errors, missing input, removed sources or reduced verification counts')
    args=ap.parse_args()
    if (args.snapshot or args.restore) and not args.lock.exists():ap.error('Run python inventory.py to generate the inventory first')
    if args.restore:return int(sources.restore(args.repos,json.loads(args.lock.read_text(encoding='utf-8'))))
    r=json.loads(args.render.read_text(encoding='utf8')) if args.render else scan(args)
    if args.baseline:r['delta']=compare(r,json.loads(args.baseline.read_text(encoding='utf8')))
    sources.dump(args.out/'report.json',r)
    output(r,args.out)
    if args.gate:
        delta=r['delta'] or {}
        return int(bool(r['missing'] or delta.get('removed') or delta.get('checked_less') or
                 any(x['severity']=='error' and x['state']!='existing' for x in r['issues'])))
    return 0

if __name__=='__main__':sys.exit(main())
