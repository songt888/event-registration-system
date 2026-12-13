<!-- Final Delivery PDF, Part D (S3-10 #251, S3-11 #252). Author: B (Nattakit Prasertsak). Checker: A. Release values come from docs/sprints/sprint-3/release-v1.0.1.md (S3-13 #271, PR #278) and release-v1.0.0.md (S3-09 #250); UAT values from Est's run on the deployed v1.0.1 (#281). Times are UTC+7. -->

# Part D: Final QA and Product Definition of Done

Part D shows the final build and tests on the submitted commit, Est's independent acceptance of the deployed release, every defect and its status, the deployment and its post-deployment checks, how to reproduce the system, and the Definition of Done reviewed against this evidence.

## D.1 Final build, tests and CI on the release commit

The submitted release is `v1.0.1`: merge commit `e278889` of release PR #275 (D.5). All commands ran on its tested staging head `af49d89`, whose tree is identical to `e278889` (`git diff af49d89 e278889` is empty), in a clean worktree after `npm ci`, Docker PostgreSQL 16, Node 24.19.0, on 2026-12-10. B repeated the same run on `af49d89` with the same counts.

| Command | What it runs | Result |
|---|---|---|
| `npm run build` | server `tsc` and client `vite build` | exit 0 |
| `npm test` | unit and API/DB integration on `DATABASE_URL_TEST` (Vitest, Supertest) | 171 passed (22 files), 0 failed, 0 skipped |
| `npm run test:e2e` | Playwright journeys on `DATABASE_URL_E2E`, reset and seeded first | 40 passed, 0 failed, 0 skipped (2.2 min) |
| `npm run bench` | NFR-05 response-time bench on a disposable local database (TEST-140) | PASS: p50 36.0 ms, p95 42.4 ms, max 61.4 ms (target p95 < 500 ms) |
| CI `test-and-docker`, `e2e` | the required checks on the release PR | both success on #275 (head `af49d89`), run 48562054969 |

No required test is skipped, disabled or weakened.

Two test excerpts (both run in the suites above):

Domain rule, capacity under concurrent requests (BR-02, D-10): 20 participants register at the same moment for 5 places; exactly 5 ACTIVE rows are stored and the other 15 get 409 `EVENT_FULL` (`server/src/registrations.limits.int.test.ts`).

```ts
it('TEST-37 AC-37 stores exactly 5 ACTIVE registrations when 20 participants register at once for capacity 5', async () => {
  const e = await publishedEvent(5);
  const ps = [];
  for (let i = 1; i <= 20; i++) ps.push(await login(`p${i}@example.com`));

  const results = await Promise.all(ps.map((p) => register(e.id, p.cookie)));

  expect(results.filter((r) => r.status === 201)).toHaveLength(5);
  const rejected = results.filter((r) => r.status !== 201);
  expect(rejected).toHaveLength(15);
  for (const r of rejected) {
    expect(r.status).toBe(409);
    expect(errorBody(r).code).toBe('EVENT_FULL');
  }
  const rows = await prisma.registration.findMany({ where: { eventId: e.id, status: 'ACTIVE' } });
  expect(rows).toHaveLength(5);
  expect(new Set(rows.map((r) => r.participantId)).size).toBe(5);
}, 60000);
```

Access restriction on the attendance report (F-11): a participant and another organizer are refused for every event state, a missing or hidden event reads as not found for another organizer, and a malformed id is a 400 (`server/src/attendance.int.test.ts`).

```ts
it('TEST-123 AC-123 refuses participants, another organizer and a malformed id without attendance data', async () => {
  // o owns the four events; o2 is another organizer; p1 is a participant.
  for (const id of [published.id, draft.id, MISSING]) expectError(await report(id, p1.cookie), 403, 'FORBIDDEN');
  for (const id of [published.id, closed.id]) expectError(await report(id, o2.cookie), 403, 'FORBIDDEN');
  for (const id of [draft.id, cancelledEvent.id, MISSING]) expectError(await report(id, o2.cookie), 404, 'EVENT_NOT_FOUND');

  const bad = await report('not-a-uuid', o.cookie);
  expect(bad.status).toBe(400);
  expect(errorBody(bad).code).toBe('VALIDATION_ERROR');
});
```

The TEST-123 excerpt leaves out the sign-in and seeding lines and two checks on the 400 body; the full test is in the file named above.

NFR measurements against their SRS targets are in Part C (traceability matrix). The NFR-09 checklist on the Sprint 2 and 3 screens (TEST-141) passed 23 of 23 checks on `b28b8ed` (#258) and again 23 of 23 on the `v1.0.1` code (`0251374`, #279) (`docs/sprints/sprint-3/evidence/nfr-09/README.md`).

## D.2 Independent acceptance (UAT) and re-test

Tester: team Est (EN-033), the Lab 6 partner, on the deployed `v1.0.1` (revision `s47a6b53b-00013-wjh`). Accounts were handed over privately; this PDF names account labels only. Cases: `docs/sprints/sprint-3/uat-final.md` (PR #274): the Lab 6 cases UAT-01 to UAT-06 rerun, new cases UAT-07 to UAT-13 for F-07 to F-13, and the re-tests RT-1 to RT-3.

| Case | Feature / AC | Steps (short) | Expected | Actual | Tester, time | Result |
|---|---|---|---|---|---|---|
| UAT-01 | F-01 to F-04 | Organizer One saves a draft (capacity 3) and publishes it; Participant 3 registers; My registrations | registered, 2 of 3 places left, ACTIVE row | as expected. The first Register was refused by BR-10 (Participant 3 already held another UAT event at that time); the start was moved to 13:00 and the case continued | GD, UAT-GD-01-1634 | PASS |
| UAT-02 | F-02, F-04; BR-02, BR-03 | capacity 0 and a past start; Participant 3 takes the last place and registers again; Participant 4 registers | validation messages, duplicate refused, full refused, one row stored | `Number must be greater than or equal to 1`, `The start time must be in the future.`, `You are already registered…`, `This event has no places left.`; heading "1 registration" | GD, UAT-GD-02-1647 | PASS |
| UAT-03 | F-02, F-04, F-06 | Organizer Two and Participant 3 open Organizer One's registrations and organizer pages | `You do not have access to this`, nothing saved | as expected; Organizer Two sees only their own event | GD, UAT-GD-03-1651 | PASS |
| UAT-04 | F-01, F-05, F-06 | logout, Back, close and reopen the browser, sign in again | Sign in asked; the same ACTIVE row | as expected; Participant 4 does not see the row | GD, UAT-GD-04-1642 | PASS |
| UAT-05 | F-02, F-03 | a draft opened by its owner, in Participant 3's list and by a pasted address | owner only; `Not found` | as expected | GD, UAT-GD-05-1647 | PASS |
| UAT-06 | F-01 | wrong password, unknown email, a signed-out page | `Email or password is incorrect.`; Sign in | as expected | GD, UAT-GD-06-1630 | PASS |
| UAT-07 | F-07; BR-03, BR-05, BR-07 | capacity 1: Participant 3 registers and cancels; Participant 4 takes the place; Participant 3 tries again; Participant 4 cancels; Participant 3 registers again | the cancelled row stays as `CANCELLED` and the place is free; while full: `This event has no places left.`; at the end Participant 3 has one `ACTIVE` and one `CANCELLED` row | as expected | NJ, UAT-NJ-07-2327 | PASS |
| UAT-08 | F-08; D-34 | with 2 registrations: set capacity 1, move the start, change the location, close, cancel the event | capacity and start changes refused with a message; location saved; closed: `This event is closed.` and no Register; after cancelling, the event leaves Events and the registration is `CANCELLED` | as expected | NJ, UAT-NJ-08-2359 | PASS |
| UAT-09 | F-09; BR-06, D-35 | a deadline after the start; then a deadline 5 minutes ahead, and Participant 3 registers after it has passed | the first is refused with a message; after the deadline: `Registration for this event is closed.` and nothing in My registrations | as expected | NJ, UAT-NJ-09-0032 | PASS |
| UAT-10 | F-10, F-11; BR-08, D-36, D-37 | check in Participant 3, open Attendance; Participant 3, then Participant 4, cancel; open Attendance again | registered 2, checked in 1; Participant 3: `A checked-in registration cannot be cancelled.`; then registered 1, checked in 1, cancelled 1 | as expected | NJ, UAT-NJ-10-0039 | PASS |
| UAT-11 | F-12 | organizer summary for the UAT-10 event | the same counts as Attendance | as expected | NJ, on UAT-NJ-10-0039 | PASS |
| UAT-12 | F-10 to F-12; FR-15 | the new organizer pages as a participant, another organizer and signed out | `You do not have access to this`, no data; signed out: the Sign in page | as expected | NJ, on UAT-NJ-10-0039 | PASS |
| UAT-13 | F-13; D-38 | 10 wrong sign-ins for an unknown address, then an 11th; then Participant 3 | 11th: `Too many attempts. Try again in 15 minutes.`; Participant 3 signs in | as expected, refused at the 11th attempt | GD, UAT-GD-13-1655 | PASS |
| RT-1 | #142 | logout in another tab | the first tab asks to sign in, no data | as expected | GD, UAT-GD-RT1-1652 | PASS |
| RT-2 | #141 | 120-character title and location, long description, at 1280 px | the page never scrolls sideways, text wraps; on My events the draft's Publish is visible without scrolling | page and text as expected; Publish only partly: it is cut by about 9 px, and Edit / Cancel event need a sideways scroll inside the table (F-1, D.3) | GD, UAT-GD-RT2-1648 | PASS with note F-1 (Est's decision) |
| RT-3 | #153 | the all-zero ID and a draft ID as Participant 3, open and 5 reloads each | always `You do not have access to this` | 12 of 12 | GD, UAT-GD-RT3-1652 | PASS |

Testers GD (Garunyapas Danpitakkul, desktop Chrome at 1280 px) and NJ (Dechayut Panyawutvorakul, Chromium at about 667 px). Result: **16 of 16 PASS**, one minor note (F-1). Decision: **Accepted with notes**, signed by GD and NJ on 2026-12-13 (Issue #281, which lists the screenshot file names; the images are not attached there). Est's report names tag `v1.0.1` by its tag object `5f2314a`, which resolves to merge commit `e278889`. Re-test of the Lab 6 defects on `v1.0.1` (RT-1 to RT-3): all PASS, RT-2 with note F-1 (each was already retested PASS by Est on `v0.1.3-lab6`, see D.3).

## D.3 Defect register

**Resolved** means the fix is released on `main` and its retest passed. IDs are our Issue numbers where one exists.

| ID | Source | Affected behavior | Severity / decision | Fix and version | Re-test | Status |
|---|---|---|---|---|---|---|
| #142 | Lab 6 UAT (Est) | F-01, NFR-01: after logout in another tab the first tab kept the account | defect, **major** | PR #167, TEST-56, `v0.1.3-lab6` | Est PASS 2026-11-27 | resolved |
| #141 | Lab 6 UAT (Est) | F-02, F-03: very long text broke the layout | defect, minor | PRs #162, #171, TEST-65, `v0.1.3-lab6` | Est PASS 2026-11-27 | resolved |
| #153 | Lab 6 UAT (Est) | F-06, D-13: 403 or "Not found" depending on timing | defect, minor | PR #179, TEST-69, `v0.1.3-lab6` | Est PASS 2026-11-27 | resolved |
| #152 | Lab 6 UAT (Est) | F-02 | duplicate of #142 | with #142 | Est PASS | resolved |
| #143 to #148, #151, #154, #155 | Lab 6 UAT (Est) | UI enhancements: stale places after a 409, line breaks, ARIA on form errors, saved message, 320 px window shell, Not found buttons, taskbar overlap, Create event for a participant, cleared password | enhancement, minor | PRs #166, #168, #169, #170, #176, #178, #180; TEST-62 to TEST-64, TEST-66 to TEST-68, TEST-70 to TEST-72; `v0.1.3-lab6` | Est PASS 2026-11-27 | resolved |
| D7-1 | Lab 7 readiness review | F-01 1.6 and `deployment.md` 0.2 missing from `main` | documentation defect, minor | PR #238, `v0.4.0-rc1` | files unchanged, TEST-72 unchanged | resolved |
| R-1 | Release deploy (S3-09) | Deploy of `v1.0.0`: the migration job could not reach Cloud SQL (`409 invalidState`, then Prisma `P1001`) because the instance `s47a6b53b-pg` was stopped; production answered login with 500 until the instance started | infrastructure defect, **major** (production unavailable); cause of the stop not known to us | no code change: A started the instance with "Activate resources" in the course portal (our account gets 403 on `gcloud sql instances patch`); deploy run 48487863419 attempt 2 on the same commit | migration passed, smoke test 3/3, E-E 21/21 on 2026-12-10 | resolved |
| #266 | A, change request after the `v1.0.0` tag | F-03: an event that had already started showed `Full` or "N of C places left" although registration was refused (`EVENT_STARTED`) | defect, minor; change request D-40 | PR #267, AC-142, TEST-142, `v1.0.1` | TEST-142 green; production check 2026-12-10 | resolved |
| G1 | TEST-141 checklist (#258) | F-12: at 1280 px the Summary table ran past its window | defect, minor (cosmetic); D-41 | PR #269, AC-143, TEST-143, `v1.0.1` | TEST-143 green; A's screenshots on #269 | resolved |
| G2 | TEST-141 checklist (#258) | F-08: at 1280 px the My events actions needed a sideways scroll; dates and headers split inside words | defect, minor; D-41 | PRs #269, #277, AC-143, AC-150, TEST-143, TEST-150, `v1.0.1` | TEST-143, TEST-150 green | resolved for normal rows; long text: see F-1 |
| G3 | TEST-141 checklist (#258) | F-11: an empty "Cancelled registrations" table showed only its headers | defect, minor (cosmetic); D-41 | PR #269, AC-144, TEST-144, `v1.0.1` | TEST-144 green | resolved |
| G4 | TEST-141 checklist (#258) | F-06: the heading read "1 registrations" | defect, minor (cosmetic); D-41 | PR #269, AC-145, TEST-145, `v1.0.1` | TEST-145 green | resolved |
| L6-O1 | Lab 6: A's release smoke check and Est's retest note on #151 | F-01: between 641 and 767 px the taskbar wrapped Logout to a second row | defect, minor (cosmetic); D-41 | PR #269, AC-146, TEST-146, `v1.0.1` | TEST-146 green at 660, 700 and 735 px | resolved |
| L6-O2 | Lab 6: Est's retest note on #147 | F-01: at 320 px the Restore label was cut | defect, minor (cosmetic); D-41 | PR #269, AC-147, TEST-147, `v1.0.1` | TEST-147 green for both roles | resolved |
| #270 | A's review of #269 | F-12, F-08: at 700 px Summary dates wrapped word by word over four lines | defect, minor (cosmetic); D-41 | PR #273, AC-149, TEST-149, `v1.0.1` | TEST-149 green at 700, 1024 and 1280 px | resolved |
| AC-148 | B, full E2E runs for #269 | F-08: TEST-105 and TEST-107 failed at random (3 of 4 runs on staging `f6d5eba`); a late second load of the Edit form overwrote the typed values (React StrictMode loads twice in development) | test-flakiness defect, minor; no production report | PR #269, AC-148, TEST-148, `v1.0.1` | TEST-148 red twice before the fix; `manage-event.spec.ts` 4/4 in three runs after | resolved |
| F-1 (#281) | Final UAT (Est), RT-2 | F-08: on My events at 1280 px, with a 120-character location, the table scrolls inside its window; Publish is cut by about 9 px and Edit / Cancel event need a sideways scroll, on every row | defect, minor; Est: no fix needed for acceptance | not fixed: reported on 2026-12-13, after the release. Most likely from #277 (AC-150), whose links no longer wrap; A's RT-2 check on `03564ee` (before #277) had no sideways scroll. TEST-150 uses the seed data, which has no long text | none | open, known limitation L-3 (D.4) |

Open critical or major defects at submission: none (Est's final UAT found one minor note, F-1). Blockers: none. G1 to G4, L6-O1 and L6-O2 were known limitations of `v1.0.0` and are fixed in `v1.0.1` (change requests D-40, D-41).

## D.4 Known limitations and technical debt

| ID | Kind | Description | Impact | Next action |
|---|---|---|---|---|
| L-1 | limitation (A's review of #273) | At 375 px a long title without spaces in My events runs over the Starts cell: below 641 px the table becomes a block and its columns no longer limit the text. Also in `v1.0.0` | cosmetic, all values readable; desktop widths are not affected | keep the cell width below 641 px |
| L-2 | limitation | Events cannot be deleted, only cancelled (F-08, D-34). A cancelled event stays in the organizer's My events as history, so test events add rows | the list grows; registrations and attendance history stay correct | proposed: hide or archive cancelled events in My events (delete stays out of scope: history and D-20) |
| L-3 | limitation (Est's final UAT, F-1) | At 1280 px, an event with a long location makes the My events table wider than its window: the table scrolls inside the window, Publish is cut by about 9 px and Edit / Cancel event need a sideways scroll | every action still works; the page itself does not scroll sideways | let the actions cell wrap again, and add a TEST-150 case with long text |
| TD-2 | technical debt | The login limit (F-13, D-38) keeps its counter in the server process, keyed by email (F-13 contract section 2, item 2, recorded limitation) | a restart clears every lock, and with more than one Cloud Run instance each instance counts separately | move the counter to the database before scaling out |
| TD-3 | test debt (A's review of #277) | TEST-150 checks the positions of the action links and buttons but not that every expected control is present on a draft and a published row | a missing control would not fail TEST-150 (other tests open each control) | assert the expected controls per row first |
| E-1 | proposed enhancement | Concert-style event cards (date tile, "Last place" badge, a stage background in place of the floating discs), discussed on #252; A agreed to the glitch fixes only for `v1.0.1` | look and feel only | design spec ready; build after submission |

TD-1 (Lab 7: E2E outside the required check) was resolved by the CI job `e2e` (D-39, PR #220), shipped in `v0.3.0-sprint2`; it is listed here only so the Lab 7 register stays complete.

## D.5 Deployment and post-deployment checks

Each release follows the same procedure (`docs/labs/lab-05/deployment.md` section 6): a reviewed release PR into `main`, then the `Deploy to Google Cloud` pipeline (Workload Identity Federation, no key files), which builds the image, runs the migration job (`prisma migrate deploy` and the non-destructive demo seed only, D-20) and moves traffic to the new revision, then the annotated tag. The submitted release is `v1.0.1` (`docs/sprints/sprint-3/release-v1.0.1.md`); `v1.0.0` (`release-v1.0.0.md`) is summarized after the tables.

| Step | Record (`v1.0.1`, 2026-12-10) |
|---|---|
| Release PR and merge commit | #275, approved and merged by B at 21:26; merge `e278889` (parents `160d9a3`, `af49d89`); annotated tag `v1.0.1` by A at 21:32 |
| Deploy run, image digest | run 48567807068 passed; image tagged with the full merge SHA; image index `sha256:f81d82c50195…`, image manifest `sha256:a9fdb18c4665…` (the digest the revision shows) |
| Migration job | `s47a6b53b-migrate-7lzz4` completed at 21:27 (`prisma migrate deploy` and `seed:demo`); `v1.0.1` adds no migration |
| Revision at 100% of traffic | `s47a6b53b-00012-ztd` at 21:28; after the durability redeploy `s47a6b53b-00013-wjh` |
| Smoke test (`deploy/smoke_test.py`) | 3 PASS at 21:35: health 200 ok, `/` 200 HTML, `/api/me` 401 |
| E-E-0 to E-E-6 (`deploy/e_e_final.py run`) | 21 passed, 0 failed at 21:37 on `s47a6b53b-00012-ztd` |
| Cleanup | the synthetic E-E event was cancelled at 22:19 and read back `CANCELLED`, with 0 ACTIVE registrations; no reset or reseed |

Durable data (NFR-06): the check-in written by E-E is read back after a redeploy of the same image and after a cold start.

| Check | Before | After | Result |
|---|---|---|---|
| Redeploy of the same digest at 21:52 (revision `s47a6b53b-00013-wjh`), `verify` at 21:55 | participant3 checked in at `2026-12-10T14:37:47.944Z` | the same time | PASS |
| Restart: the service scaled to zero (22:13: 0 instances), the next request started a new instance (22:14:54 "Starting new instance. Reason: AUTOSCALING"), then `verify` | the same time | the same time, HTTP 200 | PASS |

`v1.0.0` (merge `160d9a3`, #262, deploy run 48487863419): attempt 1 failed on R-1 (D.3), attempt 2 passed; revision `s47a6b53b-00010-zxb`, then `00011-p9c` after its redeploy; smoke 3 PASS; E-E 21 passed, 0 failed at 15:40 (`docs/sprints/sprint-3/evidence/e-e-v1.0.0-2026-12-10.txt`); its check-in was also read back after a redeploy and after a cold start.

## D.6 Reproducible setup

Dependencies: Node 22.9 or newer locally (Node 24 in the image and CI, D-19), npm, Docker Desktop, Git.

Environment variables (`.env.example`; real values never in Git or this PDF): `DATABASE_URL`, `DATABASE_URL_TEST`, `DATABASE_URL_E2E`, `PORT`, `NODE_ENV`, `SESSION_TTL_MINUTES`, `COOKIE_SECURE`, `SEED_PASSWORD`, and `CLIENT_DIST` in the image.

```bash
cp .env.example server/.env      # local placeholders; set SEED_PASSWORD
docker compose up -d db          # PostgreSQL 16 (dev, test, E2E databases)
npm install && npm run migrate && npm run seed
npm run dev                      # server and client
npm run build
npm test                         # unit + API/DB integration on DATABASE_URL_TEST
npm run test:e2e                 # Playwright on DATABASE_URL_E2E (reset and seeded)
npm run bench                    # NFR-05 bench, disposable local database only
cp .env.example .env && docker compose up --build   # whole app in Docker on :3000
```

Deployed database: only `npm run seed:demo` (non-destructive); `npm run seed` is never run against it (D-20). Deployment: merge into `main` starts the pipeline; the procedure, rollback and the running-commit check are in `docs/labs/lab-05/deployment.md` section 6. Safe test accounts: the seeded account labels (organizer1, organizer2, participant1 to participant4) with `SEED_PASSWORD` from the local `.env` or the private course handoff.

## D.7 Product Definition of Done review

| DoD item (AGENTS.md) | Evidence | Met? |
|---|---|---|
| Behavior implemented | Part A completion table: F-01 to F-13 | done: 13 of 13 |
| Planned tests executed and meaningful | D.1 counts on `v1.0.1`; red/green records in Part B and `docs/evidence/tdd/` | done: 171 + 40 tests on `af49d89` (= `e278889`); every C.2 row PASS |
| No required test skipped | D.1: 0 skipped in every suite | done |
| Teammate-reviewed PR merged to staging | Part B chains; every PR reviewed by the other student | yes |
| Integration run | CI `test-and-docker` and `e2e` on the release PR; local run on the release commit | done: run 48562054969 and D.1 |
| Independent acceptance | D.2, Est on the deployed `v1.0.1` | done: 16 of 16 PASS, Accepted with notes (F-1), #281 |
| Deployed with durable data | D.5 | done: `v1.0.1` E-E 21/21; check-in read back after redeploy and restart |
| README and docs current | Appendices C1 to C17 are the documents at `v1.0.1`; README setup commands match D.6 | yes for behavior and setup (`npm run build` is listed only in D.6); some planning-status words in the appendices were not updated, see the note in C.1 |
| Configuration | `.env.example`, no secrets in Git or the PDF | yes |
| Incomplete work disclosed | D.3, D.4, Part C | done: R-1, the `v1.0.1` fixes and F-1 in D.3, limitations, debt and the proposed enhancement in D.4 |
