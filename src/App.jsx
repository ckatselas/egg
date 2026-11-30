import { useCallback, useEffect, useRef, useState } from 'react';
import Screen from './Screen.jsx';
import { initialState, moveBasket, startGame, tick, tickInterval } from './engine.js';
import { playEvents, setMuted, unlock } from './sound.js';

const HI_KEY = 'fox-hat-hi';
const MUTE_KEY = 'fox-hat-muted';
// Carry over scores saved before the rename.
const OLD_HI_KEY = 'egg-catch-hi';

function load(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v == null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode etc. */
  }
}

// Each control fires on pointerdown (not click) so taps feel instant on iPhone.
function Btn({ onPress, className, label, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={className}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.classList.add('pressed');
        onPress();
      }}
      onPointerUp={(e) => e.currentTarget.classList.remove('pressed')}
      onPointerLeave={(e) => e.currentTarget.classList.remove('pressed')}
      onPointerCancel={(e) => e.currentTarget.classList.remove('pressed')}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}

export default function App() {
  const [state, setState] = useState(() => initialState(load(HI_KEY, load(OLD_HI_KEY, 0))));
  const ref = useRef(state);
  const [paused, setPaused] = useState(false);
  const [muted, setMutedState] = useState(() => load(MUTE_KEY, false));

  const commit = useCallback((next) => {
    ref.current = next;
    setState(next);
  }, []);

  useEffect(() => setMuted(muted), [muted]);
  useEffect(() => save(HI_KEY, state.hi), [state.hi]);

  // Game loop: a self-rescheduling timeout so the tempo can change every tick.
  const running = (state.mode === 'playing' || state.mode === 'missing') && !paused;
  useEffect(() => {
    if (!running) return undefined;
    let id;
    const loop = () => {
      const next = tick(ref.current);
      playEvents(next.events);
      commit(next);
      if (next.mode === 'playing' || next.mode === 'missing') id = setTimeout(loop, tickInterval(next));
    };
    id = setTimeout(loop, tickInterval(ref.current));
    return () => clearTimeout(id);
  }, [running, commit]);

  // Pause when the app goes to the background (home button, app switcher, lock).
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const move = useCallback(
    (pos) => {
      unlock();
      setPaused(false);
      if (ref.current.mode === 'over') return;
      commit(moveBasket(ref.current, pos));
    },
    [commit]
  );

  const start = useCallback(
    (game) => {
      unlock();
      setPaused(false);
      const next = startGame(ref.current, game);
      playEvents(next.events);
      commit(next);
    },
    [commit]
  );

  // Keyboard for desktop: Q/A = left top/bottom, P/L = right top/bottom, arrows too.
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat) return;
      const b = ref.current.basket;
      const left = b < 2;
      const top = b % 2 === 0;
      const map = {
        q: 0, a: 1, p: 2, l: 3,
        ArrowLeft: top ? 0 : 1,
        ArrowRight: top ? 2 : 3,
        ArrowUp: left ? 0 : 2,
        ArrowDown: left ? 1 : 3,
      };
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k in map) {
        e.preventDefault();
        move(map[k]);
      } else if (k === '1') start('A');
      else if (k === '2') start('B');
      else if (k === ' ' || k === 'Enter') {
        e.preventDefault();
        if (ref.current.mode === 'idle' || ref.current.mode === 'over') start('A');
        else setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move, start]);

  const toggleMute = () => {
    unlock();
    setMutedState((m) => {
      save(MUTE_KEY, !m);
      return !m;
    });
  };

  let message = null;
  if (paused && running === false && (state.mode === 'playing' || state.mode === 'missing')) {
    message = 'Paused — tap any button';
  } else if (state.mode === 'idle') {
    message = 'Press GAME A or GAME B';
  } else if (state.mode === 'over') {
    message = `Game over · ${state.score} · Hi ${state.hi}`;
  }

  const moveBtn = (pos, label, arrow) => (
    <Btn onPress={() => move(pos)} className={`move move-${pos}`} label={label}>
      <span className="arrow">{arrow}</span>
    </Btn>
  );

  return (
    <div className="device">
      <header className="brand">
        <span className="brand-name">Fox Hat</span>
        <button type="button" className="mute" onClick={toggleMute} aria-label={muted ? 'Unmute' : 'Mute'}>
          {muted ? '🔇' : '🔊'}
        </button>
      </header>

      <div className="left-pad">
        {moveBtn(0, 'Upper left', '◤')}
        {moveBtn(1, 'Lower left', '◣')}
      </div>

      <div className="screen-wrap">
        <div className="bezel">
          <Screen state={state} />
          {message && <div className="message">{message}</div>}
        </div>
      </div>

      <div className="right-pad">
        {moveBtn(2, 'Upper right', '◥')}
        {moveBtn(3, 'Lower right', '◢')}
      </div>

      <div className="game-btns">
        <Btn onPress={() => start('A')} className="small" label="Game A">
          <span>GAME A</span>
        </Btn>
        <Btn onPress={() => start('B')} className="small" label="Game B">
          <span>GAME B</span>
        </Btn>
      </div>
    </div>
  );
}
