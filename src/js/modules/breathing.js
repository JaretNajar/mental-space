/**
 * Respiración guiada. La lógica (qué fase toca en cada segundo) está separada de la
 * interfaz para poder probarla. El círculo crece al inhalar y se encoge al exhalar.
 */
export const PATTERNS = {
  caja: {
    nombre: 'Caja (4-4-4-4)',
    fases: [
      { tipo: 'inhala', texto: 'Inhala', segundos: 4 },
      { tipo: 'sosten', texto: 'Sostén', segundos: 4 },
      { tipo: 'exhala', texto: 'Exhala', segundos: 4 },
      { tipo: 'pausa', texto: 'Sostén', segundos: 4 },
    ],
  },
  478: {
    nombre: '4-7-8',
    fases: [
      { tipo: 'inhala', texto: 'Inhala por la nariz', segundos: 4 },
      { tipo: 'sosten', texto: 'Sostén', segundos: 7 },
      { tipo: 'exhala', texto: 'Exhala por la boca', segundos: 8 },
    ],
  },
  simple: {
    nombre: 'Simple (4-6)',
    fases: [
      { tipo: 'inhala', texto: 'Inhala', segundos: 4 },
      { tipo: 'exhala', texto: 'Exhala', segundos: 6 },
    ],
  },
};

export const DURATIONS = [1, 3, 5]; // minutos

export function cycleLength(patternId) {
  return PATTERNS[patternId].fases.reduce((sum, f) => sum + f.segundos, 0);
}

/** Fase que corresponde a cierto número de segundos desde que empezó el ejercicio. */
export function phaseAt(patternId, elapsedSeconds) {
  const { fases } = PATTERNS[patternId];
  let t = elapsedSeconds % cycleLength(patternId);
  for (let index = 0; index < fases.length; index += 1) {
    const fase = fases[index];
    if (t < fase.segundos) {
      return { ...fase, index, restante: Math.ceil(fase.segundos - t) };
    }
    t -= fase.segundos;
  }
  return { ...fases[0], index: 0, restante: fases[0].segundos };
}

export function formatTime(totalSeconds) {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Tono suave opcional (Web Audio). Se crea solo si el usuario activa el sonido. */
function softTone(context, frequency) {
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = 'sine';
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0, context.currentTime);
  gain.gain.linearRampToValueAtTime(0.08, context.currentTime + 0.1);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 1.2);
  osc.connect(gain).connect(context.destination);
  osc.start();
  osc.stop(context.currentTime + 1.3);
}

const TONES = { inhala: 392, sosten: 440, exhala: 330, pausa: 440 };

export function initBreathing(root = document) {
  const box = root.querySelector('[data-breathing]');
  if (!box) return null;
  const circle = box.querySelector('[data-breath-circle]');
  const label = box.querySelector('[data-breath-label]');
  const count = box.querySelector('[data-breath-count]');
  const timer = box.querySelector('[data-breath-timer]');
  const toggle = box.querySelector('[data-breath-toggle]');
  const patternSelect = box.querySelector('[data-breath-pattern]');
  const durationSelect = box.querySelector('[data-breath-duration]');
  const soundCheck = box.querySelector('[data-breath-sound]');

  let interval = null;
  let start = 0;
  let lastIndex = -1;
  let audio = null;

  const render = (fase) => {
    label.textContent = fase.texto;
    count.textContent = String(fase.restante);
    circle.dataset.phase = fase.tipo;
    circle.style.setProperty('--phase-duration', `${fase.segundos}s`);
  };

  const stop = (message = 'Listo. ¿Cómo te sientes?') => {
    clearInterval(interval);
    interval = null;
    lastIndex = -1;
    circle.dataset.phase = 'idle';
    label.textContent = message;
    count.textContent = '';
    toggle.textContent = 'Empezar';
    toggle.setAttribute('aria-pressed', 'false');
    patternSelect.disabled = false;
    durationSelect.disabled = false;
  };

  const tick = () => {
    const elapsed = (Date.now() - start) / 1000;
    const total = Number(durationSelect.value) * 60;
    if (elapsed >= total) {
      stop();
      timer.textContent = formatTime(0);
      return;
    }
    timer.textContent = formatTime(total - elapsed);
    const fase = phaseAt(patternSelect.value, elapsed);
    render(fase);
    if (fase.index !== lastIndex) {
      lastIndex = fase.index;
      if (soundCheck?.checked && audio) softTone(audio, TONES[fase.tipo]);
    }
  };

  toggle.addEventListener('click', () => {
    if (interval) {
      stop('Pausa. Puedes empezar de nuevo cuando quieras.');
      return;
    }
    if (soundCheck?.checked && !audio && window.AudioContext) audio = new AudioContext();
    start = Date.now();
    toggle.textContent = 'Detener';
    toggle.setAttribute('aria-pressed', 'true');
    patternSelect.disabled = true;
    durationSelect.disabled = true;
    tick();
    interval = setInterval(tick, 250);
  });

  soundCheck?.addEventListener('change', () => {
    if (soundCheck.checked && !audio && window.AudioContext) audio = new AudioContext();
  });

  timer.textContent = formatTime(Number(durationSelect.value) * 60);
  durationSelect.addEventListener('change', () => {
    timer.textContent = formatTime(Number(durationSelect.value) * 60);
  });

  return { stop };
}
