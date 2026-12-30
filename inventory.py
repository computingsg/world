"""Recreate the selected public inventory or index the latest GitHub Pages sources."""
import argparse,json,re,urllib.request,concurrent.futures
from pathlib import Path
from sources import BASE,LOCK,TEXT,dump

def build(name,config,latest,fetch):
    if not re.fullmatch(r'[A-Za-z0-9][\w.-]*',name):raise ValueError('Invalid repository')
    ref='HEAD' if latest else config['revision']
    if not latest and not re.fullmatch('[0-9a-f]{40}',ref):raise ValueError('Expected a pinned revision')
    data=fetch('https://api.github.com/repos/computingsg/'+name+'/git/trees/'+ref+'?recursive=1')
    if data.get('truncated',True):raise ValueError('Incomplete Git tree for '+name)
    files={x['path']:[x['sha'],x['size']] for x in data['tree'] if x['type']=='blob'}
    selection=set(config['selected'])
    if latest:
        selection.intersection_update(files)
        for path,(_,size) in files.items():
            if Path(path).suffix.lower() in TEXT and size<=500000 and not set(Path(path).parts).intersection(
                    {'node_modules','vendor','.github','_build','__pycache__'}):
                selection.add(path)
    missing=selection-files.keys()
    if missing:raise ValueError(f'Missing pinned source paths for {name}: {sorted(missing)[:3]}')
    return dict(tree=data['sha'] if latest else ref,complete=True,files=files,selected=sorted(selection))

def fetch(url):
    req=urllib.request.Request(url,headers={'User-Agent':'computingsg-world-audit'})
    with urllib.request.urlopen(req,timeout=60) as resp:return json.load(resp)

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--latest',action='store_true',help='Use current public default branches and include new text files')
    ap.add_argument('--project',action='append',help='Only this project. Repeat as needed.')
    ap.add_argument('--out',type=Path,default=LOCK)
    args=ap.parse_args()
    config=json.loads((BASE/'projects.json').read_text(encoding='utf8'))
    names=sorted(set(args.project or config))
    if set(names)-config.keys():ap.error('Project is not in projects.json')
    def one(n):return n,build(n,config[n],args.latest,fetch)
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:items=dict(pool.map(one,names))
    dump(args.out,items)
    print(len(items),'repositories,',sum(len(x['selected']) for x in items.values()),'selected files')
if __name__=='__main__':main()
