import { unlockAudio } from './audio';

/**
 * One input state shared by every scene: keyboard on desktop, a virtual stick
 * and button on touch screens (drawn by the UI scene).
 */
const held = new Set<string>();
let actionQueued = false;
let anyQueued = false;
let cancelQueued = false;

export const Controls = {
  touchX: 0,
  touchY: 0,
  isTouch: typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0),
  lastDevice: 'keys' as 'keys' | 'touch',
  get x() {
    const k = (held.has('ArrowRight') || held.has('KeyD') ? 1 : 0) - (held.has('ArrowLeft') || held.has('KeyA') ? 1 : 0);
    return k !== 0 ? k : this.touchX;
  },
  get y() {
    const k = (held.has('ArrowDown') || held.has('KeyS') ? 1 : 0) - (held.has('ArrowUp') || held.has('KeyW') ? 1 : 0);
    return k !== 0 ? k : this.touchY;
  },
  pressAction() {
    actionQueued = true;
    anyQueued = true;
  },
  pressAny() {
    anyQueued = true;
  },
  /** True once per press of E / Space / Enter / tap. */
  action(): boolean {
    const a = actionQueued;
    actionQueued = false;
    return a;
  },
  any(): boolean {
    const a = anyQueued;
    anyQueued = false;
    actionQueued = false;
    return a;
  },
  cancel(): boolean {
    const c = cancelQueued;
    cancelQueued = false;
    return c;
  },
  clear() {
    actionQueued = anyQueued = cancelQueued = false;
    this.keyQueue.length = 0;
  },
  /** Discrete menu navigation: returns -1/0/1 per press. */
  navQueue: [] as string[],
  keyQueue: [] as string[],
  /** True once if this key code was pressed since the last check. */
  key(code: string): boolean {
    const i = this.keyQueue.indexOf(code);
    if (i < 0) return false;
    this.keyQueue.splice(i, 1);
    return true;
  },
  nav(): string | undefined {
    return this.navQueue.shift();
  },
};

const ACTION = new Set(['KeyE', 'Space', 'Enter', 'KeyZ', 'NumpadEnter']);
const NAV: Record<string, string> = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};

function typing() {
  const el = document.activeElement;
  return el instanceof HTMLInputElement;
}

window.addEventListener('keydown', (e) => {
  unlockAudio();
  if (typing()) return;
  Controls.lastDevice = 'keys';
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
  if (!e.repeat) {
    anyQueued = true;
    if (ACTION.has(e.code)) actionQueued = true;
    if (e.code === 'Escape' || e.code === 'KeyX' || e.code === 'Backspace') cancelQueued = true;
    if (NAV[e.code]) Controls.navQueue.push(NAV[e.code]);
    Controls.keyQueue.push(e.code);
    if (Controls.keyQueue.length > 6) Controls.keyQueue.shift();
    if (Controls.navQueue.length > 4) Controls.navQueue.shift();
  }
  held.add(e.code);
});
window.addEventListener('keyup', (e) => held.delete(e.code));
window.addEventListener('blur', () => held.clear());
window.addEventListener('pointerdown', (e) => {
  unlockAudio();
  if (e.pointerType === 'touch') Controls.lastDevice = 'touch';
});
