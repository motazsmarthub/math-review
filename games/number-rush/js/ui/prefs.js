// Keyboard keys for Number Rush on a PC (the five abilities). Same keyBinds() / keyName() as the main game.
export const RUSH_KEY_ACTIONS = ['rushSlow', 'rushSimplify', 'rushWarp', 'rushPeek', 'rushDouble'];
const RUSH_FIXED = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'KeyA', 'KeyD', 'KeyW', 'Escape', 'Enter', 'Space'];
const KEYS_KEY = 'rush.keys';
const DEFAULT_KEYS = { rushSlow: 'Digit1', rushSimplify: 'Digit2', rushWarp: 'Digit3', rushPeek: 'Digit4', rushDouble: 'Digit5' };

export function keyBinds() {
  try {
    return { ...DEFAULT_KEYS, ...JSON.parse(localStorage.getItem(KEYS_KEY) || '{}') };
  } catch {
    return { ...DEFAULT_KEYS };
  }
}
export function setKeyBind(action, code) {
  const keys = keyBinds();
  if (RUSH_FIXED.includes(code)) return keys;
  const other = RUSH_KEY_ACTIONS.find((a) => a !== action && keys[a] === code);
  if (other) keys[other] = keys[action];
  keys[action] = code;
  try {
    localStorage.setItem(KEYS_KEY, JSON.stringify(keys));
  } catch {
    /* storage unavailable */
  }
  return keys;
}
export const keyName = (code) => code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Arrow/, '↑ ').replace('Space', 'Space');
