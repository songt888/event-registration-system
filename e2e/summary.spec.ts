import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';

// F-12 (S3-07, #248): TEST-136 from docs/sprints/sprint-3/f-12-dashboard.md section 11.
// organizer1 has events from other specs, so this test asserts its own row exactly and only the presence of the totals;
// the exact totals and the empty state ("No events yet.") are asserted by the API tests TEST-130 and TEST-133.
const MIN = 60 * 1000;

async function signIn(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(process.env.SEED_PASSWORD!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/events$/);
}

async function expectRow(page: Page, title: string) {
  const row = page.getByRole('table', { name: 'Events' }).getByRole('row').filter({ hasText: title });
  await expect(row).toHaveCount(1);
  // Columns of contract section 6 after title, status and start: remaining, registered, checked in, not yet, no-show, cancelled.
  const cells = row.getByRole('cell');
  await expect(cells.nth(1)).toHaveText('PUBLISHED');
  await expect(cells.nth(3)).toHaveText('4');
  await expect(cells.nth(4)).toHaveText('1');
  await expect(cells.nth(5)).toHaveText('0');
  await expect(cells.nth(6)).toHaveText('1');
  await expect(cells.nth(7)).toHaveText('0');
  await expect(cells.nth(8)).toHaveText('0');
}

test('TEST-136 AC-136 the organizer opens Summary from the navigation, also after a reload; a participant is refused', async ({ page, browser }) => {
  await signIn(page, 'organizer1@example.com');
  const title = 'E2E summary ' + randomUUID();
  const created = await page.request.post('/api/events', {
    data: { title, description: 'Created for the F-12 E2E test.', location: 'Room 302', startsAt: new Date(Date.now() + 30 * MIN).toISOString(), capacity: 5 },
  });
  expect(created.status()).toBe(201);
  const { id } = await created.json();
  expect((await page.request.post(`/api/events/${id}/publish`, { data: {} })).status()).toBe(200);

  const participant = await (await browser.newContext()).newPage();
  await signIn(participant, 'participant1@example.com');
  expect((await participant.request.post(`/api/events/${id}/registrations`, { data: {} })).status()).toBe(201);

  await page.getByRole('link', { name: 'Summary', exact: true }).click();
  await expect(page).toHaveURL(/\/organizer\/summary$/);
  for (const label of ['Registered', 'Checked in', 'Not yet checked in', 'No-show', 'Cancelled']) {
    await expect(page.getByText(new RegExp(`^${label} \\d+$`))).toBeVisible();
  }
  await expectRow(page, title);

  await page.reload();
  await expectRow(page, title);

  await participant.goto('/organizer/summary');
  await expect(participant.getByText('You do not have access to this')).toBeVisible();
  await expect(participant.getByRole('table', { name: 'Events' })).toHaveCount(0);
  await participant.context().close();
});
