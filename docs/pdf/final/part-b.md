<!-- Final Delivery PDF, Part B (S3-11 #252). Author: B (Nattakit Prasertsak). Checker: A. Release values come from the release records of v1.0.0 (S3-09 #250) and v1.0.1 (S3-13 #271, PR #278); [check] values are confirmed before the build. Times are UTC+7. -->

# Part B: Engineering process and team evidence

Part B shows the engineering chain that produced the product over all three sprints and the labs in between. The order was: requirements and contracts first, then one bounded Issue per change, a feature, fix or docs branch, red tests before green code, a review by the other student, integration on a staging branch, a reviewed release PR into `main`, and a tag. All times are UTC+7.

## B.1 Workflow used in every sprint

| Step | Rule (AGENTS.md, `docs/sprints/plan.md`) | Where it shows |
|---|---|---|
| Contract first | Feature SDS, AC and STS are merged before any test is written; a wrong contract is fixed in its own `docs:` PR | Appendices C6 to C17, version history in each contract |
| One Issue per change | Every PR links an Issue with its FR/BR/F/AC IDs; the Kanban board moves Backlog to Done | Issues #7, #246 below |
| Bounded branches | `feature/`, `fix/`, `docs/` branches named after the Issue, cut from the sprint or lab staging branch. One exception: `fix/s3-g1-g2-tables` (#269) is named after the glitch IDs instead of its Issue #268 (`fix/s3-68-...`); A noted it in the review, and it was kept rather than renamed under an open PR | B.3 |
| TDD | A red commit that fails on the missing behavior (never a compile or fixture error), then green, both runs recorded | B.3, `docs/evidence/tdd/` |
| Review | The other student reviews with a specific check; authors never approve their own PR. Since #230 the reviewer merges | B.3 |
| Staging, release, tag | `sprint-N-staging` or `labN-staging`, then a reviewed release PR into `main`, then an immutable tag; earlier tags never move | B.2 |

## B.2 Release history

Every release is a reviewed PR from a staging branch into `main`, tagged on the merge commit and deployed by the `main` pipeline to Cloud Run (from Lab 5 on).

| Tag | Commit | Release PR (merged) | Content | Cloud Run revision |
|---|---|---|---|---|
| `v0.1.0-sprint1` | `12dcd3c` | #79 (2026-11-08 13:07) | Sprint 1: F-01 to F-06 | not deployed (D1 had no cloud) |
| `v0.1.1-lab5` | `d9cf666` | #105, #110 (2026-11-21 15:40) | Lab 5: Docker image, CI, first deploy | none: deploy run 44885988467 stopped at the settings check, no cloud change; first revision with `v0.1.2-lab5` |
| `v0.1.2-lab5` | `04e8590` | #113 (2026-11-21 16:50) | Lab 5: portal `deploy.yml` pipeline | `s47a6b53b-00005-5l7` |
| `v0.1.3-lab6` | `502d2a6` | #181 (2026-11-26 23:23) | Lab 6: UAT defect fixes | `s47a6b53b-00006-7bv` |
| `v0.2.0-lab7` | `861f01f` | #193 (2026-11-27 12:58) | Lab 7: CR-01, BR-10 `TIME_CONFLICT` | `s47a6b53b-00007-mkk` |
| `v0.3.0-sprint2` | `7e34f1b` | #235 (2026-11-28 15:15) | Sprint 2: F-07 cancel, F-08 manage event, F-09 deadline | `s47a6b53b-00008-qrx` |
| `v0.4.0-rc1` | `d2b5087` | #243 (2026-11-28 17:47) | D2 candidate: F-10 check-in | `s47a6b53b-00009-txn` |
| `v1.0.0` | `160d9a3` | #262 (2026-12-10 13:30) | Final: F-11 attendance, F-12 summary, F-13 hardening | `s47a6b53b-00010-zxb`, then `s47a6b53b-00011-p9c` after the durability redeploy |
| `v1.0.1` | `e278889` | #275 (2026-12-10 21:26) | Submitted release: change requests D-40 (started events show `Expired`) and D-41 (layout glitches G1 to G4, L6-O1, L6-O2, dates on one line, My events actions, Edit form load race) | `s47a6b53b-00012-ztd`, then `s47a6b53b-00013-wjh` after the durability redeploy |

Merged PRs by base branch (from `gh pr list --state merged` on 2026-12-10, 11:00 UTC+7, 135 in total): sprint 1: 36, sprint 2: 12 plus 5 into feature branches, sprint 3: 11 plus 3 into feature branches, lab 5: 18, lab 6: 31, lab 7: 11, releases into `main`: 8. Merged after that count, on 2026-12-10: the release PRs #262 and #275, and #264, #265, #267, #269, #272, #273, #274, #277, #278 and #279 into `sprint-3-staging`.

## B.3 Two Issue and PR chains from different sprints

### Chain 1, Sprint 1: F-04 Register for an event (Issue #7)

FR-06, BR-02 to BR-04, NFR-04; AC-12 to AC-16, AC-27, AC-28, AC-37, AC-43, AC-44. Pair split: B specified and wrote the red tests, A implemented, each reviewed the other.

| Step | PR / commit | Branch | Author | Reviewer and substance | Date |
|---|---|---|---|---|---|
| Contract | #54, `fcd27c7` to `aae6056` | `docs/s1-02-f04` into `sprint-1-staging` | B | A requested changes twice (12:28, 12:42): align validation and error states with the system SDS, cover unknown and expired sessions in AC-43, assert the full validation envelope in TEST-44, add a DRAFT case to TEST-16. Approved after 12 commits; merged `f9c59d8` | 2026-11-07 15:50 |
| Red (B) | `6153fbb`, `e98ead9` | `feature/s1-07-register` | B | `npm test -- registrations` at `6153fbb`: 7 integration tests failed, the unit file failed to load because the service did not exist yet; saved in `docs/evidence/tdd/TEST-13-red.txt` | 2026-11-07 20:38 |
| Red (A) | `7bdf410` | same | A | TEST-37, TEST-43, TEST-44 failed with 404 before the route existed | 2026-11-07 20:48 |
| Green | #65, `e3c3933`, `64f05b6` | same, into `sprint-1-staging` | A | B requested changes (21:03): the green evidence file and the decision on test ownership were missing. Re-checked `64f05b6`: 58 of 58 passed, build OK. Approved and merged by B, `c508973` | 2026-11-07 21:26 |
| E2E | #68, `0442ecc` | `feature/s1-09-e2e-full-event` | B | A approved; TEST-23 full-event journey | 2026-11-07 22:04 |
| Integration and release | #79, merge `12dcd3c` | `sprint-1-staging` into `main` | B | A commented, then approved after the release run; tag `v0.1.0-sprint1` | 2026-11-08 13:07 |

Later changes to the same feature kept the chain visible: CR-01 (Lab 7) revised the F-04 contract to version 1.7 in #185 before its red test, and the BR-10 `TIME_CONFLICT` check was released in `v0.2.0-lab7`.

### Chain 2, Sprint 3: F-11 Attendance record and report (Issue #246)

FR-13, NFR-06; AC-120 to AC-127, D-37. B authored contract, red and green; A reviewed every step.

| Step | PR / commit | Branch | Author | Reviewer and substance | Date |
|---|---|---|---|---|---|
| Contract | #224, `9c2f111` to `8a3dc83` | `docs/s3-01-contracts-f10-f11` into `sprint-3-staging` | B | A reviewed it four times (three reviews dismissed by new pushes, then approved). Review fix `a94991a`: D-36 participant 403 and the cancel-after-start order, D-37 "checked in" means ACTIVE with a CheckIn row, TEST-114 split. Merged `846fabd` | 2026-11-28 15:43 |
| Red | #254, `6cd763d` | `feature/s3-11-attendance-red` into `feature/s3-11-attendance` | B | Red run: `npm test` 6 failed, 153 passed (159), every failure the missing route (`expected 404 to be 200`); E2E TEST-126 and TEST-127 failed on the missing link and page. A requested changes (2026-12-10 03:12): "Checked in 1" also matched inside "Not yet checked in 1", so the count assertions could pass for the wrong reason. Fix `452ab1b` uses exact matches. Approved, merged `c841250` | 2026-12-10 03:40 |
| Green | #257, `0d3d05e`, `72e18e7` | `feature/s3-11-attendance` into `sprint-3-staging` | B | Tested commit `0d3d05e`: `npm test` 164 passed (164), `npm run test:e2e` 30 passed, 0 failed, 0 skipped. Disclosed change: TEST-126 uses `participant4`, because `participant2` collided with TEST-119 through BR-10. A approved and merged `895c291`; Issue #246 closed | 2026-12-10 03:55 |
| Release | #262, merge `160d9a3`, tag `v1.0.0` | `sprint-3-staging` into `main` | A | B checked the diff `main...sprint-3-staging` (63 files) against F-11 to F-13 at head `b81d1da`, after the sync PR #264, approved and merged by hand; CI `test-and-docker` and `e2e` green | 2026-12-10 13:30 |

### Change requests after `v1.0.0` (release `v1.0.1`)

Each change followed the same order as the chains above: Issue, contract commit, red commit run on the old code, green commit, review by the other student, merge into `sprint-3-staging`, then the release PR.

| Issue / PR | Change | Contract, red, green | Author, reviewer |
|---|---|---|---|
| #266 / #267 | D-40: a started event shows `Expired` (AC-142, TEST-142) | `0466c21`, `798e6c2`, `0189ff3` | A, B |
| #268 / #269 | D-41: G1 to G4, L6-O1, L6-O2 (AC-143 to AC-147) and the Edit form load race (AC-148) | `86b30c8`, `2834d06`, `6cbf6e4`; `3050a5c`, `7ee7967` and `672f131`, `8714a4f`; `6071030`, `ce28d8f`, `1ea79d8` | B, A |
| #270 / #273 | A's review nits on #269: dates on one line (AC-149, TEST-149) | `e997b3a`, `6cd27b9`, `75ac84d` | B, A |
| #276 / #277 | My events: links on one line, buttons below (AC-150, TEST-150) | `3a13bd8`, `b465909`, `a88018b` | B, A |
| #271 / #275 | Release `v1.0.1`: A ran the entry checks on `af49d89` (build, 171 + 40 tests, bench); B checked the same head, approved and merged by hand; A tagged and deployed | merge `e278889`, tag `v1.0.1` | A, B |

Disclosed in #269: the red commit `672f131` (TEST-147 for the organizer) was run on a working tree that already held the participant part of the fix; it still failed on the organizer case it was written for.

## B.4 Contributions

| Area | A (Kirakit Kingkaew, songt888) | B (Nattakit Prasertsak, stickkersz) |
|---|---|---|
| Sprint 1 | SRS #48, feature inventory #50, traceability #51, F-01 and F-02 contracts; foundation #58 to #60, F-01 #62, F-04 green, F-05 #66, E2E golden journey #70, D1 PDF #78 | System SDS and sprint plan #49, F-03, F-04, F-05/F-06 contracts; F-04 red, F-02 #63, F-03 #64, F-06 #67, QA runs #69 #72, shared UI style #76, release PR #79 |
| Labs 5 to 7 | Cloud-ready app and demo seed #96, `deploy.sh` #100, cloud deploys and release PRs into `main`, UAT of team Est #130 | Dockerfile #97, CI #98, deploy workflow #104, retest of Est's fixes #192, CR-01 contract #185 and red/green #190, readiness and debt record #211 |
| Sprint 2 | F-07 and F-09 contracts #221, schema #225, F-07 green #228, F-09 red #229 #230 and green #233 | F-08 contract #222, F-07 red #226, F-08 red #227 and green #231 |
| Sprint 3 and final | F-12 and F-13 contracts #234, F-12 red #255 and green #259, F-13 login limit #253, `v1.0.0` and `v1.0.1` releases, deploys and records #265 #278, D-40 #267, PDF builder and Parts A, C, E #256 | F-10 and F-11 contracts #224, F-10 red #240 and green #242, F-11 red #254 and green #257, F-13 bench and NFR-09 checklist #258, D-41 layout fixes #269 #273 #277, final UAT cases #274, Est UAT #251, Parts B, D |
| Reviews | Reviewed and merged B's PRs | Reviewed and merged A's PRs |
| Merged PRs (author, on 2026-12-10, 11:00 UTC+7) | 81 | 54 |

## B.5 AI-use declaration

Both students used AI coding assistants. B used Claude Code (Anthropic) to draft contracts, red tests, implementation, review notes, evidence scripts and Parts B and D. B also ran it as an autopilot under B's account and written rules (`docs/sprints/sprint-1/ai-use.md`): it posted first-pass reviews of A's PRs, including the changes request and the approval on #259 (each opens with "B's autopilot, for stickkersz"), and a watchdog session merged approved PRs into the staging branches only after its own full recheck passed (for example #260, #267, #272). Two of those were B's own PRs, merged by B's account after A's approval: the sync PR #264 and the UAT-cases PR #274 (docs only). That departs from the rule that the reviewer merges, and is disclosed here. A used Claude Code (Anthropic) to draft contracts, red tests, implementation, reviews, release checks, evidence scripts (`deploy/e_e_final.py`, `docs/pdf/final/trace.py`) and Parts A, C and E. A also used it to run `gh` commands on A's explicit instruction: pushing, opening PRs, posting review replies, closing Issues, moving Kanban cards and one merge (#254). In Sprint 1, A also used Codex for the SRS and early contracts (`docs/sprints/sprint-1/ai-use.md`). A posted every approval personally. Approvals and merges were the reviewing student's decision. Some were carried out by that student's AI session on their explicit instruction, or by B's autopilot under B's account and rules (named in the review text); no AI session merged into `main`. Every review checked the diff and the test run, the tests and counts in this PDF come from real runs, and both students can explain every change.
