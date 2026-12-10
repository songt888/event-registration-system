"""Part C.2 matrix: one row per FR, BR and NFR of docs/traceability.md, with the result of its TEST IDs in a real run (S3-11 #252).

Usage (from the repo root, on the tagged commit):
  (cd server && npm test -- --reporter=json --outputFile=<dir>/vitest.json)   # the root script does not pass arguments on
  PLAYWRIGHT_JSON_OUTPUT_NAME=<dir>/playwright.json npx playwright test --reporter=json   # stdout also carries the DB reset log
  python3 docs/pdf/final/trace.py --vitest <dir>/vitest.json --playwright <dir>/playwright.json \
      --version "v1.0.0 (abc1234)" [--manual TEST-140=PASS ...] [--write docs/pdf/final/part-c.md]
Without --write the table is printed. With --write the C.2 table in that file is replaced. `--self-test` runs the checks below.
A TEST ID found in no executed test and not given with --manual makes its row INCOMPLETE; nothing is assumed to pass.
"""
import argparse
import json
import os
import re
import sys

TEST_RE = re.compile(r"TEST-(\d+)(?:\.\.(?:TEST-)?(\d+))?")
AC_RE = re.compile(r"AC-(\d+)(?:\.\.(?:AC-)?(\d+))?")
HEADER = "| Requirement | Feature | Sprint | AC or target | Actual verification (test file / method) | Result and version |"


def ids(text, pattern):
    """All numbers named in text, with A..B ranges expanded."""
    out = set()
    for a, b in pattern.findall(text):
        out.update(range(int(a), int(b or a) + 1))
    return out


def ranges(nums, prefix):
    """{1,2,3,5} -> 'TEST-01..03, TEST-05' (two-digit padding as in the docs)."""
    nums, parts, i = sorted(nums), [], 0
    while i < len(nums):
        j = i
        while j + 1 < len(nums) and nums[j + 1] == nums[j] + 1:
            j += 1
        a, b = f"{nums[i]:02d}", f"{nums[j]:02d}"
        parts.append(f"{prefix}-{a}" + (f"..{b}" if j > i else ""))
        i = j + 1
    return ", ".join(parts)


def requirement_rows(trace_md):
    """(requirement, feature, sprint, AC text, TEST text) for each FR/BR/NFR row of sections 2 to 4."""
    rows, section = [], ""
    for line in open(trace_md, encoding="utf-8"):
        if line.startswith("## "):
            section = line
        if section[3:5] in ("2.", "3.", "4.") and re.match(r"\| (FR|BR|NFR)-\d+", line):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            rows.append(cells[:5])
    return rows


def vitest_results(path):
    data = json.load(open(path, encoding="utf-8"))
    status = {"passed": "PASS", "failed": "FAIL"}
    for f in data["testResults"]:
        for t in f["assertionResults"]:
            yield os.path.basename(f["name"]), t.get("fullName") or t["title"], status.get(t["status"], "SKIPPED")


def playwright_results(path):
    data = json.load(open(path, encoding="utf-8"))
    status = {"expected": "PASS", "flaky": "PASS", "unexpected": "FAIL"}

    def walk(suite, names):
        names = names + ([suite["title"]] if suite.get("title") else [])
        for spec in suite.get("specs", []):
            for t in spec["tests"]:
                yield os.path.basename(spec["file"]), " ".join(names + [spec["title"]]), status.get(t["status"], "SKIPPED")
        for child in suite.get("suites", []):
            yield from walk(child, names)

    for suite in data["suites"]:
        yield from walk(suite, [])


def by_test_id(results):
    """TEST number -> list of (file, name, status) for every executed test whose name carries that ID."""
    found = {}
    for file, name, status in results:
        for n in ids(name, TEST_RE):
            found.setdefault(n, []).append((file, name, status))
    return found


def row_result(test_ids, found, manual):
    # one test named with several IDs of this row counts once
    runs = [s for _, _, s in {r for n in test_ids for r in found.get(n, [])}] + [manual[n] for n in test_ids if n in manual]
    missing = [n for n in test_ids if n not in found and n not in manual]
    if not test_ids:
        return "INCOMPLETE: no TEST ID"
    if "FAIL" in runs:
        return f"FAIL ({runs.count('FAIL')} of {len(runs)})"
    if missing:
        return f"INCOMPLETE: no run for {ranges(missing, 'TEST')}"
    if "SKIPPED" in runs:
        return f"SKIPPED ({runs.count('SKIPPED')} of {len(runs)})"
    return f"PASS ({len(runs)} test{'' if len(runs) == 1 else 's'})"


