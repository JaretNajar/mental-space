/** Lógica de la página de Inicio: saludo, frase del día y check-in de ánimo. */

export function getGreeting(hour) {
  if (hour >= 5 && hour < 12) return 'Buenos días';
  if (hour >= 12 && hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

const GREETING_ENDINGS = {
  teen: 'qué bueno verte por aquí',
  young: 'este espacio es para ti',
  adult: 'date un momento para ti',
  senior: 'qué gusto tenerle por aquí',
};

/** Saludo completo según la hora y el grupo de edad. */
export function greetingFor(hour, group = null) {
  return `${getGreeting(hour)}, ${GREETING_ENDINGS[group] ?? 'qué bueno que estás aquí'}.`;
}

/** Sección "Pensado para ti" de Inicio: temas destacados y un extra por grupo (SPEC tabla 4). */
export const FOR_YOU = {
  teen: {
    titulo: 'Pensado para ti (12 a 17 años)',
    temas: ['ciberacoso', 'autoestima', 'estres'],
    extra: {
      texto: 'Recuerda: si algo te preocupa, habla con un adulto de confianza.',
      href: '/pages/consejos.html#adulto-confianza',
      enlace: 'Cómo buscar a un adulto de confianza',
    },
  },
  young: {
    titulo: 'Pensado para ti (18 a 29 años)',
    temas: ['ansiedad', 'estres', 'autoestima'],
    extra: {
      texto:
        'Técnica rápida para una crisis de ansiedad: inhala en 4 tiempos, exhala en 6 y nombra 5 cosas que ves.',
      href: '/pages/aprende.html#ansiedad',
      enlace: 'Más sobre la ansiedad',
    },
  },
  adult: {
    titulo: 'Pensado para ti (30 a 59 años)',
    temas: ['burnout', 'sueno', 'duelo'],
    extra: {
      texto:
        'Cada hora de trabajo, toma una pausa de 2 minutos: levántate, estírate y mira a lo lejos.',
      href: '/pages/consejos.html#pausa-activa',
      enlace: 'Tips para pausas en el trabajo',
    },
  },
  senior: {
    titulo: 'Pensado para usted (60 años o más)',
    temas: ['duelo', 'sueno', 'depresion'],
    extra: {
      texto: 'Mantener el contacto con familia y amistades cuida su ánimo y su memoria.',
      href: '/pages/consejos.html#familia',
      enlace: 'Ideas para mantenerse en contacto',
    },
  },
};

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
    enlace: { href: '/pages/herramientas.html#anclaje', texto: 'Probar el anclaje 5-4-3-2-1' },
  },
  {
    id: 'ansioso',
    emoji: '😟',
    label: 'Ansioso/a',
    mensaje: 'Vamos despacio. Prueba respirar lento: inhala en 4 tiempos y exhala en 6.',
    enlace: { href: '/pages/herramientas.html#respiracion', texto: 'Probar respiración guiada' },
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
