"""Structural PDF checks and cross-edition invariants for computing.sg books.

Reads files only. Text and PDF indices are in physical page order, starting at
one in diagnostics. HUAT page references use the printed folio instead.
"""
from collections import Counter, defaultdict
from pathlib import PurePosixPath
import re

import pymupdf as fitz


last_stats = Counter()
PAIR = re.compile(
    r"^(g0-(?:activities|solutions)-book-secondary[12]|g3-computing-workbook-practical-"
    r"(?:questions|answers)|h2-computing-workbook-(?:questions|answers))(-v[\d.]+)?\.pdf$"
)


def _norm(title):
    return re.sub(r"[\W_]+", "", title.casefold())


def _collect(book, p, page, text, report):
    """Use the publisher's item badges to avoid confusing code and table data with IDs."""
    series, key = book["series"], book["key"]
    if p in book["chapters"]:
        book["section"] = book["chapters"][p]
    spans = [s for b in page.extractDICT()["blocks"] if b["type"] == 0
             for line in b["lines"] for s in line["spans"] if s["text"].strip()]
    for i, s in enumerate(spans):
        label = s["text"].strip()
        if series == "h2" and re.fullmatch(r"Practice set \d+: Paper \d+", label):
            book["section"] = label
        if s["font"].split("+")[-1] != "Poppins-Bold":
            continue
        size = round(s["size"], 1)
        white = s["color"] == 0xffffff
        section = book["section"]
        if series == "g0":
            if size != (11 if book["answer"] else 12.5) or not label.isdigit():
                continue
        elif series == "g3":
            if not (white and size == 9.4 and re.fullmatch(r"P?\d+\.\d+", label)):
                continue
            section, label = label.split(".")
        elif white and size == (9 if book["answer"] else 10) and label.isdigit():
            pass
        elif size == 11.5 and re.fullmatch(r"(?:Question|Task) \d+", label):
            label = label.split()[-1]
        else:
            continue
        nxt = [k["text"].strip() for k in spans[i+1:i+12]]
        title = "" if section.startswith("Practice set ") else (nxt or [""])[0]
        marks = None
        if series != "g0":
            marks = next((int(t.split()[0]) for t in nxt if re.fullmatch(r"\d+ marks?", t)), None)
            if marks is None:
                report(*key, "PDF.marks-unread", "review", f"p. {p}",
                       f"{section} #{label} has no recognised mark badge.",
                       "Check the mark label and item style in the source.")
        item = (section, int(label))
        if item in book["items"]:
            report(*key, "PDF.duplicate-id", "review", f"p. {p}",
                   f"{section} #{label} also appears on p. {book['items'][item][0]}.",
                   "Check the item numbering and section bookmarks.")
        book["items"][item] = p, title, marks
    for m in re.finditer(r"(Practice set \d+: Paper \d+|Practice Paper \d+)\n"
                         r"(?:Written paper|Lab-based paper|Time:)[^\n]{0,80}?(\d+) marks", text):
        sect = m[1].replace("Practice Paper ", "P")
        rubric = re.search(r"tasks have (\d+) marks\. The other (\d+) marks are for common "
                           r"coding standards", " ".join(text[m.end():m.end()+500].split()))
        book["totals"][sect] = p, int(m[2])
        if rubric:
            book.setdefault("rubric", {})[sect] = int(rubric[1]), int(rubric[2])


def _pair_check(q, a, emit):
    """Item indices are scoped by chapter, or by practice set *and* paper."""
    for book, other in ((q, a), (a, q)):
        for section, (p, expected) in book["totals"].items():
            marks = [m for (ch, _), (_, _, m) in book["items"].items() if ch == section]
            last_stats["practice_totals"] += 1
            subtotal, common = book.get("rubric", {}).get(section, (expected, 0))
            if not marks or None in marks or sum(marks) != subtotal or subtotal + common != expected:
                emit(*book["key"], "PDF.paper-total", "review", f"p. {p}",
                     f"{section} declares {expected} marks. Parsed item marks {marks}. "
                     f"Declared item subtotal {subtotal}, common marks {common}.",
                     "Add the printed item totals and reconcile them with the paper instructions.")
        if not book["items"]:
            emit(*book["key"], "PDF.template", "review", "Whole book",
                 "No item badges were recognised. Cross-book checks incomplete.",
                 "Inspect the PDF style and update the badge recogniser.")
    if not (q["items"] and a["items"]):
        return
    last_stats["book_pairs"] += 1
    for item in sorted(q["items"].keys() | a["items"].keys()):
        context = f"{item[0]} #{item[1]}"
        if item not in a["items"] or item not in q["items"]:
            src, dst = (q, a) if item in q["items"] else (a, q)
            emit(*src["key"], "PDF.unpaired-id", "review", f"p. {src['items'][item][0]}",
                 f"{context} has no matching badge in {dst['key'][1]}.",
                 "Compare the question and solution numbering, including section breaks.")
            continue
        p, title, marks = q["items"][item]
        ap, atitle, amarks = a["items"][item]
        last_stats["paired_items"] += 1
        context += f" vs {a['key'][1]} p. {ap}"
        if marks is not None and amarks is not None:
            last_stats["marks_compared"] += 1
            if marks != amarks:
                emit(*q["key"], "PDF.marks", "error", f"p. {p}",
                     f"{context} — {marks} vs {amarks} marks.",
                     "Reconcile the question and answer totals with the marking scheme.")
        if title and atitle and _norm(title) != _norm(atitle):
            emit(*q["key"], "PDF.item-title", "review", f"p. {p}",
                 f"{context} — “{title}” vs “{atitle}”.",
                 "Compare the item headings and ensure the solution still belongs to the question.")


