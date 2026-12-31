"""Build a minimal GitHub Pages report using only public repository sources."""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath
import hashlib
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request

import assessment
import sources
import verify
import webchecks

ROOT = Path(__file__).resolve().parent
CATALOG = json.loads((ROOT / 'public-projects.json').read_text(encoding='utf8'))
if not isinstance(CATALOG,list) or not CATALOG or len(set(CATALOG))!=len(CATALOG):
    raise ValueError('Expected a non-empty, unique list of public projects')
CACHE = ROOT / '.public-cache'
SITE = ROOT / '_site'
PLAN = ROOT / '.public-plan.json'
URL = 'https://computing.sg/world/summary.json'
SHA = re.compile('[0-9a-f]{40}')
NAME = re.compile('[a-zA-Z0-9][a-zA-Z0-9_.-]*')
SKIP = {'.git','.github','node_modules','vendor','__pycache__','_build','.venv','venv'}
TYPES = {'.htm','.html','.md','.js','.mjs','.css','.py','.ipynb','.json'}

def retry(op):
    for attempt in range(3):
        try:
            return op()
        except (OSError, subprocess.SubprocessError, ValueError):
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)

def public_head(name):
    if not NAME.fullmatch(name) or name == 'world':
        raise ValueError('Unexpected project name')
    def request():
        raw = subprocess.check_output(['gh','api',f'repos/computingsg/{name}/commits?per_page=1',
                                       '--jq','.[0] | [.sha,.commit.committer.date]'],timeout=45)
        sha,stamp = json.loads(raw)
        if not SHA.fullmatch(sha):
            raise ValueError('Invalid revision')
        return {'sha':sha,'date':datetime.fromisoformat(stamp).astimezone(timezone.utc).isoformat()}
    return retry(request)

def fingerprint(heads, version):
    data = json.dumps([version, heads],sort_keys=True).encode()
    return hashlib.sha256(data).hexdigest()

def plan():
    with ThreadPoolExecutor(max_workers=4) as pool:
        heads = dict(zip(CATALOG, pool.map(public_head,CATALOG)))
    key = fingerprint(heads, os.environ['GITHUB_SHA'])
    same = False
    if os.environ.get('GITHUB_EVENT_NAME') == 'schedule' or os.environ.get('WORLD_TIMER') == 'true':
        try:
            request=urllib.request.Request(URL+'?check='+str(int(time.time())),headers={
                'User-Agent':'ComputingSG-World/1.0 (+https://github.com/computingsg/world)',
                'Accept':'application/json','Cache-Control':'no-cache'})
            with urllib.request.urlopen(request,timeout=15) as response:
                prev = json.loads(response.read(250000))
                # Verify the published rows as well as the report identifier.
                # A partial or stale row must not suppress a repair build.
                rows=prev['projects']
                published={r['name']:{k:r[k] for k in ('sha','date')} for r in rows}
                same = prev['revision']==key and len(rows)==len(heads) and published==heads
                changed=sorted(n for n in heads if published.get(n)!=heads[n])
                if changed:
                    print('Changed public projects:',', '.join(changed))
        except (OSError,ValueError,TypeError,KeyError) as exc:
            print('Published summary unavailable, rebuilding:',type(exc).__name__,getattr(exc,'code',''))
    sources.dump(PLAN,{'heads':heads,'revision':key})
    with open(os.environ['GITHUB_OUTPUT'],'a',encoding='utf8') as f:
        print('update='+('no' if same else 'yes'),file=f)
        print('key='+key,file=f)
    print(f'Checked {len(heads)} default branches. '+('Already published.' if same else 'Refresh needed.'))

def selected(path,size):
    p=PurePosixPath(path)
    return (p.suffix.lower() in TYPES and 0 <= size <= 500000
            and not SKIP.intersection(p.parts)
            and not any(s.startswith('_backup') for s in p.parts)
            and (p.suffix.lower()!='.md' or p.name.lower()=='readme.md'))

def unpack(repo,revision,dest):
    """Read blobs without a worktree. Untrusted names are never used as disk paths."""
    if not SHA.fullmatch(revision):
        raise ValueError('Invalid revision')
    def git(*args):
        return subprocess.check_output(['git','--git-dir',str(repo),*args],timeout=150)
    listing=git('ls-tree','-r','-l','-z',revision)
    rows=[]
    for line in listing.split(b'\0'):
        if not line:continue
        header,raw=line.split(b'\t',1)
        mode,kind,oid,size=header.split()
        if kind!=b'blob': continue
        path=raw.decode('utf8')
        read=mode in (b'100644',b'100755') and selected(path,int(size))
        rows.append([path,oid.decode() if read else None])
    needed=sorted(set(oid for _,oid in rows if oid))
    dest.mkdir(parents=True,exist_ok=True)
    if needed:
        out=subprocess.run(['git','--git-dir',str(repo),'cat-file','--batch'],
                           input=('\n'.join(needed)+'\n').encode(),stdout=subprocess.PIPE,
                           check=True,timeout=120).stdout
        at=0
        for sha in needed:
            end=out.index(b'\n',at)
            oid,kind,size=out[at:end].split()
            at=end+1
            data=out[at:at+int(size)]
            if kind!=b'blob' or oid.decode()!=sha or sources.gitid(data)!=sha:
                raise ValueError('Inconsistent blob')
            (dest/sha).write_bytes(data)
            at+=int(size)+1
    sources.dump(dest/'files.json',rows)

