/** Lógica de la página de Inicio: saludo, frase del día y check-in de ánimo. */

export function getGreeting(hour) {
  if (hour >= 5 && hour < 12) return 'Buenos días';
  if (hour >= 12 && hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

/** Número de día desde 1970 en hora local: cambia una vez al día. */
export function dayNumber(date) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

/** Frase del día determinista: todos ven la misma frase el mismo día. */
export function quoteOfDay(quotes, date = new Date()) {
  if (!quotes.length) return null;
  return quotes[dayNumber(date) % quotes.length];
}

export const MOODS = [
  {
    id: 'muy-bien',
    emoji: '😄',
    label: 'Muy bien',
    mensaje: '¡Qué gusto! Aprovecha y anota algo por lo que te sientas agradecido/a hoy.',
    enlace: { href: '/pages/consejos.html#gratitud', texto: 'Ver consejo de gratitud' },
  },
  {
    id: 'bien',
    emoji: '🙂',
    label: 'Bien',
    mensaje: 'Me alegra. Un pequeño hábito puede ayudarte a mantener ese ánimo.',
    enlace: { href: '/pages/consejos.html', texto: 'Ver consejos' },
  },
  {
    id: 'regular',
    emoji: '😐',
    label: 'Más o menos',
    mensaje:
      'Está bien tener días así. El ejercicio de anclaje 5-4-3-2-1 te puede ayudar a volver al presente.',
    enlace: { href: '/pages/herramientas.html', texto: 'Ir a herramientas' },
  },
  {
    id: 'ansioso',
    emoji: '😟',
    label: 'Ansioso/a',
    mensaje: 'Vamos despacio. Prueba respirar lento: inhala en 4 tiempos y exhala en 6.',
    enlace: { href: '/pages/herramientas.html', texto: 'Probar respiración guiada' },
  },
  {
    id: 'triste',
    emoji: '😢',
    label: 'Triste',
    mensaje:
      'Gracias por decirlo. Hablar con alguien de confianza ayuda, y no tienes que pasar por esto solo/a.',
    enlace: { href: '/pages/ayuda.html', texto: 'Ver opciones de ayuda' },
    mostrarLineas: true,
  },
];

export function suggestionFor(moodId) {
  return MOODS.find((mood) => mood.id === moodId) ?? null;
}
