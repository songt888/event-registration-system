"""Build the Final Delivery PDF (S3-11 #252).

Run from the repository root after `npm install` (Playwright prints the PDF; `pdftotext` from poppler reads it back):
  python3 docs/pdf/final/build.py <section>
writes docs/pdf/final/build/final_sec<section>_EN-009_P3.pdf

Order: front.md, part-a.md (A), part-b.md (B), part-c.md (A) followed by the full documents of appendix C,
part-d.md (B), part-e.md (A). A part that does not exist yet becomes a one-line placeholder. The build repeats until the
page of every "Part X:" and "Appendix CN:" heading stops moving, then fills {{pages:X}} and {{pages:CN}}. Before printing
it lists every em dash and every unfilled placeholder ([v1.0.0], [UAT], [video], [at submission]).
Reused from the Deliverable 2 builder (docs/pdf/d2/build.py).
"""
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path.insert(0, str(ROOT / "docs" / "pdf"))
import build_pdf  # the Deliverable 1 Markdown converter

PARTS = [("A", "part-a.md", "Final working product"),
         ("B", "part-b.md", "Engineering process and team evidence"),
         ("C", "part-c.md", "Final requirements and verification traceability"),
         ("D", "part-d.md", "Final QA and Product Definition of Done"),
         ("E", "part-e.md", "Demonstration video")]

# Part C appendices: the complete final documents, reproduced from the repository (handout 3.3 and 4.1).
APPENDICES = {"C": [
    ("C1", "docs/srs.md", "Software Requirements Specification"),
    ("C2", "docs/features.md", "Feature inventory"),
    ("C3", "docs/system-sds.md", "System-Level SDS"),
    ("C4", "docs/decisions.md", "Decision log (approved changes)"),
    ("C5", "docs/traceability.md", "Traceability matrix"),
    ("C6", "docs/sprints/sprint-1/f-01-auth.md", "F-01 contract"),
    ("C7", "docs/sprints/sprint-1/f-02-publish-event.md", "F-02 contract"),
    ("C8", "docs/sprints/sprint-1/f-03-browse-events.md", "F-03 contract"),
    ("C9", "docs/sprints/sprint-1/f-04-register.md", "F-04 contract"),
    ("C10", "docs/sprints/sprint-1/f-05-f-06-registrations.md", "F-05 and F-06 contract"),
    ("C11", "docs/sprints/sprint-2/f-07-cancel.md", "F-07 contract"),
    ("C12", "docs/sprints/sprint-2/f-08-manage-event.md", "F-08 contract"),
    ("C13", "docs/sprints/sprint-2/f-09-deadline.md", "F-09 contract"),
    ("C14", "docs/sprints/sprint-3/f-10-checkin.md", "F-10 contract"),
    ("C15", "docs/sprints/sprint-3/f-11-attendance.md", "F-11 contract"),
    ("C16", "docs/sprints/sprint-3/f-12-dashboard.md", "F-12 contract"),
    ("C17", "docs/sprints/sprint-3/f-13-hardening.md", "F-13 contract"),
]}
NAME = "final_sec{section}_EN-009_P3.pdf"
PLACEHOLDER = re.compile(r"\[(v1\.0\.0|UAT|video|at submission)\]")

CSS = """
@page { size: A4; margin: 14mm 13mm; }
body { font: 9.5pt/1.4 -apple-system, 'Helvetica Neue', Arial, sans-serif; color: #111; }
h1 { font-size: 16pt; margin: 0 0 6pt; break-before: page; } h1:first-of-type { break-before: auto; }
h2 { font-size: 13pt; margin: 14pt 0 5pt; border-bottom: 1px solid #999; break-after: avoid; } h3 { font-size: 11pt; break-after: avoid; }
h2.appendix { break-before: page; border-bottom: 2px solid #555; }
table { border-collapse: collapse; width: 100%; margin: 4pt 0 8pt; font-size: 8.5pt; } th, td { border: 1px solid #bbb; padding: 2pt 4pt; vertical-align: top; text-align: left; }
th { background: #eee; } code { font: 8.5pt Menlo, monospace; background: #f3f3f3; padding: 0 2pt; overflow-wrap: anywhere; }
pre { font: 7.5pt/1.3 Menlo, monospace; background: #f6f6f6; border: 1px solid #ddd; padding: 5pt; white-space: pre-wrap; }
blockquote { margin: 4pt 0 8pt; padding: 2pt 8pt; border-left: 3px solid #bbb; color: #222; }
a { color: #0645ad; text-decoration: none; overflow-wrap: anywhere; } img { max-width: 100%; max-height: 105mm; border: 1px solid #ccc; break-inside: avoid; }
"""


