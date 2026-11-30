import { memo } from 'react';
import { STEPS, MISS_FRAMES } from './engine.js';

// LCD look: every sprite is always drawn. Lit sprites are solid,
// unlit ones are a faint "ghost" — just like a real segment display.
const GHOST = 0.07;
const op = (lit) => (lit ? 1 : GHOST);

// Egg centre at the top (S) and bottom (E) of each chute.
const CHUTES = [
  { S: [44, 62], E: [126, 92] },   // 0 upper-left
  { S: [44, 142], E: [126, 172] }, // 1 lower-left
  { S: [356, 62], E: [274, 92] },  // 2 upper-right
  { S: [356, 142], E: [274, 172] },// 3 lower-right
];
const BASKETS = [
  [146, 112],
  [146, 192],
  [254, 112],
  [254, 192],
];

const eggPos = (c, s) => {
  const { S, E } = CHUTES[c];
  const t = s / (STEPS - 1);
  return [S[0] + (E[0] - S[0]) * t, S[1] + (E[1] - S[1]) * t];
};

/* ---------- printed background (not LCD) ---------- */

function Hen({ x, y, flip }) {
  return (
    <g transform={`translate(${x} ${y}) ${flip ? 'scale(-1 1)' : ''}`} className="print">
      {/* nest */}
      <path d="M-16 14 Q0 22 16 14 L14 18 Q0 25 -14 18 Z" className="print-dark" />
      {/* body */}
      <path d="M-14 8 Q-16 -6 -4 -8 Q2 -18 10 -14 Q14 -12 12 -6 L18 -4 L12 0 Q14 10 4 13 L-10 13 Q-15 12 -14 8 Z" />
      {/* comb + eye */}
      <path d="M4 -16 Q6 -22 9 -17 Q11 -22 13 -15 Z" className="print-red" />
      <circle cx="9" cy="-9" r="1.4" className="print-dark" />
      {/* wing */}
      <path d="M-9 2 Q-2 -2 4 4 Q-2 9 -9 2 Z" className="print-dark" opacity="0.35" />
    </g>
  );
}

function Rail({ c }) {
  const { S, E } = CHUTES[c];
  const dir = E[0] > S[0] ? 1 : -1;
  return (
    <line
      x1={S[0] - dir * 14}
      y1={S[1] + 10 - 5}
      x2={E[0] + dir * 6}
      y2={E[1] + 10 + 2}
      className="rail"
    />
  );
}

function Background() {
  return (
    <g>
      {[0, 1, 2, 3].map((c) => (
        <Rail key={c} c={c} />
      ))}
      <Hen x={22} y={48} />
      <Hen x={22} y={128} />
      <Hen x={378} y={48} flip />
      <Hen x={378} y={128} flip />
      {/* owl window */}
      <rect x="82" y="4" width="34" height="38" rx="4" className="window" />
      <line x1="10" y1="274" x2="390" y2="274" className="rail thin" />
      <text x="290" y="49" className="lcd-label">MISS</text>
    </g>
  );
}

/* ---------- LCD sprites ---------- */

function Egg({ c, s, lit }) {
  const [x, y] = eggPos(c, s);
  const dir = c < 2 ? 1 : -1;
  return (
    <g transform={`translate(${x} ${y}) rotate(${dir * s * 72})`} opacity={op(lit)}>
      <ellipse rx="7" ry="9" className="lcd" />
      <path d="M-3 -4 Q-1 -6 1 -5" className="lcd-hole-line" />
    </g>
  );
}

function Basket({ x, y, lit }) {
  return (
    <g opacity={op(lit)}>
      <path
        d={`M${x - 17} ${y - 5} L${x + 17} ${y - 5} L${x + 12} ${y + 10} L${x - 12} ${y + 10} Z`}
        className="lcd"
      />
      <path d={`M${x - 12} ${y + 1} L${x + 12} ${y + 1}`} className="lcd-hole-line" />
    </g>
  );
}

