<!-- Part C (author A, checker B), S3-11 #252. The matrix is regenerated from the v1.0.1 test output by trace.py. -->

# Part C: Final requirements and verification traceability

## C.1 Final baseline and approved changes

The released behavior is described by the documents in appendices C1 to C17, reproduced in full from the repository at `v1.0.1`:

- SRS (C1, p. {{pages:C1}}): FR-01 to FR-15, BR-01 to BR-10, NFR-01 to NFR-09.
- Feature inventory (C2, p. {{pages:C2}}): F-01 to F-13 and their sprint.
- System-Level SDS (C3, p. {{pages:C3}}): data, API and error codes, access rules, deployment.
- Decision log (C4, p. {{pages:C4}}): every approved change and rule decision, D-01 to D-41.
- Traceability (C5, p. {{pages:C5}}) and the feature contracts with AC and STS (C6 to C17).

Some status words in the appendices date from when the text was written and were not updated: "planned", "draft" or "No Sprint 2 test has run" in C1, C2, C3, C5, C11 and C13. They are not the final status. F-01 to F-13 are implemented, and the final result of every requirement on `v1.0.1` is in C.2 and C.3.

| Change | What changed | Recorded | Verified by |
|---|---|---|---|
| CR-01 (Lab 7) | BR-10: no two ACTIVE registrations less than 120 minutes apart; 409 `TIME_CONFLICT` | SRS revision, F-04 contract 1.7, #133, #134 | TEST-57..61 |
| D-33 to D-35 | Cancellation, event lifecycle and deadline rules for F-07 to F-09 | decision log, contracts C11 to C13 | TEST-73..109 |
| D-36, D-37 | Check-in window and attendance counting for F-10 to F-12 | decision log, contracts C14 to C16 | TEST-110..136 |
| D-38 | Login limit and NFR-05 method for F-13 | decision log, contract C17 | TEST-137..140 |
| D-40 (after `v1.0.0`) | A started event shows "Expired" instead of "Full" or the places text (display only) | decision log, F-03 contract (C8), #266 | TEST-142 |
| D-41 (after `v1.0.0`) | Layout fixes G1 to G4, L6-O1, L6-O2, dates on one line, My events actions, the Edit form load race | decision log, F-13 contract (C17), #268, #270, #276 | TEST-143..150 |

## C.2 Requirement-to-verification results on `v1.0.1`

One row per FR, BR and important NFR; the per-AC/TEST rows are in the traceability appendix (C5). Result values are PASS, FAIL, SKIPPED or INCOMPLETE, from the `v1.0.1` runs in Part D (run again on `e278889` on 2026-12-13: 171 and 40 passed, 0 failed, 0 skipped).

