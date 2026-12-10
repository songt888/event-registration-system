<!-- Part A (author A, checker B), S3-11 #252. Every result must come from the final release v1.0.0 (handout section 2). Rows marked [v1.0.0] are filled after the release; nothing here is claimed as passing before that run. -->

# Part A: Final working product

## A.1 Product completion

Status of every baseline feature on the submitted release `v1.0.0`. "Done" means implemented, its AC tests pass on `v1.0.0` (Part D, p. {{pages:D}}) and it is deployed. The full requirement-to-verification matrix is in Part C (p. {{pages:C}}).

| Feature | Requirements | Sprint | Contract | Status on `v1.0.0` | Verified by (traceability, C5) |
|---|---|---|---|---|---|
| F-01 Authentication (login, me, logout) | FR-01..FR-03, NFR-01, NFR-02 | S1 | C6 (p. {{pages:C6}}) | Done | TEST-01..05, 24, 39, 40 |
| F-02 Publish event | FR-04, FR-15, BR-01, BR-09 | S1 | C7 (p. {{pages:C7}}) | Done | TEST-06..09, 25, 26, 29..36, 50 |
| F-03 Browse events | FR-05 | S1 | C8 (p. {{pages:C8}}) | Done | TEST-10, 11, 38, 49 |
| F-04 Register for event (incl. CR-01 BR-10) | FR-06, BR-02..BR-04, BR-10, NFR-04 | S1, Lab 7 | C9 (p. {{pages:C9}}) | Done | TEST-12..16, 27, 28, 37, 43, 44, 57..61 |
| F-05 My registrations | FR-07 | S1 | C10 (p. {{pages:C10}}) | Done | TEST-17, 18, 45, 46 |
| F-06 Event registrations (organizer) | FR-08, FR-15, BR-05 | S1 | C10 (p. {{pages:C10}}) | Done | TEST-19..21, 47, 48 |
| F-07 Cancel registration | FR-09, BR-03, BR-07 | S2 | C11 (p. {{pages:C11}}) | Done | TEST-73..80 |
| F-08 Manage event (edit, close, cancel) | FR-10, BR-01, BR-02 | S2 | C12 (p. {{pages:C12}}) | Done | TEST-90..109 |
| F-09 Registration deadline | FR-11, BR-04, BR-06 | S2 | C13 (p. {{pages:C13}}) | Done | TEST-81..89 |
| F-10 Check-in | FR-12, BR-08 | S2 start, S3 | C14 (p. {{pages:C14}}) | Done | TEST-110..119 |
| F-11 Attendance record and report | FR-13 | S3 | C15 (p. {{pages:C15}}) | Done | TEST-120..127 |
| F-12 Organizer summary dashboard | FR-14 | S3 | C16 (p. {{pages:C16}}) | Done | TEST-130..136 |
| F-13 Hardening: login limit, NFR-05, NFR-09, regression | FR-01 (limit), NFR-05, NFR-09 | S3 | C17 (p. {{pages:C17}}) | Done | TEST-137..141 |

Approved scope changes: CR-01 (Lab 7) added BR-10 to F-04; decisions D-33 to D-38 fixed the Sprint 2/3 rules before implementation (Appendix C4, p. {{pages:C4}}). No baseline requirement was removed.

## A.2 Demonstrations on the final release

Each demonstration runs on the deployed `v1.0.0` (URL on page 1) with synthetic events named for the run. Screens show the UI; the API lines show what the backend stored or refused, because a screenshot alone does not prove persistence or backend protection (handout 4.2).

| ID | Journey | Features / AC | Role | Start | Expected | Actual on `v1.0.0` |
|---|---|---|---|---|---|---|
| J1 | Organizer creates and publishes an event; participant browses, registers, sees it in My registrations after a reload | F-02, F-03, F-04, F-05; AC-06, AC-10, AC-12, AC-17 | Organizer One, Participant One | new event, 2 places | registration ACTIVE, remaining places 1, still listed after reload | [v1.0.0] |
| J2 | Organizer checks the participant in, opens Attendance and Summary | F-06, F-10, F-11, F-12; AC-110, AC-126, AC-136 | Organizer One | J1 event inside the check-in window | Checked in 1, Not yet checked in 0, the same counts in Summary | [v1.0.0] |
| J3 | Rule rejection: the event is full (BR-02), and a repeat check-in (BR-08) | F-04, F-10; AC-13, AC-114 | Participant Two, Organizer One | J1 event at capacity | 409 `EVENT_FULL` and 409 `ALREADY_CHECKED_IN`, nothing stored | [v1.0.0] |
| J4 | Access restriction through the API: participant on an organizer route, another organizer on the attendance report, no session | F-06, F-11, F-12; AC-123, AC-132, AC-135 | Participant One, Organizer Two, anonymous | J1 event | 403 `FORBIDDEN`, 403 `FORBIDDEN`, 401 `UNAUTHENTICATED`; no data in the body | [v1.0.0] |
| J5 | Persistence after redeploy: the J1 registration and J2 check-in are read again after the release redeploy | NFR-06; AC-125 | Organizer One | after S3-09 redeploy | same registration and check-in time | PASS on production: `checkedInAt` read back unchanged after the redeploy (revision `s47a6b53b-00011-p9c`) and after a restart (D.5) |

[v1.0.0]: screenshots with captions and the API request/response excerpts for J1 to J5 go here.
