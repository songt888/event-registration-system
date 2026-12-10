# Final UAT cases on v1.0.1 (S3-10 #251)

Product: Event Registration and Attendance System (CPE 334 Theme 3), team EN-009_P3. Tester: team Est (EN-033), the Lab 6 partner. Author B, reviewer A.

Release under test: tag `v1.0.1`, Cloud Run revision [v1.0.1], URL https://s47a6b53b-4d7hbszvwq-as.a.run.app. Scope: the released product, F-01 to F-13. Accounts, password handover and the finding procedure are as in [`docs/labs/lab-06/handoff.md`](../../labs/lab-06/handoff.md): Organizer One, Organizer Two, Participant 3 and Participant 4; the password is sent privately and never written down here. Production is never reset (D-20, D-28); every case creates its own uniquely named events.

**How to run.** Manual tests in a desktop browser (Chrome or Edge), on the production URL, signed out at the start of each case. Replace `<XX>` with the tester's initials and `<HHMM>` with the current time. Record what you actually see, not what is written under "Expected", and the time of each case. Run the cases only after our own post-deployment checks are cleaned up (we will tell you).

**Start times (BR-10).** Since Lab 7 a participant cannot hold two ACTIVE registrations whose events start less than 2 hours apart (`You are already registered for another event that starts within 2 hours of this one.`). Participant 3 and Participant 4 register in several cases, so each case uses its own day:

| Case | Event start |
|---|---|
| UAT-01 (and UAT-03, UAT-04 reuse it) | tomorrow, 10:00 |
| UAT-02 | in 2 days, 10:00 |
| UAT-07 | in 3 days, 10:00 |
| UAT-08 | in 4 days, 10:00 |
| UAT-09 | in 5 days, 10:00 |
| UAT-10, UAT-11 | today, 55 minutes from now (check-in opens 60 minutes before the start) |

## Cases

| Case | Category | Refs | Source |
|---|---|---|---|
| UAT-01 | Normal domain journey | F-01 to F-04 | Lab 6, rerun as written with the start time above |
| UAT-02 | Business rule and boundary (capacity, duplicate) | F-02, F-04; BR-02, BR-03 | Lab 6, rerun with the start time above |
| UAT-03 | Forbidden role and ownership | F-02, F-04, F-06 | Lab 6, rerun as written |
| UAT-04 | State, history and persistence | F-01, F-05, F-06 | Lab 6, rerun as written |
| UAT-05 | Draft visibility | F-02, F-03 | Lab 6, rerun as written |
| UAT-06 | Sign-in errors and signed-out access | F-01 | Lab 6, rerun as written |
| UAT-07 | Cancel and re-register | F-07; BR-03, BR-05, BR-07 | new |
| UAT-08 | Manage event: edit rules, close, cancel | F-08; D-34 | new |
| UAT-09 | Registration deadline | F-09; BR-06, D-35 | new |
| UAT-10 | Check-in and attendance report | F-10, F-11; BR-08, D-36, D-37 | new |
| UAT-11 | Organizer summary | F-12 | new |
| UAT-12 | Access to the new organizer pages | F-10 to F-12; FR-15 | new |
| UAT-13 | Login attempt limit | F-13; D-38 | new |
| RT-1 to RT-3 | Re-test of the Lab 6 accepted defects | #142, #141, #153 | re-test |

UAT-01 to UAT-06 are in [`docs/labs/lab-06/uat-cases.md`](../../labs/lab-06/uat-cases.md). These expected results changed since Lab 6 and are not defects:

- On **Events** a CLOSED event is listed with `Closed` (F-08).
- On **Events** and the event page, an event that has already started shows `Expired` instead of `Full` or `N of C places left` (D-40, `v1.0.1`).
- An organizer's **Registrations** heading says `1 registration` for one row, not `1 registrations` (D-41, `v1.0.1`).

Not covered by manual UAT (automated tests in the repo): concurrent requests for the last place (TEST-37, TEST-92), the check-in window edges (TEST-112), the no-show state 6 hours after the start (TEST-121), the summary arithmetic with every state (TEST-131), the list response time (TEST-140, `npm run bench`) and requests the UI cannot send.

---

