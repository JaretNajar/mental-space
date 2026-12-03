/**
 * Utilidades para crear elementos del DOM de forma segura.
 * Siempre usamos textContent (nunca innerHTML con datos), así evitamos inyección de HTML.
 */
export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of [].concat(children)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

/** Enlace a una fuente externa que se abre en otra pestaña. */
export function sourceLink(fuente, prefix = 'Fuente: ') {
  return el('p', { class: 'source' }, [
    prefix,
    el('a', {
      href: fuente.url,
      target: '_blank',
      rel: 'noopener noreferrer',
      text: fuente.nombre,
    }),
  ]);
}
