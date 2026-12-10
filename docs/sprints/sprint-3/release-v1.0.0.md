# Final release v1.0.0: checklist and record (S3-09 #250)

Author A, reviewer B. Target 12 Dec 2026. Follows the release procedure in `docs/labs/lab-05/deployment.md` section 6 and the rules D-17, D-20, D-25, D-28 and D-32. Production data is never reset; post-deployment checks write only uniquely named synthetic events. No password, token, cookie or connection string is written here or in any log kept from these steps.

Each "Record" cell is filled during the release with the real value; an empty cell means the step has not run.

## 1. Before the release PR (entry criteria)

| # | Check | How | Record |
|---|---|---|---|
| 1.1 | S3-05 F-11 green merged into `sprint-3-staging` (#246) | PR link | #257, merge `895c291`, done 2026-12-10 |
| 1.2 | S3-07 F-12 green merged, including TEST-134 (#248) | PR link | #259, merge `a284fc2`, done 2026-12-10 |
| 1.3 | S3-08 bench TEST-140 and NFR-09 checklist TEST-141 merged (#249) | PR link | |
| 1.4 | S3-06 F-13a merged (#247) | #253, merge `b2c59dd` | done 2026-12-10 |
| 1.5 | Dependabot #245 (`actions/setup-node` 7.1.0 to 7.2.0) decided: merged through staging or closed, so no open PR changes CI after the tag | PR state | closed without merging on 2026-12-10 (it targets the retired `lab5-staging`); CI stays unchanged until v1.0.0 |
| 1.6 | `main` has no commit that staging lacks (else a sync PR first, deployment.md 6 step 3) | `git log origin/sprint-3-staging..origin/main --oneline` is empty | |
| 1.7 | Full local run on the staging head: `npm run build`, `npm test`, `npm run test:e2e`, `npm run bench` | counts and commit | |
| 1.8 | Migrations only add tables or columns (D-20) | `git diff v0.4.0-rc1 origin/sprint-3-staging -- server/prisma/migrations` | |

## 2. Release PR and tag

| # | Step | Who | Record |
|---|---|---|---|
| 2.1 | Release PR `sprint-3-staging` into `main`, title `release(S3-09): final release v1.0.0`, body lists F-10 to F-13 and the entry checks of section 1 | A opens | |
| 2.2 | CI `test-and-docker` and `e2e` green on the release PR | pipeline | |
| 2.3 | B reviews with a specific check, approves and merges | B | |
| 2.4 | Annotated tag on the merge commit: `git tag -a v1.0.0 <merge commit> -m "Final release v1.0.0"`, then `git push origin v1.0.0` | A | |
| 2.5 | No commit to `main` after the tag before submission (Issue #250) | both | |

## 3. Deploy (pipeline from `main`)

| # | Step | Record |
|---|---|---|
| 3.1 | The push to `main` starts `Deploy to Google Cloud`; run id and result | |
| 3.2 | Image `…/s47a6b53b:<full merge SHA>` and its digest from the run summary | |
| 3.3 | Migration job execution `s47a6b53b-migrate-…` succeeded: `prisma migrate deploy` and the non-destructive demo seed only (D-20) | |
| 3.4 | New revision `s47a6b53b-000NN-…` at 100% of traffic (Console, Cloud Run, Revisions) | |
| 3.5 | Served version: the revision's image digest matches 3.2 (deployment.md 6.3) | |
| 3.6 | `python3 deploy/smoke_test.py https://s47a6b53b-4d7hbszvwq-as.a.run.app` prints three PASS lines | |

## 4. Post-deployment E-E checks

Run `python3 deploy/e_e_final.py https://s47a6b53b-4d7hbszvwq-as.a.run.app run` and type the demo password at the hidden prompt. Keep the output as `docs/sprints/sprint-3/evidence/e-e-v1.0.0-<date>.txt` after reading it for any secret.

| ID | Journey | Expected | Record |
|---|---|---|---|
| E-E-0 | Smoke | `/api/health` 200, `/api/me` 401 | |
| E-E-1 | Create, publish, browse, register, My registrations, roster (F-02 to F-06) | 201/200, the row is listed | |
| E-E-2 | Full event and repeat check-in | 409 `EVENT_FULL`, 409 `ALREADY_CHECKED_IN` | |
| E-E-3 | Attendance and summary agree (F-11, F-12) | registered 2, checked in 1, not yet 1, no-show 0, cancelled 0 in both | |
| E-E-4 | Backend protection | 403, 403, 403, 401 | |
| E-E-5 | Login limit on a synthetic address with no account (F-13) | 10 × 401, then 429 `TOO_MANY_ATTEMPTS` | |
| E-E-6 | No private fields | no `passwordHash`, `checkedInById`, `tokenHash` | |

Rehearsal on 2026-12-10 against a local build of `sprint-3-staging` `a284fc2` (dev database), with the read-only `verify`: `run` 21 passed, 0 failed; after a server restart, `verify` 1 passed; after a second restart, `verify` 1 passed (both read back the `checkedInAt` that `run` printed); then `cleanup` 1 passed, 0 failed. A local restart is not a Cloud Run redeploy, so section 5 still runs on production.

Accounts used: organizer1, organizer2, participant2 to participant4. participant1 is kept free for the video and UAT, so BR-10 does not block them.

## 5. Durability after redeploy (NFR-06, J5)

| # | Step | Record |
|---|---|---|
| 5.1 | Before: event id and participant3 `checkedInAt` printed by section 4 | |
| 5.2 | Redeploy the same commit: Actions, `Deploy to Google Cloud`, Run workflow on `main` (no new commit, so 2.5 holds); new revision id | |
| 5.3 | After: `python3 deploy/e_e_final.py <URL> verify <event id>` reads the same check-in (E-E-7) | |
| 5.4 | Before and after values equal | |
| 5.5 | Restart the revision (Issue #250), then run `verify <event id>` again: same `checkedInAt` as 5.1 | |
| 5.6 | `python3 deploy/e_e_final.py <URL> cleanup <event id>` cancels the synthetic event | |

## 6. Closing

- [ ] Sections 1 to 5 filled, evidence file committed through a reviewed PR into `sprint-3-staging` (not `main`, 2.5).
- [ ] Values copied to the Final PDF front page and Parts A and D (`[v1.0.0]` slots, #252).
- [ ] Issue #250 closed by the merging reviewer; card Done.
