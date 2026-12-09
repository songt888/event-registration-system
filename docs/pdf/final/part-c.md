<!-- Part C (author A, checker B), S3-11 #252. The matrix is regenerated from the v1.0.0 test output; until then the result column is [v1.0.0]. -->

# Part C: Final requirements and verification traceability

## C.1 Final baseline and approved changes

The released behavior is described by the documents in appendices C1 to C17, reproduced in full from the repository at `v1.0.0`:

- SRS (C1, p. {{pages:C1}}): FR-01 to FR-15, BR-01 to BR-10, NFR-01 to NFR-09.
- Feature inventory (C2, p. {{pages:C2}}): F-01 to F-13 and their sprint.
- System-Level SDS (C3, p. {{pages:C3}}): data, API and error codes, access rules, deployment.
- Decision log (C4, p. {{pages:C4}}): every approved change and rule decision, D-01 to D-39.
- Traceability (C5, p. {{pages:C5}}) and the feature contracts with AC and STS (C6 to C17).

| Change | What changed | Recorded | Verified by |
|---|---|---|---|
| CR-01 (Lab 7) | BR-10: no two ACTIVE registrations less than 120 minutes apart; 409 `TIME_CONFLICT` | SRS revision, F-04 contract 1.7, #133, #134 | TEST-57..61 |
| D-33 to D-35 | Cancellation, event lifecycle and deadline rules for F-07 to F-09 | decision log, contracts C11 to C13 | TEST-73..109 |
| D-36, D-37 | Check-in window and attendance counting for F-10 to F-12 | decision log, contracts C14 to C16 | TEST-110..136 |
| D-38 | Login limit and NFR-05 method for F-13 | decision log, contract C17 | TEST-137..140 |

## C.2 Requirement-to-verification results on `v1.0.0`

One row per FR, BR and important NFR; the per-AC/TEST rows are in the traceability appendix (C5). Result values are PASS, FAIL, SKIPPED or INCOMPLETE, from the `v1.0.0` runs in Part D.

[v1.0.0]: regenerate the matrix from the `v1.0.0` verbose test output and fill this table.

| Requirement | Feature | Sprint | AC or target | Actual verification (test file / method) | Result and version |
|---|---|---|---|---|---|
| FR-01..FR-15, BR-01..BR-10 | F-01..F-13 | S1..S3 | AC-01..AC-141 | [v1.0.0] | [v1.0.0] |

## C.3 Non-functional results against their targets

| NFR | Target in the SRS | Method | Result on `v1.0.0` |
|---|---|---|---|
| NFR-01 Authentication | every protected route needs a valid session | 401 tests on each route family (TEST-03, 40, 124, 135) | [v1.0.0] |
| NFR-03 Authorization from the session | role and ownership from the session only | 403/404 tests (TEST-21, 123, 132) and the J4 API check | [v1.0.0] |
| NFR-04 Capacity under concurrency | never over capacity for parallel requests | TEST-15, TEST-37 | [v1.0.0] |
| NFR-05 List performance | p95 < 500 ms with 1,000 events | `npm run bench` (TEST-140, S3-08 #249) | [v1.0.0] |
| NFR-06 Durability | data survives restart and redeploy | TEST-125 and the J5 redeploy check | [v1.0.0] |
| NFR-09 UI states | loading, empty and error on every screen | TEST-141 checklist (S3-08 #249) | [v1.0.0] |
