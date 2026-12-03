import { test, expect } from '@playwright/test';

test.describe('Registro por edad', () => {
  test('como adolescente y luego como adulto mayor, el sitio cambia', async ({ page }) => {
    await page.goto('/');
    const dialog = page.getByRole('dialog', { name: /bienvenida/i });
    await expect(dialog).toBeVisible();

    await dialog.getByLabel(/cuántos años tienes/i).fill('15');
    await dialog.getByRole('button', { name: 'Continuar' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('data-age-group', 'teen');
    await expect(page.getByText('habla con un adulto de confianza').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: /Pensado para ti \(12 a 17/ })).toBeVisible();
    // Solo se guarda el grupo, nunca la edad.
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('"15"');

    // En celular el botón está dentro del menú hamburguesa.
    const menu = page.getByRole('button', { name: 'Abrir menú' });
    if (await menu.isVisible()) await menu.click();
    await page
      .getByRole('button', { name: /Cambiar edad/ })
      .first()
      .click();
    await dialog.getByLabel(/cuántos años tienes/i).fill('67');
    await dialog.getByRole('button', { name: 'Continuar' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-age-group', 'senior');
    await expect(page.getByRole('heading', { name: /Pensado para usted/ })).toBeVisible();
    const fontSize = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
    expect(fontSize).toBe('18px');
  });

  test('menores de 12 ven la pantalla amable con líneas de ayuda', async ({ page }) => {
    await page.goto('/');
    const dialog = page.getByRole('dialog', { name: /bienvenida/i });
    await dialog.getByLabel(/cuántos años tienes/i).fill('9');
    await dialog.getByRole('button', { name: 'Continuar' }).click();
    await expect(page.getByText('Este sitio es para mayores de 12 años')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Llamar al 911' }).first()).toBeVisible();
  });

  test('"Prefiero no decirlo" muestra el contenido general', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Prefiero no decirlo' }).click();
    await expect(page.getByRole('dialog', { name: /bienvenida/i })).toBeHidden();
    await expect(page.locator('[data-for-you]')).toBeHidden();
  });
});

test.describe('Herramientas', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ms_ageGroup', 'young'));
  });

  test('la respiración guiada empieza y se detiene', async ({ page }) => {
    await page.goto('/pages/herramientas.html#respiracion');
    await page.getByLabel('Tipo').selectOption('478');
    await page.getByRole('button', { name: 'Empezar', exact: true }).click();
    await expect(page.locator('[data-breath-label]')).toHaveText(/Inhala/);
    await expect(page.locator('[data-breath-circle]')).toHaveAttribute('data-phase', 'inhala');
    await expect(page.locator('[data-breath-label]')).toHaveText('Sostén', { timeout: 6000 });
    await page.getByRole('button', { name: 'Detener' }).click();
    await expect(page.getByRole('button', { name: 'Empezar', exact: true })).toBeVisible();
  });

  test('el diario guarda una entrada, la grafica y exporta CSV', async ({ page }) => {
    await page.goto('/pages/herramientas.html#diario');
    await page.locator('label').filter({ hasText: 'Bien' }).filter({ hasNotText: 'Muy' }).click();
    await page.locator('[data-mood-emotion]').selectOption('Tranquilo/a');
    await page.locator('[data-mood-note]').fill('Caminé un rato');
    await page.getByRole('button', { name: 'Guardar', exact: true }).click();
    await expect(page.getByText('Guardado en este dispositivo')).toBeVisible();
    await expect(page.locator('[data-mood-list] li')).toHaveCount(1);
    await expect(page.locator('[data-mood-list]')).toContainText('Caminé un rato');
    await expect(page.locator('[data-mood-chart]')).toBeVisible();

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exportar CSV' }).click();
    expect((await download).suggestedFilename()).toMatch(
      /^diario-de-animo-\d{4}-\d{2}-\d{2}\.csv$/,
    );

    // Borrar todo pide confirmación tocando dos veces.
    const clear = page.locator('[data-mood-clear]');
    await clear.click();
    await expect(clear).toHaveText(/Seguro/);
    await clear.click();
    await expect(page.locator('[data-mood-list] li')).toHaveCount(0);
  });

  test('la autoevaluación con resultado alto muestra la ayuda de inmediato', async ({ page }) => {
    await page.goto('/pages/herramientas.html#autoevaluacion');
    const options = page.getByRole('radio', { name: 'Casi todos los días' });
    for (let i = 0; i < (await options.count()); i += 1) await options.nth(i).check();
    await page.getByRole('button', { name: 'Ver resultado' }).click();
    const result = page.locator('[data-assessment-result]');
    await expect(result).toContainText('Mereces apoyo ahora');
    await expect(result).toContainText('no es un diagnóstico');
    await expect(result.locator('a[href="tel:8009112000"]')).toBeVisible();
  });

  test('el asistente muestra el aviso y responde (API simulada)', async ({ page }) => {
    await page.route('**/api/chat', (route) =>
      route.fulfill({
        json: {
          ok: true,
          data: { reply: 'Te escucho. ¿Probamos la respiración?', crisis: false },
          error: null,
        },
      }),
    );
    await page.goto('/pages/herramientas.html#asistente');
    await expect(page.getByText('Soy un asistente automático, no un profesional.')).toBeVisible();
    await page.getByLabel('Escribe tu mensaje').fill('Estoy nervioso por un examen');
    await page.getByRole('button', { name: 'Enviar' }).click();
    const log = page.locator('[data-chat-log]');
    await expect(log).toContainText('Estoy nervioso por un examen');
    await expect(log).toContainText('Te escucho. ¿Probamos la respiración?');
  });

  test('si el asistente detecta riesgo, muestra las líneas de ayuda', async ({ page }) => {
    await page.route('**/api/chat', (route) =>
      route.fulfill({
        json: { ok: true, data: { reply: 'No estás solo/a.', crisis: true }, error: null },
      }),
    );
    await page.goto('/pages/herramientas.html#asistente');
    await page.getByLabel('Escribe tu mensaje').fill('mensaje de prueba');
    await page.getByLabel('Escribe tu mensaje').press('Enter');
    const log = page.locator('[data-chat-log]');
    await expect(log.locator('a[href="tel:911"]')).toBeVisible();
    await expect(log.locator('a[href="tel:8009112000"]')).toBeVisible();
    await expect(log.locator('a[href="tel:5552598121"]')).toBeVisible();
  });
});

