# F-03 Browse events: engineering contract (Sprint 1)

Issue: #19 (sub-task 2.3 of Issue 2). Implementation: Issue 6 (`feature/s1-06-browse-events`).
Author: B (stickkersz). Reviewer: A (songt888).
Sources: `docs/srs.md` (FR-05, NFR-01, NFR-07, NFR-09), `docs/decisions.md` (D-07, D-08, D-13, D-14), `docs/system-sds.md` (sections 1.3, 2.1, 3, 4, 5, 6), `deliverable1-plan.md` section 5.

## 1. Linked requirements
| ID | How F-03 covers it |
|---|---|
| FR-05 | Any signed-in user lists PUBLISHED events with `remainingPlaces = capacity - ACTIVE registrations`; DRAFT events never appear in the list. |
| NFR-01 | `GET /api/events` with no, invalid, expired or revoked session returns 401 and no event data (AC-38). |
| NFR-07 | Errors use the shared shape `{ "error": { "code", "message" } }`; no stack trace. |
| NFR-09 | The Events screen and the Event detail screen show loading, empty (list only) and error states. |
| D-07 | Only PUBLISHED events are listed (from Sprint 2 CLOSED events too, D-34). |
| D-13 | DRAFT visibility on the detail endpoint follows F-02 (404 `EVENT_NOT_FOUND` for everyone except the owner). |
| D-40 | From v1.0.1 (#266): an event whose `startsAt` has passed shows "Expired" instead of "Full" or "N of C places left" (AC-142). |

No BR is owned by F-03. BR-02..BR-04 (registration rules) belong to F-04.

## 2. Behavior and workflow
1. A signed-in user (participant or organizer) opens `/events`.
2. The UI calls `GET /api/events`.
3. The API checks the session (`requireSession`). No role check: both roles may browse.
4. The service reads every event with status `PUBLISHED` (from Sprint 2 also `CLOSED`, which stays listed with its status; DRAFT and CANCELLED are never listed, D-34, F-08 AC-97 and AC-99) and, for each, counts its ACTIVE registrations. It returns `remainingPlaces = capacity - activeCount`. The value is computed on read and never stored (system SDS 2.1).
5. The UI lists the events. Each row links to `/events/:id`.
6. The Event detail screen calls `GET /api/events/:id`. That endpoint is defined by the F-02 contract (#18), including the DRAFT rule (AC-31, AC-32). F-03 does not redefine it; F-03 only needs its response to contain the same fields as one list item, including `remainingPlaces` (see section 9).
7. The Register button on the detail screen belongs to F-04.

PUBLISHED events whose `startsAt` has passed stay in the list in Sprint 1. FR-05 has no time filter; registering for them is rejected by F-04 (AC-28, 409 `EVENT_STARTED`).

## 3. Validation
`GET /api/events` takes no request body and no query parameters in Sprint 1 (no filters, no pagination; system SDS 4.1). Query parameters, if sent, are ignored.

## 4. Failure and boundary cases
| Case | Result |
|---|---|
| No session cookie, invalid session cookie, expired session or revoked (logged-out) session | 401 `UNAUTHENTICATED`, no event data (AC-38) |
| No PUBLISHED events (DRAFT events may exist) | 200 with an empty list; the UI shows the empty state (AC-10, AC-11) |
| Event with no ACTIVE registrations | `remainingPlaces` equals `capacity` (AC-10) |
| Event whose ACTIVE registrations equal its capacity | `remainingPlaces` is `0`; the event is still listed (AC-10) |
| Unexpected server or database failure | 500 `INTERNAL_ERROR` with a generic message, no stack trace (NFR-07) |

## 5. Permissions
| Operation | Anon | Participant | Organizer |
|---|---|---|---|
| `GET /api/events` (list PUBLISHED; CLOSED from Sprint 2) | 401 | allowed | allowed |
| `GET /api/events/:id` | as defined in F-02 | as defined in F-02 | as defined in F-02 |

Identity comes only from the session cookie. The list is the same for every signed-in user: it contains no private data and no registrant information.

## 6. UI behavior
| Screen | Route | Behavior |
|---|---|---|
| Events | `/events` | Loading: "Loading events...". Empty: "No published events yet". Error: the API `error.message` in an alert; 401 redirects to `/login`. Each row shows the title (link to `/events/:id`), the start time in the browser's local time, the location and "N of C places left"; when `remainingPlaces` is 0 the row shows "Full". From v1.0.1 (D-40, AC-142): when `startsAt` is at or before the browser's current time, the row shows "Expired" instead, whatever `remainingPlaces` is. |
| Event detail | `/events/:id` | Loading: "Loading event...". Error: 404 shows "Not found"; other errors show the API `error.message`; 401 redirects to `/login`. Shows title, description, location, local start time and "N of C places left" (or "Full", or "Expired" once the start time has passed, AC-142). The description keeps its line breaks (AC-66). |

Shared states follow system SDS 3.2. The UI shows the value from the API; it never computes `remainingPlaces` itself. "Expired" is a display label only: the UI compares `startsAt` with the browser's clock, and the server still decides registration (F-04 AC-28, 409 `EVENT_STARTED`).

## 7. API
### `GET /api/events`
- Auth: session cookie required. Any role.
- Request: no body, no parameters.
- Response 200:
```json
{
  "events": [
    {
      "id": "3f1c2a9e-0000-4000-8000-000000000001",
      "title": "Intro to Git workshop",
      "description": "Hands-on session for first-year students.",
      "location": "Engineering Building, Room 301",
      "startsAt": "2026-11-20T09:00:00.000Z",
      "capacity": 30,
      "remainingPlaces": 29,
      "status": "PUBLISHED"
    }
  ]
}
```
- Order: `startsAt` ascending, then `id` ascending, so the order is stable.
- Not returned: `ownerId`, owner details, registrations, `createdAt`, `publishedAt`.
- Errors: 401 `UNAUTHENTICATED`; 500 `INTERNAL_ERROR`. Shape as in system SDS 4.2.

### `GET /api/events/:id`
Defined by the F-02 contract (#18). Not redefined here.

## 8. Data
- No schema change and no migration. F-03 reads `Event` and `Registration` as created in Issue 3.
- `remainingPlaces` is derived on read: `capacity - count(Registration WHERE eventId = e.id AND status = 'ACTIVE')`.
- Seed (Issue 3) already contains PUBLISHED and DRAFT events, and one PUBLISHED event with one place left (system SDS 2.3); no seed change.

## 9. Dependencies on other contracts
- F-01 (#17): `requireSession`, the 401 response and the error handler.
- F-02 (#18): `GET /api/events/:id`. F-03's Event detail screen needs that response to include `remainingPlaces` for a PUBLISHED event, because FR-05 covers viewing an event with its remaining places. The positive PUBLISHED-detail AC belongs to #18 (traceability line 22).
- Issue 3: schema, seed and Vitest runner. TEST-11 is the first Playwright test: the Playwright config and `npm run test:e2e` (D-14, `DATABASE_URL_E2E`) must exist before Issue 6 merges; A adds them, with one smoke test, in Issue 3.3 (#25), as agreed in PR #53. Issue 9 reuses that setup for TEST-22..TEST-24.

## 10. Acceptance criteria
| AC | Criterion | Linked |
|---|---|---|
| AC-10 | A signed-in user's `GET /api/events` returns 200 with every PUBLISHED event and no DRAFT event. Each item has `remainingPlaces = capacity - ACTIVE registrations` (equal to `capacity` with no registrations, `0` when full). With only DRAFT events stored, the list is empty (200, `{ "events": [] }`). | FR-05, D-07 |
| AC-11 | When `GET /api/events` returns an empty list, the Events screen shows "No published events yet" and no event rows. | FR-05, NFR-09 |
| AC-38 | `GET /api/events` without a session cookie, with a cookie whose token matches no session, with the cookie of an expired session (`expiresAt <= now`), or with the cookie of a logged-out session, returns 401 `UNAUTHENTICATED` and the body contains no event data. | NFR-01, FR-05 |
| AC-66 | On the Event detail screen, a description saved with line breaks is shown with each line on its own line. | FR-05 UI; Lab 6 enhancement #144 (L6-14) |
| AC-142 | On the Events screen and the Event detail screen, an event whose `startsAt` is at or before the current time shows "Expired" and neither "Full" nor "N of C places left", whether it is full or not. An event that has not started keeps "Full" when `remainingPlaces` is 0 and "N of C places left" otherwise. | FR-05 UI; D-40; v1.0.1 change request (#266) |

AC-38 is new: no existing AC covered an unauthenticated request to the event list (AC-03 covers `/api/me`, AC-09 covers `POST /api/events`).

## 11. Software test specification (STS)
| TEST | AC | Level | Setup | Steps | Expected |
|---|---|---|---|---|---|
| TEST-10 | AC-10 | API + DB integration (Vitest + Supertest, `DATABASE_URL_TEST`) | Insert directly: organizer O, participants P1 and P2; event E1 PUBLISHED capacity 3 with no registrations; E2 PUBLISHED capacity 2 with ACTIVE registrations for P1 and P2; E3 DRAFT owned by O. Log in as P1. | `GET /api/events`. | 200; exactly E1 and E2 in the list, E3 absent; E1 `remainingPlaces` 3; E2 `remainingPlaces` 0. Also run the list as O: same two events. Second case (fresh database, only E3 DRAFT inserted, log in as P1): `GET /api/events` returns 200 with `{ "events": [] }`. |
| TEST-11 | AC-11 | E2E UI (Playwright, `DATABASE_URL_E2E`) | Seeded database; log in through the UI as a seeded participant. Replace only the `GET /api/events` response with `{ "events": [] }` (Playwright `page.route`), since the seeded database always has PUBLISHED events. | Open `/events`. | "No published events yet" is visible; no event row is rendered. |
| TEST-38 | AC-38 | API + DB integration (Vitest + Supertest, `DATABASE_URL_TEST`) | Insert directly: organizer O, participant P1, one PUBLISHED event owned by O, and a `Session` row for P1 with `tokenHash` = SHA-256 of a known token T and `expiresAt` in the past (system SDS 6, D-08). | (a) `GET /api/events` with no cookie. (b) `GET /api/events` with a session cookie holding a random token that has no `Session` row. (c) `GET /api/events` with a session cookie holding T. (d) Log in as P1, log out, then `GET /api/events` with the old cookie. | All four 401 with `error.code` `UNAUTHENTICATED`; the body has no `events` field. |
| TEST-66 | AC-66 | E2E UI (Playwright, `DATABASE_URL_E2E`), L6-14 #163 | Seeded database; an organizer saves a draft whose description is `line one`, `line two`, `line three` on three lines. | Open the draft's event page. | The description element's rendered text has the three lines separated by line breaks (`innerText` contains `line one\nline two\nline three`) and is three lines tall. Red on `04e8590`, where the three lines render as one. |

| TEST-142 | AC-142 | E2E UI (Playwright, `DATABASE_URL_E2E`) | Seeded database; log in through the UI as a seeded participant. Replace only the `GET /api/events` response (Playwright `page.route`) with four events: started and full, started with places left, not started and full, not started with places left. A started event cannot be created through the API (BR-09), so the list is mocked, like TEST-11. Then replace `GET /api/events/:id` for the started full event. | Open `/events`; then open the started full event. | Both started cards show "Expired" and neither shows "Full" or "places left"; the not-started full card shows "Full"; the not-started open card shows "N of C places left". The detail screen of the started full event shows "Expired" and not "Full". |

Test names start with their IDs, for example `TEST-10 AC-10 lists only PUBLISHED events with remaining places`.
TEST-11 and TEST-142 are UI-only coverage with a mocked API response; evidence must label them so. The real API and database behavior of the list is covered by TEST-10.
The loading and error states of both screens (NFR-09) are checked by hand in the 9.4 QA run checklist in `docs/evidence/`, not by an automated test.

## 12. Definition of Done (F-03)
The Sprint 1 Definition of Done (F-01 contract, #17) applies. For F-03 in addition:
- TEST-10, TEST-11 and TEST-38 exist, run and pass; none skipped.
- The failing run of TEST-10 is committed before the implementation (red, then green).
- The service computes `remainingPlaces` from ACTIVE registrations; nothing is stored.
- The Events and Event detail screens show loading, empty (list) and error states.
- PR reviewed by A and merged into `sprint-1-staging` with a merge commit.

## 13. Version history
| Version | Date | Change | Author | Reviewer |
|---|---|---|---|---|
| 1.0 | 2026-11-07 | First F-03 contract (Issue #19) | B (stickkersz) | A (songt888) |
| 1.1 | 2026-11-08 | D-15 (Issue #73): the Events screen shows each event as a card (CD case) instead of a table row; the fields, the title link to `/events/:id`, the loading, empty and error texts and every AC are unchanged. "Row" in sections 1 and 6 reads as "card" | B (stickkersz) | A (songt888) |
| 1.2 | 2026-11-26 | Lab 6 UAT: AC-66/TEST-66 (enhancement #144): the event page keeps the description's line breaks. Committed before the RED test (L6-14 #163) | B (stickkersz), with Claude Code | A (songt888) |
| 1.3 | 2026-11-27 | Sprint 2 F-08 (#200, `docs/sprints/sprint-2/f-08-manage-event.md`): the list also returns CLOSED events with their status, and never CANCELLED ones (D-34); detail visibility follows F-02 1.6. AC-10 and TEST-10 are unchanged (Sprint 1 has no CLOSED event); the new cases are F-08 AC-97, AC-99 and AC-106. Planned; implemented in S2-04 | B (stickkersz), with Claude Code | A (songt888) |
| 1.4 | 2026-12-10 | v1.0.1 change request (#266): D-40, AC-142 and TEST-142. A started event shows "Expired" instead of "Full" or the places text on the Events and Event detail screens; the API and every other AC are unchanged. Committed before the RED test | A (songt888), with Claude Code | B (stickkersz) |
