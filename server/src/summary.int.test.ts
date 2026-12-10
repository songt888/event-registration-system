import request, { type Test } from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';
import { organizerSummary } from './events.service';
import { getAttendanceReport } from './registrations.service';
import { prisma } from '../test/setup-db';
import { PASSWORD, createUser, errorBody, insertSession, sidFrom } from '../test/fixtures';

// F-12 (S3-07, #248): TEST-130 to TEST-133 and TEST-135 from docs/sprints/sprint-3/f-12-dashboard.md section 11.
// TEST-134 compares with the F-11 attendance route and is added in the green commit, after F-11 is merged (contract 1.2).
// Events whose window has ended are inserted directly with their registrations and check-ins (F-02 and F-04 refuse a
// past start); live events go through F-04, F-10 and F-08 (contract section 11 fixtures). No mocked clock.
const app = createApp();
const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

type Status = 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'CANCELLED';
type Counts = { registered: number; checkedIn: number; notYetCheckedIn: number; noShow: number; cancelled: number };
const ZERO: Counts = { registered: 0, checkedIn: 0, notYetCheckedIn: 0, noShow: 0, cancelled: 0 };

async function signIn(role: 'PARTICIPANT' | 'ORGANIZER', email: string) {
  const user = await createUser(role, email);
  return { user, cookie: `sid=${await insertSession(user.id, new Date(Date.now() + 60 * MIN))}` };
}

function seedEvent(ownerId: string, startsAt: Date, status: Status = 'PUBLISHED', capacity = 5, title = `Summary ${status}`) {
  return prisma.event.create({
    data: {
      ownerId, title, description: '', location: 'Hall A', startsAt, capacity, status,
      publishedAt: status === 'DRAFT' ? null : new Date(Date.now() - 2 * DAY),
    },
  });
}

// A registration inserted directly, with an optional CheckIn row (for events whose start is already past).
async function insertRegistration(eventId: string, participantId: string, opts: { cancelled?: boolean; checkedInBy?: string } = {}) {
  const r = await prisma.registration.create({
    data: { eventId, participantId, status: opts.cancelled ? 'CANCELLED' : 'ACTIVE', cancelledAt: opts.cancelled ? new Date() : null },
  });
  if (opts.checkedInBy) {
    await prisma.checkIn.create({ data: { registrationId: r.id, checkedInById: opts.checkedInBy, checkedInAt: new Date(Date.now() - 7 * HOUR) } });
  }
  return r;
}

async function register(eventId: string, cookie: string) {
  const res = await request(app).post(`/api/events/${eventId}/registrations`).set('Cookie', cookie).send({});
  expect(res.status).toBe(201);
  return res.body.registration.id as string;
}

const withCookie = (req: Test, cookie?: string) => (cookie ? req.set('Cookie', cookie) : req);
const summary = (cookie?: string, path = '/api/organizer/summary') => withCookie(request(app).get(path), cookie);

const row = (e: { id: string; title: string; status: string; startsAt: Date; capacity: number }, remainingPlaces: number, counts: Counts) => ({
  id: e.id, title: e.title, status: e.status, startsAt: e.startsAt.toISOString(), capacity: e.capacity, remainingPlaces, ...counts,
});

function expectError(res: request.Response, status: number, code: string) {
  expect(res.status).toBe(status);
  expect(Object.keys(res.body)).toEqual(['error']);
  expect(errorBody(res).code).toBe(code);
}