// Fox drawn facing left; mirrored for the right-facing pose.
function FoxBody({ lit, mirror }) {
  return (
    <g opacity={op(lit)} transform={mirror ? 'translate(400 0) scale(-1 1)' : undefined}>
      <path d="M220 222 Q266 214 258 264 Q244 250 220 246 Z" className="lcd" />
      <ellipse cx="200" cy="196" rx="25" ry="40" className="lcd" />
      <rect x="186" y="228" width="10" height="40" rx="3" className="lcd" />
      <rect x="205" y="228" width="10" height="40" rx="3" className="lcd" />
      <path d="M180 266 L196 266 L196 271 L176 271 Z" className="lcd" />
      <path d="M201 266 L217 266 L217 271 L197 271 Z" className="lcd" />
      <circle cx="194" cy="134" r="19" className="lcd" />
      <path d="M180 122 L176 100 L192 116 Z" className="lcd" />
      <path d="M196 116 L206 96 L210 120 Z" className="lcd" />
      <path d="M180 128 L156 140 L160 145 L184 146 Z" className="lcd" />
      <circle cx="186" cy="130" r="3" className="hole" />
      <path d="M188 178 Q200 196 212 178 Q206 208 200 210 Q194 208 188 178 Z" className="hole" opacity="0.5" />
    </g>
  );
}

function Arm({ pos, lit }) {
  const left = pos < 2;
  const sx = left ? 186 : 214;
  const sy = pos % 2 === 0 ? 162 : 170;
  const [bx, by] = BASKETS[pos];
  const hx = bx + (left ? 14 : -14);
  return (
    <g opacity={op(lit)}>
      <line x1={sx} y1={sy} x2={hx} y2={by - 3} className="arm" />
    </g>
  );
}

function BrokenEgg({ x, lit }) {
  return (
    <g opacity={op(lit)} transform={`translate(${x} 266)`}>
      <path d="M-11 6 L-9 -2 L-5 2 L-2 -5 L2 1 L5 -4 L9 0 L11 6 Z" className="lcd" />
      <path d="M-15 7 L15 7" className="lcd-line" />
    </g>
  );
}

function Chick({ x, lit, flip }) {
  return (
    <g opacity={op(lit)} transform={`translate(${x} 262) ${flip ? 'scale(-1 1)' : ''}`}>
      <ellipse cx="0" cy="0" rx="7" ry="6" className="lcd" />
      <circle cx="-6" cy="-7" r="4.5" className="lcd" />
      <path d="M-10 -8 L-15 -6 L-10 -5 Z" className="lcd" />
      <line x1="-2" y1="5" x2="-4" y2="11" className="lcd-line" />
      <line x1="3" y1="5" x2="5" y2="11" className="lcd-line" />
    </g>
  );
}

function Owl({ lit }) {
  return (
    <g opacity={op(lit)} transform="translate(99 24)">
      <path d="M-10 14 Q-13 -4 -8 -10 L-9 -16 L-3 -11 Q0 -12 3 -11 L9 -16 L8 -10 Q13 -4 10 14 Z" className="lcd" />
      <circle cx="-4" cy="-4" r="3" className="hole" />
      <circle cx="4" cy="-4" r="3" className="hole" />
      <path d="M-1 0 L1 0 L0 3 Z" className="hole" />
    </g>
  );
}

function MissIcon({ x, state }) {
  // state: 'off' | 'half' | 'on'
  return (
    <g transform={`translate(${x} 26)`} opacity={state === 'off' ? GHOST : 1} className={state === 'half' ? 'blink' : undefined}>
      <ellipse cx="0" cy="2" rx="6" ry="5" className="lcd" />
      <circle cx="-5" cy="-5" r="4" className="lcd" />
      <path d="M-8 -6 L-12 -4 L-8 -3 Z" className="lcd" />
    </g>
  );
}

