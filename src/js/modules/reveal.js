/**
 * Aparición suave al hacer scroll (fade + 20 px) con IntersectionObserver.
 * Si el usuario pidió menos movimiento, o el navegador no lo soporta, todo se muestra de inmediato.
 */
export function initReveal(root = document) {
  const items = [...root.querySelectorAll('.reveal:not(.is-visible)')];
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach((item) => item.classList.add('is-visible'));
    return null;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.1 },
  );
  items.forEach((item) => observer.observe(item));
  return observer;
}
