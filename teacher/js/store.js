// Storage on the device (IndexedDB). Everything about pupils stays here and in the teacher's own Google Sheet.
// Records (events) are append-only: a deleted record keeps its place with del = 1, so the history is evidence.
import { defaultSettings } from './model.js';

const DBN = 'muallim', VER = 1;
let db = null;
const subs = new Set();

export const S = {
  settings: null,
  classes: [],      // {id, title, grade}
  pupils: [],       // {id, cls, no, name, short, nick}
  events: [],       // see DESIGN.md
  photos: new Map(),// pid -> small picture (data URL); shared through the teacher's Google Sheet
  photoPend: new Set(),// photos added on this device and not yet sent
  dev: ''
};

function req(r) { return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
function tx(store, mode = 'readonly') { return db.transaction(store, mode).objectStore(store); }

export async function openStore() {
  const r = indexedDB.open(DBN, VER);
  r.onupgradeneeded = () => {
    const d = r.result;
    if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
    if (!d.objectStoreNames.contains('events')) d.createObjectStore('events', { keyPath: 'id' });
    if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos');
  };
  db = await req(r);
  const kv = tx('kv');
  const [settings, classes, pupils, dev] = await Promise.all(['settings', 'classes', 'pupils', 'dev'].map(k => req(kv.get(k))));
  S.settings = Object.assign(defaultSettings(), settings || {});
  S.classes = classes || [];
  S.pupils = pupils || [];
  S.dev = dev || ('d' + Math.random().toString(36).slice(2, 7));
  S.photoPend = new Set((await req(tx('kv').get('photoPend'))) || []);
  if (!dev) await saveKV('dev', S.dev);
  S.events = (await req(tx('events').getAll())) || [];
  S.events.sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0);
  const ps = tx('photos'), keys = await req(ps.getAllKeys()), vals = await req(tx('photos').getAll());
  keys.forEach((k, i) => S.photos.set(k, vals[i]));
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
}

export function saveKV(key, val) { return req(tx('kv', 'readwrite').put(val, key)); }
export function saveSettings() { return saveKV('settings', S.settings).then(changed); }
// a change to the lists is stamped, so the newest lists win between devices
export function saveClasses() { S.settings.listsAt = new Date().toISOString(); return Promise.all([saveKV('classes', S.classes), saveKV('settings', S.settings)]).then(changed); }
export function savePupils() { S.settings.listsAt = new Date().toISOString(); return Promise.all([saveKV('pupils', S.pupils), saveKV('settings', S.settings)]).then(changed); }

let seq = 0;
export function newId() { return S.dev + '-' + Date.now().toString(36) + (seq++ % 1296).toString(36).padStart(2, '0'); }

// add one or more records; returns the records
export async function addEvents(list) {
  const now = new Date().toISOString();
  const out = list.map(f => Object.assign({ id: newId(), t: now, dev: S.dev, sy: 0, term: S.settings.termId }, f));
  const st = tx('events', 'readwrite');
  for (const e of out) { st.put(e); S.events.push(e); }
  await new Promise(r => { st.transaction.oncomplete = r; st.transaction.onerror = r; });
  changed();
  return out;
}
export const addEvent = f => addEvents([f]).then(a => a[0]);

export async function setDeleted(ev, del = 1) {
  ev.del = del ? 1 : 0; ev.sy = 0; ev.dt = new Date().toISOString();
  await req(tx('events', 'readwrite').put(ev));
  changed();
}
export async function updateEvent(ev) { ev.sy = 0; await req(tx('events', 'readwrite').put(ev)); changed(); }

// fromSync: a photo that came from the sheet (not sent back)
export async function putPhoto(pid, data, fromSync) { S.photos.set(pid, data); await req(tx('photos', 'readwrite').put(data, pid)); if (!fromSync) { S.photoPend.add(pid); await saveKV('photoPend', [...S.photoPend]); } changed(); }
export async function photoSent(pids) { for (const p of pids) S.photoPend.delete(p); await saveKV('photoPend', [...S.photoPend]); }
export async function delPhoto(pid) { S.photos.delete(pid); await req(tx('photos', 'readwrite').delete(pid)); changed(); }

// backup file: everything except photos (unless asked)
export function exportAll(withPhotos) {
  const o = { app: 'muallim', v: 1, at: new Date().toISOString(), settings: S.settings, classes: S.classes, pupils: S.pupils, events: S.events };
  if (withPhotos) o.photos = Object.fromEntries(S.photos);
  return o;
}
export async function importAll(o, mode = 'merge') {
  if (!o || o.app !== 'muallim') throw new Error('not ours');
  if (mode === 'replace') {
    await req(tx('events', 'readwrite').clear()); S.events = [];
    S.classes = []; S.pupils = [];
  }
  if (o.settings) S.settings = Object.assign(defaultSettings(), S.settings, o.settings);
  for (const c of o.classes || []) { const i = S.classes.findIndex(x => x.id === c.id); if (i < 0) S.classes.push(c); else S.classes[i] = Object.assign(S.classes[i], c); }
  for (const p of o.pupils || []) { const i = S.pupils.findIndex(x => x.id === p.id); if (i < 0) S.pupils.push(p); else S.pupils[i] = Object.assign(S.pupils[i], p); }
  const have = new Map(S.events.map(e => [e.id, e]));
  const st = tx('events', 'readwrite');
  for (const e of o.events || []) {
    const old = have.get(e.id);
    if (!old) { st.put(e); S.events.push(e); }
    else if ((e.dt || '') > (old.dt || '')) { Object.assign(old, e); st.put(old); }
  }
  await new Promise(r => { st.transaction.oncomplete = r; st.transaction.onerror = r; });
  S.events.sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0);
  if (o.photos) for (const k in o.photos) await putPhoto(k, o.photos[k]);
  await Promise.all([saveKV('settings', S.settings), saveKV('classes', S.classes), saveKV('pupils', S.pupils)]);
  changed();
}

export function onChange(fn) { subs.add(fn); return () => subs.delete(fn); }
let pend = false;
export function changed() { S._v = (S._v || 0) + 1; if (pend) return; pend = true; queueMicrotask(() => { pend = false; subs.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }); }

// helpers
// records of the CURRENT term (older terms stay in the history, see liveAll)
export const live = () => S.events.filter(e => !e.del && (e.term || 't1') === S.settings.termId);
export const liveAll = () => S.events.filter(e => !e.del);
export const pupil = id => S.pupils.find(p => p.id === id);
export const klass = id => S.classes.find(c => c.id === id);
export const pupilsOf = cls => S.pupils.filter(p => p.cls === cls && !p.gone).sort((a, b) => a.no - b.no);