def appendix(key, path, title):
    """A repository document reproduced in full; its headings move down two levels so they sit under the appendix."""
    body = re.sub(r"<!--.*?-->", "", (ROOT / path).read_text(), flags=re.S)
    body = re.sub(r"^(#{1,4}) ", lambda m: "#" * min(len(m.group(1)) + 2, 6) + " ", body, flags=re.M)
    return f"## Appendix {key}: {title}\n\nSource: `{path}`, reproduced in full.\n\n{body}"


def source(pages):
    texts = [(HERE / "front.md").read_text()]
    for letter, file, title in PARTS:
        path = HERE / file
        texts.append(path.read_text() if path.exists() else f"# Part {letter}: {title}\n\n_{file} not written yet._\n")
        texts += [appendix(*a) for a in APPENDICES.get(letter, [])]
    text = "\n\n".join(re.sub(r"<!--.*?-->", "", t, flags=re.S) for t in texts)
    text = re.sub(r"\{\{pages:([A-E]\d*)\}\}", lambda m: pages.get(m.group(1), "?"), text)
    text = re.sub(r"(?<!!)\[([^\]]+)\]\((?!https?:)[^)]+\)", r"\1", text)  # repo-relative links mean nothing on paper
    return re.sub(r"^---$", "", text, flags=re.M)


def render(text):
    """Blockquotes and **bold** around `code` as in the Lab 6 and Lab 7 builders; fenced blocks stay untouched."""
    out = []
    for chunk in re.split(r"(^```.*?^```[ \t]*$)", text, flags=re.M | re.S):
        if chunk.startswith("```"):
            out.append(build_pdf.md(chunk))
            continue
        for part in re.split(r"((?:^> .*\n?)+)", chunk, flags=re.M):
            if part.startswith("> "):
                out.append("<blockquote>" + build_pdf.md(re.sub(r"^> ", "", part, flags=re.M)) + "</blockquote>")
            elif part:
                out.append(build_pdf.md(part))
    html = re.sub(r"<h2>(Appendix [A-E]\d+:)", r"<h2 class='appendix'>\1", "".join(out))
    return "".join(s if s.startswith("<pre") else re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
                   for s in re.split(r"(<pre.*?</pre>)", html, flags=re.S))


def print_pdf(html, pdf):
    out = HERE / "build"
    out.mkdir(exist_ok=True)
    page = out / "final.html"
    page.write_text(f"<!doctype html><meta charset='utf-8'><base href='{HERE.as_uri()}/'><style>{CSS}</style>{html}")
    js = ("const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();"
          f"await p.goto({str(page.as_uri())!r});await p.pdf({{path:{str(pdf)!r},format:'A4',printBackground:true,"
          "displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:\"<div style='font-size:7pt;width:100%;text-align:center'>"
          "<span class=pageNumber></span> / <span class=totalPages></span></div>\",margin:{top:'14mm',bottom:'14mm',left:'13mm',right:'13mm'}});await b.close();})()")
    subprocess.run(["node", "-e", js], cwd=ROOT, check=True)


def part_pages(pdf):
    """Page range of every part and appendix: a part ends where the next part starts; an appendix ends where the next
    heading of either kind starts (parts and appendices both start a new page)."""
    pages = subprocess.run(["pdftotext", "-layout", str(pdf), "-"], check=True, capture_output=True, text=True).stdout.split("\f")
    starts = {}
    for n, text in enumerate(pages, 1):
        for m in re.finditer(r"^\s*(?:Part ([A-E]):|Appendix ([A-E]\d+):)", text, flags=re.M):
            starts.setdefault(m.group(1) or m.group(2), n)
    total = len([p for p in pages if p.strip()])

    def end(key, first):
        later = [n for k, n in starts.items() if n > first and (len(k) == 1 or len(key) > 1)]
        return min(later) - 1 if later else total

    return {k: str(v) if end(k, v) == v else f"{v}–{end(k, v)}" for k, v in starts.items()}


def main():
    section = sys.argv[1] if len(sys.argv) > 1 else "X"
    pdf = HERE / "build" / NAME.format(section=section)
    pages, final = {}, ""
    for _ in range(4):
        final = source(pages)
        print_pdf(render(final.replace("&lt;section&gt;", section)), pdf)
        found = part_pages(pdf)
        if found == pages:
            break
        pages = found
    else:
        sys.exit("page ranges kept moving; check the headings")
    for key in sorted(pages, key=lambda k: (k[0], int(k[1:] or 0))):
        print(f"{'Part' if len(key) == 1 else 'Appendix'} {key}: pages {pages[key]}")
    for line in final.splitlines():
        if "—" in line:
            print(f"em dash, clear before submit: {line.strip()[:110]}")
    left = sorted(set(PLACEHOLDER.findall(final)))
    print(f"unfilled placeholders: {', '.join(left) if left else 'none'}")
    print(f"wrote {pdf}")


if __name__ == "__main__":
    main()
