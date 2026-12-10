import { expect, test } from '@playwright/test';

// D-40 (v1.0.1, #266): TEST-142 from docs/sprints/sprint-1/f-03-browse-events.md section 11.
// UI-only coverage with a mocked list: a started event cannot be created through the API (BR-09).
const HOUR = 60 * 60 * 1000;
const at = (ms: number) => new Date(Date.now() + ms).toISOString();
const event = (id: string, title: string, startsAt: string, capacity: number, remainingPlaces: number) => ({
  id, title, description: 'Mocked for TEST-142.', location: 'Room 1', startsAt, capacity, remainingPlaces,
  status: 'PUBLISHED', registrationDeadline: null,
});
const startedFull = event('00000000-0000-4000-8000-000000000001', 'Started full', at(-2 * HOUR), 2, 0);
const startedOpen = event('00000000-0000-4000-8000-000000000002', 'Started open', at(-2 * HOUR), 3, 2);
const futureFull = event('00000000-0000-4000-8000-000000000003', 'Future full', at(24 * HOUR), 2, 0);
const futureOpen = event('00000000-0000-4000-8000-000000000004', 'Future open', at(24 * HOUR), 3, 2);

test('TEST-142 AC-142 a started event shows Expired instead of Full or the places text', async ({ page }) => {
  await page.route('**/api/events', (route) => route.fulfill({ json: { events: [startedFull, startedOpen, futureFull, futureOpen] } }));
  await page.route(`**/api/events/${startedFull.id}`, (route) => route.fulfill({ json: startedFull }));
  await page.goto('/login');
  await page.getByLabel('Email').fill('participant1@example.com');
  await page.getByLabel('Password').fill(process.env.SEED_PASSWORD!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/events$/);

  const card = (title: string) => page.getByRole('listitem').filter({ has: page.getByRole('link', { name: title }) });
  for (const title of ['Started full', 'Started open']) {
    await expect(card(title).getByText('Expired', { exact: true })).toBeVisible();
    await expect(card(title).getByText('Full', { exact: true })).toHaveCount(0);
    await expect(card(title).getByText(/places left/)).toHaveCount(0);
  }
  await expect(card('Future full').getByText('Full', { exact: true })).toBeVisible();
  await expect(card('Future open').getByText('2 of 3 places left')).toBeVisible();

  await page.getByRole('link', { name: 'Started full' }).click();
  await expect(page.getByRole('heading', { name: 'Started full' })).toBeVisible();
  await expect(page.getByText('Expired', { exact: true })).toBeVisible();
  await expect(page.getByText('Full', { exact: true })).toHaveCount(0);
});
