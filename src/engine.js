// Pure game logic — no React, no DOM. Every function returns a new state.
//
// Basket / chute positions:
//   0 = upper-left   2 = upper-right
//   1 = lower-left   3 = lower-right

export const STEPS = 5;          // egg positions along each chute (0..4)
export const MISS_LIMIT = 6;     // misses are counted in halves; 6 halves = 3 misses
export const MISS_FRAMES = 7;    // ticks the "broken egg + running chick" animation lasts
export const BONUS_SCORES = [200, 500]; // reaching these clears all misses

export function isLeft(pos) {
  return pos === 0 || pos === 1;
}

export function initialState(hi = 0) {
  return {
    mode: 'idle', // idle | playing | missing | over
    game: 'A',
    score: 0,
    misses: 0,
    basket: 0,
    eggs: [],
    sinceSpawn: 99,
    owl: false,
    owlTimer: 20,
    miss: null, // { side: 'L' | 'R', frame }
    hi,
    events: [],
  };
}

export function startGame(state, game) {
  return {
    ...initialState(state.hi),
    mode: 'playing',
    game,
    basket: state.basket,
    events: ['start'],
  };
}

export function moveBasket(state, pos) {
  if (state.basket === pos) return state;
  return { ...state, basket: pos, events: [] };
}

// Milliseconds between ticks — gets faster as the score climbs.
export function tickInterval(state) {
  if (state.mode === 'missing') return 230;
  const base = state.game === 'B' ? 420 : 540;
  const s = state.score % 1000;
  return Math.max(165, base - Math.floor(s / 10) * 9);
}

function maxEggs(state) {
  const s = state.score % 1000;
  return state.game === 'B'
    ? Math.min(6, 2 + Math.floor(s / 12))
    : Math.min(5, 1 + Math.floor(s / 15));
}

function minSpawnGap(state) {
  const s = state.score % 1000;
  if (state.game === 'B') return s < 40 ? 2 : 1;
  return s < 30 ? 3 : s < 100 ? 2 : 1;
}

// rng: () => number in [0, 1)
export function tick(state, rng = Math.random) {
  if (state.mode === 'missing') return tickMissing(state);
  if (state.mode !== 'playing') return { ...state, events: [] };

  const events = [];
  let { score, misses, hi } = state;

  // 1. Roll every egg one step down its chute.
  const rolled = state.eggs.map((e) => ({ ...e, step: e.step + 1 }));
  const arriving = rolled.filter((e) => e.step >= STEPS);
  let eggs = rolled.filter((e) => e.step < STEPS);
  for (const e of eggs) events.push({ type: 'step', chute: e.chute });

  // 2. Resolve the egg leaving the chute (spawning guarantees at most one per tick).
  for (const e of arriving) {
    if (e.chute === state.basket) {
      const before = score;
      score = (score + 1) % 1000;
      events.push({ type: 'catch' });
      if (BONUS_SCORES.some((b) => before < b && score >= b)) {
        misses = 0;
        events.push({ type: 'bonus' });
      }
      hi = Math.max(hi, score);
    } else {
      // Missed: clear the board and play the hatching animation.
      events.push({ type: 'miss' });
      return {
        ...state,
        mode: 'missing',
        score,
        hi,
        eggs: [],
        sinceSpawn: 99,
        misses: misses + (state.owl ? 1 : 2),
        miss: { side: isLeft(e.chute) ? 'L' : 'R', frame: 0 },
        events,
      };
    }
  }

  // 3. Maybe spawn a new egg at the top of a free chute.
  let sinceSpawn = state.sinceSpawn + 1;
  if (eggs.length < maxEggs({ ...state, score }) && sinceSpawn >= minSpawnGap({ ...state, score }) && rng() < 0.65) {
    const free = [0, 1, 2, 3].filter((c) => !eggs.some((e) => e.chute === c && e.step === 0));
    if (free.length) {
      const chute = free[Math.floor(rng() * free.length)];
      eggs = [...eggs, { chute, step: 0, id: `${Date.now()}-${rng()}` }];
      events.push({ type: 'step', chute });
      sinceSpawn = 0;
    }
  }

  // 4. The owl pops in and out; while it watches, a miss only counts half.
  let { owl, owlTimer } = state;
  owlTimer -= 1;
  if (owlTimer <= 0) {
    owl = !owl;
    owlTimer = owl ? 12 + Math.floor(rng() * 10) : 25 + Math.floor(rng() * 30);
  }

  return { ...state, score, misses, hi, eggs, sinceSpawn, owl, owlTimer, events };
}

function tickMissing(state) {
  const frame = state.miss.frame + 1;
  if (frame < MISS_FRAMES) {
    return { ...state, miss: { ...state.miss, frame }, events: [{ type: 'chick' }] };
  }
  if (state.misses >= MISS_LIMIT) {
    return { ...state, mode: 'over', miss: null, events: [{ type: 'over' }] };
  }
  return { ...state, mode: 'playing', miss: null, events: [] };
}