/* ---------- 7-segment digits ---------- */

const SEGS = {
  a: '2,0 18,0 15,3 5,3',
  b: '19,1 19,16 16,14.5 16,4',
  c: '19,18 19,33 16,30 16,19.5',
  d: '2,34 18,34 15,31 5,31',
  e: '1,18 4,19.5 4,30 1,33',
  f: '1,1 4,4 4,14.5 1,16',
  g: '3,17 5,15.5 15,15.5 17,17 15,18.5 5,18.5',
};
const DIGITS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];

function Digit({ x, y, d }) {
  const on = d == null ? '' : DIGITS[d];
  return (
    <g transform={`translate(${x} ${y}) skewX(-6)`}>
      {Object.entries(SEGS).map(([k, pts]) => (
        <polygon key={k} points={pts} className="lcd" opacity={op(on.includes(k))} />
      ))}
    </g>
  );
}

function Score({ value }) {
  const s = String(value);
  const cells = [0, 1, 2].map((i) => {
    const idx = s.length - 3 + i;
    return idx >= 0 ? Number(s[idx]) : null;
  });
  return (
    <g>
      {cells.map((d, i) => (
        <Digit key={i} x={168 + i * 24} y={7} d={d} />
      ))}
    </g>
  );
}

/* ---------- screen ---------- */

function Screen({ state }) {
  const { eggs, basket, mode, miss, misses, owl, score, hi, game } = state;
  const active = mode === 'playing' || mode === 'missing';
  const eggLit = (c, s) => eggs.some((e) => e.chute === c && e.step === s);
  const facingLeft = basket < 2;
  const shown = mode === 'idle' ? hi : score;

  const missState = (i) => {
    if (misses >= (i + 1) * 2) return 'on';
    if (misses === i * 2 + 1) return 'half';
    return 'off';
  };

  const chickX = (side, i) => (side === 'L' ? 82 - i * 17 : 318 + i * 17);

  return (
    <svg viewBox="0 0 400 300" className="lcd-screen" role="img" aria-label={`Score ${shown}`}>
      <rect x="0" y="0" width="400" height="300" className="lcd-bg" />
      <Background />

      <Owl lit={active && owl} />
      <Score value={shown} />
      {[0, 1, 2].map((i) => (
        <MissIcon key={i} x={296 + i * 18} state={missState(i)} />
      ))}

      {[0, 1, 2, 3].map((c) =>
        Array.from({ length: STEPS }, (_, s) => <Egg key={`${c}-${s}`} c={c} s={s} lit={eggLit(c, s)} />)
      )}

      <FoxBody lit={facingLeft} />
      <FoxBody lit={!facingLeft} mirror />
      {[0, 1, 2, 3].map((p) => (
        <Arm key={p} pos={p} lit={basket === p} />
      ))}
      {BASKETS.map(([x, y], p) => (
        <Basket key={p} x={x} y={y} lit={basket === p} />
      ))}

      <BrokenEgg x={104} lit={miss?.side === 'L'} />
      <BrokenEgg x={296} lit={miss?.side === 'R'} />
      {['L', 'R'].map((side) =>
        [0, 1, 2, 3, 4].map((i) => (
          <Chick
            key={side + i}
            x={chickX(side, i)}
            flip={side === 'R'}
            lit={miss?.side === side && miss.frame >= 1 && miss.frame - 1 === i && miss.frame < MISS_FRAMES}
          />
        ))
      )}

      <text x="14" y="293" className="lcd-text" opacity={op(active || mode === 'over' ? game === 'A' : false)}>GAME A</text>
      <text x="76" y="293" className="lcd-text" opacity={op(active || mode === 'over' ? game === 'B' : false)}>GAME B</text>
      <text x="386" y="293" textAnchor="end" className="lcd-text" opacity={op(mode === 'idle')}>HI</text>
    </svg>
  );
}

export default memo(Screen);
