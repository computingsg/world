"""Offline checks on GitHub Pages source inventories. Never fetch or execute page content."""
from collections import Counter, defaultdict
from html.parser import HTMLParser
import json
from pathlib import PurePosixPath
import posixpath
import re
from urllib.parse import quote, unquote, urljoin, urlsplit

ROOT = "computingsg.github.io"
ORIGIN = "https://computing.sg/"
HTML = {".htm", ".html"}
MD = {".md", ".markdown"}
CSS_URL = re.compile(r"""url\(\s*['"]?([^\s'")]+)['"]?\s*\)""", re.I)
INLINE_LINK = re.compile(r"""!?\[([^\]\n]*)\]\(\s*<?([^\s()<>]+)>?(?:\s+["'][^\n]*?["'])?\s*\)""")
SOURCE_ATTRS = {
    "a": ["href"], "area": ["href"], "link": ["href"], "img": ["src"],
    "script": ["src"], "source": ["src"], "video": ["poster", "src"],
    "audio": ["src"], "iframe": ["src"], "object": ["data"], "track": ["src"],
    "embed": ["src"], "input": ["src"], "image": ["href", "xlink:href"],
}


def _css(content, first_line=1):
    stripped = re.sub(r"/\*.*?\*/", lambda m: "\n"*m[0].count("\n"), content, flags=re.S)
    for i, line in enumerate(stripped.splitlines(), first_line):
        for url in CSS_URL.findall(line):
            if not url.startswith(("#", "data:")):
                yield i, url


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.text = []
        self.ids = {}
        self.anchors = set()
        self.duplicates = []
        self.no_alt = []
        self.links = []
        self.labels = []
        self.base = None
        self.has_title = False
        self.doc = False
        self.lang = ""
        self.mode = Counter()
        self.scripts = []
        self.imports = set()

    def handle_starttag(self, tag, attrs):
        a = {k: v or "" for k, v in attrs}
        line = self.getpos()[0]
        if tag in ("template", "script", "style", "nav", "footer", "title", "svg"):
            self.mode[tag] += 1
        if self.mode["template"]:
            return
        if tag == "html":
            self.doc = True
            self.lang = a.get("lang", "").strip()
        if tag == "base" and self.base is None and "href" in a:
            self.base = a["href"]
        if tag == "script" and a.get("src"):
            self.imports.add(a["src"].split("?")[0])
        if a.get("id"):
            key = a["id"]
            if key in self.ids:
                self.duplicates.append((line, key, self.ids[key]))
            self.ids.setdefault(key, line)
            self.anchors.add(key)
        if tag == "a" and a.get("name"):
            self.anchors.add(a["name"])
        if tag == "label" and a.get("for"):
            self.labels.append((line, a["for"]))
        if tag == "img" and "alt" not in a and a.get("aria-hidden") != "true" and not (
                a.get("aria-label") or a.get("aria-labelledby") or a.get("role") in ("presentation", "none")):
            self.no_alt.append((line, a.get("src", "(dynamic image)")[:90]))
        for attr in SOURCE_ATTRS.get(tag, []):
            if a.get(attr):
                self.links.append((line, a[attr]))
        if tag in ("img", "source") and "srcset" in a and "data:" not in a["srcset"]:
            for item in a["srcset"].split(","):
                if item.strip():
                    self.links.append((line, item.split()[0]))
        if "style" in a:
            self.links.extend(_css(a["style"], line))

    def handle_endtag(self, tag):
        if self.mode[tag]:
            self.mode[tag] -= 1

    def handle_data(self, data):
        if self.mode["template"] or self.mode["svg"]:
            return
        if self.mode["style"]:
            self.links.extend(_css(data, self.getpos()[0]))
        elif self.mode["script"]:
            self.scripts.append((self.getpos()[0], data))
        elif not self.mode["nav"] and not self.mode["footer"]:
            self.text.append(data)
            if self.mode["title"] and data.strip():
                self.has_title = True


def _markdown(content):
    links, text, fence = [], [], ""
    for line_no, line in enumerate(content.splitlines(), 1):
        marker = re.match(r"^\s*(```+|~~~+)", line)
        if marker:
            if not fence:
                fence = marker[1]
            elif marker[1].startswith(fence):
                fence = ""
            continue
        if fence:
            continue
        line = re.sub(r"`[^`]*`", "", line)
        links.extend((line_no, m[2]) for m in INLINE_LINK.finditer(line))
        text.append(INLINE_LINK.sub(r"\1", line))
    return links, text


