import { test, expect } from '@playwright/test';

test('Check opens a partial report with only returned specifications', async ({ page }) => {
  await page.route('**/api/check', (route) =>
    route.fulfill({
      json: {
        checked: '2026-08-02T10:00:00Z',
        vehicle: {
          registration: 'AB12CDE',
          make: 'Example',
          fuel: 'Electric',
          emissions: '0',
          sources: ['DVLA'],
          tax: 'Taxed',
        },
      },
    })
  );
  await page.goto('/');
  await page.getByLabel('UK registration number').fill('AB12 CDE');
  await page.getByRole('button', { name: 'Check now' }).click();
  await expect(page.getByText(/DVLA · Partial report/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Fuel & emissions' })).toBeVisible();
  await expect(page.locator('#fuel dd').last()).toHaveText('0 g/km');
  await expect(page.getByRole('heading', { name: 'Dimensions & weight' })).toHaveCount(0);
  await expect(page.getByText('Test history unavailable.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Safety recalls' })).toBeVisible();
  await expect(page.locator('#coverage')).toContainText('Not checked');
});

test('Report sections and PDF controls fit small screens and tablets', async ({ page }, info) => {
  await page.goto('/report/sample');
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 840 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.getByRole('button', { name: 'Download PDF' })).toBeInViewport();
    await page.screenshot({ path: info.outputPath('report-' + width + '.png') });
  }
});
