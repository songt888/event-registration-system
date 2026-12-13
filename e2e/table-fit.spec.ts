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

// AC-149 (#270): a date in a list table stays on one line and inside its cell (at 1280 px too, where My events has
// fixed column widths); below 1280 px the table scrolls inside its window instead of wrapping the date.
// Lines of text in each date cell: the distinct line tops of its text.
const dateLines = (page: Page, column: number) =>
  page.evaluate((col) =>
    [...document.querySelectorAll('main tbody tr')]
      .map((tr) => tr.children[col])
      .filter((td) => td && td.textContent!.trim() !== '')
      .map((td) => {
        const range = document.createRange();
        range.selectNodeContents(td);
        const rects = [...range.getClientRects()];
        const cell = td.getBoundingClientRect();
        const inside = rects.every((r) => r.left >= cell.left - 0.5 && r.right <= cell.right + 0.5);
        return { text: td.textContent, lines: new Set(rects.map((r) => Math.round(r.top))).size, inside };
      }), column);

const sideScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('TEST-149 AC-149 at 700, 1024 and 1280 px a date in a list table stays on one line inside its cell and the page does not scroll sideways', async ({ page }) => {
  await signIn(page, 'organizer1@example.com');
  for (const width of [700, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    // My events: column 1 is Starts. Summary: column 2 is Starts.
    for (const [path, column] of [['/organizer/events', 1], ['/organizer/summary', 2]] as const) {
      await page.goto(path);
      await expect(page.locator('main tbody tr').first()).toBeVisible();
      const bad = (await dateLines(page, column)).filter((c) => c.lines > 1 || !c.inside);
      expect(bad, `${path} at ${width} px: a date wraps or leaves its cell`).toEqual([]);
      expect(await sideScroll(page), `${path} at ${width} px scrolls sideways`).toBeLessThanOrEqual(0);
    }
  }
});

// AC-150 (#276): each My events row reads the same way: the links on one line, the buttons on one line below them.
test('TEST-150 AC-150 at 1280 px each My events row shows its action links on one line and its buttons on one line below them', async ({ page }) => {
  await signIn(page, 'organizer1@example.com');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/organizer/events');
  await expect(page.locator('main tbody tr').first()).toBeVisible();
  const rows = await page.evaluate(() =>
    [...document.querySelectorAll('main tbody td.actions')].map((td) => {
      const cell = td.getBoundingClientRect();
      const box = (el: Element) => el.getBoundingClientRect();
      const links = [...td.querySelectorAll('a')].map(box);
      const buttons = [...td.querySelectorAll('button')].map(box);
      const all = [...links, ...buttons];
      const oneLine = (r: DOMRect[]) => r.every((x) => Math.abs(x.top + x.height / 2 - (r[0].top + r[0].height / 2)) <= 2);
      return {
        row: td.parentElement!.querySelector('td')!.textContent,
        linksOneLine: oneLine(links),
        buttonsOneLine: oneLine(buttons),
        buttonsBelowLinks: Math.min(...buttons.map((b) => b.top)) >= Math.max(...links.map((l) => l.bottom)),
        inside: all.every((r) => r.left >= cell.left - 0.5 && r.right <= cell.right + 0.5),
      };
    }));
  expect(rows.length).toBeGreaterThan(1);
  const bad = rows.filter((r) => !r.linksOneLine || !r.buttonsOneLine || !r.buttonsBelowLinks || !r.inside);
  expect(bad, 'rows whose action cell is not links then buttons').toEqual([]);
  const scroll = await page.evaluate(() => {
    const s = document.querySelector('.table-scroll')!;
    return s.scrollWidth - s.clientWidth;
  });
  expect(scroll, 'My events table scrolls at 1280 px').toBeLessThanOrEqual(0);
});
