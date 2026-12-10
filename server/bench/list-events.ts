// TEST-140 (AC-140, NFR-05): p95 of GET /api/events with 1,000 published events on the disposable test database.
import { createHash, randomBytes } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { testDatabaseUrl } from '../test/test-db';

process.env.DATABASE_URL = testDatabaseUrl();
const { createApp } = await import('../src/app');
const { prisma } = await import('../src/lib/prisma');

const EVENTS = 1000;
const WARMUP = 20;
const MEASURED = 200;
const CONCURRENCY = 10;

await prisma.$executeRawUnsafe('TRUNCATE "Registration", "Event", "Session", "User" CASCADE');
const user = (role: 'PARTICIPANT' | 'ORGANIZER') =>
  prisma.user.create({ data: { email: `bench-${role.toLowerCase()}@example.test`, name: 'Bench', role, passwordHash: '!' } });
const organizer = await user('ORGANIZER');
const participant = await user('PARTICIPANT');
const startsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
await prisma.event.createMany({
  data: Array.from({ length: EVENTS }, (_, i) => ({
    ownerId: organizer.id,
    title: `Bench event ${i + 1}`,
    description: 'Synthetic benchmark event',
    location: 'Hall A',
    startsAt,
    capacity: 50,
    status: 'PUBLISHED' as const,
    publishedAt: new Date(),
  })),
});
const token = randomBytes(32).toString('base64url');
await prisma.session.create({
  data: { userId: participant.id, tokenHash: createHash('sha256').update(token).digest('hex'), expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
});

const server = createApp().listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/events`;

async function run(count: number) {
  const times: number[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next++ < count) {
        const start = performance.now();
        const res = await fetch(url, { headers: { cookie: `sid=${token}` } });
        const body = (await res.json()) as { events: unknown[] };
        if (res.status !== 200 || body.events.length !== EVENTS) throw new Error(`unexpected response ${res.status}`);
        times.push(performance.now() - start);
      }
    }),
  );
  return times.sort((a, b) => a - b);
}

await run(WARMUP);
const totalStart = performance.now();
const times = await run(MEASURED);
const total = performance.now() - totalStart;
const pct = (p: number) => times[Math.ceil((p / 100) * times.length) - 1];
const p95 = pct(95);
const ms = (v: number) => `${v.toFixed(1)} ms`;

console.log(`GET /api/events, ${EVENTS} events, ${WARMUP} warm-up, ${MEASURED} measured, concurrency ${CONCURRENCY}`);
console.log(`total ${ms(total)}, mean ${ms(times.reduce((a, b) => a + b, 0) / times.length)}, p50 ${ms(pct(50))}, p95 ${ms(p95)}, max ${ms(times[times.length - 1])}`);
console.log(p95 < 500 ? 'PASS: p95 < 500 ms (NFR-05)' : 'FAIL: p95 >= 500 ms (NFR-05)');

server.close();
await prisma.$disconnect();
process.exitCode = p95 < 500 ? 0 : 1;
