import { randomUUID } from 'node:crypto';
import { expect, test, type Browser, type Page } from '@playwright/test';

// F-11 (S3-05, #246): TEST-126 and the page part of TEST-127 from docs/sprints/sprint-3/f-11-attendance.md section 11.
const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;

async function signIn(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(process.env.SEED_PASSWORD!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/events$/);
}

async function createEvent(page: Page, title: string, startsInMs: number, publish: boolean) {
  const created = await page.request.post('/api/events', {
    data: { title, description: 'Created for the F-11 E2E test.', location: 'Room 301', startsAt: new Date(Date.now() + startsInMs).toISOString(), capacity: 5 },
  });
  expect(created.status()).toBe(201);
  const { id } = await created.json();
  if (publish) expect((await page.request.post(`/api/events/${id}/publish`, { data: {} })).status()).toBe(200);
  return id as string;
}

async function registerAs(browser: Browser, email: string, eventId: string) {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, email);
  const res = await page.request.post(`/api/events/${eventId}/registrations`, { data: {} });
  expect(res.status()).toBe(201);
  const { registration } = await res.json();
  await page.context().close();
  return registration.id as string;
}

test('TEST-126 AC-126 the owner opens Attendance from My events and a participant is refused', async ({ page, browser }) => {
  await signIn(page, 'organizer1@example.com');
  const title = 'E2E attendance ' + randomUUID();
  const id = await createEvent(page, title, 30 * MIN, true);
  const r1 = await registerAs(browser, 'participant1@example.com', id);
  // Not participant2 (TEST-119 registers them at now + 30 min: BR-10 TIME_CONFLICT) nor participant3 (TEST-23 needs no registrations).
  await registerAs(browser, 'participant4@example.com', id);
  expect((await page.request.post(`/api/registrations/${r1}/check-in`, { data: {} })).status()).toBe(201);

  await page.goto('/organizer/events');
  await page.getByRole('row').filter({ hasText: title }).getByRole('link', { name: 'Attendance', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/organizer/events/${id}/attendance$`));
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  // Each count is its own element with exact text, so "Checked in 1" cannot match inside "Not yet checked in 1".
  for (const text of ['Registered 2', 'Checked in 1', 'Not yet checked in 1', 'No-show 0', 'Cancelled 0']) {
    await expect(page.getByText(text, { exact: true })).toBeVisible();
  }
  const attendees = page.getByRole('table', { name: 'Attendees' });
  const checkedRow = attendees.getByRole('row').filter({ hasText: 'participant1@example.com' });
  await expect(checkedRow).toContainText('Checked in');
  await expect(checkedRow).not.toContainText('Not yet checked in');
  await expect(attendees.getByRole('row').filter({ hasText: 'participant4@example.com' })).toContainText('Not yet checked in');

  const participant = await (await browser.newContext()).newPage();
  await signIn(participant, 'participant1@example.com');
  await participant.goto(`/organizer/events/${id}/attendance`);
  await expect(participant.getByText('You do not have access to this')).toBeVisible();
  await participant.context().close();
});

test('TEST-127 AC-127 the Attendance page of an event with no registrations shows the empty state', async ({ page }) => {
  await signIn(page, 'organizer1@example.com');
  const id = await createEvent(page, 'E2E attendance empty ' + randomUUID(), 7 * DAY, false);

  await page.goto(`/organizer/events/${id}/attendance`);
  await expect(page.getByText('No registrations yet.')).toBeVisible();
});