| Requirement | Feature | Sprint | AC or target | Actual verification (test file / method) | Result and version |
|---|---|---|---|---|---|
| FR-01 Login | F-01; F-13 rate limit | S1; S3 | AC-01..02, AC-24, AC-137..139 | TEST-01..02, TEST-24, TEST-137..139; `auth.int.test.ts`, `golden-journey.spec.ts`, `rate-limit.int.test.ts` | PASS (7 tests), `v1.0.1 (e278889)` |
| FR-02 Logout/revocation | F-01 | S1 | AC-04, AC-24 | TEST-04, TEST-24; `auth.int.test.ts`, `golden-journey.spec.ts` | PASS (3 tests), `v1.0.1 (e278889)` |
| FR-03 Current-user identity | F-01 | S1 | AC-01, AC-03, AC-39 | TEST-01, TEST-03, TEST-39; `auth.int.test.ts` | PASS (3 tests), `v1.0.1 (e278889)` |
| FR-04 Create DRAFT/publish own event | F-02 | S1 | AC-06..09, AC-25..26, AC-29..30, AC-35..36, AC-50 | TEST-06..09, TEST-25..26, TEST-29..30, TEST-35..36, TEST-50; `events.int.test.ts`, `events.service.unit.test.ts` | PASS (23 tests), `v1.0.1 (e278889)` |
| FR-05 Published-event browse/detail | F-03; F-02 owns shared detail definition | S1 | AC-10..11, AC-38, AC-49, AC-142 | TEST-10..11, TEST-38, TEST-49, TEST-142; `browse.spec.ts`, `events.int.test.ts`, `expired-event.spec.ts` | PASS (6 tests), `v1.0.1 (e278889)` |
| FR-06 Register | F-04 | S1; CR-01 in Lab 7 | AC-12..16, AC-27..28, AC-43..44, AC-57..61 | TEST-12..16, TEST-27..28, TEST-43..44, TEST-57..61; `registrations.conflict.int.test.ts`, `registrations.int.test.ts`, `registrations.limits.int.test.ts`, `registrations.service.unit.test.ts`, `time-conflict.spec.ts` | PASS (15 tests), `v1.0.1 (e278889)` |
| FR-07 Own registrations | F-05 | S1 | AC-17..18, AC-45..46 | TEST-17..18, TEST-45..46; `my-registrations.int.test.ts` | PASS (4 tests), `v1.0.1 (e278889)` |
| FR-08 Organizer registration list | F-06 | S1 | AC-19..21, AC-47..48 | TEST-19..21, TEST-47..48; `event-registrations.int.test.ts` | PASS (5 tests), `v1.0.1 (e278889)` |
| FR-09 Cancel/re-register | F-07 | S2 | AC-73..80 | TEST-73..80; `cancel-registration.spec.ts`, `registrations.cancel.int.test.ts` | PASS (8 tests), `v1.0.1 (e278889)` |
| FR-10 Owner event management/capacity change | F-08 | S2 | AC-90..109 | TEST-90..109; `events.manage.int.test.ts`, `manage-event.spec.ts` | PASS (21 tests), `v1.0.1 (e278889)` |
| FR-11 Registration deadline | F-09 | S2 | AC-81..89 | TEST-81..89; `registration-deadline.int.test.ts`, `registration-deadline.spec.ts` | PASS (48 tests), `v1.0.1 (e278889)` |
| FR-12 Check-in | F-10 | S3; starts S2 | AC-110..119 | TEST-110..119; `checkin.int.test.ts`, `checkin.spec.ts` | PASS (11 tests), `v1.0.1 (e278889)` |
| FR-13 Attendance/report | F-11 | S3 | AC-120..127 | TEST-120..127; `attendance.int.test.ts`, `attendance.spec.ts` | PASS (9 tests), `v1.0.1 (e278889)` |
| FR-14 Organizer summary | F-12 | S3 | AC-130..136 | TEST-130..136; `summary.int.test.ts`, `summary.spec.ts` | PASS (9 tests), `v1.0.1 (e278889)` |
| FR-15 Own-event list and DRAFT access | F-02, F-06 | S1 | AC-31..34 | TEST-31..34; `events.int.test.ts` | PASS (4 tests), `v1.0.1 (e278889)` |
| BR-01 Organizer-only publication; valid capacity | F-02; F-08 capacity changes later | S1; S2 extension | AC-06..09, AC-25, AC-50 | TEST-06..09, TEST-25, TEST-50; `events.int.test.ts`, `events.service.unit.test.ts` | PASS (16 tests), `v1.0.1 (e278889)` |
| BR-02 Never exceed capacity | F-04; F-08 capacity changes later | S1; S2 extension | AC-12..13, AC-15, AC-37, AC-91..92 | TEST-12..13, TEST-15, TEST-37, TEST-91..92; `events.manage.int.test.ts`, `registrations.int.test.ts`, `registrations.limits.int.test.ts` | PASS (6 tests), `v1.0.1 (e278889)` |
| BR-03 At most one ACTIVE registration | F-04; F-07 cancellation/re-registration | S1; S2 extension | AC-14, AC-77 | TEST-14, TEST-77; `registrations.cancel.int.test.ts`, `registrations.int.test.ts` | PASS (2 tests), `v1.0.1 (e278889)` |
| BR-04 Only PUBLISHED, not-started registration | F-04; F-09 deadline extension | S1; S2 extension | AC-12, AC-27..28, AC-81..89 | TEST-12, TEST-27..28, TEST-81..89; `registration-deadline.int.test.ts`, `registration-deadline.spec.ts`, `registrations.int.test.ts`, `registrations.service.unit.test.ts` | PASS (52 tests), `v1.0.1 (e278889)` |
| BR-05 Own-record access | F-05, F-06; F-07, F-08, F-10, F-11, F-12 retain ownership | S1; regress S2/S3 | AC-18..21, AC-26, AC-32..33, AC-48, AC-74..75 | TEST-18..21, TEST-26, TEST-32..33, TEST-48, TEST-74..75; `event-registrations.int.test.ts`, `events.int.test.ts`, `my-registrations.int.test.ts`, `registrations.cancel.int.test.ts` | PASS (10 tests), `v1.0.1 (e278889)` |
| BR-06 Deadline closes registration | F-09 | S2 | AC-81..89 | TEST-81..89; `registration-deadline.int.test.ts`, `registration-deadline.spec.ts` | PASS (48 tests), `v1.0.1 (e278889)` |
| BR-07 Cancellation frees place/re-registration | F-07 | S2 | AC-73, AC-77..79 | TEST-73, TEST-77..79; `registrations.cancel.int.test.ts` | PASS (4 tests), `v1.0.1 (e278889)` |
| BR-08 ACTIVE/once/owner/window check-in | F-10 | S3; starts S2 | AC-111..116 | TEST-111..116; `checkin.int.test.ts` | PASS (7 tests), `v1.0.1 (e278889)` |
| BR-09 Future start at create/publish; owner/state rules | F-02 | S1 | AC-25..26, AC-29..30, AC-35..36 | TEST-25..26, TEST-29..30, TEST-35..36; `events.int.test.ts`, `events.service.unit.test.ts` | PASS (8 tests), `v1.0.1 (e278889)` |
| BR-10 No two ACTIVE registrations less than 120 minutes apart (CR-01) | F-04 | S1 maintenance (Lab 7) | AC-57..61 | TEST-57..61; `registrations.conflict.int.test.ts`, `time-conflict.spec.ts` | PASS (5 tests), `v1.0.1 (e278889)` |
| NFR-01 No-session rejection without private data | F-01; every protected feature | S1; regress S2/S3 | AC-03..04, AC-09, AC-38, AC-40, AC-42..43, AC-45, AC-47, AC-74, AC-87, AC-103 | TEST-03..04, TEST-09, TEST-38, TEST-40, TEST-42..43, TEST-45, TEST-47, TEST-74, TEST-87, TEST-103; `auth.int.test.ts`, `event-registrations.int.test.ts`, `events.int.test.ts`, `events.manage.int.test.ts`, `guards.int.test.ts`, `my-registrations.int.test.ts`, `registration-deadline.int.test.ts`, `registrations.cancel.int.test.ts`, `registrations.limits.int.test.ts`, `session.unit.test.ts` | PASS (23 tests), `v1.0.1 (e278889)` |
| NFR-02 Password hashes/private responses | F-01; response protection in all API features | S1; auth regression | AC-01, AC-05, AC-39 | TEST-01, TEST-05, TEST-39; `auth.int.test.ts`, `seed.int.test.ts` | PASS (3 tests), `v1.0.1 (e278889)` |
| NFR-03 Backend role/ownership enforcement | F-01 foundation; all protected features | S1; regress S2/S3 | AC-08, AC-16, AC-18, AC-20..21, AC-26, AC-32..34, AC-42, AC-44, AC-46, AC-50, AC-74..75, AC-102..103 | TEST-08, TEST-16, TEST-18, TEST-20..21, TEST-26, TEST-32..34, TEST-42, TEST-44, TEST-46, TEST-50, TEST-74..75, TEST-102..103; `event-registrations.int.test.ts`, `events.int.test.ts`, `events.manage.int.test.ts`, `guards.int.test.ts`, `my-registrations.int.test.ts`, `registrations.cancel.int.test.ts`, `registrations.int.test.ts`, `registrations.limits.int.test.ts` | PASS (19 tests), `v1.0.1 (e278889)` |
| NFR-04 20 participants/capacity 5 -> exactly 5 ACTIVE | F-04 | S1 | AC-15, AC-37 | TEST-15, TEST-37; `registrations.int.test.ts`, `registrations.limits.int.test.ts` | PASS (2 tests), `v1.0.1 (e278889)` |
| NFR-05 List p95 < 500 ms / 1,000 events | F-13; F-03 list responsibility | S3 | AC-140 | TEST-140; by hand: TEST-140 | PASS (1 test), `v1.0.1 (e278889)` |
| NFR-06 Data survives restart | Foundation/persistence; F-11, F-13 and persisted S1 journeys | S1 local; Lab 5 deployed; S3 regression | No dedicated AC in current skeleton | TEST-125; `attendance.int.test.ts` | PASS (1 test), `v1.0.1 (e278889)` |
| NFR-07 Server validation/uniform safe errors | F-01, F-02, F-04; every API feature | S1; regress S2/S3 | AC-02, AC-07, AC-13..14, AC-16, AC-18, AC-26..30, AC-35..36, AC-41, AC-44, AC-46, AC-48, AC-51, AC-74, AC-82..88, AC-95 | TEST-02, TEST-07, TEST-13..14, TEST-16, TEST-18, TEST-26..30, TEST-35..36, TEST-41, TEST-44, TEST-46, TEST-48, TEST-51, TEST-74, TEST-82..88, TEST-95; `auth.int.test.ts`, `event-registrations.int.test.ts`, `events.int.test.ts`, `events.manage.int.test.ts`, `events.service.unit.test.ts`, `my-registrations.int.test.ts`, `registration-deadline.int.test.ts`, `registration-deadline.spec.ts`, `registrations.cancel.int.test.ts`, `registrations.int.test.ts`, `registrations.limits.int.test.ts`, `registrations.service.unit.test.ts` | PASS (76 tests), `v1.0.1 (e278889)` |
| NFR-08 README setup in <= 10 commands | Foundation/README: Issue #3 and its fresh-clone review | S1 | No dedicated AC in current skeleton | by hand: see Part D | PASS, `v1.0.1 (e278889)` |
| NFR-09 Five S1 screens: loading/empty/error | F-02, F-03, F-04, F-05, F-06; F-13 hardening | S1; S3 hardening/regression | AC-11, AC-141, AC-143..150 | TEST-11, TEST-141, TEST-143..150; `browse.spec.ts`, `layout-glitches.spec.ts`, `manage-event.spec.ts`, `table-fit.spec.ts`; by hand: TEST-141 | PASS (9 tests), `v1.0.1 (e278889)` |

