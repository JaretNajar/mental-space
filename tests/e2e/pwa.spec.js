import { test, expect } from '@playwright/test';

test.describe('PWA y modo sin conexión', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ms_ageGroup', 'none'));
  });

  test('Pide ayuda funciona sin internet', async ({ page, context }) => {
    await page.goto('/');
    await page.evaluate(() => navigator.serviceWorker.ready);
    // Esperar a que el Service Worker controle la página y termine la precarga.
    await page.reload();
    await expect
      .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
      .toBe(true);

    await context.setOffline(true);
    await page.goto('/pages/ayuda.html');
    await expect(page.getByRole('heading', { level: 1, name: 'Pide ayuda' })).toBeVisible();
    // Las líneas las dibuja ayuda.js con los datos de respaldo: prueba que el JS también está en caché.
    await expect(page.locator('[data-lines] a[href="tel:8009112000"]')).toBeVisible();
    await expect(page.getByText('Estás sin conexión')).toBeVisible();

    // Una página que nunca se visitó también abre sin internet (está precargada).
    await page.goto('/pages/herramientas.html');
    await expect(page.getByRole('heading', { level: 1, name: 'Herramientas' })).toBeVisible();
    await context.setOffline(false);
  });

  test('el manifest está enlazado', async ({ page }) => {
    await page.goto('/');
    const href = await page.locator('link[rel="manifest"]').getAttribute('href');
    const response = await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.json()).display).toBe('standalone');
  });
});
