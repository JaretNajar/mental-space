/**
 * Botón flotante "Necesito ayuda ahora". Abre un modal con 911, Línea de la Vida y SAPTEL.
 * Atajo de teclado: Alt + H. Se usa <dialog>, que ya atrapa el foco y se cierra con Escape.
 */
export function isHelpShortcut(event) {
  // event.code no cambia con la distribución del teclado ni con Option en Mac.
  return event.altKey && !event.ctrlKey && !event.metaKey && event.code === 'KeyH';
}

export function openDialog(dialog) {
  if (!dialog || dialog.open) return;
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}

export function closeDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
}

export function initCrisisButton(root = document) {
  const dialog = root.querySelector('[data-crisis-dialog]');
  const openers = root.querySelectorAll('[data-crisis-open]');
  if (!dialog) return null;

  openers.forEach((button) => button.addEventListener('click', () => openDialog(dialog)));

  // Cerrar al hacer clic fuera del contenido (en el fondo oscuro).
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog(dialog);
  });

  root.addEventListener('keydown', (event) => {
    if (isHelpShortcut(event)) {
      event.preventDefault();
      openDialog(dialog);
    }
  });

  return dialog;
}
