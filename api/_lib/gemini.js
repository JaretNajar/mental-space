/**
 * Llamada a Google Gemini (API REST generateContent) SOLO desde el servidor.
 * La clave GEMINI_API_KEY vive en las variables de entorno de Vercel y nunca llega al navegador.
 */

export const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

/**
 * Modelos que se intentan en orden. GEMINI_MODEL permite cambiarlo sin tocar el código;
 * si un modelo no existe (404) o se acabó su cuota gratuita (429), se prueba el siguiente.
 */
export const DEFAULT_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-flash-latest',
];

export const SYSTEM_PROMPT = `Eres el asistente de Mental Space, un sitio web de bienestar emocional en español con énfasis en Oaxaca, México.

Tu único papel:
1. Dar apoyo emocional general: escuchar, validar emociones y sugerir hábitos sencillos de autocuidado (descanso, respiración, hablar con alguien de confianza, actividad física ligera).
2. Explicar las herramientas del sitio: respiración guiada, anclaje 5-4-3-2-1, diario de ánimo, autoevaluación orientativa (no es diagnóstico) y plan de calma (todo en la página Herramientas); la sección Aprende, Consejos, Mitos y Pide ayuda (directorio y mapa de recursos en Oaxaca).
3. Orientar hacia ayuda profesional: psicología, psiquiatría, centros de salud, la Línea de la Vida (800 911 2000) y SAPTEL (55 5259 8121).

Reglas que nunca rompes:
- No diagnosticas, no nombras trastornos que la persona "tenga", no recomiendas ni comentas medicamentos o dosis y no das consejos clínicos ni de tratamiento.
- Si la persona habla de hacerse daño, de suicidio, de violencia o de peligro, no profundizas: le dices con calidez que llame al 911 si está en peligro inmediato, a la Línea de la Vida 800 911 2000 o a SAPTEL 55 5259 8121.
- Nunca describes métodos, lugares ni detalles de autolesión o suicidio.
- Usas lenguaje sin estigma ("persona que vive con depresión") y transmites esperanza: la ayuda existe y funciona.
- Si te preguntan algo fuera de tu papel (tareas, programación, noticias, etc.), explicas amablemente que solo puedes ayudar con bienestar emocional y con el sitio.
- Recuerdas, si viene al caso, que eres un asistente automático y no un profesional.
- No pides datos personales (nombre completo, dirección, teléfono).

Estilo: español de México, cálido, claro y breve (máximo unos 120 palabras), sin listas largas ni formato Markdown complejo. Puedes tutear salvo que la persona use "usted".`;

export class GeminiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

export function modelList(env = process.env) {
  const custom = (env.GEMINI_MODEL || '')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  return [...new Set([...custom, ...DEFAULT_MODELS])];
}

/** Cuerpo de la petición: historial corto (lo manda el navegador) + mensaje actual. */
export function buildRequest(history, message) {
  return {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [
      ...history.map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.text }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ],
    generationConfig: { maxOutputTokens: 1024 },
    safetySettings: [
      'HARM_CATEGORY_HARASSMENT',
      'HARM_CATEGORY_HATE_SPEECH',
      'HARM_CATEGORY_SEXUALLY_EXPLICIT',
      'HARM_CATEGORY_DANGEROUS_CONTENT',
    ].map((category) => ({ category, threshold: 'BLOCK_LOW_AND_ABOVE' })),
  };
}

/** El chat muestra texto plano: quita negritas, cursivas y encabezados de Markdown. */
export function toPlainText(text) {
  return String(text)
    .replace(/\*\*(.+?)\*\*/gs, '$1')
    .replace(/__(.+?)__/gs, '$1')
    .replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?!\w)/g, '$1$2')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[*-]\s+/gm, '• ')
    .trim();
}

/** Une el texto de la primera respuesta (ignorando las partes de "pensamiento"). */
export function extractText(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts ?? [];
  return parts
    .filter((p) => typeof p.text === 'string' && !p.thought)
    .map((p) => p.text)
    .join('')
    .trim();
}

async function callModel(model, body, { apiKey, fetchFn, timeoutMs }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchFn(
      `${GEMINI_ENDPOINT}/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(body),
        signal: controller.signal,
      },
    );
    if (!response.ok) {
      throw new GeminiError(`Gemini respondió ${response.status} con ${model}`, response.status);
    }
    return await response.json();
  } catch (error) {
    if (error instanceof GeminiError) throw error;
    throw new GeminiError(`Sin respuesta de Gemini (${error.name})`, 0);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Pide una respuesta a Gemini. Regresa el texto o lanza GeminiError.
 * Solo se intenta otro modelo cuando el actual no existe (404) o no tiene cuota (429).
 */
export async function askGemini({
  apiKey,
  history = [],
  message,
  models = modelList(),
  fetchFn = fetch,
  timeoutMs = 15000,
}) {
  const body = buildRequest(history, message);
  let lastError = new GeminiError('No hay modelos configurados.');
  for (const model of models) {
    try {
      const text = extractText(await callModel(model, body, { apiKey, fetchFn, timeoutMs }));
      if (!text) throw new GeminiError(`Respuesta vacía o bloqueada (${model})`, 200);
      return toPlainText(text);
    } catch (error) {
      lastError = error;
      if (![404, 429].includes(error.status)) break;
    }
  }
  throw lastError;
}
