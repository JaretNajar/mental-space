/** Lógica de la página Pide ayuda: enlaces tel:, tipos de recurso y filtros por región. */

export const TYPE_LABELS = {
  linea: 'Línea telefónica',
  centro: 'Centro de atención',
  hospital: 'Hospital',
  universidad: 'Clínica universitaria',
  organizacion: 'Institución',
};

/**
 * Convierte un teléfono escrito para personas en un enlace tel:.
 * "800 2222 668, opción 4" → "tel:8002222668" (la opción se marca ya en la llamada).
 */
export function telHref(phone) {
  if (!phone) return null;
  const number = String(phone)
    .split(/[,;(]/)[0]
    .replace(/[^\d+]/g, '');
  return number.length >= 3 ? `tel:${number}` : null;
}

export function splitResources(recursos) {
  return {
    nacionales: recursos.filter((r) => r.region === 'nacional'),
    oaxaca: recursos.filter((r) => r.region !== 'nacional'),
  };
}

export function filterByRegion(recursos, region = 'todas') {
  return region === 'todas' ? recursos : recursos.filter((r) => r.region === region);
}

export function regionName(regiones, id) {
  return regiones.find((r) => r.id === id)?.nombre ?? id;
}

export function isPendingVerification(recurso) {
  return !recurso.verified_at;
}
