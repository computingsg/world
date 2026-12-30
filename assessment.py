"""Content checks for IJAIO specimen banks, SG NOAI mock B and Deepfake Detectives.

All markers use 1-based question numbers. Answer indexes inside JSON are zero-based.
Read JSON literals only. Neither the site scripts nor embedded Python examples run.
"""
from collections import Counter
from html import unescape
import json
import math
from pathlib import PurePosixPath
import re

BANKS = {"problem-set-a-data.js": "SPECIMENS_STD",
         "problem-set-b-data.js": "SPECIMENS",
         "stage5-enrichment-data.js": "STAGE5_ENRICHMENT",
         "mockb-data.js": "MOCKB"}
STORY = "stage4-story-deepfake-detectives.html"


def plain(s):
    return " ".join(unescape(re.sub(r"<[^>]*>", " ", s)).split())


def number(x):
    return type(x) in (int, float) and math.isfinite(x)


def near(x, target, question):
    """Match ij27-tasks.js rounding and tolerance semantics."""
    if "dp" in question:
        def quantise(v):
            return math.copysign(math.floor(abs(v) * 10 ** question["dp"] + .5000001), v)
        return quantise(x) == quantise(target)
    return abs(x - target) <= question.get("tol", 0) + 1e-9


def display_values(s):
    for phrase in s.replace("−", "-").split(", or "):
        values = []
        for token in re.split(r",\s*| and ", phrase.strip("[]")):
            m = re.fullmatch(r"(-?\d+(?:\.\d+)?)(?:/(\d+)|(%))?", token.strip())
            if not m:
                break
            values.append(float(m[1]) / (100 if m[3] else int(m[2] or 1)))
        else:
            yield values


def question(q, loc, flag, stats, feedback=False, mock=False):
    stats["assessment_items"] += 1
    if not plain(q["q"]) or not plain(q.get("e", q.get("why", ""))):
        flag("TEXT", loc, "Missing stem or explanation.", "Supply both the question and the reasoning.")
    key = "c" if mock else "a"
    if sum(k in q for k in [key, "all", "num", "nums"]) != 1:
        flag("KEY", loc, "Expected exactly one answer format.", "Choose one key, key set, number or vector.")
        return
    if "num" in q or "nums" in q:
        stats["numeric_items"] += 1
        targets = q.get("nums", [q.get("num")])
        dp, tol = q.get("dp", 0), q.get("tol", 0)
        if (not isinstance(targets, list) or not targets or not all(map(number, targets))
                or type(dp) is not int or not 0 <= dp <= 15 or not number(tol) or tol < 0):
            flag("NUMBER", loc, "Invalid numeric key or tolerance.", "Use finite numbers and non-negative tolerances.")
            return
        if "show" in q:
            seen = False
            for values in display_values(q["show"]):
                seen = True
                stats["display_answers_tested"] += 1
                if len(targets) != len(values) or not all(near(v, t, q) for v, t in zip(values, targets)):
                    flag("DISPLAY", loc, f"Shown answer {values} fails key {targets}.",
                         "Align the published answer, precision and grading tolerance.")
            if not seen:
                flag("FORMAT", loc, "Unrecognised displayed numeric answer.", "Check the new answer format.", "review")
        return
    opts = q["o"]
    keys = q.get("all", [q.get(key)])
    if (not isinstance(opts, list) or len(opts) < 2 or not isinstance(keys, list)
            or not keys or any(type(k) is not int or not 0 <= k < len(opts) for k in keys)
            or len(set(keys)) != len(keys)):
        flag("KEY", loc, f"Invalid option indexes {keys!r}.", "Use unique zero-based indexes in range.")
        return
    labels = list(map(plain, opts))
    if not all(labels) or len(set(labels)) != len(labels):
        flag("OPTIONS", loc, "Repeated or blank option after removing markup.",
             "Check rendered options and revise indistinguishable distractors.", "review")
    if feedback:
        w = q.get("w", [])
        if len(w) != len(opts) or any(bool(plain(x)) != ("all" in q or i not in keys)
                                      for i, x in enumerate(w)):
            flag("FEEDBACK", loc, "Answer index and per-option feedback disagree.",
                 "Give feedback for each distractor or every multi-select option.", "review")


