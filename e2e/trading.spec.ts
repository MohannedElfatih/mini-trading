import { expect, test } from '@playwright/test';

test('markets smoke: list, live ticks, search, watchlist, detail', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  const rows = page.locator('[data-testid^="stock-row-"]');

  await test.step('stock list renders live with 18 rows', async () => {
    await page.goto('/');
    await expect(page.getByRole('status')).toContainText('Live');
    await expect(rows).toHaveCount(18);
  });

  await test.step('live ticks update at least one price', async () => {
    const prices = page.locator('[data-testid^="stock-row-"] td:nth-child(4)');
    const initial = await prices.allTextContents();
    await expect
      .poll(
        async () =>
          (await prices.allTextContents()).some(
            (text, i) => text !== initial[i],
          ),
        {
          timeout: 15_000,
        },
      )
      .toBe(true);
  });

  await test.step('search filters and clearing restores', async () => {
    const search = page.getByTestId('stock-search');
    await search.fill('Apple');
    await expect(rows).toHaveCount(1);
    await expect(page.getByTestId('stock-row-AAPL')).toBeVisible();
    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect(rows).toHaveCount(18);
  });

  await test.step('starring MSFT persists in the watchlist across reload', async () => {
    await page.getByTestId('star-btn-MSFT').click();
    await expect(page.getByTestId('star-btn-MSFT')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.getByTestId('tab-watchlist').click();
    await expect(page.getByTestId('stock-row-MSFT')).toBeVisible();

    await page.reload();
    await page.getByTestId('tab-watchlist').click();
    await expect(page.getByTestId('stock-row-MSFT')).toBeVisible();
    await page.getByTestId('tab-all').click();
    await expect(rows).toHaveCount(18);
  });

  await test.step('detail page: chart, timeframe, mode, back', async () => {
    await page.getByTestId('stock-row-AAPL').click();
    await expect(page).toHaveURL(/\/stocks\/AAPL$/);
    await expect(page.getByTestId('detail-symbol')).toHaveText('AAPL');
    await expect(
      page.getByTestId('stock-chart').locator('canvas').first(),
    ).toBeVisible();

    for (const tf of ['1W', '1Y']) {
      await page.getByTestId(`period-${tf}`).click();
      await expect(page.getByTestId(`period-${tf}`)).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(
        page.getByTestId('stock-chart').locator('canvas').first(),
      ).toBeVisible();
    }
    await page.getByTestId('chart-mode-candles').click();
    await expect(page.getByTestId('chart-mode-candles')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByTestId('chart-error')).toHaveCount(0);

    await page.getByTestId('back-to-markets').click();
    await expect(page).toHaveURL(/\/$/);
    await expect(rows).toHaveCount(18);
  });

  expect(pageErrors).toEqual([]);
});