## UAT-07 Cancel a registration and register again

- **Purpose:** a participant cancels their own registration before the start, the place is freed, and they can register again under the same rules.
- **Roles and accounts:** Organizer One, Participant 3, Participant 4.
- **Synthetic inputs:** Title `UAT-<XX>-07-<HHMM>`; Location `UAT room 7`; Starts at: in 3 days, 10:00; Capacity `1`.

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as Organizer One. **My events** → **Create event**, fill in the inputs, **Save draft**, then **Publish**. Sign out. | The row shows `1 of 1` and `PUBLISHED`. |
| 2 | Sign in as Participant 3. Open the event, click **Register**. | `You are registered for this event.`; the places text becomes `Full`. |
| 3 | Click **My registrations**. Click **Cancel** on the event's row. | The row's Status becomes `CANCELLED` and its **Cancel** button disappears. |
| 4 | Open the event again from **Events**. | `1 of 1 places left`. Sign out. |
| 5 | Sign in as Participant 4. Open the event, **Register**. Sign out. | `You are registered for this event.`; `Full`. |
| 6 | Sign in as Participant 3. Open the event, **Register**. | `This event has no places left.` |
| 7 | **My registrations**. Sign out. | The event is listed once, Status `CANCELLED` (the old row is kept as history). |
| 8 | Sign in as Participant 4. **My registrations** → **Cancel** on the event's row. Sign out. | Status `CANCELLED`; the place is free again. |
| 9 | Sign in as Participant 3. Open the event, **Register**. | `You are registered for this event.`; the places text becomes `Full` (AC-77). |
| 10 | **My registrations**. | The event is listed twice: a new row with Status `ACTIVE` and a **Cancel** button, and the original row with Status `CANCELLED` (AC-77). |

---

## UAT-08 Manage an event: edit rules, close, cancel

- **Purpose:** the organizer can edit an upcoming event within the rules, close registration, and cancel the event, which cancels its registrations.
- **Roles and accounts:** Organizer One, Participant 3, Participant 4.
- **Synthetic inputs:** Title `UAT-<XX>-08-<HHMM>`; Location `UAT room 8`; Starts at: in 4 days, 10:00; Capacity `3`.

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as Organizer One. Create and publish the event. Sign out. | `3 of 3`, `PUBLISHED`. |
| 2 | Sign in as Participant 3, register. Sign out. Sign in as Participant 4, register. Sign out. | Both see `You are registered for this event.` |
| 3 | Sign in as Organizer One. **My events** → **Edit** on the event. Set Capacity `1`, click **Save**. | The form stays open with `Capacity cannot be lower than the number of registered participants.` |
| 4 | Set Capacity back to `3`. Change Starts at to in 4 days, 11:00. **Save**. | `The start time cannot change while people are registered.` |
| 5 | Put Starts at back to 10:00. Change Location to `UAT room 8b`. **Save**. | **My events** shows `Event "UAT-<XX>-08-<HHMM>" saved.` and Location `UAT room 8b`. |
| 6 | Click **Close** on the row. | Status `CLOSED`; the **Close** button disappears. |
| 7 | Sign out. Sign in as Participant 3. Open the event from **Events**. | The list shows `Closed` under the event; the event page shows `This event is closed.` and no **Register** button. |
| 8 | Sign out. Sign in as Organizer One. **My events** → **Cancel event** on the row, then **Confirm cancel**. | Status `CANCELLED`; no **Edit**, **Close** or **Cancel event** for this row. |
| 9 | Sign out. Sign in as Participant 4. Open **Events**, then **My registrations**. | The event is no longer listed on **Events**. In **My registrations** its Status is `CANCELLED`. |

---

## UAT-09 Registration deadline