describe('F-12 organizer summary API', () => {
  it('TEST-130 AC-130 sums the owner events in startsAt order with per-event counts and remaining places', async () => {
    const o = await signIn('ORGANIZER', 'o@example.com');
    const ps = await Promise.all([1, 2, 3].map((n) => signIn('PARTICIPANT', `p${n}@example.com`)));
    const published = await seedEvent(o.user.id, new Date(Date.now() + 1 * DAY), 'PUBLISHED', 5);
    const draft = await seedEvent(o.user.id, new Date(Date.now() + 2 * DAY), 'DRAFT', 5);
    for (const p of ps) await register(published.id, p.cookie);

    const res = await summary(o.cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      totals: { registered: 3, checkedIn: 0, notYetCheckedIn: 3, noShow: 0, cancelled: 0 },
      events: [
        row(published, 2, { registered: 3, checkedIn: 0, notYetCheckedIn: 3, noShow: 0, cancelled: 0 }),
        row(draft, 5, ZERO),
      ],
    });
  });

  it('TEST-131 AC-131 counts no-shows only for an event whose window has ended and cancelled rows only as cancelled', async () => {
    const o = await signIn('ORGANIZER', 'o@example.com');
    const ps = await Promise.all([1, 2, 3, 4, 5].map((n) => signIn('PARTICIPANT', `p${n}@example.com`)));

    // Past event: window ended (startsAt + 6 h < now). 2 ACTIVE unchecked, 1 checked in, 1 CANCELLED.
    const past = await seedEvent(o.user.id, new Date(Date.now() - 7 * HOUR), 'PUBLISHED', 5, 'Summary past');
    await insertRegistration(past.id, ps[0].user.id);
    await insertRegistration(past.id, ps[1].user.id);
    await insertRegistration(past.id, ps[2].user.id, { checkedInBy: o.user.id });
    await insertRegistration(past.id, ps[3].user.id, { cancelled: true });

    // Future event: window not ended. 1 ACTIVE unchecked.
    const future = await seedEvent(o.user.id, new Date(Date.now() + 1 * DAY), 'PUBLISHED', 5, 'Summary future');
    await register(future.id, ps[4].cookie);

    const res = await summary(o.cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      totals: { registered: 4, checkedIn: 1, notYetCheckedIn: 1, noShow: 2, cancelled: 1 },
      events: [
        row(past, 2, { registered: 3, checkedIn: 1, notYetCheckedIn: 0, noShow: 2, cancelled: 1 }),
        row(future, 4, { registered: 1, checkedIn: 0, notYetCheckedIn: 1, noShow: 0, cancelled: 0 }),
      ],
    });
  });

  it('TEST-131 AC-131 a registration checked in before an event cancel counts only as cancelled', async () => {
    const o = await signIn('ORGANIZER', 'o@example.com');
    const p1 = await signIn('PARTICIPANT', 'p1@example.com');
    const p2 = await signIn('PARTICIPANT', 'p2@example.com');
    // 30 minutes ahead, so the F-10 check-in window is open; then F-08 cancels the event.
    const e = await seedEvent(o.user.id, new Date(Date.now() + 30 * MIN), 'PUBLISHED', 5, 'Summary cancelled');
    const r1 = await register(e.id, p1.cookie);
    await register(e.id, p2.cookie);
    expect((await request(app).post(`/api/registrations/${r1}/check-in`).set('Cookie', o.cookie).send({})).status).toBe(201);
    expect((await request(app).post(`/api/events/${e.id}/cancel`).set('Cookie', o.cookie).send({})).status).toBe(200);
    expect(await prisma.checkIn.count({ where: { registrationId: r1 } })).toBe(1);

    const res = await summary(o.cookie);
    expect(res.status).toBe(200);
    const cancelled = { ...e, status: 'CANCELLED' };
    expect(res.body).toEqual({
      totals: { ...ZERO, cancelled: 2 },
      events: [row(cancelled, 5, { ...ZERO, cancelled: 2 })],
    });
  });

  it('TEST-134 AC-134 every summary row and the totals equal the F-11 attendance reports at the same service time', async () => {
    const o = await signIn('ORGANIZER', 'o@example.com');
    const ps = await Promise.all([1, 2, 3, 4, 5].map((n) => signIn('PARTICIPANT', `p${n}@example.com`)));
    // The TEST-131 fixtures: a past event (window ended), a future event and a cancelled event with a check-in.
    const past = await seedEvent(o.user.id, new Date(Date.now() - 7 * HOUR), 'PUBLISHED', 5, 'Summary past');
    await insertRegistration(past.id, ps[0].user.id);
    await insertRegistration(past.id, ps[1].user.id);
    await insertRegistration(past.id, ps[2].user.id, { checkedInBy: o.user.id });
    await insertRegistration(past.id, ps[3].user.id, { cancelled: true });
    const future = await seedEvent(o.user.id, new Date(Date.now() + 1 * DAY), 'PUBLISHED', 5, 'Summary future');
    await register(future.id, ps[4].cookie);
    const soon = await seedEvent(o.user.id, new Date(Date.now() + 30 * MIN), 'PUBLISHED', 5, 'Summary cancelled');
    const r1 = await register(soon.id, ps[0].cookie);
    await register(soon.id, ps[1].cookie);
    expect((await request(app).post(`/api/registrations/${r1}/check-in`).set('Cookie', o.cookie).send({})).status).toBe(201);
    expect((await request(app).post(`/api/events/${soon.id}/cancel`).set('Cookie', o.cookie).send({})).status).toBe(200);

    const now = new Date(); // one service time for both reports (D-12)
    const result = await organizerSummary(prisma, o.user.id, now);
    expect(result.events.map((e) => e.id).sort()).toEqual([past.id, future.id, soon.id].sort());
    const sum = { ...ZERO };
    for (const e of result.events) {
      const { counts } = await getAttendanceReport(o.user.id, e.id, now);
      const { registered, checkedIn, notYetCheckedIn, noShow, cancelled } = e;
      expect({ registered, checkedIn, notYetCheckedIn, noShow, cancelled }).toEqual(counts);
      for (const k of Object.keys(sum) as (keyof Counts)[]) sum[k] += counts[k];
    }
    expect(result.totals).toEqual(sum);
    // The fixtures reach every D-37 bucket, so the comparison is not between zeros.
    expect(sum).toEqual({ registered: 4, checkedIn: 1, notYetCheckedIn: 1, noShow: 2, cancelled: 3 });
  });

  it('TEST-132 AC-132 refuses a participant and never shows another organizer events or counts', async () => {
    const o = await signIn('ORGANIZER', 'o@example.com');
    const o2 = await signIn('ORGANIZER', 'o2@example.com');
    const p1 = await signIn('PARTICIPANT', 'p1@example.com');
    const p2 = await signIn('PARTICIPANT', 'p2@example.com');
    const mine = await seedEvent(o.user.id, new Date(Date.now() + 1 * DAY), 'PUBLISHED', 5, 'Summary mine');
    const theirs = await seedEvent(o2.user.id, new Date(Date.now() + 1 * DAY), 'PUBLISHED', 5, 'Summary theirs');
    await register(theirs.id, p1.cookie);
    await register(theirs.id, p2.cookie);

    expectError(await summary(p1.cookie), 403, 'FORBIDDEN');

    const res = await summary(o.cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ totals: ZERO, events: [row(mine, 5, ZERO)] });
    expect(res.text).not.toContain(theirs.id);
    expect(res.text).not.toMatch(/passwordHash|email|o2@example/);
  });

  it('TEST-133 AC-133 an organizer with no events gets zero totals and an empty list; a query string or body is refused', async () => {
    const o = await signIn('ORGANIZER', 'fresh@example.com');

    const res = await summary(o.cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ totals: ZERO, events: [] });

    // Contract section 3: an unexpected query string or body gets 400 after the guards.
    expectError(await summary(o.cookie, `/api/organizer/summary?ownerId=${o.user.id}`), 400, 'VALIDATION_ERROR');
    expectError(await summary(o.cookie).send({ ownerId: o.user.id }), 400, 'VALIDATION_ERROR');
  });

  it('TEST-135 AC-135 returns 401 without a valid session', async () => {
    const o = await signIn('ORGANIZER', 'o@example.com');
    const expired = await insertSession(o.user.id, new Date(Date.now() - 1000));
    await createUser('ORGANIZER', 'o-old@example.com');
    const login = await request(app).post('/api/auth/login').send({ email: 'o-old@example.com', password: PASSWORD });
    const oldCookie = `sid=${sidFrom(login)}`;
    expect((await request(app).post('/api/auth/logout').set('Cookie', oldCookie).send({})).status).toBe(204);

    for (const cookie of [undefined, 'sid=unknown-token', `sid=${expired}`, oldCookie]) {
      expectError(await summary(cookie), 401, 'UNAUTHENTICATED');
    }
  });
});