def marks(actual, expected, loc, flag, stats):
    stats["mark_totals_checked"] += 1
    if actual != expected:
        flag("MARKS", loc, f"Components total {actual}, expected {expected}.",
             "Reconcile component scores and the published total.")


def tasks(items, loc, flag, stats, outcomes=None, mock=False):
    for i, task in enumerate(items, 1):
        where = f"{loc}, task {i}"
        marks(sum(p["marks"] for p in task["parts"]), task["marks"], where, flag, stats)
        if mock:
            continue
        for j, part in enumerate(task["parts"], 1):
            section = f"{where}, part {j}"
            if outcomes:
                for code in part["lo"]:
                    if re.fullmatch(r"\d+\.\d+", code):
                        outcomes(code, section)
            questions = part.get("questions", [])
            if "build" not in part:
                # Each typed/selected answer is worth two. Each rubric starts at zero.
                score = 2 * len(questions) + sum(len(c["levels"]) - 1 for c in part.get("criteria", []))
                score += max((o["pts"] for o in part.get("choice", {}).get("options", [])), default=0)
                marks(score, part["marks"], section, flag, stats)
            for k, q in enumerate(questions, 1):
                question(q, f"{section}, Q{k}", flag, stats)


def specimens(data, cid, path, sources, flag, stats):
    for n in range(1, 6):
        label = f"stage{n}"
        obj = data[label]
        syll = sources.get((cid, str(PurePosixPath(path).with_name(label + "-syllabus.html"))))
        codes = set(re.findall(r"<span>(\d+\.\d+)</span>", syll.read_text(encoding="utf-8"))) if syll else set()
        if not codes:
            stats["syllabus_comparisons_skipped"] += 1

        def outcomes(code, where):
            if codes:
                stats["outcome_references_checked"] += 1
                if code not in codes:
                    flag("OUTCOME", where, f"Outcome {code} absent from {label} syllabus spans.",
                         "Check the learning outcome identifier against the current syllabus.", "review")

        qs, sections = obj["mcqs"], obj["structured"]
        marks(len(qs) * obj["marks"] + sum(t["marks"] for t in sections), 100, label, flag, stats)
        seen = {}
        for i, q in enumerate(qs, 1):
            loc = f"{label}, A{i}"
            question(q, loc, flag, stats, feedback=True)
            stem = plain(q["q"])
            if stem in seen:
                flag("DUPLICATE", loc, f"Same visible stem as A{seen[stem]}.",
                     "Check whether the repeat is deliberate.", "review")
            seen[stem] = i
            if not q.get("lo"):
                flag("TAG", loc, "No outcome tags.", "Map to a published learning outcome.", "review")
            for tag in q.get("lo", []):
                m = re.fullmatch(rf"S{n}\.P(\d+\.\d+)", tag)
                if m:
                    outcomes(m[1], loc)
                else:
                    flag("TAG", loc, f"Unexpected stage tag {tag}.", "Check stage and pillar.", "review")
        tasks(sections, label, flag, stats, outcomes)
        stats["specimen_papers"] += 1