- **Purpose:** an event can stop taking registrations before it starts, and a wrong deadline is refused.
- **Roles and accounts:** Organizer One, Participant 3.
- **Synthetic inputs:** Title `UAT-<XX>-09-<HHMM>`; Location `UAT room 9`; Starts at: in 5 days, 10:00; Capacity `5`.

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as Organizer One. **Create event** with the inputs and Registration deadline: in 6 days, 10:00 (after the start). **Save draft**. | The form stays open with `Registration deadline must be after now and no later than the event start time.` |
| 2 | Set Registration deadline to 5 minutes from now. **Save draft**, then **Publish**. | The row shows the deadline in the **Registration deadline** column and `PUBLISHED`. |
| 3 | Sign out. Sign in as Participant 3. Open the event. | The page shows `Registration deadline:` with the time you set, in your local time. |
| 4 | Wait until the deadline has passed (check the clock). Click **Register**. | `Registration for this event is closed.` |
| 5 | **My registrations**. | The event is not listed. |

---

## UAT-10 Check-in and attendance report

- **Purpose:** the organizer checks in a registered participant during the check-in window; the attendance report counts every state, and the rules on check-in and cancellation hold.
- **Roles and accounts:** Organizer One, Participant 3, Participant 4.
- **Synthetic inputs:** Title `UAT-<XX>-10-<HHMM>`; Location `UAT room 10`; Starts at: today, 55 minutes from now; Capacity `3`.
- **Timing:** finish steps 1 to 7 before the start time.

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as Organizer One. Create and publish the event. Sign out. | `3 of 3`, `PUBLISHED`. |
| 2 | Sign in as Participant 3, register. Sign out. Sign in as Participant 4, register. Sign out. | Both see `You are registered for this event.` |
| 3 | Sign in as Organizer One. **My events** → **Registrations** on the event. | Heading `UAT-<XX>-10-<HHMM>: 2 registrations`; both rows `ACTIVE` with a **Check in** button in the **Check-in** column. |
| 4 | Click **Check in** on Participant 3's row. | That cell shows `Checked in <date and time>`; the button is gone. Participant 4 keeps **Check in**. |
| 5 | Click the **Attendance** link. | Heading `UAT-<XX>-10-<HHMM>: <start time>`; `Registered 2`, `Checked in 1`, `Not yet checked in 1`, `No-show 0`, `Cancelled 0`. The **Attendees** table shows Participant 3 `Checked in <time>` and Participant 4 `Not yet checked in`. Below it: `No cancelled registrations.` (no empty table). |
| 6 | Sign out. Sign in as Participant 3. **My registrations** → **Cancel** on the event. | `A checked-in registration cannot be cancelled.`; the Status stays `ACTIVE`. |
| 7 | Sign out. Sign in as Participant 4. **My registrations** → **Cancel** on the event. | Status `CANCELLED`. |
| 8 | Sign out. Sign in as Organizer One. Open the event's **Attendance** page again. | `Registered 1`, `Checked in 1`, `Not yet checked in 0`, `No-show 0`, `Cancelled 1`. Participant 4 is in the **Cancelled registrations** table. |
| 9 | Sign out, close the browser, open it again, sign in as Organizer One and open the same **Attendance** page. | The same counts and the same check-in time as step 8 (saved data, NFR-06). |

Leave this event in place for UAT-11 and UAT-12.

---

## UAT-11 Organizer summary

- **Purpose:** the summary shows the organizer's own events with counts that agree with each event's attendance report.
- **Roles and accounts:** Organizer One, Organizer Two.
- **Preconditions:** UAT-10 done.

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as Organizer One. Click **Summary** in the taskbar. | Heading `Summary`, the totals line (`Registered`, `Checked in`, `Not yet checked in`, `No-show`, `Cancelled`) and a table of Organizer One's events only. |
| 2 | Find the `UAT-<XX>-10-<HHMM>` row. | Status `PUBLISHED`, Registered `1`, Checked in `1`, Not yet checked in `0`, No-show `0`, Cancelled `1`: the same as UAT-10 step 8. |
| 3 | Sign out. Sign in as Organizer Two. **Summary**. | Only Organizer Two's events (for example `Robotics club open day`); no `UAT-<XX>-…` event of Organizer One. |

---

## UAT-12 Access to the new organizer pages

- **Purpose:** the check-in, attendance and summary pages are protected by the server, not only hidden in the menu.
- **Roles and accounts:** Organizer One, Organizer Two, Participant 3.
- **Preconditions:** UAT-10 done. While signed in as Organizer One, note the addresses of the UAT-10 event's **Registrations** page (`…/organizer/events/<id>/registrations`) and **Attendance** page (`…/organizer/events/<id>/attendance`).

