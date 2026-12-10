# Release v1.0.1 checklist and record (S3-13 #271)

Author A, reviewer B. Release date 10 Dec 2026. All times are ICT (UTC+7) unless marked UTC. Procedure follows [Lab 5 deployment, section 6](../../labs/lab-05/deployment.md#6-release-procedure-92) and decisions D-17, D-20, D-25, D-28 and D-32. [Issue #271](https://github.com/songt888/event-registration-system/issues/271)

## 1. Release entry checks

| Check | Record |
|---|---|
| Release changes | D-40 started-event display ([#267](https://github.com/songt888/event-registration-system/pull/267)), layout and Edit form fixes ([#269](https://github.com/songt888/event-registration-system/pull/269)), list-table fixes ([#273](https://github.com/songt888/event-registration-system/pull/273)), and My events action layout AC-150/TEST-150 ([#277](https://github.com/songt888/event-registration-system/pull/277)). |
| Branch sync | [#272](https://github.com/songt888/event-registration-system/pull/272) merged as `8149ee9`. Before release, `git log origin/sprint-3-staging..origin/main` returned no commits. |
| Tested staging head | `af49d89a9df8043916275b1be672c4a8467f64ff`. A ran `npm run build` (exit 0), `npm test` (171/171 in 22 files), `npm run test:e2e -- --reporter=line` (40 passed, 0 failed, 0 skipped, about 2.2 minutes), and `npm run bench` (p95 42.4 ms against the NFR-05 limit of 500 ms). [PR #275](https://github.com/songt888/event-registration-system/pull/275) |
| Migration diff | `git diff v1.0.0 e278889 -- server/prisma/migrations` returned no changes. |
| Release PR CI | `test-and-docker` and `e2e` passed. [CI run 48562054969](https://github.com/songt888/event-registration-system/actions/runs/48562054969) |

## 2. Release PR and tag

B [approved the release](https://github.com/songt888/event-registration-system/pull/275#pullrequestreview-6281719999) and merged [PR #275](https://github.com/songt888/event-registration-system/pull/275) from `sprint-3-staging` into `main` at 21:26:28. The merge commit is [`e27888966b43ad867186e20c1d866f65dd23b190`](https://github.com/songt888/event-registration-system/commit/e27888966b43ad867186e20c1d866f65dd23b190).

A created the annotated tag [`v1.0.1`](https://github.com/songt888/event-registration-system/tree/v1.0.1) at 21:32:54. Remote tag object `5f2314a9c0da2f68523639155887c769580e7dfd` resolves to the merge commit above.

## 3. Production deploy and smoke

Production URL: [Event Registration and Attendance System](https://s47a6b53b-4d7hbszvwq-as.a.run.app).

| Check | Record |
|---|---|
| Pipeline | The push to `main` completed successfully in [Deploy to Google Cloud run 48567807068](https://github.com/songt888/event-registration-system/actions/runs/48567807068). |
| Initial migration job | The pipeline's configured job execution `s47a6b53b-migrate-7lzz4` completed at 21:27:58. The configured command includes the non-destructive demo seed. [Deploy job](https://github.com/songt888/event-registration-system/actions/runs/48567807068/job/149227277152) |
| Image and traffic | The release image was published with the full merge SHA tag. The registry digest was `sha256:f81d82c501954bc7f5a282b056cc0404ae5ac7e221db0adfbdb60875022f0725`. At 21:28:11, revision `s47a6b53b-00012-ztd` served 100% of traffic. [Cloud Run revisions](https://console.cloud.google.com/run/detail/asia-southeast1/s47a6b53b/revisions?project=cpe-se-course-2026) |
| Served frontend | The JavaScript and CSS served by both reported Cloud Run URLs matched the release build byte for byte. |
| Smoke at 21:35:53 | `python3 deploy/smoke_test.py <production-url>` — 3 passed. `GET /api/health` returned 200 and `ok`, `GET /` returned 200 HTML, and unauthenticated `GET /api/me` returned 401. |

## 4. Production E-E checks

`python3 deploy/e_e_final.py <production-url> run` completed on `s47a6b53b-00012-ztd` at 21:37:56 with **21 passed, 0 failed**. The run created synthetic event `E-E final 20261210-213743` (`db9143de-c4ba-4d8d-959c-1745d2c5e828`) and recorded participant 3's `checkedInAt` as `2026-12-10T14:37:47.944Z`.

| ID | Check | Result |
|---|---|---|
| E-E-0 | Health and unauthenticated session endpoint | 2 passed |
| E-E-1 | Create, publish, browse, register, list own registrations and view the roster | 6 passed |
| E-E-2 | Last place, capacity rejection, check-in and repeat check-in rejection | 4 passed |
| E-E-3 | Attendance and organizer summary agree | 2 passed. Both showed 2 registered, 1 checked in, 1 not yet checked in, 0 no-shows and 0 cancelled. |
| E-E-4 | Organizer ownership and session authorization | 4 passed |
| E-E-5 | Login rate limit on a synthetic address | 2 passed |
| E-E-6 | Private fields absent from the attendance response | 1 passed |

## 5. Persistence and cleanup

| Step | Record |
|---|---|
| Redeploy the same image | At 21:52:24, a direct Cloud Run Console redeploy pinned the registry digest from section 3. Revision `s47a6b53b-00013-wjh` took 100% of traffic. Both revisions showed runtime image digest `sha256:a9fdb18c4665737d506fae1d2b9ccd54d7da7bf3d35cec63eaf257ef504a76e3`. [Cloud Run revisions](https://console.cloud.google.com/run/detail/asia-southeast1/s47a6b53b/revisions?project=cpe-se-course-2026) |
| Verify after redeploy (E-E-7) | At 21:55:33, `python3 deploy/e_e_final.py <production-url> verify <event-id>` returned 1 passed, 0 failed. Participant 3 remained `CHECKED_IN` with `checkedInAt=2026-12-10T14:37:47.944Z`. |
| Scale to zero and cold start | At 22:13, Cloud Run instance count showed 0 active and 0 idle. At 22:14:54.815, the system log recorded `Starting new instance. Reason: AUTOSCALING` for the same revision `s47a6b53b-00013-wjh`. [Cloud Run logs](https://console.cloud.google.com/run/detail/asia-southeast1/s47a6b53b/observability/logs?project=cpe-se-course-2026) |
| Verify after the cold start (E-E-7) | At 22:14:57.618, the same attendance read returned HTTP 200. The verify command returned 1 passed, 0 failed and read back `checkedInAt=2026-12-10T14:37:47.944Z`, equal to the first production run and the post-redeploy read. |
| Cleanup of the synthetic event | At 22:19:19, the organizer verified the event ID and title, cancelled the event with HTTP 200, and read back the event and its registrations. The event was `CANCELLED`, the two original registration rows were `CANCELLED`, and the roster had 0 `ACTIVE` rows. |

The direct redeploy ran no migration job. Smoke, E-E, the direct redeploy, verification and event cleanup did not reset or reseed the database.

## 6. Closing

- [x] Release merge, annotated tag, production deploy and verification recorded.
- [ ] Include this record in a reviewed documentation change.
- [ ] Update the Final PDF from `v1.0.0` to `v1.0.1` and bring the release references and production evidence up to date. [Final PDF draft #256](https://github.com/songt888/event-registration-system/pull/256)
- [ ] Close Issue #271 after the record and Final PDF updates are complete.