def matrix(rows, found, manual, version):
    lines = [HEADER, "|---|---|---|---|---|---|"]
    cell = lambda s: s.replace("|", "\\|")
    for req, feature, sprint, ac_text, test_text in rows:
        test_ids = ids(test_text, TEST_RE)
        if "Matching numbered tests" in test_text:  # the row names its tests through its AC IDs (NFR-07, review on #256)
            test_ids |= ids(ac_text, AC_RE)
        if req.startswith("NFR-06"):  # TEST-125 verifies NFR-06 (F-11 contract, Part C.3), the row text predates it
            test_ids.add(125)
        files = sorted({f for n in test_ids for f, _, _ in found.get(n, [])})
        by_hand = sorted(test_ids & set(manual))
        method = "; ".join(filter(None, [ranges(test_ids, "TEST"), ", ".join(f"`{f}`" for f in files),
                                         "by hand: " + ranges(by_hand, "TEST") if by_hand else ""]))
        ac = ranges(ids(ac_text, AC_RE), "AC") or ac_text
        result = row_result(test_ids, found, manual)
        key = req.split()[0]
        if not test_ids and key in manual:  # a requirement checked by hand, e.g. --manual NFR-08=PASS
            result, method = manual[key], "by hand: see Part D"
        lines.append(f"| {cell(req)} | {cell(feature)} | {cell(sprint)} | {cell(ac)} | {cell(method or test_text)} | "
                     f"{result}, `{version}` |")
    return "\n".join(lines)


def replace_table(md, table):
    """Swap the C.2 table (header to the next blank line) and drop the [v1.0.0] placeholder line above it."""
    start = md.index(HEADER)
    end = md.find("\n\n", start)
    md = md[:start] + table + (md[end:] if end != -1 else "\n")
    return re.sub(r"\[v1\.0\.0\]: regenerate the matrix[^\n]*\n\n", "", md)


def self_test():
    assert ids("TEST-57..TEST-61; TEST-03, draft TEST-81..89", TEST_RE) == {57, 58, 59, 60, 61, 3, 81, 82, 83, 84, 85, 86, 87, 88, 89}
    assert ranges({1, 2, 3, 5}, "TEST") == "TEST-01..03, TEST-05"
    found = by_test_id([("a.test.ts", "TEST-01 AC-01 logs in", "PASS"), ("b.spec.ts", "TEST-02 x", "FAIL"), ("a.test.ts", "TEST-03 y", "SKIPPED")])
    assert row_result({1}, found, {}) == "PASS (1 test)"
    assert row_result({1, 2}, found, {}).startswith("FAIL")
    assert row_result({1, 3}, found, {}).startswith("SKIPPED")
    assert row_result({1, 4}, found, {}) == "INCOMPLETE: no run for TEST-04"
    assert row_result({1, 4}, found, {4: "PASS"}) == "PASS (2 tests)"
    assert row_result({5, 6}, by_test_id([("c.test.ts", "TEST-05 TEST-06 both", "PASS")]), {}) == "PASS (1 test)"
    assert row_result(set(), found, {}) == "INCOMPLETE: no TEST ID"
    rows = [["NFR-07 Errors", "F-01", "S1", "AC-02 (samples)", "Matching numbered tests; TEST-03"],
            ["NFR-06 Restart", "F-11", "S1", "none", "Planned restart check"],
            ["NFR-08 README", "F-00", "S1", "none", "Planned count"]]
    out = matrix(rows, by_test_id([("a.test.ts", "TEST-02 x", "FAIL"), ("a.test.ts", "TEST-03 y", "PASS")]), {"NFR-08": "PASS"}, "v").splitlines()
    assert "FAIL (1 of 2)" in out[2], out[2]
    assert "INCOMPLETE: no run for TEST-125" in out[3], out[3]
    assert "| by hand: see Part D | PASS, `v` |" in out[4], out[4]
    md = f"x\n\n[v1.0.0]: regenerate the matrix from y.\n\n{HEADER}\n|---|\n| old |\n\n## C.3"
    assert replace_table(md, "NEW") == "x\n\nNEW\n\n## C.3"
    print("self-test ok")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--vitest")
    p.add_argument("--playwright")
    p.add_argument("--version")
    p.add_argument("--manual", action="append", default=[], help="TEST-NN=PASS|FAIL, or NFR-NN=PASS|FAIL for a row with no TEST ID, for a check run by hand (Part D evidence)")
    p.add_argument("--traceability", default="docs/traceability.md")
    p.add_argument("--write")
    p.add_argument("--self-test", action="store_true")
    a = p.parse_args()
    if a.self_test:
        return self_test()
    if not (a.vitest and a.playwright and a.version):
        p.error("--vitest, --playwright and --version are required")
    found = by_test_id(list(vitest_results(a.vitest)) + list(playwright_results(a.playwright)))
    manual = {int(k[5:]) if k.startswith("TEST-") else k: v for k, v in (m.split("=") for m in a.manual)}
    table = matrix(requirement_rows(a.traceability), found, manual, a.version)
    if a.write:
        md = open(a.write, encoding="utf-8").read()
        open(a.write, "w", encoding="utf-8").write(replace_table(md, table))
    else:
        print(table)
    failed = sum(s == "FAIL" for v in found.values() for _, _, s in v)
    print(f"{len(found)} TEST IDs found in the run; {failed} failing results", file=sys.stderr)


if __name__ == "__main__":
    main()
