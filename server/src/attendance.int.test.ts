import request, { type Test } from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import { getAttendanceReport } from './registrations.service';
import { prisma } from '../test/setup-db';
import { PASSWORD, createUser, errorBody, insertSession, sidFrom } from '../test/fixtures';

// F-11 (S3-05, #246): TEST-120 to TEST-125 (API part) and TEST-127 (API part) from
// docs/sprints/sprint-3/f-11-attendance.md section 11. TEST-121 calls the report service with a fixed `now`
// (D-12) and was added in the green commit (contract section 11); TEST-126 and TEST-127's page are in e2e/attendance.spec.ts.
// Check-ins go through the F-10 route, cancels through F-07 and F-08 (contract section 11 fixtures).
const app = createApp();
const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
const MISSING = '00000000-0000-4000-8000-000000000000';

// System SDS 4.2 and the F-06 roster messages.
const MESSAGES: Record<string, string> = {
  FORBIDDEN: 'You do not have access to this.',
  EVENT_NOT_FOUND: 'Event not found.',
};

type Status = 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'CANCELLED';

async function signIn(role: 'PARTICIPANT' | 'ORGANIZER', email: string) {
  const user = await createUser(role, email);
  return { user, cookie: `sid=${await insertSession(user.id, new Date(Date.now() + 60 * MIN))}` };
}

// Events are inserted directly so a start 30 minutes ahead is inside the F-10 check-in window.
function seedEvent(ownerId: string, status: Status = 'PUBLISHED', startsAt = new Date(Date.now() + 30 * MIN)) {
  return prisma.event.create({
    data: {
      ownerId, title: `Attendance ${status}`, description: '', location: 'Hall A', startsAt, capacity: 10, status,
      publishedAt: status === 'DRAFT' ? null : new Date(Date.now() - DAY),
    },
  });
}

const withCookie = (req: Test, cookie?: string) => (cookie ? req.set('Cookie', cookie) : req);
const report = (eventId: string, cookie?: string, on = app) => withCookie(request(on).get(`/api/events/${eventId}/attendance`), cookie);

async function registered(eventId: string, cookie: string) {
  const res = await request(app).post(`/api/events/${eventId}/registrations`).set('Cookie', cookie).send({});
  expect(res.status).toBe(201);
  return res.body.registration.id as string;
}

async function checkedIn(registrationId: string, cookie: string) {
  const res = await request(app).post(`/api/registrations/${registrationId}/check-in`).set('Cookie', cookie).send({});
  expect(res.status).toBe(201);
  return res.body.registration.checkedInAt as string;
}

async function cancelled(path: string, cookie: string) {
  expect((await request(app).post(path).set('Cookie', cookie).send({})).status).toBe(200);
}

function expectError(res: request.Response, status: number, code: string) {
  expect(res.status).toBe(status);
  expect(Object.keys(res.body)).toEqual(['error']);
  const error = errorBody(res);
  expect(error.code).toBe(code);
  expect(Object.keys(error).sort()).toEqual(['code', 'message']);
  if (MESSAGES[code]) expect(error.message).toBe(MESSAGES[code]);
}

const person = (u: { name: string; email: string }) => ({ name: u.name, email: u.email });

