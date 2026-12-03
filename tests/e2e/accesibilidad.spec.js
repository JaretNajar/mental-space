import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** Revisión automática de accesibilidad (WCAG 2.1 AA) con axe-core. */
const PAGES = [
  '/',
  '/pages/aprende.html',
  '/pages/herramientas.html',
  '/pages/consejos.html',
  '/pages/mitos.html',
  '/pages/ayuda.html',
  '/pages/acerca.html',
  '/404.html',
];

async function audit(page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .exclude('.leaflet-container') // mosaicos del mapa: contenido de terceros
    .analyze();
  return results.violations.map(
    (v) =>
      `${v.id}: ${v.nodes
        .map((n) => n.target.join(' '))
        .slice(0, 3)
        .join(' | ')}`,
  );
}

for (const theme of ['light', 'dark', 'contrast']) {
  test.describe(`tema ${theme}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => {
        localStorage.setItem('ms_ageGroup', 'young');
        localStorage.setItem('ms_theme', t);
      }, theme);
      await page.emulateMedia({ reducedMotion: 'reduce' });
    });

    for (const path of PAGES) {
      test(`${path} no tiene problemas de accesibilidad`, async ({ page }) => {
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        expect(await audit(page)).toEqual([]);
      });
    }
  });
}

test('el modal de bienvenida y el de ayuda son accesibles', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('dialog', { name: /bienvenida/i })).toBeVisible();
  expect(await audit(page)).toEqual([]);
  await page.getByRole('button', { name: 'Prefiero no decirlo' }).click();
  await page.getByRole('button', { name: 'Necesito ayuda ahora' }).click();
  expect(await audit(page)).toEqual([]);
});

test('"Saltar al contenido" lleva al contenido principal', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ms_ageGroup', 'none'));
  await page.goto('/pages/aprende.html');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Saltar al contenido' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});
