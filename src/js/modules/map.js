/**
 * Mapa de Oaxaca con Leaflet y OpenStreetMap (sin API key).
 * Leaflet se carga solo en la página de ayuda. Si no hay internet, el mapa muestra un
 * aviso y la lista de recursos sigue funcionando.
 */
export const OAXACA_CENTER = [17.0, -96.6];
export const OAXACA_ZOOM = 7;

export async function initMap(container, { regiones, recursos, onSelectRegion }) {
  if (!container) return null;
  const [{ default: L }] = await Promise.all([
    import('leaflet'),
    import('leaflet/dist/leaflet.css'),
  ]);

  const map = L.map(container, {
    center: OAXACA_CENTER,
    zoom: OAXACA_ZOOM,
    scrollWheelZoom: false, // evita que el mapa "atrape" el scroll de la página
  });

  const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution:
      '&copy; colaboradores de <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);

  let tileErrors = 0;
  tiles.on('tileerror', () => {
    tileErrors += 1;
    if (tileErrors === 3) container.dataset.offline = 'true';
  });

  // Zonas aproximadas de cada región (círculos), para filtrar la lista al tocarlas.
  const regionLayers = new Map();
  for (const region of regiones) {
    const layer = L.circle(region.centro, {
      radius: 28000,
      color: '#3d6b5a',
      weight: 2,
      fillColor: '#a4c3b2',
      fillOpacity: 0.35,
    })
      .addTo(map)
      .bindTooltip(region.nombre, { direction: 'top' })
      .on('click', () => onSelectRegion?.(region.id));
    regionLayers.set(region.id, layer);
  }

  // Recursos con coordenadas verificadas (los pendientes no se dibujan para no ubicarlos mal).
  for (const r of recursos.filter((x) => typeof x.lat === 'number' && typeof x.lng === 'number')) {
    L.circleMarker([r.lat, r.lng], { radius: 8, color: '#a63d25', fillOpacity: 0.9 })
      .addTo(map)
      .bindPopup(
        `<strong>${escapeHtml(r.name)}</strong>${r.phone ? `<br>${escapeHtml(r.phone)}` : ''}`,
      );
  }

  return {
    map,
    focusRegion(id) {
      regionLayers.forEach((layer, key) =>
        layer.setStyle({ fillOpacity: key === id ? 0.7 : 0.25, weight: key === id ? 3 : 1 }),
      );
      const layer = regionLayers.get(id);
      if (layer) map.flyTo(layer.getLatLng(), 8, { duration: 0.6 });
      else map.flyTo(OAXACA_CENTER, OAXACA_ZOOM, { duration: 0.6 });
    },
  };
}

function escapeHtml(text) {
  return String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
}