def download(name,sha,folder):
    if not NAME.fullmatch(name) or not SHA.fullmatch(sha):
        raise ValueError('Invalid project or revision')
    with tempfile.TemporaryDirectory() as tmp:
        repo=Path(tmp)/'source.git'
        subprocess.run(['git','init','--bare','-q',str(repo)],check=True)
        subprocess.run(['git','--git-dir',str(repo),'fetch','--quiet','--depth=1','--no-tags',
                        f'https://github.com/computingsg/{name}.git',sha],
                       env={**os.environ,'GIT_TERMINAL_PROMPT':'0'},check=True,timeout=200)
        unpack(repo,sha,folder)

def read_cache(name,folder):
    rows=json.loads((folder/'files.json').read_text(encoding='utf8'))
    inputs=[]
    for path,oid in rows:
        f=None
        if oid:
            suffix=PurePosixPath(path).suffix.lower()
            if not SHA.fullmatch(oid) or suffix not in TYPES:
                raise ValueError('Invalid file record')
            blob=folder/oid
            if sources.gitid(blob.read_bytes())!=oid:
                raise ValueError('Cache verification failed')
            f=folder/(oid+suffix)
            if f.exists(): f.unlink()
            shutil.copyfile(blob,f)
        inputs.append((name,path,f))
    if not inputs:raise ValueError('No project files')
    return inputs

def obtain(item):
    name,head=item
    sha=head['sha']
    if not NAME.fullmatch(name) or not SHA.fullmatch(sha):raise ValueError('Invalid catalog')
    folder=CACHE/name
    if (folder/'revision').is_file() and (folder/'revision').read_text()==sha:
        try:return read_cache(name,folder)
        except (OSError,ValueError,TypeError):pass
    # Only generated subdirectories inside the dedicated workflow cache are replaced.
    if folder.exists():
        if folder.is_symlink() or folder.resolve().parent!=CACHE.resolve():raise ValueError('Unsafe cache folder')
        shutil.rmtree(folder)
    retry(lambda:download(name,sha,folder))
    rows=read_cache(name,folder)
    (folder/'revision').write_text(sha)
    return rows

def summarise(heads,inputs,revision):
    if set(heads)!=set(CATALOG) or {n for n,_,_ in inputs}!=set(heads):
        raise ValueError('Incomplete public inventory')
    counts={n:Counter() for n in heads}
    for n,path,f in inputs:
        if f is not None:
            counts[n]['files']+=1
            if path.lower().endswith(('.html','.htm')):counts[n]['html']+=1
    def emit(n,path,rule,severity,location,evidence,fix):
        # Deliberately discard paths, snippets, answer keys and diagnostics.
        if rule=='WEB.ANCHOR':
            counts[n]['dynamic']+=1
        elif severity in ('error','review'):
            counts[n][severity]+=1
    stats={}
    webchecks.scan_web(inputs,emit,complete=set(heads),stats=stats)
    stats.update(assessment.scan_assessment(inputs,emit))
    stats.update(verify.scan(inputs,emit))
    if stats.get('scripts_skipped'):raise RuntimeError('Node is required')
    return {
        'schema':1,'revision':revision,
        'published':datetime.now(timezone.utc).isoformat(timespec='seconds'),
        'checks':{k:int(stats.get(k,0)) for k in ('local_links_checked','python_files','notebooks',
                   'javascript_blocks','runtime_cases','assessment_items','unchecked_links')},
        'projects':[{'name':name,'sha':head['sha'],'date':head['date'],
                     **{k:counts[name][k] for k in ('files','html','review','error','dynamic')}}
                    for name,head in sorted(heads.items())]
    }

