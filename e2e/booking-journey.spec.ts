import { expect, type Page, test } from '@playwright/test';

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? 'admin@example.com';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? 'admin-pass-123';
const SCREENSHOTS = '../docs/screenshots';

const runId = Date.now().toString().slice(-6);
const eventName = `Open Mic ${runId}`;

function failOnConsoleErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function logIn(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { name: 'Recommended events' })).toBeVisible();
}

test('admin lists an event, a customer books and cancels it', async ({ page }) => {
  const consoleErrors = failOnConsoleErrors(page);
  let createdEventId = '';

  await test.step('admin creates an event with 3 seats', async () => {
    await logIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
    await page.getByRole('link', { name: 'Manage events' }).click();
    await page.getByRole('button', { name: 'New event' }).click();
    const dialog = page.getByRole('dialog', { name: 'New event' });
    await dialog.getByLabel('Code').fill(`MIC-${runId}`);
    await dialog.getByLabel('Name').fill(eventName);
    await dialog.getByLabel('Venue').fill('The Habitat, Mumbai');
    await dialog.getByLabel('Category').selectOption('THEATRE');
    const nextWeek = new Date(Date.now() + 7 * 24 * 3600 * 1000);
    await dialog.getByLabel('Date and time').fill(`${nextWeek.toISOString().slice(0, 10)}T20:00`);
    await dialog.getByLabel('Price (₹)').fill('499');
    await dialog.getByLabel('Seats').fill('3');
    await page.screenshot({ path: `${SCREENSHOTS}/admin-new-event.png` });
    const createdResponse = page.waitForResponse(
      (response) => response.url().endsWith('/api/events') && response.request().method() === 'POST',
    );
    await dialog.getByRole('button', { name: 'Create event' }).click();
    createdEventId = (await (await createdResponse).json()).id;
    await expect(page.getByRole('status')).toContainText(`Created ${eventName}`);
    await page.screenshot({ path: `${SCREENSHOTS}/admin-manage-events.png`, fullPage: true });
    await page.getByRole('button', { name: 'Log out' }).click();
  });

  await test.step('a new customer registers', async () => {
    await page.getByRole('link', { name: 'Create an account' }).click();
    await page.getByLabel('Name').fill('Asha Rao');
    await page.getByLabel('Email').fill(`asha.${runId}@example.com`);
    await page.getByLabel('Password').fill('correct-horse');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('heading', { name: 'Recommended events' })).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOTS}/home.png`, fullPage: true });
    await page.getByRole('link', { name: 'Events', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOTS}/events.png`, fullPage: true });
  });

  await test.step('the customer finds the event and books 2 of the 3 seats', async () => {
    await page.getByLabel('Event name').fill(runId);
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    const card = page.getByRole('article', { name: eventName });
    await expect(card.getByText('3 seats left')).toBeVisible();
    await card.getByRole('button', { name: 'Book' }).click();

    const dialog = page.getByRole('dialog', { name: `Book ${eventName}` });
    await dialog.getByLabel('Tickets').fill('2');
    await expect(dialog.getByText('₹998')).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOTS}/booking-dialog.png` });
    await dialog.getByRole('button', { name: 'Confirm booking' }).click();

    await expect(page.getByRole('status')).toContainText(`Booked 2 tickets for ${eventName}`);
    await expect(card.getByText('1 seat left')).toBeVisible();
  });

  await test.step('the customer cancels and the seats come back', async () => {
    await page.getByRole('link', { name: 'My bookings' }).click();
    const booking = page.getByRole('article', { name: eventName });
    await expect(booking.getByText('Confirmed')).toBeVisible();
    await booking.getByRole('button', { name: 'Cancel booking' }).click();
    await page.getByRole('button', { name: 'Yes, cancel it' }).click();
    await expect(booking.getByText('Cancelled')).toBeVisible();
    await expect(booking.getByRole('button', { name: 'Cancel booking' })).toHaveCount(0);
    await page.screenshot({ path: `${SCREENSHOTS}/my-bookings.png`, fullPage: true });

    await page.getByRole('link', { name: 'Events' }).click();
    await page.getByLabel('Event name').fill(runId);
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page.getByRole('article', { name: eventName }).getByText('3 seats left')).toBeVisible();
  });

  await test.step('the test removes its event after the journey', async () => {
    const login = await page.request.post('/api/auth/login', {
      data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
    });
    const { accessToken } = await login.json();
    const deletion = await page.request.delete(`/api/events/${createdEventId}`, {
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(deletion.status()).toBe(204);
  });

  expect(consoleErrors).toEqual([]);
});

test('the events page works on a phone-sized screen', async ({ page }) => {
  const consoleErrors = failOnConsoleErrors(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await logIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  await page.screenshot({ path: `${SCREENSHOTS}/home-mobile.png`, fullPage: true });
  await page.goto('/events');
  await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible();

  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(pageWidth).toBeLessThanOrEqual(375);

  await expect(page.getByLabel('Venue')).toBeHidden();
  await page.getByRole('button', { name: 'Filters' }).click();
  await expect(page.getByLabel('Venue')).toBeVisible();
  await page.screenshot({ path: `${SCREENSHOTS}/events-mobile-filters.png` });
  await page.getByRole('button', { name: 'Filters' }).click();
  await page.screenshot({ path: `${SCREENSHOTS}/events-mobile.png`, fullPage: true });

  expect(consoleErrors).toEqual([]);
});

test('featured marquee and assistant are keyboard-accessible destinations', async ({ page }) => {
  const consoleErrors = failOnConsoleErrors(page);
  await logIn(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  await expect(page.getByRole('region', { name: 'Promotions' })).toBeVisible();
  await page.screenshot({ path: `${SCREENSHOTS}/discover-home.png` });

  await page.getByRole('link', { name: 'Events', exact: true }).click();
  const featured = page.getByRole('region', { name: 'Featured events' });
  await expect(featured.getByRole('heading', { name: 'Featured this week' })).toBeVisible();
  const firstHeading = await featured.getByRole('heading', { level: 3 }).textContent();
  await featured.getByRole('button', { name: 'Next featured event' }).click();
  await expect(featured.getByRole('heading', { level: 3 })).not.toHaveText(firstHeading ?? '');
  await page.screenshot({ path: `${SCREENSHOTS}/featured-carousel.png`, fullPage: true });
  await featured.getByRole('button', { name: 'Pause carousel' }).click();
  await expect(featured.getByRole('button', { name: 'Play carousel' })).toBeVisible();

  await page.getByRole('link', { name: 'Assistant' }).click();
  await expect(page.getByRole('heading', { name: 'Booking assistant' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Find concerts in Pune' })).toBeVisible();
  await expect(page.getByText(/only your Confirm booking click/i)).toBeVisible();
  await page.screenshot({ path: `${SCREENSHOTS}/booking-assistant.png`, fullPage: true });

  expect(consoleErrors).toEqual([]);
});
