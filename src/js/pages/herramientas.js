/**
 * Página Herramientas: respiración, anclaje, diario de ánimo, autoevaluación y plan de calma.
 * Todo funciona en el navegador; nada se envía a un servidor.
 */
import { initBreathing } from '../modules/breathing.js';
import { initGrounding } from '../modules/grounding.js';
import {
  MOOD_LABELS,
  MOOD_EMOJI,
  EMOTIONS,
  NOTE_MAX,
  createEntry,
  sanitizeEntries,
  dailySeries,
  currentStreak,
  toCSV,
  dayKey,
} from '../modules/moodTracker.js';
import { QUESTIONS, OPTIONS, LEVELS, scoreAnswers, levelFor } from '../modules/assessment.js';
import {
  PLAN_FIELDS,
  FIELD_MAX,
  sanitizePlan,
  isEmptyPlan,
  planToText,
} from '../modules/calmPlan.js';
import { getJSON, setJSON, removeItem, KEYS } from '../services/storage.js';
import { el } from '../utils/dom.js';
import { renderHelpLines } from '../utils/helpLines.js';
import { downloadText } from '../utils/download.js';
import { confetti } from '../utils/confetti.js';
import { initReveal } from '../modules/reveal.js';
import { initChatbot } from '../modules/chatbot.js';
import { isValidCode, newCode, mergeEntries } from '../modules/moodSync.js';
import { getMoodRemote, postMoodRemote, deleteMoodRemote } from '../services/api.js';
import { getItem, setItem } from '../services/storage.js';

/* ------------------------------ Diario de ánimo ------------------------------ */

const loadEntries = () => sanitizeEntries(getJSON(KEYS.mood, []));
const saveEntries = (entries) => setJSON(KEYS.mood, entries);

let chart = null;

/** Chart.js se carga solo cuando hace falta, así la página abre más rápido. */
async function drawChart(canvas, entries, days) {
  const {
    Chart,
    LineController,
    LineElement,
    PointElement,
    LinearScale,
    CategoryScale,
    Tooltip,
    Filler,
  } = await import('chart.js');
  Chart.register(
    LineController,
    LineElement,
    PointElement,
    LinearScale,
    CategoryScale,
    Tooltip,
    Filler,
  );

  const styles = getComputedStyle(document.documentElement);
  const color = (name) => styles.getPropertyValue(name).trim();
  const { labels, values } = dailySeries(entries, days);

  chart?.destroy();
  chart = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Ánimo promedio',
          data: values,
          spanGaps: true,
          tension: 0.35,
          borderColor: color('--color-primary-strong'),
          backgroundColor: color('--color-surface-alt'),
          pointBackgroundColor: color('--color-primary-strong'),
          pointRadius: days <= 7 ? 5 : 3,
          fill: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : undefined,
      scales: {
        y: {
          min: 1,
          max: 5,
          ticks: {
            stepSize: 1,
            color: color('--color-text-muted'),
            callback: (v) => MOOD_EMOJI[v] ?? '',
          },
          grid: { color: color('--color-border') },
        },
        x: { ticks: { color: color('--color-text-muted') }, grid: { display: false } },
      },
      plugins: {
        tooltip: {
          callbacks: {
            label: (ctx) => `Ánimo: ${ctx.parsed.y} (${MOOD_LABELS[Math.round(ctx.parsed.y)]})`,
          },
        },
      },
    },
  });
}

