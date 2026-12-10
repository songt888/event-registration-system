# TEST-141 / AC-141: NFR-09 checklist on the Sprint 2 and 3 screens (#249)

Run on 2026-12-10 on `b28b8ed` (branch `feature/s3-13-measure` with `sprint-3-staging` `6cd9503` merged, so the app code is the staging head with F-10 to F-13), `npm run dev` on the seeded E2E database (D-14), headless Chromium (Playwright 1.65), 1280 x 800.

Command, from the repo root:

```
npx playwright test -c docs/sprints/sprint-3/evidence/nfr-09/capture.config.ts
4 passed (9.1s)
```

Method (the same as the Sprint 1 run, `docs/evidence/ac-test-results.md` section 3.1): each state is forced on the screen's one API call with a Playwright route. **Loading** never answers the call. **Empty** returns the real response with its lists emptied and its counts set to 0. **Error** returns 500 `INTERNAL_ERROR` with the server's generic message "Something went wrong. Please try again." Then every control added since Sprint 1 is reached with the Tab key and must show a visible focus outline (`outline` or `box-shadow`). The script asserts each expected text before it saves the screenshot, and every screenshot was looked at. Script: [capture.spec.ts](capture.spec.ts); machine-readable results: [results.json](results.json).

## Results: 23 of 23 checks pass

| Screen | Loading | Empty | Error | Keyboard (new controls) |
|---|---|---|---|---|
| My events `/organizer/events` | pass: "Loading..." | pass: "No events yet" | pass: message in an alert, plus "Try again" | pass: Attendance, Edit, Close, Cancel event |
| Event registrations `/organizer/events/:id/registrations` | pass: "Loading..." | pass: "No registrations yet." | pass: message in an alert | pass: Attendance, Check in |
| Attendance `/organizer/events/:id/attendance` | pass: "Loading..." | pass: "No registrations yet." (counts all 0) | pass: message in an alert | no new control on this screen |
| Summary `/organizer/summary` | pass: "Loading..." | pass: "No events yet." (totals all 0) | pass: message in an alert | pass: Summary link in the navigation |

Plus the loaded state of each screen with its new controls visible (4 checks). Screenshots: `<screen>-loaded.png`, `-loading.png`, `-empty.png`, `-error.png`, and `-focus-<n>.png` per keyboard check.

## Gaps found (recorded as limitations, not fixed in this PR)

AC-141 asks that every gap is fixed or recorded. These do not fail a loading, empty or error check:

| # | Screen | Observation | Impact | Next action |
|---|---|---|---|---|
| G1 | Summary | At 1280 px the events table (nine columns) is wider than the window panel and runs past its right edge (`summary-loaded.png`). | Cosmetic; every value is readable. | Let the table scroll inside the panel, as My events does. |
| G2 | My events | At 1280 px the action columns (Registrations, Attendance, Edit, Close, Cancel event) are beyond the visible width until the table is scrolled sideways (`my-events-loaded.png`). Tab focus scrolls each control into view (`my-events-focus-*.png`). | A mouse user scrolls sideways to reach the actions. | Wrap the actions or move them into a second line. |
| G3 | Attendance | When only the cancelled list is empty, the "Cancelled registrations" table shows its headers with no rows and no message (`attendance-loaded.png`). | Cosmetic. | Show "No cancelled registrations." in that case. |
| G4 | Event registrations | The heading reads "1 registrations" (`event-registrations-loaded.png`); Sprint 1 wording. | Cosmetic. | Singular when the count is 1. |
