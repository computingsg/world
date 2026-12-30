"""Content-addressed source inventory. Never executes downloaded code."""
from pathlib import Path, PurePosixPath
import hashlib, json, re, urllib.request, urllib.parse, concurrent.futures, sys

BASE=Path(__file__).resolve().parent
LOCK=BASE/'snapshot.json'
TEXT={'.md','.html','.htm','.js','.mjs','.py','.ipynb','.json','.css'}
FOLDERS={'SGComputing':'*.pdf','G0CPBook':'g0-*.pdf','H2CPBook':'*.pdf','G3CPBook':'g3-*.pdf'}
SKIP={'.git','.venv','venv','node_modules','__pycache__','.github','_build','dist','.cache'}
def dump(path,x):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(x,ensure_ascii=False,sort_keys=True,indent=1)+'\n',encoding='utf-8',newline='\n')

def gitid(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()

def safe(root,name):
    p=PurePosixPath(name)
    if p.is_absolute() or '..' in p.parts or '\\' in name or ':' in name or not (root/name).resolve().is_relative_to(root.resolve()):
        raise ValueError(f'Unsafe path {name}')
    return root/name

def collect(books, repos, mode, lock=None):
    """Return book inputs, site inputs, descriptors and explicit omissions."""
    pdf=[]; site=[]; meta={}; missing=[]
    if mode!='sites':
        for name,pat in FOLDERS.items():
            root=books/name
            paths=[p for p in sorted(root.glob(pat)) if p.is_file() and not p.is_symlink()
                   and not re.search(r'old\.pdf$|^9569_(?!y27_sy)',p.name,re.I)]
            if name=='SGComputing':
                paths+=sorted(p for p in root.glob('*-Standalone.docx') if not p.is_symlink())
            if not paths: missing.append(name)
            if paths:
                meta[name]=dict(source='Folder',total=len(paths),complete=False)
                pdf.extend((name,p.name,p) for p in paths)
    if mode=='books': return pdf,site,meta,missing
    if lock is not None:
        for n,r in sorted(lock.items()):
            if not re.fullmatch('[A-Za-z0-9_.-]+',n) or n in {'.','..'}:raise ValueError(n)
            meta[n]=dict(source='GitHub',tree=r['tree'],total=len(r['files']),complete=r['complete'])
            for path,(sha,size) in sorted(r['files'].items()):
                p=None
                if path in r['selected']:
                    f=safe(repos,n+'/'+path)
                    if f.is_file() and gitid(f.read_bytes())==sha:p=f
                    else:missing.append(n+'/'+path)
                site.append((n,path,p))
    elif repos.is_dir():
        for root in sorted(repos.iterdir()):
            if not root.is_dir() or root.is_symlink() or root.name.startswith('.'):continue
            if root.name in meta:raise ValueError('Duplicate collection '+root.name)
            paths=sorted(p for p in root.rglob('*') if p.is_file() and not p.is_symlink()
                         and not SKIP.intersection(p.relative_to(root).parts) and p.resolve().is_relative_to(root.resolve()))
            meta[root.name]=dict(source='Checkout',total=len(paths),complete=True)
            for p in paths:
                rel=p.relative_to(root).as_posix()
                site.append((root.name,rel,p if p.suffix.lower() in TEXT else None))
    else:missing.append('Repository root')
    return pdf,site,meta,missing

def restore(repos, lock):
    """Restore the selected public files only. Never overwrite diverging local files."""
    from base64 import b64decode
    def fetch(key):
        name,p,sha=key
        path=safe(repos,name+'/'+p)
        if path.exists():return gitid(path.read_bytes())==sha
        pin=lock[name]['tree']
        if not re.fullmatch('[0-9a-f]{40}',pin) or not re.fullmatch('[A-Za-z0-9][A-Za-z0-9_.-]*',name):
            raise ValueError('Expected a public project and full revision')
        urls=[f'https://raw.githubusercontent.com/computingsg/{name}/{pin}/{urllib.parse.quote(p)}',
              f'https://raw.githubusercontent.com/computingsg/{name}/HEAD/{urllib.parse.quote(p)}',
              f'https://api.github.com/repos/computingsg/{name}/git/blobs/{sha}']
        for i,url in enumerate(urls):
            try:
                with urllib.request.urlopen(url,timeout=25) as resp:b=resp.read(8000000)
                if i==2:b=b64decode(json.loads(b)['content'])
                if gitid(b)!=sha:continue
                path.parent.mkdir(parents=True,exist_ok=True)
                with path.open('xb') as out:out.write(b)
                return True
            except (OSError,ValueError,KeyError):continue
        return False
    tasks=[(n,p,r['files'][p][0]) for n,r in lock.items() for p in r['selected']]
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        failed=[n+'/'+p for (n,p,_),ok in zip(tasks,pool.map(fetch,tasks)) if not ok]
    print(f'{len(tasks)-len(failed)}/{len(tasks)} verified')
    if failed: print('\n'.join(failed),file=sys.stderr)
    return bool(failed)