| Step | Action | Expected result |
|---|---|---|
| 1 | Sign in as Organizer Two. Paste the noted **Attendance** address. | `You do not have access to this`. No name, email or count is shown. |
| 2 | Paste the noted **Registrations** address. | `You do not have access to this`; no **Check in** button. |
| 3 | Sign out. Sign in as Participant 3. Paste the **Attendance** address, then go to `…/organizer/summary`. | `You do not have access to this` on both pages. The taskbar has no `Summary` link for a participant. |
| 4 | Sign out. Paste the **Attendance** address while signed out. | The **Sign in** page opens. |

---

## UAT-13 Login attempt limit

- **Purpose:** repeated wrong sign-ins for one email are slowed down after 10 failures (D-38).
- **Synthetic input:** Email `uat-<xx>-<hhmm>@example.com` (lower case, an address with no account), any password.

| Step | Action | Expected result |
|---|---|---|
| 1 | On **Sign in**, enter the email and a wrong password, click **Sign in**. Repeat 10 times in total. | Each time: `Email or password is incorrect.` |
| 2 | Try an 11th time. | `Too many attempts. Try again in 15 minutes.` |
| 3 | Sign in as Participant 3 with the correct password. | Sign-in works: the limit applies only to the email that failed. |

In step 2, if the 11th attempt is not refused, try up to 5 more times and write down how many attempts it took.

---

## Re-test of the Lab 6 accepted defects

Each was fixed in `v0.1.3-lab6` and retested PASS by Est on 2026-11-27. This re-test checks they are still fixed in `v1.0.1`.

| ID | Defect | Steps | Expected |
|---|---|---|---|
| RT-1 | #142 (major): after logout in another tab, the first tab kept showing the account | Sign in as Participant 3 in tab A. Open the same URL in tab B and click **Logout** there. Back in tab A, click **My registrations**. | Tab A goes to **Sign in**; no account name or data is shown. |
| RT-2 | #141 (minor): very long title, location or description broke the layout | At 1280 px, as Organizer One, **Create event** with a 120-character title without spaces (start it with `UAT-<XX>-RT2-`), a 120-character location without spaces, a 2,000-character description without spaces, Capacity `5`, Starts at in 6 days, 10:00; **Save draft**. Look at **My events**, then open the event page and reload it. | At a desktop width (1280 px or wider), the draft's row shows its **Publish** button inside the row without any scrolling, and the page itself never scrolls sideways (G2 fixed in `v1.0.1`). The event page shows the whole title and description without sideways scrolling, also after the reload. |
| RT-3 | #153 (minor): 403 or "Not found" depending on timing | Sign in as Participant 3. Open `…/organizer/events/00000000-0000-0000-0000-000000000000/registrations` and reload it 5 times. Then do the same with the RT-2 draft's ID in place of the zeros (run RT-2 first; as Organizer One, note the ID from the draft's address `…/events/<id>`). | Every time: `You do not have access to this`, never `Not found`, for both IDs. |

## Record

| Case | Tester | Time (UTC+7) | Revision | Actual result | Evidence link | Result (PASS/FAIL) | Finding Issue |
|---|---|---|---|---|---|---|---|
| UAT-01 | | | [v1.0.1] | | | | |
| UAT-02 | | | [v1.0.1] | | | | |
| UAT-03 | | | [v1.0.1] | | | | |
| UAT-04 | | | [v1.0.1] | | | | |
| UAT-05 | | | [v1.0.1] | | | | |
| UAT-06 | | | [v1.0.1] | | | | |
| UAT-07 | | | [v1.0.1] | | | | |
| UAT-08 | | | [v1.0.1] | | | | |
| UAT-09 | | | [v1.0.1] | | | | |
| UAT-10 | | | [v1.0.1] | | | | |
| UAT-11 | | | [v1.0.1] | | | | |
| UAT-12 | | | [v1.0.1] | | | | |
| UAT-13 | | | [v1.0.1] | | | | |
| RT-1 | | | [v1.0.1] | | | | |
| RT-2 | | | [v1.0.1] | | | | |
| RT-3 | | | [v1.0.1] | | | | |