test.describe('Botón de ayuda global', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ms_ageGroup', 'none'));
  });

  for (const path of ['/', '/pages/aprende.html', '/pages/mitos.html', '/404.html']) {
    test(`está en ${path} y abre el modal con 911, Línea de la Vida y SAPTEL`, async ({ page }) => {
      await page.goto(path);
      await page.getByRole('button', { name: 'Necesito ayuda ahora' }).click();
      const dialog = page.getByRole('dialog', { name: /No estás solo/ });
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('a[href="tel:911"]')).toBeVisible();
      await expect(dialog.locator('a[href="tel:8009112000"]')).toBeVisible();
      await expect(dialog.locator('a[href="tel:5552598121"]')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    });
  }

  test('se abre con Alt + H', async ({ page }) => {
    await page.goto('/pages/consejos.html');
    await page.keyboard.press('Alt+KeyH');
    await expect(page.getByRole('dialog', { name: /No estás solo/ })).toBeVisible();
  });
});

test.describe('Navegación', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ms_ageGroup', 'none'));
  });

  test('todas las páginas abren sin errores en consola', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // En vite preview no existe /api (la API vive en Vercel): esas 404 se ignoran porque el sitio usa su respaldo local.
    page.on(
      'response',
      (r) =>
        r.status() >= 400 &&
        !new URL(r.url()).pathname.startsWith('/api/') &&
        errors.push(`${r.status()} ${r.url()}`),
    );
    page.on(
      'console',
      (m) =>
        m.type() === 'error' &&
        !m.text().startsWith('Failed to load resource') &&
        errors.push(m.text()),
    );
    for (const path of [
      '/',
      '/pages/aprende.html',
      '/pages/herramientas.html',
      '/pages/consejos.html',
      '/pages/mitos.html',
      '/pages/ayuda.html',
      '/pages/acerca.html',
    ]) {
      const response = await page.goto(path);
      expect(response.status(), path).toBe(200);
      await expect(page.locator('h1')).toBeVisible();
    }
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('una ruta que no existe muestra la página 404 amable', async ({ page }) => {
    await page.goto('/404.html');
    await expect(page.getByRole('heading', { name: 'Esta página tomó un descanso' })).toBeVisible();
  });
});
