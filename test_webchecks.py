"""Regression cases use synthetic pages and no network requests."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

if __package__:
    from .webchecks import scan_web, ROOT
else:
    from webchecks import scan_web, ROOT


class WebTests(unittest.TestCase):
    def check(self, sources, complete=None):
        findings = []
        self.stats = {}
        with TemporaryDirectory() as tmp:
            inputs = []
            for i, ((cid, name), content) in enumerate(sources.items()):
                path = None
                if content is not None:
                    path = Path(tmp) / str(i)
                    path.write_text(content, encoding="utf-8")
                inputs.append((cid, name, path))
            self.texts = scan_web(inputs, lambda *r: findings.append(r),
                                  complete=complete, stats=self.stats)
        self.findings = findings
        return sorted(x[2] for x in findings)

    def test_case_assets_and_base(self):
        rules = self.check({
            ("abc", "guide/index.html"): """
                <base href="../media/">
                <img src="Food%20Court.jpg?v=3" alt="">
                <img src="a.svg" alt="">
                <img srcset="A.svg 1x, absent.svg 2x" alt="">
                <a href="https://external.example/xyz">External</a>""",
            ("abc", "media/Food Court.jpg"): None,
            ("abc", "media/A.svg"): None,
        })
        self.assertEqual(rules, ["WEB.CASE", "WEB.TARGET"])
        self.assertEqual(self.findings[0][4], "L4")
        self.assertEqual(self.stats["local_links_checked"], 4)
        self.assertEqual(self.stats["unchecked_links"], 1)

    def test_cross_site_and_fragments(self):
        rules = self.check({
            (ROOT, "index.html"): '<a href="/abc/#lesson"></a>',
            ("abc", "index.html"): '<h1 id="lesson">Lesson</h1><a href="/"></a>'
                                   '<a href="https://computing.sg/xyz/deep/?v=1#missing"></a>'
                                   '<a href="#lesson:~:text=Lesson"></a>',
            ("xyz", "deep/index.html"): "<h1>Unit 1</h1>",
        })
        self.assertEqual(rules, ["WEB.ANCHOR"])
        self.assertEqual(self.stats["fragments_checked"], 3)

    def test_partial_index(self):
        rules = self.check({
            ("a", "index.html"): '<a href="/b/missing.html"></a><a href="page.html#abc"></a>'
                                 '<a href="/a/missing.html"></a><a href="unknown.html"></a>',
            ("a", "page.html"): None,
            ("b", "index.html"): None,
        }, complete={"b"})
        self.assertEqual(rules, ["WEB.TARGET"])
        self.assertIn("/b/missing.html", self.findings[0][5])
        self.assertEqual(self.stats["fragments_checked"], 0)

    def test_markup_and_topic_extraction(self):
        rules = self.check({
            ("a", "index.html"): """<html><body><nav>Menu</nav>
              <img src="x.png"><label for="oops">Select</label>
              <span id="x">Tree</span><span id="x">search</span>
              <template><b id="x">Boilerplate</b></template>
              <script>let a='noise';</script><style>b{color:red}</style>
              <footer>Legal</footer></body></html>""",
            ("a", "x.png"): None,
        })
        self.assertEqual(rules, ["WEB.ALT", "WEB.DUP_ID", "WEB.LABEL", "WEB.LANG", "WEB.TITLE"])
        self.assertEqual(self.texts["a", "index.html"], ["Select Tree search"])

    def test_css_and_markdown(self):
        rules = self.check({
            ("a", "README.md"): "[Exercise](index.html#L12)\n~~~\n[x](missing.html)\n~~~",
            ("a", "index.html"): '<link rel="stylesheet" href="css/site.css">',
            ("a", "css/site.css"): "/* url(gone) */\n.x {background:url('../no.jpg')}",
            ("a", "_build/old.html"): '<a href="archived.html"></a>',
        })
        self.assertEqual(rules, ["WEB.TARGET"])
        self.assertIn("no.jpg", self.findings[0][5])
        self.assertEqual(self.texts["a", "README.md"], ["Exercise"])

    def test_quiz_patterns(self):
        rules = self.check({
            ("a", "lesson.js"): """const a = [
              {opts:['x','x'],ans:0},
              {opts:['y','z'],ans:5},
              {options:[{t:'a',correct:false},{t:'b',correct:true}]},
              {options:[{t:'a',ok:false},{t:'b',ok:false}]},
              {options: new Array(4)}];""",
            ("a", "test.html"): """<script>let b={opts:["yes","no"],c:1}</script>""",
        })
        self.assertEqual(rules, ["WEB.QUIZ_KEY", "WEB.QUIZ_KEY", "WEB.QUIZ_REPEAT"])
        self.assertEqual(self.stats["quiz_sets_checked"], 5)

    def test_glossary_fragment_needs_controller_and_data(self):
        files = {
            ("a", "prep/guide.html"): '<a href="glossary.html#term-tree"></a>'
                                      '<a href="glossary.html#term-graph"></a>',
            ("a", "prep/glossary.html"): '<div id="glossary-app"></div>'
                                        '<script src="static/glossary.js?v=7"></script>'
                                        '<script src="static/glossary-data.js?v=8"></script>',
            ("a", "prep/static/glossary.js"): "let d=window.GLOSSARY;var m=/^#term-([a-z0-9-]+)$/.exec(location.hash);byId[m[1]];",
            ("a", "prep/static/glossary-data.js"): 'window.GLOSSARY = [{"id":"tree"}];',
        }
        self.assertEqual(self.check(files), ["WEB.ANCHOR"])
        self.assertIn("term-graph", self.findings[0][5])
        self.assertEqual(self.stats["glossary_terms_indexed"], 1)
        files["a", "prep/static/glossary.js"] = None
        self.assertEqual(self.check(files), ["WEB.ANCHOR"] * 2)


if __name__ == "__main__":
    unittest.main()
