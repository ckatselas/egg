// Tiny Web Audio beeper. iOS only allows audio after a user gesture,
// so unlock() is called from the first button press.

let ctx = null;
let muted = false;

export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch {
    /* audio unavailable — play silently */
  }
}

export function setMuted(m) {
  muted = m;
}

function beep(freq, dur = 0.05, when = 0, vol = 0.08) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

const CHUTE_PITCH = [880, 740, 988, 659];

export function playEvents(events) {
  // Only one "step" blip per tick so busy screens don't turn into noise.
  const step = events.find((e) => e.type === 'step');
  for (const e of events) {
    switch (e.type) {
      case 'catch':
        beep(1319, 0.06);
        break;
      case 'bonus':
        [1047, 1319, 1568, 2093].forEach((f, i) => beep(f, 0.08, 0.1 + i * 0.09));
        break;
      case 'miss':
        beep(220, 0.25, 0, 0.1);
        break;
      case 'chick':
        beep(1568, 0.03, 0, 0.05);
        break;
      case 'over':
        [392, 330, 262].forEach((f, i) => beep(f, 0.18, i * 0.2, 0.1));
        break;
      case 'start':
        [523, 659, 784].forEach((f, i) => beep(f, 0.06, i * 0.07));
        break;
      default:
    }
  }
  if (step && !events.some((e) => e.type === 'catch' || e.type === 'miss')) {
    beep(CHUTE_PITCH[step.chute], 0.03, 0, 0.04);
  }
}