def story(text, flag, stats):
    """Check the revised case file and distinguish validation from held-out data."""
    s = plain(text)

    def check(actual, expected, loc):
        stats["detector_values_checked"] += 1
        if actual != expected:
            flag("METRIC", f"Case 4, {loc}", f"Published {actual}, calculated {expected}.",
                 "Recompute from this split’s clip counts and update all references.")

    v = re.search(r"(\d+) validation clips \((\d+) synthetic, (\d+) genuine\).*?TP = (\d+).*?FN = (\d+).*?FP = (\d+).*?TN = (\d+)", s)
    t = re.search(r"(\d+) test clips.{0,100}?flags (\d+) clips: (\d+) of the (\d+) fakes, and (\d+) of the (\d+) genuine clips", s)
    p = re.search(r"precision of (\d+)/(\d+) = ([\d.]+) and a recall of (\d+)/(\d+) = (\d+\.\d+)", s)
    card = re.search(r"Performance of [^:]{1,80}: precision (\d+\.\d+), recall (\d+\.\d+)", s)
    row = re.search(r"Threshold Precision Recall.{0,50}? 0\.5 (\d+\.\d+) (\d+\.\d+)", s)
    if not all((v, t, p, card, row)):
        flag("FORMAT", "Case 4", "Detector story has changed. Metrics were not checked.",
             "Validate the case manually and update the parser.", "review")
        return
    total, pos, neg, tp, fn, fp, tn = map(int, v.groups())
    check((total, pos, neg), (tp + fn + fp + tn, tp + fn, fp + tn), "validation counts")
    check(row.groups(), (f"{tp/(tp+fp):.2f}", f"{tp/(tp+fn):.2f}"), "validation precision and recall")
    size, flags, hits, fakes, wrong, real = map(int, t.groups())
    check((size, flags), (fakes + real, hits + wrong), "test counts")
    check(hits <= fakes and wrong <= real, True, "feasible test counts")
    precision, recall = f"{hits/(hits+wrong):.2f}", f"{hits/fakes:.2f}"
    check(p.groups(), (str(hits), str(hits + wrong), precision, str(hits), str(fakes), recall), "test working")
    check(card.groups(), (precision, recall), "test model card")


def scan_assessment(inputs, emit):
    stats = Counter()
    sources = {(cid, path): f for cid, path, f in inputs if f is not None}
    for (cid, path), f in sources.items():
        if cid == "ijaio":  # legacy data uses a different stage schema
            continue
        name = PurePosixPath(path).name
        if name not in BANKS and name != STORY:
            continue

        def flag(rule, location, evidence, fix, severity="error"):
            emit(cid, path, "ASSESS." + rule, severity, location, evidence, fix)

        try:
            text = f.read_text(encoding="utf-8-sig")
            if name == STORY:
                story(text, flag, stats)
                continue
            assignment = re.search(r"(?m)^\s*window\." + BANKS[name] + r"\s*=\s*", text)
            if not assignment:
                flag("FORMAT", "Data", "Expected bank assignment missing.", "Update the bank reader.", "review")
                continue
            data, end = json.JSONDecoder().raw_decode(text, assignment.end())
            if text[end:].strip() not in ("", ";"):
                flag("FORMAT", "Data", "Extra script after data literal.", "Check for runtime overrides.", "review")
            if name == "mockb-data.js":
                for i, paper in enumerate(data["papers"], 1):
                    loc = f"Mock B paper {i}"
                    for j, q in enumerate(paper["mcq"], 1):
                        question(q, f"{loc}, Q{j}", flag, stats, mock=True)
                    tasks(paper["tasks"], loc, flag, stats, mock=True)
                    marks(len(paper["mcq"]) * data["mcqMarks"] + sum(t["marks"] for t in paper["tasks"]),
                          100, loc, flag, stats)
                    stats["mock_papers"] += 1
            elif name == "stage5-enrichment-data.js":
                tasks(data, "Enrichment", flag, stats)
            else:
                specimens(data, cid, path, sources, flag, stats)
            stats["assessment_banks"] += 1
        except (OSError, ValueError, KeyError, TypeError, AttributeError, ArithmeticError, RecursionError) as exc:
            flag("PARSE", "Data", f"Checks incomplete. {type(exc).__name__} {str(exc)[:90]}",
                 "Check the input structure and scoring rules.", "review")
    return dict(stats)
