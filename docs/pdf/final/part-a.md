<!-- Part A (author A, checker B), S3-11 #252. Results come from the submitted release v1.0.1; the journey screenshots were taken on v1.0.0, whose server code is identical (A.2). -->

# Part A: Final working product

## A.1 Product completion

Status of every baseline feature on the submitted release `v1.0.1`. "Done" means implemented, its AC tests pass on `v1.0.1` (Part D, p. {{pages:D}}) and it is deployed. The full requirement-to-verification matrix is in Part C (p. {{pages:C}}).

| Feature | Requirements | Sprint | Contract | Status on `v1.0.1` | Verified by (traceability, C5) |
|---|---|---|---|---|---|
| F-01 Authentication (login, me, logout) | FR-01..FR-03, NFR-01, NFR-02 | S1 | C6 (p. {{pages:C6}}) | Done | TEST-01..05, 24, 39, 40, 146, 147 |
| F-02 Publish event | FR-04, FR-15, BR-01, BR-09 | S1 | C7 (p. {{pages:C7}}) | Done | TEST-06..09, 25, 26, 29..36, 50 |
| F-03 Browse events | FR-05 | S1 | C8 (p. {{pages:C8}}) | Done | TEST-10, 11, 38, 49, 142 |
| F-04 Register for event (incl. CR-01 BR-10) | FR-06, BR-02..BR-04, BR-10, NFR-04 | S1, Lab 7 | C9 (p. {{pages:C9}}) | Done | TEST-12..16, 27, 28, 37, 43, 44, 57..61 |
| F-05 My registrations | FR-07 | S1 | C10 (p. {{pages:C10}}) | Done | TEST-17, 18, 45, 46 |
| F-06 Event registrations (organizer) | FR-08, FR-15, BR-05 | S1 | C10 (p. {{pages:C10}}) | Done | TEST-19..21, 47, 48, 145 |
| F-07 Cancel registration | FR-09, BR-03, BR-07 | S2 | C11 (p. {{pages:C11}}) | Done | TEST-73..80 |
| F-08 Manage event (edit, close, cancel) | FR-10, BR-01, BR-02 | S2 | C12 (p. {{pages:C12}}) | Done | TEST-90..109, 148 |
| F-09 Registration deadline | FR-11, BR-04, BR-06 | S2 | C13 (p. {{pages:C13}}) | Done | TEST-81..89 |
| F-10 Check-in | FR-12, BR-08 | S2 start, S3 | C14 (p. {{pages:C14}}) | Done | TEST-110..119 |
| F-11 Attendance record and report | FR-13 | S3 | C15 (p. {{pages:C15}}) | Done | TEST-120..127, 144 |
| F-12 Organizer summary dashboard | FR-14 | S3 | C16 (p. {{pages:C16}}) | Done | TEST-130..136 |
| F-13 Hardening: login limit, NFR-05, NFR-09, regression | FR-01 (limit), NFR-05, NFR-09 | S3 | C17 (p. {{pages:C17}}) | Done | TEST-137..141, 143, 149, 150 |

Approved scope changes: CR-01 (Lab 7) added BR-10 to F-04; decisions D-33 to D-38 fixed the Sprint 2/3 rules before implementation (Appendix C4, p. {{pages:C4}}). After the `v1.0.0` tag, change requests D-40 (a started event shows "Expired") and D-41 (layout fixes G1 to G4, L6-O1, L6-O2) changed only the screens and were released as `v1.0.1`. No baseline requirement was removed.

## A.2 Demonstrations on the final release

Each demonstration ran on the deployed `v1.0.0` (URL on page 1) with synthetic events named for the run. Screens show the UI; the API lines show what the backend stored or refused, because a screenshot alone does not prove persistence or backend protection (handout 4.2).

| ID | Journey | Features / AC | Role | Start | Expected | Actual on `v1.0.0` (10 Dec) |
|---|---|---|---|---|---|---|
| J1 | Organizer creates and publishes an event; participant browses, registers, sees it in My registrations after a reload | F-02, F-03, F-04, F-05; AC-06, AC-10, AC-12, AC-17 | Organizer One, Participant One | new event, 2 places | registration ACTIVE, remaining places 1, still listed after reload | PASS: "Demo J1 20261210-1623" published; Participant One registered (1 of 2 places left) and the row is ACTIVE in My registrations after a reload (Figures A.1 to A.5) |
| J2 | Organizer checks the participant in, opens Attendance and Summary | F-06, F-10, F-11, F-12; AC-110, AC-126, AC-136 | Organizer One | J1 event inside the check-in window | Checked in 1, the same counts in Summary (J3 adds Participant Four, so Not yet checked in is 1) | PASS: checked in at 16:25:41; Attendance and Summary both show registered 2, checked in 1, not yet 1, no-show 0, cancelled 0 (Figures A.7 to A.9) |
| J3 | Rule rejection: the event is full (BR-02), and a repeat check-in (BR-08) | F-04, F-10; AC-13, AC-114 | Participant Two, Organizer One | J1 event at capacity | 409 `EVENT_FULL` and 409 `ALREADY_CHECKED_IN`, nothing stored | PASS: Participant Four took the last place (201), Participant Two got 409 `EVENT_FULL` and the roster kept 2 ACTIVE rows; a repeat check-in got 409 `ALREADY_CHECKED_IN` and the counts stayed the same (Figure A.6, excerpts A.10) |
| J4 | Access restriction through the API: participant on an organizer route, another organizer on the attendance report, no session | F-06, F-11, F-12; AC-123, AC-132, AC-135 | Participant One, Organizer Two, anonymous | J1 event | 403 `FORBIDDEN`, 403 `FORBIDDEN`, 401 `UNAUTHENTICATED`; no data in the body | PASS: 403 `FORBIDDEN` (participant on the attendance report and on the summary), 403 `FORBIDDEN` (Organizer Two), 401 `UNAUTHENTICATED` (no session); each body is only the error object (excerpts A.10) |
| J5 | Persistence after redeploy: a registration and check-in written on `v1.0.0` by the E-E run are read again after a redeploy of the same commit | NFR-06; AC-125 | Organizer One | E-E event of 2026-12-10 15:40, before the redeploy | same registration and check-in time | PASS on production: participant3's `checkedInAt` (E-E event, not the J1 event) read back unchanged after the redeploy (revision `s47a6b53b-00011-p9c`) and after a restart (D.5) |