function initMoodTracker(root = document) {
  const form = root.querySelector('[data-mood-form]');
  if (!form) return;
  const emotionSelect = form.querySelector('[data-mood-emotion]');
  const note = form.querySelector('[data-mood-note]');
  const counter = form.querySelector('[data-mood-counter]');
  const message = form.querySelector('[data-mood-message]');
  const list = root.querySelector('[data-mood-list]');
  const empty = root.querySelector('[data-mood-empty]');
  const streakOut = root.querySelector('[data-mood-streak]');
  const canvas = root.querySelector('[data-mood-chart]');
  const rangeButtons = root.querySelectorAll('[data-mood-range]');
  const exportButton = root.querySelector('[data-mood-export]');
  const clearButton = root.querySelector('[data-mood-clear]');
  let range = 7;

  emotionSelect.append(...EMOTIONS.map((e) => el('option', { value: e, text: e })));
  note.maxLength = NOTE_MAX;
  const updateCounter = () => (counter.textContent = `${note.value.length}/${NOTE_MAX}`);
  note.addEventListener('input', updateCounter);
  updateCounter();

  const render = () => {
    const entries = loadEntries();
    const recent = [...entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
    list.replaceChildren(
      ...recent.map((e) =>
        el('li', { class: 'mood-entry' }, [
          el('span', {
            class: 'mood-entry__emoji',
            'aria-hidden': 'true',
            text: MOOD_EMOJI[e.mood],
          }),
          el('span', { class: 'mood-entry__text' }, [
            el('strong', { text: `${MOOD_LABELS[e.mood]}${e.emotion ? ` · ${e.emotion}` : ''}` }),
            el('span', {
              class: 'mood-entry__date',
              text: new Date(e.createdAt).toLocaleString('es-MX', {
                dateStyle: 'medium',
                timeStyle: 'short',
              }),
            }),
            e.note ? el('span', { text: e.note }) : null,
          ]),
        ]),
      ),
    );
    const hasEntries = entries.length > 0;
    empty.hidden = hasEntries;
    exportButton.disabled = !hasEntries;
    clearButton.disabled = !hasEntries;
    const streak = currentStreak(entries);
    streakOut.textContent = streak
      ? `Llevas ${streak} ${streak === 1 ? 'día' : 'días'} seguidos registrando tu ánimo.`
      : '';
    drawChart(canvas, entries, range).catch(() => {
      canvas.replaceWith(el('p', { text: 'No se pudo cargar la gráfica.' }));
    });
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    try {
      const entries = loadEntries();
      const before = currentStreak(entries);
      entries.push(
        createEntry({
          mood: data.get('mood'),
          emotion: data.get('emotion') ?? '',
          note: data.get('note') ?? '',
        }),
      );
      saveEntries(entries);
      const after = currentStreak(entries);
      message.textContent = 'Guardado en este dispositivo. ¡Gracias por darte este momento!';
      if (after >= 7 && before < 7) {
        message.textContent =
          '🎉 ¡7 días seguidos registrando tu ánimo! Cuidarte también es constancia.';
        confetti();
      }
      form.reset();
      updateCounter();
      render();
    } catch (error) {
      message.textContent = error.message;
    }
  });

  rangeButtons.forEach((button) =>
    button.addEventListener('click', () => {
      range = Number(button.dataset.moodRange);
      rangeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      render();
    }),
  );

  exportButton.addEventListener('click', () => {
    downloadText(
      `diario-de-animo-${dayKey(new Date())}.csv`,
      toCSV(loadEntries()),
      'text/csv;charset=utf-8',
    );
  });

  // Borrar todo pide una segunda confirmación en el mismo botón (sin ventanas emergentes).
  let confirmTimer = null;
  clearButton.addEventListener('click', () => {
    if (clearButton.dataset.confirm !== 'true') {
      clearButton.dataset.confirm = 'true';
      clearButton.textContent = '¿Seguro? Toca otra vez para borrar todo';
      confirmTimer = setTimeout(() => {
        clearButton.dataset.confirm = 'false';
        clearButton.textContent = 'Borrar todo';
      }, 5000);
      return;
    }
    clearTimeout(confirmTimer);
    removeItem(KEYS.mood);
    clearButton.dataset.confirm = 'false';
    clearButton.textContent = 'Borrar todo';
    message.textContent = 'Se borró tu diario de este dispositivo.';
    render();
  });

  // Si cambia el tema, la gráfica se vuelve a dibujar con los colores nuevos.
  new MutationObserver(render).observe(document.documentElement, {
    attributeFilter: ['data-theme'],
  });
  render();
  return { render };
}

/* ------------------------- Sincronización anónima ------------------------- */

export function initMoodSync(root = document, { onChange = () => {}, api = {} } = {}) {
  const box = root.querySelector('[data-sync]');
  if (!box) return null;
  const { get = getMoodRemote, post = postMoodRemote, remove = deleteMoodRemote } = api;
  const status = box.querySelector('[data-sync-status]');
  const off = box.querySelector('[data-sync-off]');
  const on = box.querySelector('[data-sync-on]');
  const codeOut = box.querySelector('[data-sync-code]');
  const join = box.querySelector('[data-sync-join]');

  const getCode = () => {
    const code = getItem(KEYS.syncCode);
    return isValidCode(code) ? code : null;
  };
  const show = () => {
    const code = getCode();
    off.hidden = Boolean(code);
    on.hidden = !code;
    codeOut.textContent = code ?? '';
  };
  const run = async (working, action) => {
    status.textContent = working;
    box.querySelectorAll('button').forEach((b) => (b.disabled = true));
    try {
      status.textContent = await action();
    } catch (error) {
      status.textContent = `No se pudo completar: ${error.message}`;
    } finally {
      box.querySelectorAll('button').forEach((b) => (b.disabled = false));
      show();
    }
  };
  const push = async (code) => {
    const entries = loadEntries();
    if (entries.length) await post(code, entries);
    return entries.length;
  };
  const pull = async (code) => {
    const remote = sanitizeEntries(await get(code));
    saveEntries(mergeEntries(loadEntries(), remote));
    onChange();
    return remote.length;
  };

  box.querySelector('[data-sync-create]').addEventListener('click', () =>
    run('Creando tu código…', async () => {
      const code = newCode();
      const sent = await push(code);
      setItem(KEYS.syncCode, code);
      return `Listo. Se subieron ${sent} registros. Guarda tu código.`;
    }),
  );
  box
    .querySelector('[data-sync-push]')
    .addEventListener('click', () =>
      run('Subiendo…', async () => `Se subieron ${await push(getCode())} registros.`),
    );
  box
    .querySelector('[data-sync-pull]')
    .addEventListener('click', () =>
      run('Trayendo registros…', async () => `Se trajeron ${await pull(getCode())} registros.`),
    );
  box.querySelector('[data-sync-copy]').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(getCode());
      status.textContent = 'Código copiado.';
    } catch {
      status.textContent = 'Selecciona el código y cópialo manualmente.';
    }
  });
  box.querySelector('[data-sync-delete]').addEventListener('click', () =>
    run('Borrando de la nube…', async () => {
      await remove(getCode());
      removeItem(KEYS.syncCode);
      return 'Se borraron tus registros de la nube. Tu diario sigue en este dispositivo.';
    }),
  );
  join.addEventListener('submit', (event) => {
    event.preventDefault();
    const code = String(new FormData(join).get('code') ?? '')
      .trim()
      .toLowerCase();
    if (!isValidCode(code)) {
      status.textContent = 'Ese código no es válido. Revisa que esté completo.';
      return;
    }
    run('Conectando…', async () => {
      const count = await pull(code);
      setItem(KEYS.syncCode, code);
      join.reset();
      return `Código guardado. Se trajeron ${count} registros.`;
    });
  });

  show();
  return { show };
}

