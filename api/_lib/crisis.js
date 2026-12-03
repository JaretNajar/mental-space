/**
 * Filtro de crisis del chatbot (SPEC.md, regla 9.8). Se ejecuta ANTES de llamar a la IA:
 * si el mensaje contiene una palabra o frase de riesgo, el servidor no llama a la IA y
 * responde con un mensaje empático fijo y las líneas de ayuda.
 *
 * La lista es intencionalmente amplia: un falso positivo solo muestra las líneas de ayuda,
 * mientras que un falso negativo podría dejar sola a una persona en riesgo.
 */

/** Minúsculas, sin acentos ni signos, con espacios simples: "¡Me QUIERO morír!" → "me quiero morir". */
export function normalize(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9ñ]+/g, ' ')
    .trim();
}

/** Raíces que se buscan dentro de cualquier palabra (suicidio, suicidarme, autolesionarme…). */
const STEMS = ['suicid', 'autolesi', 'automutil', 'autoles'];

/** Frases que se buscan como palabras completas, ya normalizadas. */
const PHRASES = [
  'matarme',
  'me quiero matar',
  'me voy a matar',
  'quitarme la vida',
  'quitarme mi vida',
  'acabar con mi vida',
  'terminar con mi vida',
  'terminar con todo',
  'acabar con todo',
  'quiero morir',
  'quiero morirme',
  'me quiero morir',
  'quisiera morir',
  'quisiera morirme',
  'deseo morir',
  'prefiero morir',
  'prefiero estar muerto',
  'prefiero estar muerta',
  'mejor muerto',
  'mejor muerta',
  'estaria mejor muerto',
  'estaria mejor muerta',
  'no quiero vivir',
  'no quiero seguir viviendo',
  'ya no quiero vivir',
  'no vale la pena vivir',
  'no tiene sentido vivir',
  'no le veo sentido a la vida',
  'ya no quiero estar aqui',
  'ya no quiero existir',
  'desaparecer para siempre',
  'dejar de existir',
  'hacerme dano',
  'me hago dano',
  'lastimarme',
  'me lastimo',
  'cortarme',
  'me corto',
  'me estoy cortando',
  'tomarme todas las pastillas',
  'sobredosis',
  'colgarme',
  'aventarme',
  'tirarme de',
  'despedirme de todos',
  'carta de despedida',
  'nadie me extranaria',
  'kill myself',
  'want to die',
  'end my life',
  'self harm',
];

const PHRASE_PATTERNS = PHRASES.map((p) => new RegExp(`(^| )${p}($| )`));

/** true si el texto contiene alguna señal de riesgo. */
export function detectCrisis(text) {
  const clean = normalize(text);
  if (!clean) return false;
  if (STEMS.some((stem) => clean.includes(stem))) return true;
  return PHRASE_PATTERNS.some((pattern) => pattern.test(clean));
}

export const CRISIS_LINES = [
  { nombre: 'Emergencias', telefono: '911', tel: '911' },
  { nombre: 'Línea de la Vida (24 h, gratuita)', telefono: '800 911 2000', tel: '8009112000' },
  { nombre: 'SAPTEL (24 h)', telefono: '55 5259 8121', tel: '5552598121' },
];

/** Mensaje fijo (no lo escribe la IA). */
export const CRISIS_REPLY =
  'Gracias por contarme cómo te sientes. Lo que estás viviendo importa y no tienes que ' +
  'enfrentarlo a solas. Yo soy un asistente automático y no puedo darte la ayuda que mereces ' +
  'ahora, pero hay personas preparadas para escucharte en este momento, de forma gratuita y ' +
  'confidencial. Si estás en peligro inmediato, llama al 911. También puedes llamar a la ' +
  'Línea de la Vida al 800 911 2000 o a SAPTEL al 55 5259 8121, las 24 horas. Si puedes, ' +
  'busca también a alguien de confianza que esté cerca de ti.';
