import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';

// F-12 (S3-07, #248): TEST-136 and TEST-133's page part from docs/sprints/sprint-3/f-12-dashboard.md section 11.
// organizer1 has events from other specs, so TEST-136 asserts its own row exactly and only the presence of the totals;
// the exact totals are asserted by the API test TEST-130. Every seeded organizer has events, so TEST-133's page part
// replaces the summary response with an empty one; the API side of the empty state is TEST-133 in summary.int.test.ts.
const MIN = 60 * 1000;
// 4 days ahead: participant1 already holds F-11's TEST-126 registration at now + 30 min, and BR-10 refuses a second one
// less than 120 minutes away; no seeded or other spec event of participant1 is near day 4.
const DAY = 24 * 60 * MIN;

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
    data: { title, description: 'Created for the F-12 E2E test.', location: 'Room 302', startsAt: new Date(Date.now() + 4 * DAY).toISOString(), capacity: 5 },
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

test('TEST-133 AC-133 the Summary page of an organizer with no events shows "No events yet."', async ({ page }) => {
  await page.route('**/api/organizer/summary', (route) =>
    route.fulfill({ json: { totals: { registered: 0, checkedIn: 0, notYetCheckedIn: 0, noShow: 0, cancelled: 0 }, events: [] } }),
  );
  await signIn(page, 'organizer1@example.com');
  await page.goto('/organizer/summary');
  await expect(page.getByRole('heading', { name: 'Summary', exact: true })).toBeVisible();
  await expect(page.getByText('No events yet.', { exact: true })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Events' })).toHaveCount(0);
});
