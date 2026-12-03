/** Confeti suave para celebrar logros. No se muestra si el usuario pidió menos movimiento. */
const COLORS = ['#6b9080', '#a4c3b2', '#9d8ec7', '#8eb8e5', '#e07a5f', '#f2cc8f'];

export function confetti(pieces = 40) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div');
  layer.className = 'confetti';
  layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < pieces; i += 1) {
    const piece = document.createElement('span');
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = COLORS[i % COLORS.length];
    piece.style.animationDelay = `${Math.random() * 0.6}s`;
    piece.style.setProperty('--drift', `${(Math.random() - 0.5) * 160}px`);
    layer.append(piece);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 3500);
}
