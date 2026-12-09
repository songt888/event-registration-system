import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app';
import { prisma } from '../../test/setup-db';
import { PASSWORD, createUser, errorBody, sidFrom } from '../../test/fixtures';

// F-13 login rate limit (D-38, contract docs/sprints/sprint-3/f-13-hardening.md, #247).
// The counter lives in the process and is keyed by email, so every test uses its own emails.
// Time is faked through Date only (D-12 style, as in registration-deadline.int.test.ts).
const SEC = 1000;
const MIN = 60 * SEC;
const T0 = new Date('2026-12-20T03:00:00.000Z');
const WRONG = 'not-the-password';

const app = createApp();

async function login(at: number, body: object) {
  vi.useFakeTimers({ toFake: ['Date'] });
  try {
    vi.setSystemTime(new Date(T0.getTime() + at));
    return await request(app).post('/api/auth/login').send(body);
  } finally {
    vi.useRealTimers();
  }
}

function expectInvalid(res: Awaited<ReturnType<typeof login>>) {
  expect(res.status).toBe(401);
  expect(errorBody(res).code).toBe('INVALID_CREDENTIALS');
  expect(sidFrom(res)).toBeUndefined();
}

function expectLocked(res: Awaited<ReturnType<typeof login>>) {
  expect(res.status).toBe(429);
  expect(errorBody(res)).toEqual({ code: 'TOO_MANY_ATTEMPTS', message: 'Too many attempts. Try again in 15 minutes.' });
  expect(sidFrom(res)).toBeUndefined();
}

const sessions = (userId: string) => prisma.session.count({ where: { userId } });

afterEach(() => {
  vi.useRealTimers();
});

describe('F-13 login rate limit', () => {
  it('TEST-137 AC-137 ten failed logins return 401 and the 11th attempt returns 429 with no session', async () => {
    const u = await createUser('PARTICIPANT', 'rl137@example.com');

    for (let i = 0; i < 10; i++) expectInvalid(await login(i * SEC, { email: u.email, password: WRONG }));
    expectLocked(await login(10 * SEC, { email: u.email, password: WRONG }));
    expect(await sessions(u.id)).toBe(0);
  });

  it('TEST-138 AC-138 the lock holds for the correct password and a malformed body, spares other emails, and ends at anchor + 15 min', async () => {
    const u = await createUser('PARTICIPANT', 'rl138@example.com');
    const other = await createUser('ORGANIZER', 'rl138-other@example.com');

    for (let i = 0; i < 10; i++) expectInvalid(await login(i * SEC, { email: u.email, password: WRONG }));

    // During the lock: correct password, malformed body (usable email string), upper-case email.
    expectLocked(await login(1 * MIN, { email: u.email, password: PASSWORD }));
    expectLocked(await login(2 * MIN, { email: u.email, password: '', extra: 1 }));
    expectLocked(await login(3 * MIN, { email: u.email.toUpperCase(), password: PASSWORD }));
    expectLocked(await login(15 * MIN - 1, { email: u.email, password: PASSWORD }));
    expect(await sessions(u.id)).toBe(0);

    // Another email is evaluated normally during the lock.
    expectInvalid(await login(4 * MIN, { email: other.email, password: WRONG }));
    const ok = await login(5 * MIN, { email: other.email, password: PASSWORD });
    expect(ok.status).toBe(200);
    expect(await sessions(other.id)).toBe(1);

    // At anchor + 15 min + 1 ms the record no longer applies: a failure is a plain 401 again...
    expectInvalid(await login(15 * MIN + 1, { email: u.email, password: WRONG }));
    // ...and that failure anchored a fresh window: 9 more failures stay 401, the next attempt is 429.
    for (let i = 1; i < 10; i++) expectInvalid(await login(15 * MIN + 1 + i * SEC, { email: u.email, password: WRONG }));
    expectLocked(await login(15 * MIN + 1 + 10 * SEC, { email: u.email, password: PASSWORD }));
    expect(await sessions(u.id)).toBe(0);
  });

  it('TEST-138 AC-138 after the window the correct password logs in normally', async () => {
    const u = await createUser('PARTICIPANT', 'rl138b@example.com');

    for (let i = 0; i < 10; i++) expectInvalid(await login(i * SEC, { email: u.email, password: WRONG }));
    expectLocked(await login(14 * MIN, { email: u.email, password: PASSWORD }));

    const res = await login(15 * MIN + 1, { email: u.email, password: PASSWORD });
    expect(res.status).toBe(200);
    expect(sidFrom(res)).toBeDefined();
    expect(await sessions(u.id)).toBe(1);
  });

  it('TEST-139 AC-139 a successful login before the lock resets the count; another email keeps its own count', async () => {
    const u = await createUser('PARTICIPANT', 'rl139@example.com');
    const other = await createUser('PARTICIPANT', 'rl139-other@example.com');

    for (let i = 0; i < 9; i++) expectInvalid(await login(i * SEC, { email: u.email, password: WRONG }));
    expect((await login(10 * SEC, { email: u.email, password: PASSWORD })).status).toBe(200);

    // After the reset: 10 new failures each 401; the other email's failures run alongside, all 401.
    for (let i = 0; i < 10; i++) {
      expectInvalid(await login(20 * SEC + i * SEC, { email: u.email, password: WRONG }));
      expectInvalid(await login(20 * SEC + i * SEC, { email: other.email, password: WRONG }));
    }
    expectLocked(await login(40 * SEC, { email: u.email, password: PASSWORD }));
    expect(await sessions(u.id)).toBe(1);

    // The other email reached 10 failures on its own count, so its 11th attempt is locked independently.
    expectLocked(await login(41 * SEC, { email: other.email, password: PASSWORD }));
    expect(await sessions(other.id)).toBe(0);
  });
});