HUAT = re.compile(r"huat-(?:stages-\d+-\d+-(?:activities|textbook|guide|solutions)|"
                  r"(?:ai|quantum|cybersecurity|web3)-textbook)\.pdf")
REF = re.compile(r"\b((?:(?:AI|quantum|cybersecurity|Web3) )?textbook|activities book|"
                 r"solutions book|mentor.s guide)(?: for stages (\d+) and (\d+))?,? "
                 r"pages? (\d+)(?: (?:to|and) (\d+))?", re.I)


def _huat(pages, emit):
    """Check only explicit, resolvable cross-book citations."""
    books = {}
    for key, texts in pages.items():
        name = PurePosixPath(key[1].lower())
        if HUAT.fullmatch(name.name):
            books[(key[0], name)] = key
    folios = {}
    for token, key in books.items():
        folios[token] = set()
        for p, text in enumerate(pages[key], 1):
            footer = [s.strip() for s in text.splitlines() if s.strip()][-2:]
            if not any(t.startswith("HUAT ·") for t in footer):
                continue
            for t in footer:
                if t.isdigit():
                    folios[token].add(int(t))
                    if int(t) != p-2:
                        emit(*key, "PDF.folio", "review", f"p. {p}",
                             f"Printed page {t} differs from the two-page front matter convention.",
                             "Review printed numbering and references after pagination changes.")
    for (col, name), key in books.items():
        default = re.search(r"stages-(\d+)-(\d+)", name.name)
        for p, text in enumerate(pages[key], 1):
            for m in REF.finditer(" ".join(text.split())):
                label = m[1].lower()
                if label.endswith(" textbook"):
                    dest = "huat-" + label.replace(" ", "-")
                else:
                    stage = (m[2], m[3]) if m[2] else default.groups() if default else None
                    if not stage:
                        continue
                    role = "guide" if label.endswith("guide") else label.split()[0]
                    dest = f"huat-stages-{stage[0]}-{stage[1]}-{role}"
                target = col, name.with_name(dest + ".pdf")
                if not folios.get(target):
                    continue
                first, last = int(m[4]), int(m[5] or m[4])
                last_stats["huat_references"] += 1
                if first not in folios[target] or last not in folios[target] or first > last:
                    emit(*key, "PDF.page-reference", "review", f"p. {p}",
                         f"“{m[0]}” not resolved in {dest}.pdf (last folio {max(folios[target])}).",
                         "Check the cited printed pages and the target footer.")


def scan_books(inputs, emit):
    """Read each PDF once and compare the recognised workbook families."""
    last_stats.clear()
    pages = {}
    pairs = defaultdict(dict)
    for col, path, file in inputs:
        key = col, path
        name = PurePosixPath(path.replace("\\", "/").lower())
        pair = PAIR.fullmatch(name.name)
        texts = []
        try:
            with fitz.open(file) as pdf:
                if pdf.needs_pass or not len(pdf):
                    raise ValueError("Encrypted or empty document")
                if pdf.is_repaired:
                    emit(*key, "PDF.repaired", "review", "Whole book",
                         "The PDF reader repaired the document structure.",
                         "Re-export the file and open it in a second reader.")
                toc = pdf.get_toc()
                for _, title, target in toc:
                    if target > len(pdf):
                        emit(*key, "PDF.bookmark", "error", "Bookmarks",
                             f"“{title}” points to p. {target} of {len(pdf)}.",
                             "Rebuild the document outline.")
                if pair:
                    answer = bool(re.search(r"solutions|answers", name.name))
                    series = name.name[:2]
                    chapters = {p: title if series == "g0" else title.split()[0]
                                for _, title, p in toc if title and
                                (series == "g0" or re.match(r"^\d+ ", title))}
                    book = dict(key=key, series=series, answer=answer, chapters=chapters,
                                section="Front matter", items={}, totals={})
                for p, page in enumerate(pdf, 1):
                    tp = page.get_textpage(flags=fitz.TEXTFLAGS_TEXT)
                    text = tp.extractText()
                    texts.append(text)
                    if pair:
                        _collect(book, p, tp, text, emit)
                    for link in page.get_links():
                        if link.get("kind") == fitz.LINK_GOTO:
                            last_stats["internal_links"] += 1
                            target = link.get("page", -1)
                            if not 0 <= target < len(pdf):
                                emit(*key, "PDF.link", "review", f"p. {p}",
                                     f"Internal link {link.get('xref')} has no valid page destination.",
                                     "Test the link in a PDF viewer and regenerate the destination.")
                if not any(t.strip() for t in texts):
                    emit(*key, "PDF.no-text", "info", "Whole book",
                         "No searchable text extracted. Content checks unavailable.",
                         "Check whether this is an image-only edition or supply OCR text.")
                if pair:
                    group = re.sub("activities|solutions|questions|answers", "pair", name.name)
                    pairs[col, name.parent, group][answer] = book
                pages[key] = texts
        except Exception as exc:
            emit(*key, "PDF.unreadable", "error", f"After {len(texts)} pages",
                 f"{type(exc).__name__}: {str(exc).replace(str(file), path)[:200]}",
                 "Check that the PDF opens and that its complete text and links can be extracted.")
            pages[key] = []
    for group in pairs.values():
        if len(group) == 2:
            _pair_check(group[False], group[True], emit)
        else:
            book = next(iter(group.values()))
            emit(*book["key"], "PDF.companion", "review", "Whole book",
                 "No matching companion in the same folder, collection and version.",
                 "Include both editions to verify the item pairs.")
    _huat(pages, emit)
    return pages
