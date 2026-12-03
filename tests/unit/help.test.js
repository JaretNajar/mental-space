import { describe, it, expect } from 'vitest';
import recursos from '../../src/data/recursos.json';
import { telHref, splitResources, filterByRegion, regionName } from '../../src/js/modules/help.js';
import { lineCard, resourceCard } from '../../src/js/pages/ayuda.js';
import { REGIONS } from '../../api/_lib/schemas.js';

describe('help.js', () => {
  it('crea enlaces tel: correctos', () => {
    expect(telHref('800 911 2000')).toBe('tel:8009112000');
    expect(telHref('55 5259 8121')).toBe('tel:5552598121');
    expect(telHref('800 2222 668, opción 4')).toBe('tel:8002222668');
    expect(telHref('911')).toBe('tel:911');
    expect(telHref(null)).toBeNull();
  });

  it('separa líneas nacionales y recursos de Oaxaca', () => {
    const { nacionales, oaxaca } = splitResources(recursos.recursos);
    expect(nacionales.map((r) => r.id)).toEqual(
      expect.arrayContaining(['911', 'linea-de-la-vida', 'saptel']),
    );
    expect(oaxaca.every((r) => r.state === 'Oaxaca')).toBe(true);
  });

  it('filtra por región', () => {
    const { oaxaca } = splitResources(recursos.recursos);
    expect(filterByRegion(oaxaca, 'istmo').map((r) => r.id)).toEqual(['cecosama-tehuantepec']);
    expect(filterByRegion(oaxaca, 'todas')).toHaveLength(oaxaca.length);
    expect(regionName(recursos.regiones, 'canada')).toBe('Cañada');
  });

  it('las regiones del JSON y de la API coinciden', () => {
    expect(['nacional', ...recursos.regiones.map((r) => r.id)].sort()).toEqual([...REGIONS].sort());
  });

  it('cada línea nacional tiene botón para llamar con un toque', () => {
    const card = lineCard(recursos.recursos.find((r) => r.id === 'linea-de-la-vida'));
    expect(card.querySelector('a[href="tel:8009112000"]')).not.toBeNull();
  });

  it('los recursos sin teléfono verificado remiten a la Línea de la Vida', () => {
    const card = resourceCard(recursos.recursos.find((r) => r.id === 'cruz-del-sur'));
    expect(card.textContent).toMatch(/Teléfono por confirmar/);
    expect(card.textContent).toMatch(/pendientes de verificar/);
  });
});

describe('ayuda.html', async () => {
  const { readFileSync } = await import('node:fs');
  const { resolve } = await import('node:path');
  const html = readFileSync(resolve(import.meta.dirname, '../../src/pages/ayuda.html'), 'utf8');

  it('las líneas nacionales del HTML coinciden con recursos.json (funcionan sin JavaScript)', () => {
    const { nacionales } = splitResources(recursos.recursos);
    for (const r of nacionales) expect(html).toContain(`href="${telHref(r.phone)}"`);
  });
});
