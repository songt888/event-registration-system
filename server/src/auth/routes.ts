import bcrypt from 'bcryptjs';
import { Router, type CookieOptions } from 'express';
import { z } from 'zod';
import { jsonBody } from '../lib/body.js';
import { AppError, asyncHandler, validationError, zodDetails } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { SESSION_COOKIE, requireSession } from './middleware.js';
import { createSession, deleteSession } from './session.js';

const loginSchema = z.object({ email: z.string().min(1).email(), password: z.string().min(1) }).strict();
const logoutSchema = z.object({}).strict();

// Unknown emails still run one bcrypt comparison, so both failure paths do the same work (F-01 section 2).
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-unknown-email', 12);
const invalidCredentials = () => new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');

// D-38 login limit (F-13): 10 failed attempts for one email within 15 minutes of the first counted failure lock it.
// shortcut: the counter lives in this process, so a restart clears every lock and each instance counts alone
// (recorded limitation, F-13 section 2.2); move it to the database if the app runs on several instances.
const MAX_FAILURES = 10;
const LOCK_WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, { anchor: number; count: number }>();

function liveFailures(email: string, now: number) {
  const record = failures.get(email);
  if (record && now >= record.anchor + LOCK_WINDOW_MS) failures.delete(email);
  return failures.get(email);
}

const tooManyAttempts = () => new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many attempts. Try again in 15 minutes.');

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) throw validationError(zodDetails(result.error));
  return result.data;
}

const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  path: '/',
  secure: process.env.COOKIE_SECURE === 'true',
});

export const authRouter = Router();

authRouter.post(
  '/auth/login',
  jsonBody,
  asyncHandler(async (req, res) => {
    // The lock is checked first, keyed by the submitted email when it is a string, so a locked email gets 429 even
    // for a malformed body; a body without a usable email keeps its 400 (F-13 section 3).
    const now = Date.now();
    const submitted = (req.body as { email?: unknown } | null)?.email;
    if (typeof submitted === 'string' && (liveFailures(submitted.toLowerCase(), now)?.count ?? 0) >= MAX_FAILURES) {
      throw tooManyAttempts();
    }

    const { email, password } = parse(loginSchema, req.body);
    const key = email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: key } });
    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) {
      const record = liveFailures(key, now);
      if (record) record.count += 1;
      else failures.set(key, { anchor: now, count: 1 });
      throw invalidCredentials();
    }
    failures.delete(key);

    const { token, maxAgeMs } = await createSession(user.id);
    res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: maxAgeMs });
    res.json({ user: { id: user.id, name: user.name, role: user.role } });
  }),
);

authRouter.get('/me', requireSession, (_req, res) => {
  res.json(res.locals.user);
});

authRouter.post(
  '/auth/logout',
  requireSession,
  jsonBody,
  asyncHandler(async (req, res) => {
    parse(logoutSchema, req.body);
    await deleteSession(res.locals.sessionId);
    res.cookie(SESSION_COOKIE, '', { ...cookieOptions(), maxAge: 0 });
    res.status(204).end();
  }),
);