# Recognise only repeated, literal choice objects with explicit true/false flags,
# or a literal string list immediately followed by a numeric answer field.
LITERAL = r"""(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')"""
OBJ = r"""\{(?:[^{}'"]|""" + LITERAL + r""")*\}"""
CHOICES = re.compile(r"""\b(?:options|opts)["']?\s*:\s*\[\s*((?:""" + OBJ + r"""\s*(?:,\s*)?){2,})\]""")
NUMBERED = re.compile(r"""\b(?:options|opts)["']?\s*:\s*\[\s*((?:""" + LITERAL +
                      r"""\s*(?:,\s*)?){2,})\]\s*,\s*["']?(?:ans|answer|correct|c)["']?\s*:\s*(-?\d+)\s*[,}]""")


def _quizzes(js, first_line, report, counts):
    for m in CHOICES.finditer(js):
        objects = re.findall(OBJ, m[1])
        flags = [re.search(r"""(?:\{|,)\s*['"]?(?:ok|correct)['"]?\s*:\s*(true|false)\s*[,}]""", o) for o in objects]
        if all(flags):
            counts["quiz_sets_checked"] += 1
            if not any(flag[1] == "true" for flag in flags):
                report("QUIZ_KEY", "review", first_line + js.count("\n", 0, m.start()),
                       f"All {len(flags)} choices are marked false.",
                       "Try the activity and confirm a valid response can score.")
    for m in NUMBERED.finditer(js):
        options = [s[1:-1].strip() for s in re.findall(LITERAL, m[1])]
        counts["quiz_sets_checked"] += 1
        line = first_line + js.count("\n", 0, m.start())
        if len(m[2]) > 9 or not 0 <= int(m[2]) <= len(options):
            report("QUIZ_KEY", "review", line, f"Answer {m[2][:12]} for {len(options)} choices.",
                   "Check the expected answer and whether the index starts at zero or one.")
        if len(set(options)) < len(options):
            report("QUIZ_REPEAT", "review", line, "Two literal options have identical wording.",
                   "Read the rendered options and distinguish repeated distractors.")


def _path(cid, rel):
    return "/" + ("" if cid == ROOT else cid + "/") + rel


def _glossary_anchors(pages, scripts, counts):
    """Resolve SG NOAI glossary fragments only with controller, page and data evidence."""
    for (cid, rel), page in pages.items():
        if "glossary-app" not in page.ids or page.base:
            continue
        imported = {p: scripts.get((cid, posixpath.normpath(posixpath.join(posixpath.dirname(rel), p))), "")
                    for p in page.imports}
        js = imported.get("static/glossary.js", "")
        data = imported.get("static/glossary-data.js", "")
        if not all(marker in js for marker in ("window.GLOSSARY", "^#term-", "exec(location.hash)", "byId[m[1]]")):
            continue
        assignment = re.search(r"window\.GLOSSARY\s*=\s*", data)
        if not assignment:
            continue
        try:
            entries, _ = json.JSONDecoder().raw_decode(data, assignment.end())
        except (ValueError, RecursionError):
            continue
        if isinstance(entries, list):
            for item in entries:
                if isinstance(item, dict) and isinstance(item.get("id"), str) and re.fullmatch("[a-z0-9-]+", item["id"]):
                    page.anchors.add("term-" + item["id"])
                    counts["glossary_terms_indexed"] += 1


