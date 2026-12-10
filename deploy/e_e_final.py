"""Post-deployment E-E checks for the final release v1.0.0 (S3-09 #250). Writes only uniquely named synthetic data (D-20, D-28).

Usage:
  python3 deploy/e_e_final.py <service URL> run                E-E-0 to E-E-6; prints the event id to keep for `verify`
  python3 deploy/e_e_final.py <service URL> verify <event id>  E-E-7, read only: the check-in is still stored; run it after the
                                                              redeploy and again after the revision restart
  python3 deploy/e_e_final.py <service URL> cleanup <event id> cancels the synthetic event so the two participants hold no
                                                              ACTIVE row (BR-10); run it last, as it ends what verify reads
The demo password is read with getpass and never printed, logged or stored. Accounts: organizer1, organizer2,
participant2, participant3, participant4 (participant1 is left for the video and UAT, so BR-10 never blocks them).
Exit code 1 when any check fails.
"""
import getpass
import http.cookiejar
import json
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

BASE = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else ""
results = []


class Client:
    """One signed-in (or anonymous) user: its own cookie jar, JSON in and out."""

    def __init__(self, email=None, password=None):
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        if email:
            status, body = self.call("POST", "/api/auth/login", {"email": email, "password": password})
            if status != 200:
                sys.exit(f"sign-in failed for {email}: {status} {code(body)}")

    def call(self, method, path, body=None):
        data = None if body is None else json.dumps(body).encode()
        req = urllib.request.Request(BASE + path, data=data, method=method, headers={"Content-Type": "application/json"})
        try:
            with self.opener.open(req, timeout=30) as res:
                raw = res.read()
                return res.status, json.loads(raw) if raw else {}
        except urllib.error.HTTPError as err:
            raw = err.read()
            try:
                return err.code, json.loads(raw)
            except ValueError:
                return err.code, {}


def code(body):
    return (body.get("error") or {}).get("code") if isinstance(body, dict) else None


def check(name, ok, detail=""):
    results.append(ok)
    print(f"  {'PASS' if ok else 'FAIL'}: {name}{'' if ok else f'  ({detail})'}")


def section(title):
    print(f"== {title} ==")


def summary():
    passed = sum(results)
    print(f"\n== Summary: {passed} passed, {len(results) - passed} failed ==")
    return 0 if all(results) else 1


