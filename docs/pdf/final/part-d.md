<!-- Final Delivery PDF, Part D (S3-10 #251, S3-11 #252). Author: B (Nattakit Prasertsak). Checker: A. Draft skeleton: [v1.0.0] values come from the release record docs/sprints/sprint-3/release-v1.0.0.md (S3-09 #250), [UAT] values from Est's run on the deployed v1.0.0 (#251). Times are UTC+7. -->

# Part D: Final QA and Product Definition of Done

Part D shows the final build and tests on the submitted commit, Est's independent acceptance of the deployed release, every defect and its status, the deployment and its post-deployment checks, how to reproduce the system, and the Definition of Done reviewed against this evidence.

## D.1 Final build, tests and CI on the release commit

All commands ran on the `v1.0.0` merge commit `160d9a3` in a clean worktree after `npm ci`, Docker PostgreSQL 16, Node 24.19.0, on 2026-12-10.

| Command | What it runs | Result |
|---|---|---|
| `npm run build` | server `tsc` and client `vite build` | exit 0 |
| `npm test` | unit and API/DB integration on `DATABASE_URL_TEST` (Vitest, Supertest) | 171 passed (22 files), 0 failed, 0 skipped |
| `npm run test:e2e` | Playwright journeys on `DATABASE_URL_E2E`, reset and seeded first | 32 passed, 0 failed, 0 skipped (1.7 min) |
| `npm run bench` | NFR-05 response-time bench on a disposable local database (TEST-140) | PASS: p50 36.3 ms, p95 44.9 ms, max 54.7 ms (target p95 < 500 ms) |
| CI `test-and-docker`, `e2e` | the required checks on the release PR | both success on #262, run 48486094648 |

No required test is skipped, disabled or weakened.

Two test excerpts (both run in the suites above):

- Domain rule, cross-feature: [excerpt to choose: TEST-126 attendance counts after check-in and cancellation, `e2e/attendance.spec.ts`, or TEST-13 capacity under the row lock].
- Access restriction: [excerpt to choose: TEST-123 another organizer gets 403 on the attendance report, `server/src/attendance.int.test.ts`].

NFR measurements against their SRS targets are in Part C (traceability matrix). The NFR-09 checklist on the Sprint 2 and 3 screens (TEST-141) passed 23 of 23 checks on `b28b8ed` (#258, `docs/sprints/sprint-3/evidence/nfr-09/README.md`).

## D.2 Independent acceptance (UAT) and re-test

Tester: team Est (EN-033), the Lab 6 partner, on the deployed `v1.0.0` (revision `s47a6b53b-00011-p9c`). Accounts were handed over privately; this PDF names account labels only. Cases: the Lab 6 cases that still apply (`docs/labs/lab-06/uat-cases.md`, Sprint 1 scope) plus new cases for F-07 to F-13.

| Case | Feature / AC | Steps (short) | Expected | Actual | Tester, time | Result |
|---|---|---|---|---|---|---|
| [UAT] | | | | | | |

Re-test of the Lab 6 defects on `v1.0.0`: [UAT] (each was already retested PASS by Est on `v0.1.3-lab6`, see D.3).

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
| [UAT] | Final UAT (Est) | | | | | |

Open critical or major defects at submission: [v1.0.0: none / list]. Blockers: [v1.0.0: none / list].

## D.4 Known limitations and technical debt

| ID | Kind | Description | Impact | Next action |
|---|---|---|---|---|
| L6-O1 | limitation | Between 641 and 735 px the taskbar wraps Logout to a second row; AC-72 holds from 768 px (F-01 1.6) | cosmetic, nothing covered | let the taskbar buttons shrink before wrapping |
| L6-O2 | limitation | At 320 px the Restore label is cut with an ellipsis; the button stays inside the screen | cosmetic | shorter label at narrow widths |
| G1 | limitation (TEST-141) | At 1280 px the Summary table (nine columns) runs past the window panel | cosmetic, all values readable | scroll the table inside the panel |
| G2 | limitation (TEST-141) | At 1280 px the My events action columns need a sideways scroll; Tab focus brings each into view | a mouse user scrolls to reach the actions | wrap the actions onto a second line |
| G3 | limitation (TEST-141) | An empty "Cancelled registrations" table shows only its headers | cosmetic | show "No cancelled registrations." |
| G4 | limitation (TEST-141) | The Event registrations heading reads "1 registrations" | cosmetic | singular for a count of 1 |
| TD-2 | technical debt | The login limit (F-13, D-38) keeps its counter in the server process, keyed by email (F-13 contract section 2, item 2, recorded limitation) | a restart clears every lock, and with more than one Cloud Run instance each instance counts separately | move the counter to the database before scaling out |

TD-1 (Lab 7: E2E outside the required check) was resolved by the CI job `e2e` (D-39, PR #220), shipped in `v0.3.0-sprint2`; it is listed here only so the Lab 7 register stays complete.

## D.5 Deployment and post-deployment checks

The release follows `docs/sprints/sprint-3/release-v1.0.0.md`: a reviewed release PR into `main`, the tag, then the `Deploy to Google Cloud` pipeline (Workload Identity Federation, no key files), which builds the image, runs the migration job (`prisma migrate deploy` and the non-destructive demo seed only, D-20) and moves traffic to the new revision.

| Step | Record |
|---|---|
| Release PR and merge commit | #262, approved and merged by B on 2026-12-10 13:30; merge `160d9a3`, annotated tag `v1.0.0` |
| Deploy run, image digest | run 48487863419: attempt 1 failed (R-1, D.3), attempt 2 passed; image `…/s47a6b53b:160d9a3…`, manifest `sha256:dc263a45ae0b…`, the digest the revision shows in the Console |
| Migration job | `s47a6b53b-migrate-nt72w` completed (`prisma migrate deploy` and `seed:demo`) |
| Revision at 100% of traffic | `s47a6b53b-00010-zxb`; after the durability redeploy `s47a6b53b-00011-p9c` |
| Smoke test (`deploy/smoke_test.py`) | 3 PASS: health 200 ok, `/` 200 HTML, `/api/me` 401 |
| E-E-0 to E-E-6 (`deploy/e_e_final.py run`) | 21 passed, 0 failed on 2026-12-10 15:40 (output: `docs/sprints/sprint-3/evidence/e-e-v1.0.0-2026-12-10.txt`); rehearsal on `a284fc2` also 21 passed |

Durable data (NFR-06): a check-in written by E-E is read back after a redeploy of the same commit and after a revision restart (release record section 5).

| Check | Before | After | Result |
|---|---|---|---|
| Redeploy of `160d9a3` (run 48506991157, revision `s47a6b53b-00011-p9c`), `verify` | participant3 `checkedInAt` `2026-12-10T08:40:36.703Z`; counts 2/1/1/0/0 | same `checkedInAt`, same counts | PASS |
| Restart: 20 minutes without requests, the service scaled to zero, the next request started a new container (log 16:09:08 "Starting new instance. Reason: AUTOSCALING"), then `verify` | the same values | same `checkedInAt`, same counts | PASS |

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
| Planned tests executed and meaningful | D.1 counts on `v1.0.0`; red/green records in Part B and `docs/evidence/tdd/` | done: 171 + 32 tests on `160d9a3`; every C.2 row PASS |
| No required test skipped | D.1: 0 skipped in every suite | done |
| Teammate-reviewed PR merged to staging | Part B chains; every PR reviewed by the other student | yes |
| Integration run | CI `test-and-docker` and `e2e` on the release PR; local run on the release commit | done: run 48486094648 and D.1 |
| Independent acceptance | D.2, Est on the deployed `v1.0.0` | [UAT] |
| Deployed with durable data | D.5 | done: E-E 21/21; check-in read back after redeploy and restart |
| README and docs current | Appendices C1 to C17 match the release; README commands match D.6 | [check] |
| Configuration | `.env.example`, no secrets in Git or the PDF | yes |
| Incomplete work disclosed | D.3, D.4, Part C | done: R-1 in D.3, limitations in D.4 |
