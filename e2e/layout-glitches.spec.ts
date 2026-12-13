import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';

// D-41: the known layout glitches G3, G4, L6-O1 and L6-O2 of Part D (AC-144 to AC-147). Seed accounts only.
async function signIn(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(process.env.SEED_PASSWORD!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/events$/);
}

// 13 days ahead: no seeded or other spec registration of participant3 is near it, so BR-10 does not refuse.
const STARTS = new Date(Date.now() + 13 * 24 * 60 * 60 * 1000).toISOString();

test('TEST-144 TEST-145 AC-144 AC-145 Attendance says there are no cancelled registrations; one registration is singular (G3, G4)', async ({ page, browser }) => {
  await signIn(page, 'organizer2@example.com');
  const title = 'E2E glitches ' + randomUUID().slice(0, 8);
  const created = await page.request.post('/api/events', {
    data: { title, description: 'Created for TEST-144 and TEST-145.', location: 'Room 302', startsAt: STARTS, capacity: 5 },
  });
  expect(created.status()).toBe(201);
  const { id } = await created.json();
  expect((await page.request.post(`/api/events/${id}/publish`, { data: {} })).status()).toBe(200);

  const participant = await (await browser.newContext()).newPage();
  await signIn(participant, 'participant3@example.com');
  expect((await participant.request.post(`/api/events/${id}/registrations`, { data: {} })).status()).toBe(201);
  await participant.context().close();

  await page.goto(`/organizer/events/${id}/attendance`);
  await expect(page.getByRole('table', { name: 'Attendees' })).toBeVisible();
  await expect(page.getByText('No cancelled registrations.', { exact: true })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Cancelled registrations' })).toHaveCount(0);

  await page.goto(`/organizer/events/${id}/registrations`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${title}: 1 registration`);
});

test('TEST-146 AC-146 from 641 to 767 px the taskbar keeps Logout on the Events row (L6-O1)', async ({ browser }) => {
  for (const email of ['organizer1@example.com', 'participant1@example.com']) {
    for (const width of [660, 700, 735]) {
      const page = await (await browser.newContext({ viewport: { width, height: 800 } })).newPage();
      await signIn(page, email);
      const row = (name: string) => page.locator('header').getByRole(name === 'Logout' ? 'button' : 'link', { name, exact: true });
      await expect(row('Logout')).toBeVisible();
      const logout = (await row('Logout').boundingBox())!;
      const events = (await row('Events').boundingBox())!;
      expect.soft(Math.abs(logout.y - events.y), `${email.split('@')[0]} at ${width} px: Logout row vs Events row`).toBeLessThanOrEqual(8);
      await page.context().close();
    }
  }
});

test('TEST-147 AC-147 at 320 px the minimized window button shows a label that is not cut, for both roles (L6-O2)', async ({ browser }) => {
  for (const [email, link, heading] of [
    ['participant4@example.com', 'My registrations', 'My registrations'],
    ['organizer1@example.com', 'Summary', 'Summary'],
  ] as const) {
    const page = await (await browser.newContext({ viewport: { width: 320, height: 568 } })).newPage();
    await signIn(page, email);
    await page.getByRole('link', { name: link, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await page.getByRole('button', { name: 'Minimize window' }).click();
    const restore = page.getByRole('button', { name: `Restore window: ${heading}` });
    await expect(restore).toBeVisible();
    const who = email.split('@')[0];
    const cut = await restore.evaluate((el) => el.scrollWidth > el.clientWidth + 0.5);
    expect.soft(cut, `${who}: the Restore button label is cut`).toBe(false);
    const box = (await restore.boundingBox())!;
    expect.soft(box.x + box.width, `${who}: Restore button ends past the 320 px screen`).toBeLessThanOrEqual(320);
    // The taskbar has two rows at most: Logout sits on the row of Sound on, not on a third row.
    const logout = (await page.locator('header').getByRole('button', { name: 'Logout' }).boundingBox())!;
    const sound = (await page.locator('header').getByRole('button', { name: /^Sound/ }).boundingBox())!;
    expect.soft(Math.abs(logout.y - sound.y), `${who}: Logout row vs Sound row`).toBeLessThanOrEqual(8);
    await page.context().close();
  }
});
