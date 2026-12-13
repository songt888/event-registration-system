# Final release v1.0.0: checklist and record (S3-09 #250)

Author A, reviewer B. Target 12 Dec 2026. Follows the release procedure in `docs/labs/lab-05/deployment.md` section 6 and the rules D-17, D-20, D-25, D-28 and D-32. Production data is never reset; post-deployment checks write only uniquely named synthetic events. No password, token, cookie or connection string is written here or in any log kept from these steps.

Each "Record" cell is filled during the release with the real value; an empty cell means the step has not run. Times are UTC+7.

## 1. Before the release PR (entry criteria)

| # | Check | How | Record |
|---|---|---|---|
| 1.1 | S3-05 F-11 green merged into `sprint-3-staging` (#246) | PR link | #257, merge `895c291`, done 2026-12-10 |
| 1.2 | S3-07 F-12 green merged, including TEST-134 (#248) | PR link | #259, merge `a284fc2`, done 2026-12-10 |
| 1.3 | S3-08 bench TEST-140 and NFR-09 checklist TEST-141 merged (#249) | PR link | #258, merge `90cddff`, done 2026-12-10 |
| 1.4 | S3-06 F-13a merged (#247) | #253, merge `b2c59dd` | done 2026-12-10 |
| 1.5 | Dependabot #245 (`actions/setup-node` 7.1.0 to 7.2.0) decided: merged through staging or closed, so no open PR changes CI after the tag | PR state | closed without merging on 2026-12-10 (it targets the retired `lab5-staging`); CI stays unchanged until v1.0.0 |
| 1.6 | `main` has no commit that staging lacks (else a sync PR first, deployment.md 6 step 3) | `git log origin/sprint-3-staging..origin/main --oneline` is empty | `main` had `d2b5087` (the #243 merge of `v0.4.0-rc1`) that staging lacked; sync PR #264 (B, approved by A) merged it, staging `b81d1da` (tree equal to `5192dd1`); the list was then empty |
| 1.7 | Full local run on the staging head: `npm run build`, `npm test`, `npm run test:e2e`, `npm run bench` | counts and commit | on `5192dd1` (tree equal to the released `b81d1da`): build exit 0; `npm test` 22 files, 171/171 passed; `npm run test:e2e` 32 passed (1.7 min); bench p50 35.5 ms, p95 42.8 ms, max 60.0 ms, PASS |
| 1.8 | Migrations only add tables or columns (D-20) | `git diff v0.4.0-rc1 origin/sprint-3-staging -- server/prisma/migrations` | empty: no migration change since `v0.4.0-rc1` |

## 2. Release PR and tag

| # | Step | Who | Record |
|---|---|---|---|
| 2.1 | Release PR `sprint-3-staging` into `main`, title `release(S3-09): final release v1.0.0`, body lists F-10 to F-13 and the entry checks of section 1 | A opens | #262, opened by A on 2026-12-10 |
| 2.2 | CI `test-and-docker` and `e2e` green on the release PR | pipeline | `test-and-docker` success, `e2e` success |
| 2.3 | B reviews with a specific check, approves and merges | B | B approved at `b81d1da` (2026-12-10 13:20) after checking the diff `main...sprint-3-staging`, and merged by hand at 13:30; merge commit `160d9a3f2dd00be7bff93a622567d7ac3147bdf8` |
| 2.4 | Annotated tag on the merge commit: `git tag -a v1.0.0 <merge commit> -m "Final release v1.0.0"`, then `git push origin v1.0.0` | A | `v1.0.0` on `160d9a3`, annotated, created and pushed by A at 15:38 |
| 2.5 | No commit to `main` after the tag before submission (Issue #250) | both | holds: the redeploy in 5.2 reused `160d9a3` without a commit |

## 3. Deploy (pipeline from `main`)

| # | Step | Record |
|---|---|---|
| 3.1 | The push to `main` starts `Deploy to Google Cloud`; run id and result | run 48487863419. Attempt 1 (13:30) failed at the migration step: the Cloud SQL instance `s47a6b53b-pg` was stopped (log: `Error 409 ... invalidState`, then Prisma `P1001`), so the deploy step was skipped and production kept the rc1 revision. Starting it with `gcloud sql instances patch` returned 403 for our account; A started it with "Activate resources" in the course portal. Attempt 2 (15:32) succeeded, same commit |
| 3.2 | Image `…/s47a6b53b:<full merge SHA>` and its digest from the run summary | `…/s47a6b53b:160d9a3f2dd00be7bff93a622567d7ac3147bdf8`, manifest list `sha256:989b8cd16f11…`, image manifest `sha256:dc263a45ae0b…` |
| 3.3 | Migration job execution `s47a6b53b-migrate-…` succeeded: `prisma migrate deploy` and the non-destructive demo seed only (D-20) | `s47a6b53b-migrate-nt72w` completed (failed attempt: `s47a6b53b-migrate-8cjfp`) |
| 3.4 | New revision `s47a6b53b-000NN-…` at 100% of traffic (Console, Cloud Run, Revisions) | `s47a6b53b-00010-zxb` at 100% |
| 3.5 | Served version: the revision's image digest matches 3.2 (deployment.md 6.3) | Console, Revisions: `s47a6b53b-00010-zxb` runs `sha256:dc263a45ae0b…`, the image manifest of 3.2 |
| 3.6 | `python3 deploy/smoke_test.py https://s47a6b53b-4d7hbszvwq-as.a.run.app` prints three PASS lines | three PASS lines on `s47a6b53b-00010-zxb` (health 200 ok, `/` 200 HTML, `/api/me` 401) |

## 4. Post-deployment E-E checks

Run `python3 deploy/e_e_final.py https://s47a6b53b-4d7hbszvwq-as.a.run.app run` and type the demo password at the hidden prompt. Keep the output as `docs/sprints/sprint-3/evidence/e-e-v1.0.0-<date>.txt` after reading it for any secret.

Production run on 2026-12-10 15:40 (UTC+7), tag `v1.0.0`, revision `s47a6b53b-00010-zxb`: 21 passed, 0 failed. Output with the `verify` and `cleanup` runs of section 5: `evidence/e-e-v1.0.0-2026-12-10.txt`.

| ID | Journey | Expected | Record |
|---|---|---|---|
| E-E-0 | Smoke | `/api/health` 200, `/api/me` 401 | 2 passed |
| E-E-1 | Create, publish, browse, register, My registrations, roster (F-02 to F-06) | 201/200, the row is listed | 6 passed |
| E-E-2 | Full event and repeat check-in | 409 `EVENT_FULL`, 409 `ALREADY_CHECKED_IN` | 4 passed |
| E-E-3 | Attendance and summary agree (F-11, F-12) | registered 2, checked in 1, not yet 1, no-show 0, cancelled 0 in both | 2 passed; counts 2/1/1/0/0 in both, remainingPlaces 0 |
| E-E-4 | Backend protection | 403, 403, 403, 401 | 4 passed |
| E-E-5 | Login limit on a synthetic address with no account (F-13) | 10 × 401, then 429 `TOO_MANY_ATTEMPTS` | 2 passed |
| E-E-6 | No private fields | no `passwordHash`, `checkedInById`, `tokenHash` | 1 passed |

Rehearsal on 2026-12-10 against a local build of `sprint-3-staging` `a284fc2` (dev database), with the read-only `verify`: `run` 21 passed, 0 failed; after a server restart, `verify` 1 passed; after a second restart, `verify` 1 passed (both read back the `checkedInAt` that `run` printed); then `cleanup` 1 passed, 0 failed. A local restart is not a Cloud Run redeploy, so section 5 still runs on production.

Accounts used: organizer1, organizer2, participant2 to participant4. participant1 is kept free for the video and UAT, so BR-10 does not block them.

## 5. Durability after redeploy (NFR-06, J5)

| # | Step | Record |
|---|---|---|
| 5.1 | Before: event id and participant3 `checkedInAt` printed by section 4 | event "E-E final 20261210-154032" `e673daf2-fe18-42f5-b307-09038397a86a`, `checkedInAt` `2026-12-10T08:40:36.703Z` |
| 5.2 | Redeploy the same commit: Actions, `Deploy to Google Cloud`, Run workflow on `main` (no new commit, so 2.5 holds); new revision id | run 48506991157 (workflow_dispatch, `160d9a3`), migration `s47a6b53b-migrate-6cf94`, revision `s47a6b53b-00011-p9c` at 100% (image manifest `sha256:cd1111738d67…`, shown on the revision in the Console) |
| 5.3 | After: `python3 deploy/e_e_final.py <URL> verify <event id>` reads the same check-in (E-E-7) | 1 passed: CHECKED_IN, `checkedInAt` `2026-12-10T08:40:36.703Z`, counts 2/1/1/0/0 |
| 5.4 | Before and after values equal | equal |
| 5.5 | Restart the revision (Issue #250), then run `verify <event id>` again: same `checkedInAt` as 5.1 | no Console change (as in Lab 5 C-05): no request for 20 minutes from 15:44, the service scaled to zero, and the next request started a new container (log 16:09:08 "Starting new instance. Reason: AUTOSCALING", same revision); `verify` 1 passed, same `checkedInAt` |
| 5.6 | `python3 deploy/e_e_final.py <URL> cleanup <event id>` cancels the synthetic event | 1 passed: the owner cancelled the event with 200 |

## 6. Closing

- [x] Sections 1 to 5 filled, evidence file committed through a reviewed PR into `sprint-3-staging` (not `main`, 2.5).
- [ ] Values copied to the Final PDF front page and Parts A and D (`[v1.0.0]` slots, #252).
- [ ] Issue #250 closed by the merging reviewer; card Done.
