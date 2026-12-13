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
  photoPend: new Set(),// photos added on this device and not yet sent to the Google Sheet
  drivePend: new Set(),// … and not yet saved in the teacher's Google Drive
  photoAt: {},      // pid -> when the photo was set (the newest photo wins between devices)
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
  S.drivePend = new Set((await req(tx('kv').get('drivePend'))) || []);
  S.photoAt = (await req(tx('kv').get('photoAt'))) || {};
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

// Marks given in the lesson (participation, a great idea, behaviour) wait for the teacher's OK after class
// («مراجعة الحصّة», OFF until the teacher turns it on) before they count: some are given only to calm the class. pend = waiting, show = for show only
// (seen in class, never counted). S.showOnly = the hidden mode of the class screen: taps look the same, count nothing.
export const REVIEW_KINDS = new Set(['part', 'hots', 'beh']);
// add one or more records; returns the records
export async function addEvents(list) {
  const now = new Date().toISOString();
  const out = list.map(f => {
    const e = Object.assign({ id: newId(), t: now, dev: S.dev, sy: 0, term: S.settings.termId }, f);
    if (REVIEW_KINDS.has(e.k) && !e.src) {
      if (S.showOnly) e.show = 1;
      if (S.settings.review === true && e.pend == null) e.pend = 1;          // only when the teacher turned the review on
    }
    return e;
  });
  const st = tx('events', 'readwrite');
  for (const e of out) { st.put(e); S.events.push(e); }
  await new Promise(r => { st.transaction.oncomplete = r; st.transaction.onerror = r; });
  changed();
  return out;
}
export const addEvent = f => addEvents([f]).then(a => a[0]);

// «by»: the device that changed it last (it keeps the newest copy in its own file in Google Drive)
export async function setDeleted(ev, del = 1) {
  ev.del = del ? 1 : 0; ev.sy = 0; ev.dt = new Date().toISOString(); ev.by = S.dev;
  await req(tx('events', 'readwrite').put(ev));
  changed();
}
// several records changed at once (the lesson review)
export async function updateEvents(list) {
  const now = new Date().toISOString();
  const st = tx('events', 'readwrite');
  for (const ev of list) { ev.sy = 0; ev.dt = now; ev.by = S.dev; st.put(ev); }
  await new Promise(r => { st.transaction.oncomplete = r; st.transaction.onerror = r; });
  changed();
}
export async function updateEvent(ev) { ev.sy = 0; ev.dt = new Date().toISOString(); ev.by = S.dev; await req(tx('events', 'readwrite').put(ev)); changed(); }
// records that came from another device, written in one go
export async function putEvents(list) {
  if (!list.length) return;
  const st = tx('events', 'readwrite');
  for (const e of list) st.put(e);
  await new Promise(r => { st.transaction.oncomplete = r; st.transaction.onerror = r; });
}

// fromSync: a photo that came from the sheet or from Drive (not sent back); «at» = when it was set
export async function putPhoto(pid, data, fromSync, at) {
  S.photos.set(pid, data); await req(tx('photos', 'readwrite').put(data, pid));
  S.photoAt[pid] = at || new Date().toISOString(); await saveKV('photoAt', S.photoAt);
  if (!fromSync) { S.photoPend.add(pid); S.drivePend.add(pid); await saveKV('photoPend', [...S.photoPend]); await saveKV('drivePend', [...S.drivePend]); }
  changed();
}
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

// a short fingerprint of the lists and settings: they are sent again only when it changes
export function metaSig() {
  const t = JSON.stringify([S.classes, S.pupils.map(p => [p.id, p.name, p.nick, p.gone]), S.settings.cols, S.settings.quizzes, S.settings.schemeAt, S.settings.term, S.settings.halfDate, S.settings.marksDue, S.settings.pass, S.settings.listsAt]);
  let x = 5381; for (let i = 0; i < t.length; i++) x = ((x << 5) + x + t.charCodeAt(i)) | 0;
  return t.length + ':' + (x >>> 0).toString(36);
}

export function onChange(fn) { subs.add(fn); return () => subs.delete(fn); }
let pend = false;
export function changed() { S._v = (S._v || 0) + 1; if (pend) return; pend = true; queueMicrotask(() => { pend = false; subs.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }); }

// helpers
// records of the CURRENT term (older terms stay in the history, see liveAll)
export const live = () => S.events.filter(e => !e.del && (e.term || 't1') === S.settings.termId);
export const liveAll = () => S.events.filter(e => !e.del);
// the records that make marks: not «for show only», not waiting for the lesson review
export const counted = () => live().filter(e => !e.show && !(e.pend && S.settings.review === true));   // review off: waiting ones count
// the lesson records still waiting for the teacher's OK (of one class, or all)
export const pending = cls => S.settings.review === true ? live().filter(e => e.pend && (!cls || e.cls === cls)) : [];
export const pupil = id => S.pupils.find(p => p.id === id);
export const klass = id => S.classes.find(c => c.id === id);
export const pupilsOf = cls => S.pupils.filter(p => p.cls === cls && !p.gone).sort((a, b) => a.no - b.no);
