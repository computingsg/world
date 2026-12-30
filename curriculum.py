"""Distinguish explicit H2 syllabus IDs from exploratory topic mentions."""
from collections import defaultdict
import re
from zipfile import ZipFile
from xml.etree import ElementTree as ET
from pathlib import Path
import json

def docx(p):
    with ZipFile(p) as z:
        if z.getinfo('word/document.xml').file_size>100_000_000:raise ValueError('DOCX main document too large')
        xml=ET.fromstring(z.read('word/document.xml'))
    return [' '.join(t.text or '' for t in xml.iter() if t.tag.endswith('}t'))]

def expand(text):
    refs=set(re.findall(r'\b[1-9]\.\d+\.\d+\b',text))
    for a,b,c,d in re.findall(r'(\d+\.\d+)\.(\d+)\s*(?:to|–|-)\s*(\d+\.\d+)\.(\d+)',text):
        if a==c and int(b)<=int(d)<=99:
            refs.update(f'{a}.{i}' for i in range(int(b),int(d)+1))
    return refs

def crosswalk(pages,emit):
    sy=next((k for k in pages if k[1]=='9569_y27_sy.pdf'),None)
    textbooks=[k for k in pages if re.match(r'h2-computing-v[\d.]+\.pdf$',k[1])]
    if not sy or not textbooks:
        if textbooks or sy:
            emit(*(textbooks or [sy])[0],'MAP.pair','review','File','Missing syllabus or matching H2 book.','Provide the local 2027 syllabus and H2 textbook.')
        return []
    expected={}
    for i,t in enumerate(pages[sy],1):
        if not 6<=i<=13:continue
        for r in re.findall(r'(?m)^\s*([1-6]\.\d+\.\d+)\s*$',t):expected[r]=i
    if len(expected)!=79:
        emit(*sy,'MAP.source','review','pp. 6–13',f'Found {len(expected)} outcome IDs.','Check the 2027 syllabus edition, outcome count and text extraction.')
    rows=[]
    for k in textbooks:
        objectives=defaultdict(list);guide=defaultdict(list)
        for i,t in enumerate(pages[k],1):
            s=' '.join(t.split())
            if 'by the end of this chapter' in s.lower():
                for ref in expand(' '.join(re.findall(r'\(syllabus ([^)]+)\)',s[:1600],re.I))):objectives[ref].append(i)
            if 'Outcome I can' in s and 'Guide to Paper' in s:
                for ref in expand(s):guide[ref].append(i)
        for ref in sorted(set(expected)|set(objectives)|set(guide)):
            row=dict(book=k[1],id=ref,syllabus=expected.get(ref),objectives=objectives[ref],index=guide[ref])
            rows.append(row)
            missing=[label for label,v in [('syllabus',row['syllabus']),('chapter objectives',row['objectives']),('revision index',row['index'])] if not v]
            if missing:
                emit(*k,'MAP.reference','review',ref,'No explicit match in '+', '.join(missing)+'.','Check references, range notation and extraction before changing coverage.')
    return rows

def role(p):
    s=p.lower()
    for pattern,label in [('9569_y27_sy','Syllabus'),('answers|solutions','Answers'),('teacher|teaching-guide|[-/]guide','Teacher guide'),('activities|workbook|questions','Workbook'),('cover','Cover'),('trial|sample|pilot','Sample'),('comical','Comic'),('readme','Readme')]:
        if re.search(pattern,s):return label
    return {'.pdf':'Book','.docx':'Manuscript','.ipynb':'Notebook','.html':'Web page','.htm':'Web page'}.get(Path(s).suffix,'Source')

def indexer():
    terms=json.loads(Path(__file__).with_name('topics.json').read_text(encoding='utf8'))
    by_term={word:topic for topic,v in terms.items() for word in v}
    matcher=re.compile(r'\b(?:'+'|'.join(map(re.escape,sorted(by_term,key=len,reverse=True)))+r')\b')
    def index(pages):
        found=defaultdict(list)
        for i,t in enumerate(pages,1):
            page=' '.join(t.lower().replace('‑','-').split())
            for name in set(by_term[w] for w in matcher.findall(page)):found[name].append(i)
        return dict(found)
    return index
