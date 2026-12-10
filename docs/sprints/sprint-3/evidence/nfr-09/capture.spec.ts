import { expect, test, type Browser, type Locator, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

// S3-08 (#249): TEST-141 / AC-141. NFR-09 checklist (system SDS 3.2) on the screens added since Sprint 1:
// My events (edit/close/cancel and Attendance controls), Event registrations (Check-in column), Attendance, Summary.
// Same method as the Sprint 1 run (docs/evidence/ac-test-results.md 3.1): each state is forced on one API call with a
// Playwright route; loading never answers, empty returns the real response with its lists emptied (and its counts zeroed), error returns 500.
// Then every new control is reached with the Tab key and must show a visible focus outline.
// Seed accounts only (seeded E2E database, D-14); no cookie or password is written.
const OUT = 'docs/sprints/sprint-3/evidence/nfr-09';
mkdirSync(OUT, { recursive: true });
// Waits for the web fonts first, so the pixel heading font is the same in every shot.
const shot = async (page: Page, name: string) => {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
};
const ERROR = 'Something went wrong. Please try again.';

async function signIn(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(process.env.SEED_PASSWORD!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/events$/);
}

async function organizer(browser: Browser) {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, 'organizer1@example.com');
  return page;
}

type Screen = {
  name: string;
  path: (id: string) => string;
  api: RegExp;
  empty: { lists: Record<string, unknown>; text: string };
  controls: (page: Page) => Locator[];
};
const screens: Screen[] = [
  {
    name: 'my-events', path: () => '/organizer/events', api: /\/api\/events\/mine$/,
    empty: { lists: { events: [] }, text: 'No events yet' },
    controls: (p) => {
      const row = p.getByRole('row').filter({ hasText: 'Career talk (small room)' });
      return [row.getByRole('link', { name: 'Attendance', exact: true }), row.getByRole('link', { name: 'Edit', exact: true }),
        row.getByRole('button', { name: 'Close', exact: true }), row.getByRole('button', { name: 'Cancel event', exact: true })];
    },
  },
  {
    name: 'event-registrations', path: (id) => `/organizer/events/${id}/registrations`, api: /\/api\/events\/[0-9a-f-]{36}\/registrations$/,
    empty: { lists: { registrations: [] }, text: 'No registrations yet.' },
    controls: (p) => [p.getByRole('link', { name: 'Attendance', exact: true }), p.getByRole('button', { name: 'Check in' }).first()],
  },
  {
    name: 'attendance', path: (id) => `/organizer/events/${id}/attendance`, api: /\/api\/events\/[0-9a-f-]{36}\/attendance$/,
    empty: { lists: { attendees: [], cancelled: [], counts: { registered: 0, checkedIn: 0, notYetCheckedIn: 0, noShow: 0, cancelled: 0 } }, text: 'No registrations yet.' },
    controls: () => [],
  },
  {
    name: 'summary', path: () => '/organizer/summary', api: /\/api\/organizer\/summary$/,
    empty: { lists: { events: [], totals: { registered: 0, checkedIn: 0, notYetCheckedIn: 0, noShow: 0, cancelled: 0 } }, text: 'No events yet.' },
    controls: (p) => [p.getByRole('link', { name: 'Summary', exact: true })],
  },
];

type Result = { screen: string; state: string; expected: string; result: 'pass' };
const results: Result[] = [];

// Presses Tab until the target has focus (at most 80 presses), then checks the focus outline is visible.
async function tabTo(page: Page, target: Locator) {
  await page.locator('body').click({ position: { x: 1, y: 1 } });
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((el) => el === document.activeElement)) {
      const style = await target.evaluate((el) => { const s = getComputedStyle(el); return { o: s.outlineStyle, w: parseFloat(s.outlineWidth), b: s.boxShadow }; });
      return style.b !== 'none' || (style.o !== 'none' && style.w > 0);
    }
  }
  return false;
}

test.describe.serial('TEST-141 NFR-09 checklist, Sprint 2/3 screens', () => {
  let id = '';

  for (const s of screens) {
    test(`TEST-141 AC-141 ${s.name}: loaded, loading, empty, error, keyboard`, async ({ browser }) => {
      const signedIn = await organizer(browser);
      if (!id) {
        const { events } = await (await signedIn.request.get('/api/events/mine')).json();
        id = events.find((e: { title: string }) => e.title === 'Career talk (small room)').id;
      }
      const fresh = () => signedIn.context().newPage();

      // Loaded, with the new controls visible.
      let page = await fresh();
      await page.goto(s.path(id));
      for (const c of s.controls(page)) await expect(c).toBeVisible();
      await shot(page, `${s.name}-loaded`);
      results.push({ screen: s.name, state: 'loaded', expected: 'screen and new controls visible', result: 'pass' });

      // Keyboard: every new control is reached with Tab and shows a focus outline.
      for (const [i, c] of s.controls(page).entries()) {
        expect(await tabTo(page, c), `${s.name} control ${i} reachable by Tab with a visible focus outline`).toBe(true);
        await shot(page, `${s.name}-focus-${i + 1}`);
        results.push({ screen: s.name, state: `keyboard ${i + 1}`, expected: `${await c.innerText()} reached by Tab, focus outline visible`, result: 'pass' });
      }
      await page.close();

      page = await fresh();
      await page.route(s.api, () => new Promise<void>(() => {})); // never answered: the screen stays loading
      await page.goto(s.path(id));
      await expect(page.getByText('Loading...', { exact: true })).toBeVisible();
      await shot(page, `${s.name}-loading`);
      results.push({ screen: s.name, state: 'loading', expected: 'Loading...', result: 'pass' });
      await page.close();

      page = await fresh();
      await page.route(s.api, async (route) => {
        const json = await (await route.fetch()).json();
        await route.fulfill({ json: { ...json, ...s.empty.lists } });
      });
      await page.goto(s.path(id));
      await expect(page.getByText(s.empty.text, { exact: true })).toBeVisible();
      await shot(page, `${s.name}-empty`);
      results.push({ screen: s.name, state: 'empty', expected: s.empty.text, result: 'pass' });
      await page.close();

      page = await fresh();
      await page.route(s.api, (route) => route.fulfill({ status: 500, json: { error: { code: 'INTERNAL_ERROR', message: ERROR } } }));
      await page.goto(s.path(id));
      await expect(page.getByRole('alert')).toHaveText(ERROR);
      await shot(page, `${s.name}-error`);
      results.push({ screen: s.name, state: 'error', expected: `alert "${ERROR}"`, result: 'pass' });
      await signedIn.context().close();
    });
  }

  test.afterAll(() => {
    writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2) + '\n');
  });
});
