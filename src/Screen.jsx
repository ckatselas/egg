import { memo } from 'react';
import { STEPS, MISS_FRAMES } from './engine.js';

// LCD look: every sprite is always drawn. Lit sprites are solid,
// unlit ones are a faint "ghost" — just like a real segment display.
// Characters are drawn in a vintage rubber-hose cartoon style:
// pie-cut eyes, white gloves, noodle limbs and big shoes.
const GHOST = 0.07;
const op = (lit) => (lit ? 1 : GHOST);

// Egg centre at the top (S) and bottom (E) of each chute.
const CHUTES = [
  { S: [44, 62], E: [126, 92] },   // 0 upper-left
  { S: [44, 142], E: [126, 172] }, // 1 lower-left
  { S: [356, 62], E: [274, 92] },  // 2 upper-right
  { S: [356, 142], E: [274, 172] },// 3 lower-right
];
// Where the upside-down hat sits for each position.
const HATS = [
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

// A pie-cut eye: tall black oval with a wedge "glint" cut out.
function PieEye({ x, y, rx = 3.2, ry = 6, look = -1, cls = 'lcd', cut = 'hole' }) {
  const wx = x + look * rx * 0.15;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} className={cls} />
      <path
        d={`M${wx} ${y - ry * 0.15} L${wx - look * rx * 0.9} ${y - ry * 0.85} L${wx + look * rx * 0.1} ${y - ry * 0.95} Z`}
        className={cut}
      />
    </g>
  );
}

/* ---------- printed background (not LCD) ---------- */

