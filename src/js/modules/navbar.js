/**
 * Menú hamburguesa para celular: abre y cierra el menú, actualiza aria-expanded
 * y se cierra con Escape o al cambiar a pantalla grande.
 */
const DESKTOP_QUERY = '(min-width: 1280px)';

export function initNavbar(root = document) {
  const navbar = root.querySelector('[data-navbar]');
  const toggle = root.querySelector('[data-nav-toggle]');
  const label = root.querySelector('[data-nav-toggle-label]');
  if (!navbar || !toggle) return null;

  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    navbar.classList.toggle('navbar--open', open);
    if (label) label.textContent = open ? 'Cerrar menú' : 'Abrir menú';
  };
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';

  toggle.addEventListener('click', () => setOpen(!isOpen()));

  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      setOpen(false);
      toggle.focus();
    }
  });

  const media = window.matchMedia?.(DESKTOP_QUERY);
  media?.addEventListener?.('change', (e) => e.matches && setOpen(false));

  return { setOpen, isOpen };
}