The same journeys on the submitted `v1.0.1`. The screenshots below were taken on `v1.0.0`, a few hours before `v1.0.1` was released. `v1.0.1` changes only the client (D-40, D-41): `git diff 160d9a3 e278889 -- server` is empty and no migration was added, so the API lines in A.10 are unchanged. Each journey was run again on the deployed `v1.0.1`, by our E-E script on release day and by Est's independent UAT (Part D, D.2 and D.5):

| ID | Re-run on the deployed `v1.0.1` | Result |
|---|---|---|
| J1 | E-E-1 (create, publish, browse, register, My registrations, roster), 2026-12-10 21:37; Est UAT-01 and UAT-04 (persistence after logout and a closed browser), signed 2026-12-13 (#281) | PASS |
| J2 | E-E-3 (Attendance and Summary agree: registered 2, checked in 1, not yet 1); Est UAT-10 and UAT-11 | PASS |
| J3 | E-E-2 (last place, 409 `EVENT_FULL`, check-in, 409 `ALREADY_CHECKED_IN`); Est UAT-02 ("This event has no places left.") | PASS |
| J4 | E-E-4 (ownership and session: 403, 403, 403, 401); Est UAT-03 and UAT-12 ("You do not have access to this") | PASS |
| J5 | the E-E check-in on `v1.0.1` read back unchanged after a redeploy (revision `s47a6b53b-00013-wjh`) and after a cold start (D.5) | PASS |

Figures A.1 to A.9 and the API excerpts A.10 come from the `v1.0.0` run on 2026-12-10, 16:23 to 16:27 (UTC+7), revision `s47a6b53b-00011-p9c`, synthetic event "Demo J1 20261210-1623" (2 places, starts 17:15, so check-in was open, D-36). The event was cancelled after the run. Screens at 1280 × 800; the orange outline in Figures A.2 and A.9 was added to mark the row.

![Figure A.1](img/j1-1-create.jpg)

Figure A.1 (J1): Organizer One fills in Create event.

![Figure A.2](img/j1-2-published.jpg)

Figure A.2 (J1): after Publish the event is PUBLISHED with 2 of 2 places in My events.

![Figure A.3](img/j1-3-browse.jpg)

Figure A.3 (J1): Participant One opens the event: 2 of 2 places left.

![Figure A.4](img/j1-4-registered.jpg)

Figure A.4 (J1): after Register: "You are registered for this event.", 1 of 2 places left.

![Figure A.5](img/j1-5-my-registrations.jpg)

Figure A.5 (J1): My registrations after a full page load: the event is listed as ACTIVE.

![Figure A.6](img/j3-1-full.jpg)

Figure A.6 (J3): after Participant Four took the last place, the event shows Full.

![Figure A.7](img/j2-1-checked-in.jpg)

Figure A.7 (J2): Organizer One checks Participant One in; the row shows the stored check-in time.

![Figure A.8](img/j2-2-attendance.jpg)

Figure A.8 (J2): Attendance: registered 2, checked in 1, not yet checked in 1, no-show 0, cancelled 0.

![Figure A.9](img/j2-3-summary.jpg)

Figure A.9 (J2): Summary row for the event (columns: status, starts, remaining places, registered, checked in, not yet checked in, no-show, cancelled): PUBLISHED, 0, 2, 1, 1, 0, 0.

A.10 API excerpts (J3, J4), from the same run with the demo accounts. Ids are shortened with "…"; the "ACTIVE rows" and "counts" lines are summaries the script printed from the response body; every other body is shown in full:

```
Participant Four: POST /api/events/3fe5c757-…/registrations
  -> 201 {"registration":{"id":"38f2a699-…","eventId":"3fe5c757-…","status":"ACTIVE","createdAt":"2026-12-10T09:24:54.267Z"},"remainingPlaces":0}
Participant Two: POST /api/events/3fe5c757-…/registrations
  -> 409 {"error":{"code":"EVENT_FULL","message":"This event has no places left."}}
Organizer One: GET /api/events/3fe5c757-…/registrations
  -> 200, ACTIVE rows: 2
Organizer One: POST /api/registrations/7fc6802c-…/check-in        (Participant One, already checked in)
  -> 409 {"error":{"code":"ALREADY_CHECKED_IN","message":"This participant is already checked in."}}
Participant One: GET /api/events/3fe5c757-…/attendance
  -> 403 {"error":{"code":"FORBIDDEN","message":"You do not have access to this."}}
Participant One: GET /api/organizer/summary
  -> 403 {"error":{"code":"FORBIDDEN","message":"You do not have access to this."}}
Organizer Two: GET /api/events/3fe5c757-…/attendance
  -> 403 {"error":{"code":"FORBIDDEN","message":"You do not have access to this."}}
No session: GET /api/organizer/summary
  -> 401 {"error":{"code":"UNAUTHENTICATED","message":"Please sign in."}}
Organizer One: GET /api/events/3fe5c757-…/attendance
  -> 200, counts {"registered":2,"checkedIn":1,"notYetCheckedIn":1,"noShow":0,"cancelled":0}
```
