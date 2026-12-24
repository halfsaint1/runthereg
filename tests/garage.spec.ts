import { test, expect } from '@playwright/test';

test('My garage saves two plates, checks again after a reload and syncs removals across tabs', async ({
  page,
  context,
}) => {
  const garage = page.getByRole('button', { name: /My garage/ });
  const dialog = page.getByRole('dialog');
  await page.goto('/');
  await garage.click();
  await expect(dialog.getByText('No saved vehicles yet')).toBeVisible();
  await dialog.getByRole('link', { name: 'Check a car' }).click();
  await expect(dialog).toBeHidden();
  for (const plate of ['HD53 LXN', 'AB62 CDE']) {
    await page.getByLabel('UK registration number').fill(plate);
    await page.getByRole('button', { name: 'Check now' }).click();
    await expect(page.getByRole('main').getByText(plate, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Save to garage' }).click();
    await expect(page.getByRole('button', { name: 'Saved to garage' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await page.getByRole('link', { name: 'New check' }).click();
  }
  await page.reload();
  await expect(garage).toContainText('2');
  await garage.click();
  const check = page.waitForRequest('**/api/check');
  await dialog.getByText('HD53 LXN').click();
  expect((await check).postDataJSON()).toEqual({ registration: 'HD53LXN' });
  await expect(page.getByRole('main').getByText('HD53 LXN')).toBeVisible();
  await expect(garage).toContainText('2');
  const second = await context.newPage();
  await second.goto('/');
  const otherGarage = second.getByRole('button', { name: /My garage/ });
  await expect(otherGarage).toContainText('2');
  await otherGarage.click();
  await second.getByRole('button', { name: 'Remove HD53LXN' }).click();
  await expect(garage).toContainText('1');
  await expect(page.getByRole('button', { name: 'Save to garage' })).toHaveAttribute(
    'aria-pressed',
    'false'
  );
  await garage.click();
  await dialog.getByRole('button', { name: 'Remove AB62CDE' }).click();
  await expect(dialog.getByText('No saved vehicles yet')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page.reload();
  await garage.click();
  await expect(dialog.getByText('No saved vehicles yet')).toBeVisible();
});
test('A saved sample opens the sample report on mobile without a provider lookup', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const checks: string[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('/api/check')) checks.push(r.url());
  });
  await page.goto('/report/sample');
  await page.getByRole('button', { name: 'Save to garage' }).click();
  await expect(page.getByRole('button', { name: 'Saved to garage' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await page.goto('/');
  await page.getByRole('button', { name: /My garage 1/ }).click();
  await page.getByRole('dialog').getByText('RE21 RUN').click();
  await expect(page.getByRole('heading', { name: 'Volkswagen Golf R-Line' })).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(checks).toEqual([]);
});
