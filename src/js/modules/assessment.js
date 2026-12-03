/**
 * Autoevaluación de bienestar ORIENTATIVA (no es un diagnóstico ni una escala clínica).
 * 8 preguntas sobre las últimas 2 semanas, cada una de 0 a 3 puntos.
 */
export const QUESTIONS = [
  'Me he sentido con poca energía o muy cansado/a.',
  'He tenido problemas para dormir o he dormido demasiado.',
  'Me he sentido triste, decaído/a o sin esperanza.',
  'He perdido el interés en cosas que antes disfrutaba.',
  'Me he sentido nervioso/a, preocupado/a o con los nervios de punta.',
  'Me ha costado relajarme o dejar de pensar en mis problemas.',
  'Me ha costado concentrarme en la escuela, el trabajo o la casa.',
  'Me he sentido solo/a o sin nadie con quien hablar.',
];

export const OPTIONS = [
  { value: 0, label: 'Nunca' },
  { value: 1, label: 'Algunos días' },
  { value: 2, label: 'Más de la mitad de los días' },
  { value: 3, label: 'Casi todos los días' },
];

export const MAX_SCORE = QUESTIONS.length * 3;

export const LEVELS = {
  bajo: {
    titulo: 'Tu bienestar parece estable',
    texto:
      'Parece que en estas semanas te has sentido bastante bien. Sigue cuidando tus hábitos: dormir, moverte y convivir con personas que quieres.',
    enlace: { href: '/pages/consejos.html', texto: 'Ver consejos para mantenerte bien' },
  },
  medio: {
    titulo: 'Algunas cosas te están pesando',
    texto:
      'Has tenido varios días difíciles. Prueba las herramientas de respiración y anclaje, y platica con alguien de confianza. Si esto sigue igual, considera hablar con un profesional.',
    enlace: { href: '/pages/aprende.html', texto: 'Aprender sobre estrés y ansiedad' },
  },
  alto: {
    titulo: 'Mereces apoyo ahora',
    texto:
      'Tus respuestas muestran que la estás pasando muy mal. No tienes que con todo tú solo/a: hablar con un profesional puede ayudarte mucho. Las líneas de abajo son gratuitas y atienden las 24 horas.',
    enlace: { href: '/pages/ayuda.html', texto: 'Ver todas las opciones de ayuda' },
    mostrarAyuda: true,
  },
};

/** Suma las respuestas. Regresa null si falta alguna o si hay valores fuera de rango. */
export function scoreAnswers(answers) {
  if (!Array.isArray(answers) || answers.length !== QUESTIONS.length) return null;
  let total = 0;
  for (const answer of answers) {
    const value = Number(answer);
    if (!Number.isInteger(value) || value < 0 || value > 3) return null;
    total += value;
  }
  return total;
}

export function levelFor(score) {
  if (score >= 16) return 'alto';
  if (score >= 8) return 'medio';
  return 'bajo';
}