def scan_web(inputs, emit, complete=None, stats=None):
    """Return {(collection, relative_path): [text]}. complete lists fully indexed IDs.

    None in place of a local Path records a known asset without reading it.
    A partial inventory can still prove an exact match, but cannot prove absence.
    """
    files = {(c, r): f for c, r, f in inputs}
    ids = {c for c, r in files}
    complete = ids if complete is None else set(complete)
    names = {c.casefold(): c for c in sorted(ids)}
    paths = {_path(*key): key for key in files}
    folded = defaultdict(list)
    for path in paths:
        folded[path.casefold()].append(path)
    counts = Counter(pages_read=0, local_links_checked=0, fragments_checked=0,
                     quiz_sets_checked=0, unchecked_links=0)
    pages, texts, references, glossary_scripts = {}, {}, {}, {}

    def report(rule, severity, line, evidence, fix):
        emit(cid, rel, "WEB." + rule, severity, f"L{line}", evidence, fix)

    for (cid, rel), file in sorted(files.items()):
        ext = PurePosixPath(rel).suffix.lower()
        if any(part in {"_build", ".github", "node_modules", ".git", "__pycache__"}
               or part.startswith("_backup") for part in PurePosixPath(rel).parts):
            continue
        if not file or ext not in HTML | MD | {".css", ".js", ".mjs"}:
            continue
        try:
            raw = file.read_text(encoding="utf-8-sig")
        except (OSError, UnicodeError) as exc:
            report("READ", "review", 1, f"Cannot read UTF-8 source ({type(exc).__name__}).",
                   "Check the file and encoding before rerunning.")
            continue
        if ext in {".js", ".mjs"}:
            if PurePosixPath(rel).name in {"glossary.js", "glossary-data.js"}:
                glossary_scripts[cid, rel] = raw
            _quizzes(raw, 1, report, counts)
            continue
        base = ORIGIN + quote(_path(cid, rel)[1:])
        if ext == ".css":
            references[cid, rel] = base, list(_css(raw))
            continue
        if ext in HTML:
            page = Page()
            try:
                page.feed(raw)
                page.close()
                if page.base:
                    base = urljoin(base, page.base)
            except (AssertionError, ValueError, RecursionError):
                report("PARSE", "review", 1, "HTML or base URL could not be parsed.",
                       "Validate the source and base URL.")
                continue
            pages[cid, rel] = page
            links, text = page.links, page.text
            if page.doc and not page.has_title:
                report("TITLE", "review", 1, "No nonempty document title.",
                       "Give the page a title naming the resource and activity.")
            if page.doc and not page.lang:
                report("LANG", "review", 1, "No document language.",
                       "Set lang on the html element for screen readers.")
            for line, ident, earlier in page.duplicates:
                if "{" not in ident:
                    report("DUP_ID", "error", line, f'ID "{ident[:100]}" also appears at L{earlier}.',
                           "Use distinct IDs and update labels, links and JS selectors.")
            if page.no_alt:
                line, example = page.no_alt[0]
                report("ALT", "review", line, f"{len(page.no_alt)} image(s) lack alt text. First: {example}",
                       'Describe essential visual information without giving away answers. Use alt="" for decoration.')
            for line, target in page.labels:
                if target not in page.ids and "{" not in target:
                    report("LABEL", "review", line, f'No static control with id="{target[:100]}".',
                           "Check the rendered form and point the label at its control.")
            for line, js in page.scripts:
                _quizzes(js, line, report, counts)
        else:
            links, text = _markdown(raw)
        counts["pages_read"] += 1
        references[cid, rel] = base, links
        texts[cid, rel] = [" ".join(" ".join(text).split())]

    _glossary_anchors(pages, glossary_scripts, counts)
    for (cid, rel), (base, links) in references.items():
        for line, raw in links:
            url = raw.strip()
            if not url or url == "#" or any(x in url for x in ("{{", "{%", "${", "<%")):
                counts["unchecked_links"] += 1
                continue
            try:
                resolved = urlsplit(urljoin(base, url))
                host = resolved.hostname
            except ValueError:
                report("URL", "review", line, "Malformed URL.", "Review the URL syntax.")
                counts["unchecked_links"] += 1
                continue
            if resolved.scheme not in ("http", "https") or host not in ("computing.sg", ROOT):
                counts["unchecked_links"] += 1
                continue
            path = unquote(resolved.path) or "/"
            clean = "/" + posixpath.normpath(path).lstrip("/")
            first = clean.split("/")[1].casefold()
            owner = names.get(first, ROOT)
            candidates = [] if path.endswith("/") else [clean]
            stem = clean.rstrip("/")
            candidates.extend(stem + suffix for suffix in ("/index.html", "/index.htm", "/index.md"))
            if stem and not path.endswith("/") and not PurePosixPath(stem).suffix:
                candidates.extend([stem + ".html", stem + ".md"])
            if clean.endswith(".html"):
                candidates.append(clean[:-5] + ".md")
            target = next((paths[p] for p in candidates if p in paths), None)
            if target is None and owner not in complete:
                counts["unchecked_links"] += 1
                continue
            counts["local_links_checked"] += 1
            if target is None:
                case = next((folded[p.casefold()][0] for p in candidates if p.casefold() in folded), None)
                if case:
                    report("CASE", "error", line, f"{path[:150]} differs in case from {case[:150]}.",
                           "Match capitalisation exactly on case-sensitive hosting.")
                else:
                    severity = "review" if not PurePosixPath(clean).suffix or rel.lower().endswith(".md") else "error"
                    report("TARGET", severity, line, f"No local target for {path[:180]}.",
                           "Check the built route. Restore the file or correct the path.")
                continue
            fragment = unquote(resolved.fragment).split(":~:")[0]
            if PurePosixPath(rel).suffix.lower() in MD and re.fullmatch(r"L\d+(?:-L?\d+)?", fragment):
                continue  # GitHub source line reference, not a page anchor
            if fragment and target in pages and fragment.lower() != "top" and not fragment.startswith(("/", "!")):
                counts["fragments_checked"] += 1
                if fragment not in pages[target].anchors:
                    query = "?" + resolved.query if resolved.query else ""
                    report("ANCHOR", "review", line, f'No static anchor "{fragment[:80]}" in {(_path(*target)+query)[:180]}.',
                           "Verify dynamic navigation or update the fragment and destination ID together.")
    if stats is not None:
        stats.update(counts)
    return texts
