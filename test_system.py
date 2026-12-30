import tempfile,unittest,json,shutil,sys,subprocess
from pathlib import Path
import audit,curriculum,sources,verify

class SystemTests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        self.site=self.root/'repos'/'g3book';self.site.mkdir(parents=True)

    def test_reference_ranges(self):
        self.assertEqual(curriculum.expand('1.3.1 to 1.3.3 and 2.1.3'),{'1.3.1','1.3.2','1.3.3','2.1.3'})
        self.assertEqual(len(curriculum.expand('1.3.1 to 2.3.3')),2)

    def test_missing_objective_not_hidden_by_index(self):
        issues=[]
        rows=curriculum.crosswalk({('H','9569_y27_sy.pdf'):['']*5+['1.1.1\n1.1.2\n'],
            ('H','h2-computing-v1.pdf'):['By the end of this chapter (syllabus 1.1.1)','Guide to Paper 1 Outcome I can 1.1.1 1.1.2']},
            lambda *a:issues.append(a))
        self.assertEqual(rows[1]['objectives'],[])
        self.assertIn('chapter objectives',issues[-1][5])

    def test_unsafe_path(self):
        for p in ('../leak','test/../../leak','/leak','D:/leak'):
            with self.assertRaises(ValueError):sources.safe(self.root,p)

    def test_missing_snapshot_file(self):
        data={'g3book':dict(tree='test',files={'index.html':['wrong',3]},selected=['index.html'],complete=True)}
        (self.site/'index.html').write_text('bad')
        _,s,_,missing=sources.collect(None,self.root/'repos','sites',data)
        self.assertEqual(missing,['g3book/index.html']);self.assertIsNone(s[0][2])

    def test_changed_example_not_run(self):
        self.assertIsNone(verify.example('ch05/ways_count.py',b'raise RuntimeError()'))

    def test_deliberate_starter_and_accident(self):
        issues=[];f=self.site/'practice.ipynb'
        f.write_text(json.dumps({'cells':[dict(cell_type='markdown',source='Five errors. Correct them.'),
            dict(cell_type='code',source='if True'),dict(cell_type='code',source='if True')]}))
        verify.scan([('g3book',f.name,f)],lambda *a:issues.append(a))
        self.assertEqual([a[2] for a in issues],['CODE.starter','CODE.cell'])

    def run_cli(self,name,baseline=None):
        cmd=[sys.executable,str(sources.BASE/'audit.py'),'--scope','sites','--repos',str(self.root/'repos'),
             '--out',str(self.root/name),'--date','2026-12-30','--gate']
        if baseline:cmd.extend(['--baseline',str(self.root/baseline/'report.json')])
        r=subprocess.run(cmd,capture_output=True)
        self.assertTrue((self.root/name/'report.json').exists(),r.stderr)
        return r.returncode,json.loads((self.root/name/'report.json').read_text(encoding='utf8'))

    def test_gate_break_fix_and_loss(self):
        page=self.site/'index.html'
        page.write_text('<html lang="en"><title>Page</title><a href="lab.html">Lab</a></html>')
        lab=self.site/'lab.html';lab.write_text('<html lang="en"><title>Lab</title></html>')
        self.assertEqual(self.run_cli('clean')[0],0)
        lab.unlink()
        code,r=self.run_cli('broken','clean')
        self.assertEqual(code,1);self.assertEqual(r['issues'][0]['state'],'new')
        self.assertIn('g3book/lab.html',r['delta']['removed'])
        lab.write_text('<html lang="en"><title>Lab</title></html>')
        code,r=self.run_cli('fixed','broken')
        self.assertEqual(code,0);self.assertEqual(len(r['delta']['not_seen']),1)

    def test_html_escape(self):
        d=dict(issues=[{'evidence':'</script><script>bad()</script>'}],resources=[],outcomes=[],stats={},missing=[])
        d['issues'][0]['rule']='test'
        audit.output(d,self.root)
        self.assertNotIn('<script>bad()', (self.root/'dashboard.html').read_text(encoding='utf8'))

    def test_repeated_baseline_is_stable(self):
        (self.site/'index.html').write_text('<html><title>Index</title></html>')
        a=self.run_cli('one')[1];b=self.run_cli('two')[1]
        self.assertEqual(a,b)
        self.assertEqual((self.root/'one'/'dashboard.html').read_bytes(),(self.root/'two'/'dashboard.html').read_bytes())

    def test_topics_match_words_and_pages(self):
        find=curriculum.indexer()
        self.assertEqual(find(['recursion and recursive calls','nonrecursive','base case'])['Recursion'],[1,3])

if __name__=='__main__':unittest.main()