function Hen({ x, y, flip }) {
  return (
    <g transform={`translate(${x} ${y}) ${flip ? 'scale(-1 1)' : ''}`} className="print">
      {/* nest */}
      <path d="M-17 14 Q0 23 17 14 L15 19 Q0 26 -15 19 Z" className="print-dark" />
      {/* plump body + tail feathers */}
      <path d="M-15 9 Q-19 -2 -13 -6 L-18 -12 L-10 -9 Q-6 -10 -2 -8 Q0 -19 9 -18 Q16 -17 15 -8 L21 -6 L15 -2 Q17 11 5 14 L-10 14 Q-16 13 -15 9 Z" />
      {/* comb */}
      <path d="M3 -18 Q4 -25 8 -20 Q10 -26 13 -19 Q16 -23 15 -16 Z" className="print-red" />
      {/* wattle */}
      <path d="M15 -3 Q17 2 14 3 Q12 0 15 -3 Z" className="print-red" />
      {/* pie eye */}
      <ellipse cx="9" cy="-11" rx="3.2" ry="4" className="print-white" />
      <PieEye x={10} y={-10.6} rx={1.6} ry={2.9} look={1} cls="print-dark" cut="print-white" />
      {/* wing */}
      <path d="M-10 2 Q-3 -4 5 3 Q-2 10 -10 2 Z" className="print-dark" opacity="0.35" />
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
      {/* owl window with little shutters */}
      <rect x="82" y="4" width="34" height="38" rx="4" className="window" />
      <path d="M78 6 L82 8 L82 38 L78 40 Z M120 6 L116 8 L116 38 L120 40 Z" className="print" />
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

// Upside-down top hat: brim on top, crown hanging below.
function Hat({ x, y, lit }) {
  return (
    <g opacity={op(lit)}>
      <path
        d={`M${x - 13} ${y - 6} L${x + 13} ${y - 6} L${x + 11} ${y + 15} Q${x} ${y + 20} ${x - 11} ${y + 15} Z`}
        className="lcd"
      />
      <path d={`M${x - 12.5} ${y - 1} L${x + 12.5} ${y - 1}`} className="lcd-hole-line thick" />
      <ellipse cx={x} cy={y - 6} rx="20" ry="4.5" className="lcd" />
      <ellipse cx={x} cy={y - 6.5} rx="13" ry="2.2" className="hole" />
    </g>
  );
}

// White glove with a cuff, drawn as an outlined "hole" so it reads white on the LCD.
function Glove({ x, y }) {
  return (
    <g>
      <circle cx={x} cy={y} r="6.5" className="glove" />
      <path d={`M${x - 2.5} ${y - 2} L${x - 2.5} ${y + 2.5} M${x + 1} ${y - 2.5} L${x + 1} ${y + 2.5}`} className="lcd-line fine" />
    </g>
  );
}

// Rubber-hose fox drawn facing left; mirrored for the right-facing pose.
function FoxBody({ lit, mirror }) {
  return (
    <g opacity={op(lit)} transform={mirror ? 'translate(400 0) scale(-1 1)' : undefined}>
      {/* bushy tail with a white tip */}
      <path d="M218 214 Q258 214 262 252 Q248 242 232 242 Q218 238 218 226 Z" className="lcd" />
      <path d="M250 240 Q258 242 262 252 Q252 246 246 246 Z" className="hole" />

      {/* noodle legs + big round shoes */}
      <path d="M193 214 Q190 240 184 260" className="hose" />
      <path d="M207 214 Q211 240 216 260" className="hose" />
      <ellipse cx="176" cy="264" rx="14" ry="7" className="lcd" />
      <ellipse cx="224" cy="264" rx="14" ry="7" className="lcd" />
      <ellipse cx="171" cy="261.5" rx="4" ry="2" className="hole" />
      <ellipse cx="229" cy="261.5" rx="4" ry="2" className="hole" />

      {/* pear-shaped body with a white chest and bow tie */}
      <path d="M186 166 Q178 196 182 214 Q200 226 218 214 Q222 196 214 166 Z" className="lcd" />
      <path d="M192 172 Q188 194 194 208 Q200 212 206 208 Q212 194 208 172 Z" className="hole" />
      <path d="M190 160 L200 165 L210 160 L210 172 L200 167 L190 172 Z" className="lcd" />

      {/* far arm resting on the hip */}
      <path d="M213 170 Q234 176 224 198" className="hose" />
      <Glove x={222} y={200} />

      {/* head */}
      <circle cx="198" cy="130" r="22" className="lcd" />
      <path d="M184 114 L170 86 Q186 96 196 108 Z" className="lcd" />
      <path d="M204 108 Q212 92 222 84 L220 116 Z" className="lcd" />
      <path d="M180 108 L176 96 L186 106 Z" className="hole" />
      {/* long snout with a shiny bulb nose */}
      <path d="M182 122 Q164 122 150 129 Q148 140 160 144 Q172 147 184 145 Z" className="lcd" />
      <ellipse cx="148" cy="132" rx="6.5" ry="5.5" className="lcd" />
      <ellipse cx="146" cy="130" rx="2" ry="1.4" className="hole" />
      {/* face mask */}
      <path d="M181 114 Q187 106 196 112 Q204 108 208 118 Q210 134 200 146 L186 146 Q179 138 179 128 Q178 120 181 114 Z" className="hole" />
      {/* pie eyes */}
      <PieEye x={186} y={122} />
      <PieEye x={196} y={121} />
      {/* big grin */}
      <path d="M182 139 Q191 147 200 138" className="lcd-line" />
      <path d="M198 135 L202 141" className="lcd-line fine" />
    </g>
  );
}

// Noodle arm from the shoulder to the hat's brim, with a white glove.
function Arm({ pos, lit }) {
  const left = pos < 2;
  const sx = left ? 188 : 212;
  const sy = 170;
  const [bx, by] = HATS[pos];
  const hx = bx + (left ? 21 : -21);
  const hy = by - 5;
  // bend the hose outward/down for that cartoon droop
  const cx = (sx + hx) / 2 + (left ? 4 : -4);
  const cy = Math.max(sy, hy) + 14;
  return (
    <g opacity={op(lit)}>
      <path d={`M${sx} ${sy} Q${cx} ${cy} ${hx} ${hy}`} className="hose" />
      <Glove x={hx} y={hy} />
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
      <circle cx="-6" cy="-8" r="5.5" className="lcd" />
      <path d="M-5 -15 Q-6 -19 -3 -18 Q-2 -14 -5 -13 Z" className="lcd" />
      <ellipse cx="-8" cy="-9" rx="2.4" ry="3" className="hole" />
      <ellipse cx="-8.6" cy="-8.6" rx="1.1" ry="2" className="lcd" />
      <path d="M-11 -7 L-16 -5 L-11 -4 Z" className="lcd" />
      <path d="M-2 5 Q-4 9 -7 11" className="lcd-line" />
      <path d="M3 5 Q5 9 8 11" className="lcd-line" />
    </g>
  );
}

function Owl({ lit }) {
  return (
    <g opacity={op(lit)} transform="translate(99 24)">
      <path d="M-10 14 Q-13 -4 -8 -10 L-9 -16 L-3 -11 Q0 -12 3 -11 L9 -16 L8 -10 Q13 -4 10 14 Z" className="lcd" />
      <circle cx="-4" cy="-4" r="3.6" className="hole" />
      <circle cx="4" cy="-4" r="3.6" className="hole" />
      <PieEye x={-3.4} y={-3.6} rx={1.4} ry={2.6} look={1} />
      <PieEye x={3.4} y={-3.6} rx={1.4} ry={2.6} look={-1} />
      <path d="M-1.2 0.5 L1.2 0.5 L0 3.5 Z" className="hole" />
    </g>
  );
}

function MissIcon({ x, state }) {
  // state: 'off' | 'half' | 'on'
  return (
    <g transform={`translate(${x} 26)`} opacity={state === 'off' ? GHOST : 1} className={state === 'half' ? 'blink' : undefined}>
      <ellipse cx="0" cy="2" rx="6" ry="5" className="lcd" />
      <circle cx="-5" cy="-5" r="4" className="lcd" />
      <ellipse cx="-6.5" cy="-5.5" rx="1.6" ry="2.2" className="hole" />
      <path d="M-8 -4 L-12 -2 L-8 -1 Z" className="lcd" />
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
      {HATS.map(([x, y], p) => (
        <Hat key={p} x={x} y={y} lit={basket === p} />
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
