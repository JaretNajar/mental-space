/**
 * Punto de entrada de todas las páginas.
 * Carga estilos y fuentes (alojadas en el propio sitio, sin Google Fonts) e inicia los módulos globales.
 */
import '@fontsource-variable/nunito';
import '@fontsource-variable/inter';
import '../css/main.css';

import { initTheme } from './modules/theme.js';
import { initFontSize } from './modules/fontSize.js';
import { initNavbar } from './modules/navbar.js';
import { initCrisisButton } from './modules/crisisButton.js';
import { initReveal } from './modules/reveal.js';
import { initAgeGate } from './modules/ageGate.js';
import { registerServiceWorker, initInstallButton, initOfflineNotice } from './modules/pwa.js';

initTheme();
initFontSize();
initNavbar();
initCrisisButton();
initAgeGate();
initInstallButton();
initOfflineNotice();
registerServiceWorker();
initReveal();

document.querySelectorAll('[data-year]').forEach((el) => {
  el.textContent = String(new Date().getFullYear());
});