def run(password):
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    title = f"E-E final {stamp}"
    anon = Client()

    section("E-E-0 smoke")
    status, body = anon.call("GET", "/api/health")
    check("/api/health is 200 ok", status == 200 and body.get("status") == "ok", status)
    status, _ = anon.call("GET", "/api/me")
    check("/api/me without a session is 401", status == 401, status)

    org1 = Client("organizer1@example.com", password)
    p3 = Client("participant3@example.com", password)
    p4 = Client("participant4@example.com", password)

    section("E-E-1 critical journey: create, publish, register, My registrations, roster (F-02 to F-06)")
    starts = (datetime.now(timezone.utc) + timedelta(minutes=30)).replace(microsecond=0).isoformat()
    status, event = org1.call("POST", "/api/events", {"title": title, "description": "Synthetic E-E check for v1.0.0.",
                                                      "location": "Online", "startsAt": starts, "capacity": 2})
    check("organizer creates a DRAFT with 201", status == 201, f"{status} {code(event)}")
    eid = event.get("id", "")
    status, _ = org1.call("POST", f"/api/events/{eid}/publish", {})
    check("organizer publishes it with 200", status == 200, status)
    status, body = p3.call("GET", "/api/events")
    listed = [e for e in body.get("events", []) if e.get("id") == eid]
    check("participant sees it in Events with remainingPlaces 2", bool(listed) and listed[0].get("remainingPlaces") == 2, listed)
    status, body = p3.call("POST", f"/api/events/{eid}/registrations", {})
    check("participant3 registers with 201", status == 201, f"{status} {code(body)}")
    reg3 = body.get("registration", body).get("id", "")
    status, body = p3.call("GET", "/api/registrations/mine")
    check("the registration is in My registrations", any(r.get("id") == reg3 for r in body.get("registrations", [])), status)
    status, body = org1.call("GET", f"/api/events/{eid}/registrations")
    check("the owner's roster lists participant3", status == 200 and "participant3@example.com" in json.dumps(body), status)

    section("E-E-2 rule rejections: full event (BR-02), repeat check-in (BR-08)")
    status, body = p4.call("POST", f"/api/events/{eid}/registrations", {})
    check("participant4 takes the last place with 201", status == 201, f"{status} {code(body)}")
    status, body = Client("participant2@example.com", password).call("POST", f"/api/events/{eid}/registrations", {})
    check("participant2 gets 409 EVENT_FULL", status == 409 and code(body) == "EVENT_FULL", f"{status} {code(body)}")
    status, body = org1.call("POST", f"/api/registrations/{reg3}/check-in", {})
    check("owner checks participant3 in with 201 (window opens 60 min before the start, D-36)", status == 201, f"{status} {code(body)}")
    checked_at = body.get("registration", {}).get("checkedInAt")
    status, body = org1.call("POST", f"/api/registrations/{reg3}/check-in", {})
    check("a repeat check-in gets 409 ALREADY_CHECKED_IN", status == 409 and code(body) == "ALREADY_CHECKED_IN", f"{status} {code(body)}")

    section("E-E-3 attendance report and organizer summary agree (F-11, F-12, D-37)")
    want = {"registered": 2, "checkedIn": 1, "notYetCheckedIn": 1, "noShow": 0, "cancelled": 0}
    status, body = org1.call("GET", f"/api/events/{eid}/attendance")
    check(f"attendance counts are {want}", status == 200 and body.get("counts") == want, f"{status} {body.get('counts')}")
    status, body = org1.call("GET", "/api/organizer/summary")
    row = next((e for e in body.get("events", []) if e.get("id") == eid), {})
    check("the summary row has the same counts and remainingPlaces 0",
          status == 200 and all(row.get(k) == v for k, v in want.items()) and row.get("remainingPlaces") == 0, f"{status} {row}")

    section("E-E-4 backend protection from the session (NFR-01, NFR-03)")
    status, body = p3.call("GET", f"/api/events/{eid}/attendance")
    check("participant on the attendance report gets 403", status == 403 and code(body) == "FORBIDDEN", f"{status} {code(body)}")
    status, body = Client("organizer2@example.com", password).call("GET", f"/api/events/{eid}/attendance")
    check("another organizer on this attendance report gets 403", status == 403 and code(body) == "FORBIDDEN", f"{status} {code(body)}")
    status, body = p3.call("GET", "/api/organizer/summary")
    check("participant on the organizer summary gets 403", status == 403 and code(body) == "FORBIDDEN", f"{status} {code(body)}")
    status, body = anon.call("GET", "/api/organizer/summary")
    check("no session on the organizer summary gets 401", status == 401 and code(body) == "UNAUTHENTICATED", f"{status} {code(body)}")

    section("E-E-5 login limit on a synthetic address that has no account (F-13, D-38)")
    ghost = f"e-e-{stamp}@example.invalid"
    codes = [Client().call("POST", "/api/auth/login", {"email": ghost, "password": "wrong-password"})[0] for _ in range(10)]
    check("10 wrong attempts each get 401", codes == [401] * 10, codes)
    status, body = Client().call("POST", "/api/auth/login", {"email": ghost, "password": "wrong-password"})
    check("the 11th gets 429 TOO_MANY_ATTEMPTS", status == 429 and code(body) == "TOO_MANY_ATTEMPTS", f"{status} {code(body)}")

    section("E-E-6 no private fields in the responses checked")
    status, body = org1.call("GET", f"/api/events/{eid}/attendance")
    text = json.dumps(body)
    check("no passwordHash, checkedInById or tokenHash in the attendance body",
          not any(k in text for k in ("passwordHash", "checkedInById", "tokenHash")), "private field present")

    print(f"\nKeep for `verify` and `cleanup`: event \"{title}\" id {eid}, participant3 checkedInAt {checked_at}")
    return summary()


def verify(password, eid):
    org1 = Client("organizer1@example.com", password)
    section("E-E-7 persistence after the redeploy (NFR-06): the stored check-in is read back")
    status, body = org1.call("GET", f"/api/events/{eid}/attendance")
    row = next((a for a in body.get("attendees", []) if a.get("participant", {}).get("email") == "participant3@example.com"), {})
    check("participant3 is still CHECKED_IN with a checkedInAt", status == 200 and row.get("attendance") == "CHECKED_IN"
          and bool(row.get("checkedInAt")), f"{status} {row}")
    print(f"  checkedInAt read back: {row.get('checkedInAt')}  counts: {body.get('counts')}")
    return summary()


def cleanup(password, eid):
    org1 = Client("organizer1@example.com", password)
    section("cleanup: cancel the synthetic event so participant3 and participant4 hold no ACTIVE row (BR-10)")
    status, body = org1.call("POST", f"/api/events/{eid}/cancel", {})
    check("owner cancels the event with 200", status == 200, f"{status} {code(body)}")
    return summary()


if __name__ == "__main__":
    if len(sys.argv) < 3 or sys.argv[2] not in ("run", "verify", "cleanup") or (sys.argv[2] != "run" and len(sys.argv) < 4):
        sys.exit(__doc__)
    secret = getpass.getpass("Demo password (shared by the demo accounts; not shown): ")
    sys.exit(run(secret) if sys.argv[2] == "run" else {"verify": verify, "cleanup": cleanup}[sys.argv[2]](secret, sys.argv[3]))
