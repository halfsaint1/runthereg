import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const width of [1440, 1280, 1024, 768, 390, 320]) {
  test('Layout at ' + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 950 });
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: info.outputPath('home.png') });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect(errors).toEqual([]);
    if (width === 390) {
      await page.getByRole('button', { name: 'Open menu' }).click();
      await page.getByRole('navigation').getByText('Tax check').click();
      await expect(page.getByRole('button', { name: 'Check tax' })).toBeVisible();
    }
  });
}

test('Sample, garage, accessibility and keyboard', async ({ page }, info) => {
  await page.goto('/');
  const audit = async () => {
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect.soft(result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
  };
  await audit();
  await page.getByText('View sample report').click();
  const dialog = page.getByRole('dialog');
  await expect(page).toHaveURL(/\/report\/sample$/);
  await expect(page.getByRole('heading', { name: 'Volkswagen Golf R-Line' })).toBeVisible();
  await expect(page.getByText('Sample report', { exact: true })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: info.outputPath('report.png'), fullPage: true });
  await audit();
  await expect(page.getByRole('cell', { name: '32,654 mi' })).toBeVisible();
  await expect(page.getByText('Silver')).toBeVisible();
  await expect(page.getByText('FAILED', { exact: true })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PDF' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('RunTheReg-RE21RUN.pdf');
  await file.saveAs(info.outputPath('report.pdf'));
  await page.getByText('Save to garage').click();
  await page.reload();
  await page.getByRole('button', { name: /My garage 1/ }).click();
  await dialog.getByRole('button', { name: 'Remove RE21RUN' }).click();
  await expect(dialog.getByText('No saved vehicles yet')).toBeVisible();
});

test('Validation and offline check keep the plate private', async ({ page }) => {
  await page.goto('/');
  const field = page.getByLabel('UK registration number');
  await field.fill('AB?');
  await field.press('Enter');
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  await field.fill('ab62 cde');
  const result = page.waitForRequest('**/api/check');
  await field.press('Enter');
  expect((await result).postDataJSON()).toEqual({ registration: 'AB62CDE' });
  await expect(page.getByText('September 2012 – February 2013')).toBeVisible();
  await expect(page.getByText(/Live records are unavailable/)).toBeVisible();
  await expect(page).toHaveURL(/\/report$/);
  expect(page.url()).not.toContain('AB62');
  await expect(page.getByRole('main').getByRole('link', { name: 'MOT history' })).toHaveAttribute(
    'href',
    'https://www.gov.uk/check-mot-history'
  );
});

test('Calculator and guide navigation', async ({ page }) => {
  await page.goto('/fuel-cost');
  await expect(page.getByText('£14.74')).toBeVisible();
  await page.getByLabel(/Distance/).fill('0');
  await expect(page.getByText(/Enter positive/)).toBeVisible();
  await page.getByRole('navigation').getByText('Guides').click();
  await page.getByText('How to read an MOT result').click();
  await expect(page.getByText(/A pass can still/)).toBeVisible();
});
test('Report fits mobile and switches between download and optional email', async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.route('**/api/report', async (route) => {
    const request = route.request();
    if (request.method() === 'GET') return route.fulfill({ json: { email: true, marketing: true } });
    if (request.postDataJSON().method === 'download') return route.continue();
    expect(request.postDataJSON()).toEqual({
      method: 'email',
      sample: true,
      email: 'test@example.com',
      marketing: false,
    });
    await route.fulfill({ status: 202, json: { queued: true } });
  });
  await page.goto('/report/sample');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByLabel('Email me a copy')).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.screenshot({ path: info.outputPath('mobile.png'), fullPage: true });
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PDF' }).click();
  expect((await download).suggestedFilename()).toBe('RunTheReg-RE21RUN.pdf');
  await page.getByText('In this report', { exact: true }).filter({ visible: true }).click();
  await page.getByRole('link', { name: 'Fuel & emissions' }).click();
  await expect(page.locator('#fuel')).toBeInViewport();
  await expect(page.getByText('5.7 L/100 km')).toBeVisible();
  await expect(page.getByRole('checkbox')).not.toBeChecked();
  await page.getByLabel('Email me a copy').fill('test@example.com');
  await page.getByRole('button', { name: 'Send PDF' }).click();
  await expect(page.getByText(/Report queued/)).toBeVisible();
});
