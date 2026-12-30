import unittest,json
from pathlib import Path
from unittest.mock import patch
from tempfile import TemporaryDirectory
import inventory,sources

class InventoryTests(unittest.TestCase):
    def setUp(self):
        self.data=dict(sha='1'*40,truncated=False,tree=[
            dict(type='blob',path='index.html',size=4,sha=sources.gitid(b'test')),
            dict(type='blob',path='demo.py',size=4,sha=sources.gitid(b'pass')),
            dict(type='blob',path='img.png',size=100,sha='a'*40)])
        self.config=dict(revision='2'*40,selected=['index.html'])

    def test_partial_tree_rejected(self):
        with self.assertRaises(ValueError):
            inventory.build('huat',self.config,False,lambda url:{'truncated':True})

    def test_selection_is_explicit(self):
        old=inventory.build('huat',self.config,False,lambda url:self.data)
        new=inventory.build('huat',self.config,True,lambda url:self.data)
        self.assertEqual(old['selected'],['index.html'])
        self.assertEqual(new['selected'],['demo.py','index.html'])
        self.assertIn('img.png',new['files'])

    def test_restore_checks_bytes_and_does_not_overwrite(self):
        from io import BytesIO
        old=inventory.build('huat',self.config,False,lambda url:self.data)
        with TemporaryDirectory() as d, patch('urllib.request.urlopen',side_effect=lambda *a,**kw:BytesIO(b'test')):
            root=Path(d)
            self.assertFalse(sources.restore(root,{'huat':old}))
            f=root/'huat/index.html'
            self.assertEqual(f.read_bytes(),b'test')
            f.write_bytes(b'edited')
            self.assertTrue(sources.restore(root,{'huat':old}))
            self.assertEqual(f.read_bytes(),b'edited')

    def test_catalog(self):
        config=json.loads((sources.BASE/'projects.json').read_text(encoding='utf8'))
        self.assertGreaterEqual(len(config),50)
        for n,item in config.items():
            self.assertRegex(item['revision'],r'^[a-f0-9]{40}$')
            self.assertEqual(sorted(set(item['selected'])),item['selected'])
            self.assertTrue(all('..' not in Path(p).parts and not Path(p).is_absolute() for p in item['selected']))
