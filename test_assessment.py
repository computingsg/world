import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from assessment import scan_assessment, near


CASE = """200 validation clips (60 synthetic, 140 genuine)
TP = 45 FN = 15 FP = 5 TN = 135
Threshold Precision Recall 0.3 0.62 0.97 0.5 0.90 0.75
200 test clips and the model flags 36 clips: 35 of the 60 fakes, and 1 of the 140 genuine clips.
A precision of 35/36 = <b>0.97</b> and a recall of 35/60 = <b>0.58</b>.
Performance of v1.1 (test): precision 0.97, recall 0.58"""


class AssessmentTests(unittest.TestCase):
    def run_scan(self, files):
        self.issues = []
        with TemporaryDirectory() as directory:
            inputs = []
            for name, text in files.items():
                file = Path(directory) / name
                file.write_text(text, encoding="utf8")
                inputs.append(("site", name, file))
            return scan_assessment(inputs, lambda *row: self.issues.append(row[2]))

    def test_detective(self):
        name = "stage4-story-deepfake-detectives.html"
        self.assertEqual(self.run_scan({name: CASE})["detector_values_checked"], 6)
        self.assertFalse(self.issues)
        self.run_scan({name: CASE.replace("recall 0.58", "recall 0.75")})
        self.assertEqual(self.issues, ["ASSESS.METRIC"])
        self.run_scan({name: CASE.replace("TP = 45", "TP = 46")})
        self.assertIn("ASSESS.METRIC", self.issues)
        self.run_scan({name: "Format changed"})
        self.assertEqual(self.issues, ["ASSESS.FORMAT"])

    def test_grading(self):
        self.assertTrue(near(-0.005, -0.01, {"dp": 2}))
        self.assertFalse(near(-0.005, 0, {"dp": 2}))
        self.assertTrue(near(0.333, 1/3, {"tol": .001}))
        self.assertFalse(near(0.33, 1/3, {"tol": .001}))

    def test_structured(self):
        questions = [
            {"q": "A", "why": "X", "num": .25, "show": "0.25, or 25%"},
            {"q": "B", "why": "X", "nums": [1, 2], "show": "1, 3"},
            {"q": "C", "why": "X", "o": ["one", "two"], "a": 2}
        ]
        bank = [{"marks": 8, "parts": [{"marks": 6, "questions": questions}]}]
        self.run_scan({"stage5-enrichment-data.js": "window.STAGE5_ENRICHMENT = " + json.dumps(bank)})
        self.assertCountEqual(self.issues, ["ASSESS.MARKS", "ASSESS.DISPLAY", "ASSESS.KEY"])

    def test_comparison(self):
        files, bank = {}, {}
        for n in range(1, 6):
            q = {"q": "A", "e": "B", "o": ["yes", "no"], "a": 0,
                 "lo": [f"S{n}.P1.1"], "w": ["", "detail"]}
            files[f"stage{n}-syllabus.html"] = "<span>1.1</span>"
            bank[f"stage{n}"] = {"marks": 100, "mcqs": [q], "structured": []}
        files["stage2-syllabus.html"] = "<span>1.2</span>"
        bank["stage1"]["mcqs"][0]["a"] = 1
        files["problem-set-a-data.js"] = "window.SPECIMENS_STD = " + json.dumps(bank)
        self.assertEqual(self.run_scan(files)["outcome_references_checked"], 5)
        self.assertCountEqual(self.issues, ["ASSESS.OUTCOME", "ASSESS.FEEDBACK"])

    def test_non_literal(self):
        self.run_scan({"mockb-data.js": "window.MOCKB = createBank();"})
        self.assertEqual(self.issues, ["ASSESS.PARSE"])
