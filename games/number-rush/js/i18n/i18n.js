// Words for the standalone Number Rush: only the challenge's own list (i18n/extra/challenges.js) plus the few
// shared words it uses. Same t() / getLang() / onLangChange() as the main game, so runner.js is unchanged.
import challenges from './extra/challenges.js';

const SHARED = { ar: { common: { back: 'رجوع' } }, en: { common: { back: 'Back' } } };
function merge(into, add) {
  for (const [k, v] of Object.entries(add || {})) {
    if (v && typeof v === 'object' && !Array.isArray(v) && into[k] && typeof into[k] === 'object') merge(into[k], v);
    else into[k] = v;
  }
  return into;
}
const DICTS = { ar: merge(SHARED.ar, challenges.ar), en: merge(SHARED.en, challenges.en) };
const RTL = new Set(['ar']);
const STORE_KEY = 'rush.lang';
const listeners = new Set();
function readStored() {
  try {
    return localStorage.getItem(STORE_KEY);
  } catch {
    return null;
  }
}
let lang = DICTS[readStored()] ? readStored() : 'ar';
const lookup = (dict, key) => key.split('.').reduce((node, part) => (node == null ? undefined : node[part]), dict);

export function t(key) {
  const v = lookup(DICTS[lang], key) ?? lookup(DICTS.ar, key);
  return typeof v === 'string' ? v : key;
}
export const getLang = () => lang;
export const isRtl = () => RTL.has(lang);
export function applyDocumentLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = isRtl() ? 'rtl' : 'ltr';
}
export function setLang(next) {
  if (!DICTS[next] || next === lang) return;
  lang = next;
  try {
    localStorage.setItem(STORE_KEY, next);
  } catch {
    /* storage unavailable */
  }
  applyDocumentLang();
  for (const fn of listeners) fn(lang);
}
export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