## C.3 Non-functional results against their targets

| NFR | Target in the SRS | Method | Result on `v1.0.1` |
|---|---|---|---|
| NFR-01 Authentication | every protected route needs a valid session | 401 tests on each route family (TEST-03, 40, 124, 135) | PASS, `v1.0.1 (e278889)` |
| NFR-03 Authorization from the session | role and ownership from the session only | 403/404 tests (TEST-21, 123, 132) and E-E-4 on production (403, 403, 403, 401) | PASS, `v1.0.1 (e278889)` |
| NFR-04 Capacity under concurrency | never over capacity for parallel requests | TEST-15, TEST-37 | PASS, `v1.0.1 (e278889)` |
| NFR-05 List performance | p95 < 500 ms with 1,000 events | `npm run bench` (TEST-140, S3-08 #249) | PASS: p50 36.0 ms, p95 42.4 ms, max 61.4 ms on `v1.0.1` (tested head `af49d89`, tree identical to `e278889`) |
| NFR-06 Durability | data survives restart and redeploy | TEST-125 and the J5 redeploy check | PASS: TEST-125 on `v1.0.1 (e278889)`; on production `v1.0.1` the check-in was read back unchanged after a redeploy and a restart (D.5) |
| NFR-09 UI states | loading, empty and error on every screen | TEST-141 checklist (S3-08 #249) | PASS: 23 of 23 on `b28b8ed`, and again 23 of 23 on the `v1.0.1` code (`0251374`, #279); gaps G1 to G4 are fixed in `v1.0.1` (D.3) |