def learning_pages(inputs):
    """Only public site navigation metadata goes into the learning map."""
    rows=[]
    excluded=re.compile(r'(^|[-_./])(answers?|solutions?|keys?|drafts?|private|admin|staff|archive|backup|dist|templates?|tests?|samples?|404|confirm|reviewer|debug|reports?|preview)(?=$|[-_./])',re.I)
    for repo,path,blob in inputs:
        if (repo not in CATALOG or not blob or not NAME.fullmatch(repo)
                or not re.fullmatch(r'(?:[A-Za-z0-9][-A-Za-z0-9_]*/)*[A-Za-z0-9][-A-Za-z0-9_]*\.html?',path)
                or excluded.search(path)):
            continue
        # The main domain also hosts project subpaths and short links.
        if repo=='computingsg.github.io' and path!='index.html':
            continue
        source=blob.read_text(encoding='utf8',errors='replace')
        if re.search(r'<meta\b[^>]*(?:noindex|http-equiv\s*=\s*["\x27]?refresh)',source,re.I):
            continue
        # Keep normal online lessons. Omit embedded document viewers and PDF redirects.
        if re.search(r'<(?:object|embed|iframe)\b[^>]*(?:\.pdf\b|application/pdf)|(?:location(?:\.href)?\s*=|location\.(?:assign|replace)\s*\()[^;\n]{0,256}\.pdf\b',source,re.I):
            continue
        def label(tag):
            m=re.search(r'<'+tag+r'\b[^>]*>(.*?)</'+tag+r'\s*>',source,re.S|re.I)
            if not m:return ''
            value=' '.join(html.unescape(re.sub(r'<[^>]+>',' ',m[1])).split())
            return re.sub(r'\bcomputing[.]sg\b','ComputingSG',value,flags=re.I)[:110]
        title=label('title') or label('h1')
        if not title or re.search(r'\b(answer keys?|answer books?|solutions?|staff only|draft|not found)\b',title,re.I):continue
        prefix='' if repo=='computingsg.github.io' else repo+'/'
        route=prefix+(path[:-10] if path.split('/')[-1]=='index.html' else path)
        rows.append([route,title,label('h1')])
    return sorted(rows)

PUBLIC_ASSETS = ('world-2027.mp3', 'python-to-recursion.mp4', 'trail-poster.jpg', 'share.jpg', 'orchid-worker.js', 'lesson-worker.js', 'teacher.html')

def publish(report,destination,inputs=()):
    destination.mkdir(parents=True,exist_ok=True)
    if set(p.name for p in destination.iterdir())-{'summary.json','index.html','dashboard.html',*PUBLIC_ASSETS}:
        raise ValueError('Unexpected files in output folder')
    if any(p.is_symlink() for p in destination.iterdir()):
        raise ValueError('Refusing linked output files')
    names=[project['name'] for project in report['projects']]
    if set(names)!=set(CATALOG) or any(not NAME.fullmatch(n) for n in names):
        raise ValueError('Invalid Atlas catalogue')
    page=(ROOT/'atlas.html').read_text(encoding='utf8')
    marker='/*PUBLIC_PROJECTS*/null'
    if page.count(marker)!=1:
        raise ValueError('Missing Atlas catalogue marker')
    if page.count('/*ATLAS_INDEX*/[]')!=1:
        raise ValueError('Missing learning page marker')
    pages=json.dumps(learning_pages(inputs),ensure_ascii=True).replace('<',r'\u003c')
    page=page.replace(marker,json.dumps(names)).replace('/*ATLAS_INDEX*/[]',pages)
    # The public digest binds the rendered catalogue to the dashboard snapshot.
    revision=report.get('revision','')
    if revision:
        stamp='<meta name="world-revision" content="'+html.escape(revision,quote=True)+'">'
        page=page.replace('<meta charset="utf-8">','<meta charset="utf-8">'+stamp,1)
    for view in (page,(ROOT/'teacher.html').read_text(encoding='utf8'),(ROOT/'index.html').read_text(encoding='utf8')):
        if re.search(r'\.pdf\b|application/pdf',view,re.I):
            raise ValueError('World must not offer PDF downloads')
    (destination/'index.html').write_text(page,encoding='utf8')
    sources.dump(destination/'summary.json',report)
    # The source dashboard.html is the offline audit template. Keep it private.
    shutil.copyfile(ROOT/'index.html',destination/'dashboard.html')
    for name in PUBLIC_ASSETS:
        asset=ROOT/name
        if asset.is_symlink() or not asset.is_file():
            raise ValueError('Missing or linked public asset')
        shutil.copyfile(asset,destination/name)

def build():
    plan_data=json.loads(PLAN.read_text(encoding='utf8'))
    heads=plan_data['heads']
    if set(heads)!=set(CATALOG) or plan_data['revision']!=fingerprint(heads,os.environ['GITHUB_SHA']):
        raise ValueError('Plan mismatch')
    with ThreadPoolExecutor(max_workers=3) as pool:
        inputs=[entry for group in pool.map(obtain,heads.items()) for entry in group]
    result=summarise(heads,inputs,plan_data['revision'])
    publish(result,SITE,inputs)
    print(len(heads),'projects;',sum(x['files'] for x in result['projects']),'selected public files checked.')
    for folder in CACHE.iterdir():
        if folder.is_dir():
            for f in folder.iterdir():
                if re.fullmatch(r'[0-9a-f]{40}\..+',f.name):f.unlink()

if __name__=='__main__':
    {'plan':plan,'build':build}[sys.argv[1]]()