describe('F-11 attendance report API', () => {
  it('TEST-120 AC-120 reports counts and lists before the window ends, with the cancelled row listed separately', async () => {
    const o = await signIn('ORGANIZER', 'o@example.com');
    const [p1, p2, p3, p4] = await Promise.all([1, 2, 3, 4].map((n) => signIn('PARTICIPANT', `p${n}@example.com`)));
    const e = await seedEvent(o.user.id);
    const r1 = await registered(e.id, p1.cookie);
    const r2 = await registered(e.id, p2.cookie);
    const r3 = await registered(e.id, p3.cookie);
    const r4 = await registered(e.id, p4.cookie);
    await cancelled(`/api/registrations/${r4}/cancel`, p4.cookie);
    const at1 = await checkedIn(r1, o.cookie);

    const res = await report(e.id, o.cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      event: { id: e.id, title: e.title, startsAt: e.startsAt.toISOString(), status: 'PUBLISHED' },
      windowEnded: false,
      counts: { registered: 3, checkedIn: 1, notYetCheckedIn: 2, noShow: 0, cancelled: 1 },
      attendees: [
        { registrationId: r1, participant: person(p1.user), attendance: 'CHECKED_IN', checkedInAt: at1 },
        { registrationId: r2, participant: person(p2.user), attendance: 'NOT_YET_CHECKED_IN', checkedInAt: null },
        { registrationId: r3, participant: person(p3.user), attendance: 'NOT_YET_CHECKED_IN', checkedInAt: null },
      ],
      cancelled: [{ registrationId: r4, participant: person(p4.user), cancelledAt: expect.any(String), checkedInAt: null }],
    });
  });

  it('TEST-121 AC-121 marks unchecked attendees as no-show exactly when the window ends at startsAt + 6 h', async () => {
    const o = await signIn('ORGANIZER', 'o@example.com');
    const [p1, p2, p3, p4] = await Promise.all([1, 2, 3, 4].map((n) => signIn('PARTICIPANT', `p${n}@example.com`)));
    const e = await seedEvent(o.user.id);
    const r1 = await registered(e.id, p1.cookie);
    const r2 = await registered(e.id, p2.cookie);
    const r3 = await registered(e.id, p3.cookie);
    const r4 = await registered(e.id, p4.cookie);
    await cancelled(`/api/registrations/${r4}/cancel`, p4.cookie);
    await checkedIn(r1, o.cookie);
    const windowEnd = e.startsAt.getTime() + 6 * 60 * MIN;

    const before = await getAttendanceReport(o.user.id, e.id, new Date(windowEnd - 1));
    expect(before.windowEnded).toBe(false);
    expect(before.counts).toEqual({ registered: 3, checkedIn: 1, notYetCheckedIn: 2, noShow: 0, cancelled: 1 });
    expect(before.attendees.map((a) => [a.registrationId, a.attendance])).toEqual([[r1, 'CHECKED_IN'], [r2, 'NOT_YET_CHECKED_IN'], [r3, 'NOT_YET_CHECKED_IN']]);

    const at = await getAttendanceReport(o.user.id, e.id, new Date(windowEnd));
    expect(at.windowEnded).toBe(true);
    expect(at.counts).toEqual({ registered: 3, checkedIn: 1, notYetCheckedIn: 0, noShow: 2, cancelled: 1 });
    expect(at.attendees.map((a) => [a.registrationId, a.attendance])).toEqual([[r1, 'CHECKED_IN'], [r2, 'NO_SHOW'], [r3, 'NO_SHOW']]);
  });

  it('TEST-122 AC-122 reports a cancelled event with every registration cancelled and the check-in time kept', async () => {
    const o = await signIn('ORGANIZER', 'o@example.com');
    const p1 = await signIn('PARTICIPANT', 'p1@example.com');
    const p2 = await signIn('PARTICIPANT', 'p2@example.com');
    const e = await seedEvent(o.user.id);
    const r1 = await registered(e.id, p1.cookie);
    const r2 = await registered(e.id, p2.cookie);
    const at1 = await checkedIn(r1, o.cookie);
    await cancelled(`/api/events/${e.id}/cancel`, o.cookie);

    const res = await report(e.id, o.cookie);
    expect(res.status).toBe(200);
    expect(res.body.event.status).toBe('CANCELLED');
    expect(res.body.counts).toEqual({ registered: 0, checkedIn: 0, notYetCheckedIn: 0, noShow: 0, cancelled: 2 });
    expect(res.body.attendees).toEqual([]);
    expect(res.body.cancelled).toEqual([
      { registrationId: r1, participant: person(p1.user), cancelledAt: expect.any(String), checkedInAt: at1 },
      { registrationId: r2, participant: person(p2.user), cancelledAt: expect.any(String), checkedInAt: null },
    ]);
  });

  it('TEST-123 AC-123 refuses participants, another organizer and a malformed id without attendance data', async () => {
    const o = await signIn('ORGANIZER', 'o@example.com');
    const o2 = await signIn('ORGANIZER', 'o2@example.com');
    const p1 = await signIn('PARTICIPANT', 'p1@example.com');
    const published = await seedEvent(o.user.id, 'PUBLISHED');
    const closed = await seedEvent(o.user.id, 'CLOSED');
    const draft = await seedEvent(o.user.id, 'DRAFT');
    const cancelledEvent = await seedEvent(o.user.id, 'CANCELLED');

    for (const id of [published.id, draft.id, MISSING]) expectError(await report(id, p1.cookie), 403, 'FORBIDDEN');
    for (const id of [published.id, closed.id]) expectError(await report(id, o2.cookie), 403, 'FORBIDDEN');
    for (const id of [draft.id, cancelledEvent.id, MISSING]) expectError(await report(id, o2.cookie), 404, 'EVENT_NOT_FOUND');

    const bad = await report('not-a-uuid', o.cookie);
    expect(bad.status).toBe(400);
    expect(Object.keys(bad.body)).toEqual(['error']);
    expect(errorBody(bad).code).toBe('VALIDATION_ERROR'); // 400 may add `details` (system SDS 4.2, contract section 11)
    expect(errorBody(bad).details!.some((d) => d.field === 'id')).toBe(true);
  });

  it('TEST-124 AC-124 returns 401 without a valid session', async () => {
    const o = await signIn('ORGANIZER', 'o@example.com');
    const e = await seedEvent(o.user.id);
    const expired = await insertSession(o.user.id, new Date(Date.now() - 1000));
    await createUser('ORGANIZER', 'o-old@example.com');
    const login = await request(app).post('/api/auth/login').send({ email: 'o-old@example.com', password: PASSWORD });
    const oldCookie = `sid=${sidFrom(login)}`;
    expect((await request(app).post('/api/auth/logout').set('Cookie', oldCookie).send({})).status).toBe(204);

    for (const cookie of [undefined, 'sid=unknown-token', `sid=${expired}`, oldCookie]) {
      expectError(await report(e.id, cookie), 401, 'UNAUTHENTICATED');
    }
  });

  it('TEST-125 AC-125 returns the same check-ins from a second app instance on the same database', async () => {
    const o = await signIn('ORGANIZER', 'o@example.com');
    const p1 = await signIn('PARTICIPANT', 'p1@example.com');
    const e = await seedEvent(o.user.id);
    const r1 = await registered(e.id, p1.cookie);
    const at1 = await checkedIn(r1, o.cookie);

    const first = await report(e.id, o.cookie);
    const second = await report(e.id, o.cookie, createApp());
    for (const res of [first, second]) {
      expect(res.status).toBe(200);
      expect(res.body.counts).toEqual({ registered: 1, checkedIn: 1, notYetCheckedIn: 0, noShow: 0, cancelled: 0 });
      expect(res.body.attendees[0].checkedInAt).toBe(at1);
    }
    expect(second.body).toEqual(first.body);
  });

  it('TEST-127 AC-127 reports an event with no registrations as all zero with empty lists', async () => {
    const o = await signIn('ORGANIZER', 'o@example.com');
    const draft = await seedEvent(o.user.id, 'DRAFT', new Date(Date.now() + 7 * DAY));

    const res = await report(draft.id, o.cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      event: { id: draft.id, title: draft.title, startsAt: draft.startsAt.toISOString(), status: 'DRAFT' },
      windowEnded: false,
      counts: { registered: 0, checkedIn: 0, notYetCheckedIn: 0, noShow: 0, cancelled: 0 },
      attendees: [],
      cancelled: [],
    });
  });
});