/* ------------------------------ Autoevaluación ------------------------------ */

export function renderAssessmentResult(level) {
  const info = LEVELS[level];
  return [
    el('h3', { text: info.titulo }),
    el('p', { text: info.texto }),
    info.mostrarAyuda ? renderHelpLines('Puedes llamar ahora, es gratis y confidencial:') : null,
    el('a', { class: 'btn btn--primary', href: info.enlace.href, text: info.enlace.texto }),
    el('p', { class: 'disclaimer', text: 'Recuerda: esto no es un diagnóstico.' }),
  ].filter(Boolean);
}

function initAssessment(root = document) {
  const form = root.querySelector('[data-assessment]');
  if (!form) return;
  const result = root.querySelector('[data-assessment-result]');
  const error = form.querySelector('[data-assessment-error]');
  const list = form.querySelector('[data-assessment-questions]');

  list.replaceChildren(
    ...QUESTIONS.map((question, i) =>
      el('li', {}, [
        el('fieldset', { class: 'question' }, [
          el('legend', { text: `${i + 1}. ${question}` }),
          el(
            'div',
            { class: 'question__options' },
            OPTIONS.map((o) =>
              el('label', { class: 'option' }, [
                el('input', {
                  type: 'radio',
                  name: `q${i}`,
                  value: String(o.value),
                  required: true,
                }),
                el('span', { text: o.label }),
              ]),
            ),
          ),
        ]),
      ]),
    ),
  );

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const answers = QUESTIONS.map((_, i) => data.get(`q${i}`));
    const score = answers.includes(null) ? null : scoreAnswers(answers);
    if (score === null) {
      error.textContent = 'Responde todas las preguntas para ver tu resultado.';
      return;
    }
    error.textContent = '';
    const level = levelFor(score);
    result.dataset.level = level;
    result.replaceChildren(...renderAssessmentResult(level));
    result.hidden = false;
    result.focus();
    result.scrollIntoView({ block: 'start' });
  });

  form.addEventListener('reset', () => {
    result.hidden = true;
    error.textContent = '';
  });
}

/* ------------------------------ Plan de calma ------------------------------ */

function initCalmPlan(root = document) {
  const form = root.querySelector('[data-plan]');
  if (!form) return;
  const status = form.querySelector('[data-plan-status]');
  const fields = form.querySelector('[data-plan-fields]');
  const saved = sanitizePlan(getJSON(KEYS.calmPlan, {}));

  fields.replaceChildren(
    ...PLAN_FIELDS.map((f) =>
      el('div', { class: 'field' }, [
        el('label', { for: `plan-${f.id}`, text: f.titulo }),
        el('p', { class: 'hint', id: `plan-${f.id}-hint`, text: f.ayuda }),
        el('textarea', {
          id: `plan-${f.id}`,
          name: f.id,
          rows: '3',
          maxlength: String(FIELD_MAX),
          'aria-describedby': `plan-${f.id}-hint`,
        }),
      ]),
    ),
  );
  PLAN_FIELDS.forEach((f) => (form.elements[f.id].value = saved[f.id]));

  const read = () => sanitizePlan(Object.fromEntries(new FormData(form)));

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    setJSON(KEYS.calmPlan, read());
    status.textContent = 'Tu plan se guardó en este dispositivo.';
  });
  form.querySelector('[data-plan-download]').addEventListener('click', () => {
    const plan = read();
    if (isEmptyPlan(plan)) {
      status.textContent = 'Escribe algo en tu plan antes de descargarlo.';
      return;
    }
    downloadText('mi-plan-de-calma.txt', planToText(plan));
  });
  form.querySelector('[data-plan-print]').addEventListener('click', () => {
    document.body.classList.add('printing-plan');
    window.print();
    document.body.classList.remove('printing-plan');
  });
}

initBreathing();
initGrounding();
const tracker = initMoodTracker();
initMoodSync(document, { onChange: () => tracker?.render() });
initAssessment();
initCalmPlan();
initChatbot();
initReveal();
