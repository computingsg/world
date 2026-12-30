"""Small synthetic fixtures. No user files or network needed."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
import pymupdf as fitz

if __package__:
    from . import books
else:
    import books


class PdfChecks(unittest.TestCase):
    def setUp(self):
        self.issues = []

    def report(self, *args):
        self.issues.append(args[2])

    def test_pair_disagreements(self):
        q = dict(key=("a", "q.pdf"), items={("1", 1): (2, "Add", 3),
                                           ("2", 1): (3, "Loop", 5)}, totals={"1": (1, 5)})
        a = dict(key=("a", "a.pdf"), items={("1", 1): (2, "Multiply", 2)}, totals={})
        books._pair_check(q, a, self.report)
        self.assertCountEqual(self.issues, ["PDF.paper-total", "PDF.item-title",
                                            "PDF.marks", "PDF.unpaired-id"])

    def test_huat_printed_page_not_pdf_index(self):
        books._huat({("a", "huat-stages-1-2-textbook.pdf"): ["Cover", "", "HUAT · Textbook\n1"],
                     ("a", "huat-stages-1-2-guide.pdf"): ["Textbook, page 1. Textbook, page 3."]},
                    self.report)
        self.assertEqual(self.issues, ["PDF.page-reference"])

    def test_shared_rubric(self):
        class Page:
            def extractDICT(self):
                return {"blocks": []}
        section = "Practice set 3: Paper 2"
        text = (section + "\nLab-based paper, 3 hours, 100 marks. The four\n"
                "tasks have 94 marks. The other 6 marks are for common coding standards.")
        q = dict(key=("a", "q.pdf"), series="h2", chapters={}, totals={},
                 items={(section, i): (1, "", m) for i, m in enumerate([24, 22, 20, 28], 1)})
        books._collect(q, 1, Page(), text, self.report)
        books._pair_check(q, dict(q, totals={}), self.report)
        self.assertEqual(q["totals"][section], (1, 100))
        self.assertEqual(self.issues, [])
        q["rubric"][section] = 94, 7
        books._pair_check(q, dict(q, totals={}), self.report)
        self.assertEqual(self.issues, ["PDF.paper-total"])

    def test_unreadable_does_not_abort_other_books(self):
        with TemporaryDirectory() as temp:
            ok, bad = Path(temp)/"demo.pdf", Path(temp)/"fail.pdf"
            bad.write_bytes(b"not a PDF")
            with fitz.open() as pdf:
                pdf.new_page()
                pdf.new_page()
                pdf[0].insert_text((80, 80), "Intro")
                pdf[0].insert_link(dict(kind=fitz.LINK_GOTO, page=1,
                                        **{"from": fitz.Rect(80, 60, 120, 90)}))
                pdf.save(ok)
            results = books.scan_books([("x", f.name, f) for f in (bad, ok)], self.report)
            self.assertEqual(results["x", "fail.pdf"], [])
            self.assertEqual(len(results["x", "demo.pdf"]), 2)
            self.assertIn("Intro", results["x", "demo.pdf"][0])
            self.assertEqual(books.last_stats["internal_links"], 1)
            self.assertEqual(self.issues, ["PDF.unreadable"])

    def test_unrecognised_template_fails_visibly(self):
        book = dict(key=("a", "q.pdf"), items={}, totals={})
        books._pair_check(book, book, self.report)
        self.assertIn("PDF.template", self.issues)


if __name__ == "__main__":
    unittest.main()
