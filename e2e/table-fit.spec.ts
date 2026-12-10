import { expect, test, type Page } from '@playwright/test';

// D-41 (G1, G2 of the NFR-09 checklist, Part D D.4): at 1280 px every organizer list table fits inside its window,
// every action of My events is visible inside its cell, and no date or column header is split inside a word.
// Seed accounts only; organizer1 owns seeded events, so every table below has rows.
async function signIn(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(process.env.SEED_PASSWORD!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/events$/);
}

// Pixels each table in the window sticks out past the window's right edge (0 or less means it fits).
const tablesOverflow = (page: Page) =>
  page.evaluate(() => {
    const main = document.querySelector('main')!.getBoundingClientRect();
    return [...document.querySelectorAll('main table')].map((t) => Math.round(t.getBoundingClientRect().right - main.right));
  });

// Words in header cells and in the given columns that the browser split over two lines.
const splitWords = (page: Page, dateColumns: number[]) =>
  page.evaluate((cols) => {
    const cells = [
      ...document.querySelectorAll('main th'),
      ...[...document.querySelectorAll('main tbody tr')].flatMap((tr) => cols.map((c) => tr.children[c]).filter(Boolean)),
    ];
    const split: string[] = [];
    for (const cell of cells) {
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent ?? '';
        for (const m of text.matchAll(/\S+/g)) {
          const range = document.createRange();
          range.setStart(node, m.index!);
          range.setEnd(node, m.index! + m[0].length);
          const tops = new Set([...range.getClientRects()].map((r) => Math.round(r.top)));
          if (tops.size > 1) split.push(m[0]);
        }
      }
    }
    return split;
  }, dateColumns);

test('TEST-143 AC-143 at 1280 px the organizer tables fit their window, My events shows every action and no word is split (G1, G2)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signIn(page, 'organizer1@example.com');

  await page.goto('/organizer/events');
  await expect(page.getByRole('heading', { level: 1, name: 'My events' })).toBeVisible();
  for (const n of await tablesOverflow(page)) expect(n, 'My events sticks out of its window').toBeLessThanOrEqual(0);
  // Columns 1 and 2 are Starts and Registration deadline.
  expect(await splitWords(page, [1, 2]), 'My events splits a word').toEqual([]);
  const actions = await page.locator('main td.actions').evaluateAll((cells) =>
    cells.flatMap((td) => {
      const cell = td.getBoundingClientRect();
      return [...td.querySelectorAll('a, button')].map((el) => {
        const r = el.getBoundingClientRect();
        return { name: el.textContent, inside: r.left >= cell.left - 0.5 && r.right <= cell.right + 0.5 };
      });
    }),
  );
  expect(actions.length).toBeGreaterThan(0);
  expect(actions.filter((a) => !a.inside), 'an action is cut off by its cell').toEqual([]);

  // Attendance and Event registrations of the first event in My events.
  const attendance = await page.locator('main td.actions').first().getByRole('link', { name: 'Attendance' }).getAttribute('href');
  const registrations = await page.locator('main td.actions').first().getByRole('link', { name: 'Registrations' }).getAttribute('href');

  await page.goto('/organizer/summary');
  await expect(page.getByRole('table', { name: 'Events' })).toBeVisible();
  for (const n of await tablesOverflow(page)) expect(n, 'Summary sticks out of its window').toBeLessThanOrEqual(0);
  // Column 2 is Starts.
  expect(await splitWords(page, [2]), 'Summary splits a word').toEqual([]);

  await page.goto(attendance!);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  for (const n of await tablesOverflow(page)) expect(n, 'Attendance sticks out of its window').toBeLessThanOrEqual(0);
  expect(await splitWords(page, []), 'Attendance splits a header word').toEqual([]);

  await page.goto(registrations!);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  for (const n of await tablesOverflow(page)) expect(n, 'Event registrations sticks out of its window').toBeLessThanOrEqual(0);
  // Column 3 is Registered at.
  expect(await splitWords(page, [3]), 'Event registrations splits a word').toEqual([]);
});
