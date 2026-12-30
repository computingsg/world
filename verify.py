"""Code validation. Runtime verification is confined to three reviewed byte sequences."""
import ast, json, sys, subprocess, hashlib, shutil, re
from pathlib import Path
from collections import Counter
from html.parser import HTMLParser

APPROVED={
'ch05/ways_count.py':'f1678e8b837aa03de49852920dd1df82c33632733b5abf870cbae9c245ca38b8',
'ch07/searches.py':'01409b2a777ed20a115a0e82a22923a03a3975918a88c4f2c5816d9b7ced0fdf',
'ch08/sorts.py':'411a93c21fac39248b8e8eefd386ca7e4008a3c4c78b5be901a879c07b927cf7'}
CHECKS="""
from itertools import product
cases=0
if 'ways' in globals():
    a,b=1,1
    for n in range(21):
        calls=0
        assert ways(n)==a and calls==2*a-1, n
        cases+=1
        a,b=b,a+b
else:
    for n in range(6):
        for v in product((-2,0,3),repeat=n):
            ordered=sorted(v)
            if 'linear_search' in globals():
                for t in (-3,-2,0,1,3,4):
                    for i in (linear_search(ordered,t),binary_search(ordered,t),binary_recursive(ordered,t,0,n-1)):
                        assert (i==-1 if t not in v else 0<=i<n and ordered[i]==t), (v,t,i)
                        cases+=1
            else:
                for f in (insertion_sort,bubble_sort,quicksort,quicksort_middle,quicksort_in_place,merge_sort):
                    x=list(v)
                    y=f(x,0,n-1) if f==quicksort_in_place else f(x)
                    assert (x if y is None else y)==ordered,(f.__name__,v)
                    cases+=1
print(cases)
"""
def example(p,b):
    if hashlib.sha256(b).hexdigest()!=APPROVED[p]:return None
    result=subprocess.run([sys.executable,'-I','-S','-'],input=b+b'\n'+CHECKS.encode(),capture_output=True,timeout=10,check=True)
    return int(result.stdout.splitlines()[-1])

class Scripts(HTMLParser):
    def __init__(self):
        super().__init__(); self.start=None; self.blocks=[]
    def handle_starttag(self,tag,attrs):
        d=dict(attrs)
        if tag=='script' and 'src' not in d and (d.get('type') or '').lower() in ('','text/javascript','application/javascript','module'):
            self.start=self.getpos()[0],d.get('type')=='module'
    def handle_data(self,data):
        if self.start and data.strip():self.blocks.append((*self.start,data))
    def handle_endtag(self,tag):
        if tag=='script':self.start=None

def scan(inputs, emit):
    stats=Counter(); scripts=[]
    for n,p,f in inputs:
        if f is None: continue
        ext=f.suffix.lower()
        if ext not in ('.html','.htm','.py','.ipynb','.json','.js','.mjs'):continue
        try:
            b=f.read_bytes()
            if ext=='.py':
                stats['python_files']+=1
                compile(b,p,'exec')
                if n=='h2book' and p in APPROVED:
                    count=example(p,b)
                    if count is None:
                        emit(n,p,'CODE.changed','review','File','Reviewed example has changed. Runtime tests withheld.','Review the new bytes before updating the approved digest in verify.py.')
                    else:
                        stats['runtime_examples']+=1;stats['runtime_cases']+=count
            elif ext in ('.ipynb','.json'):
                obj=json.loads(b)
                if ext=='.json':stats['json_files']+=1;continue
                stats['notebooks']+=1
                if not isinstance(obj,dict) or not isinstance(obj.get('cells'),list):raise ValueError('Missing cell list')
                lang=obj.get('metadata',{}).get('kernelspec',{}).get('language','python').lower()
                for j,c in enumerate(obj['cells'],1):
                    if c['cell_type']!='code':continue
                    src=''.join(c['source'])
                    if not src.strip():continue
                    if lang!='python' or any(l.lstrip().startswith(('%','!','?')) for l in src.splitlines()):
                        stats['cells_skipped']+=1;continue
                    stats['cells_checked']+=1
                    try:compile(src,p,'exec',flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT)
                    except SyntaxError as e:
                        prev=obj['cells'][j-2] if j>1 else {}
                        prompt=''.join(prev.get('source',[])).split('```')[0]
                        if prev.get('cell_type')=='markdown' and re.search(r'errors?\b.{0,80}\bcorrect them',prompt,re.I|re.S):
                            stats['debugging_starters']+=1
                            emit(n,p,'CODE.starter','info',f'Cell {j} L{e.lineno}',e.msg+' in an explicit debugging exercise.','Retain the faulty starter. Test the worked solution separately.')
                            continue
                        emit(n,p,'CODE.cell','review',f'Cell {j} L{e.lineno}',e.msg,'Check for an intentional learner gap or notebook-specific syntax. Run completed cells in order.')
            elif ext in ('.html','.htm'):
                parser=Scripts();parser.feed(b.decode('utf-8-sig'));parser.close()
                scripts.extend((n,p,line,module,src) for line,module,src in parser.blocks)
            else:scripts.append((n,p,1,ext=='.mjs',b.decode('utf-8-sig')))
        except (ValueError,TypeError,AttributeError,KeyError,SyntaxError,subprocess.SubprocessError,IndexError,RecursionError) as e:
            emit(n,p,'CODE.parse' if not isinstance(e,subprocess.SubprocessError) else 'CODE.runtime','review' if isinstance(e,SyntaxError) else 'error',
                 f"L{getattr(e,'lineno',1)}",str(e)[:175],'Verify whether this is a deliberate debugging task. Recheck the source and input format.')
    if scripts and shutil.which('node'):
        proc=subprocess.run(['node','--experimental-vm-modules',str(Path(__file__).with_name('syntax.cjs'))],
          input=json.dumps([[x[3],x[4]] for x in scripts]).encode(),capture_output=True,timeout=100,check=True)
        for i,msg,offset in json.loads(proc.stdout):
            n,p,line,_,_=scripts[i]
            emit(n,p,'CODE.script','review',f'L{line+offset}',msg[:170],'Check script syntax, template expansion and module type in the browser.')
        stats['javascript_blocks']=len(scripts)
    else:stats['scripts_skipped']=len(scripts)
    return dict(stats)
