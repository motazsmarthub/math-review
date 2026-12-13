// The link with the teacher's own Google Sheet: send what this device recorded, bring what the other devices recorded.
// Works in the background; in class without internet everything waits on the device and goes later.
// Two ways to keep the data in the teacher's own Google account (either or both):
//  - «ادخل بحساب جوجل» (drive.js): for every teacher, nothing to set up;
//  - the teacher's own Google Sheet program (below): the first way, used by the app's author.
import { S, saveKV, changed, putPhoto, photoSent, metaSig } from './store.js';
import { driveOn, driveState, driveSync } from './drive.js';

let busy = false, timer = 0, lastErr = '', lastOk = 0;
const sheetOn = () => !!(S.settings.sync.url && S.settings.sync.key);
export const syncState = () => {
  const dv = driveState(), sh = sheetOn();
  const pending = (sh ? S.events.filter(e => !e.sy).length + S.photoPend.size : 0) + dv.pending;
  const ok = sh && dv.on ? Math.min(lastOk, dv.ok) : sh ? lastOk : dv.ok;
  return { on: sh || dv.on, sheet: sh, drive: dv.on, email: dv.email, needTap: dv.needTap, busy: busy || dv.busy, err: (sh && lastErr) || dv.err, ok, pending };
};

// the sheet first (if linked), then Drive (if signed in). quiet = in the background (Drive waits 20 s between rounds)
export async function syncNow({ quiet, force } = {}) {
  if (sheetOn()) await sheetSync({ quiet });
  if (driveOn()) await driveSync({ force: force || !quiet });
  return syncState();
}

async function post(body) {
  const r = await fetch(S.settings.sync.url, { method: 'POST', body: JSON.stringify(Object.assign({ key: S.settings.sync.key }, body)) });
  const j = await r.json(); if (j.err) throw new Error(j.err); return j;
}
async function get(params) {
  const u = new URL(S.settings.sync.url); u.searchParams.set('key', S.settings.sync.key);
  for (const k in params) u.searchParams.set(k, params[k]);
  const r = await fetch(u); const j = await r.json(); if (j.err) throw new Error(j.err); return j;
}

async function sheetSync({ quiet } = {}) {
  if (!sheetOn() || busy || !navigator.onLine) return;
  busy = true; changed();
  try {
    // 1) send: records not yet sent, in batches
    const pend = S.events.filter(e => !e.sy);
    for (let i = 0; i < pend.length; i += 200) {
      const batch = pend.slice(i, i + 200).map(e => { const o = Object.assign({}, e); delete o.sy; delete o.sq; return o; });
      await post({ events: batch });
      await markSent(pend.slice(i, i + 200));
    }
    // the class lists and settings, only when they changed
    // never from a device that has no lists yet or has not received the sheet once: it would wipe the real lists
    const sig = metaSig();
    if (S.settings.sync.meta !== sig && S.pupils.length && S.classes.length && S.settings.sync.seq) {
      const set = Object.assign({}, S.settings); delete set.sync;
      await post({ pupils: S.pupils, classes: S.classes, settings: set, meta: 1 });
      S.settings.sync.meta = sig; await saveKV('settings', S.settings);
    }
    // 2) bring: everything newer than our last visit
    const since = S.settings.sync.seq || 0;
    const j = await get({ since, meta: 1 });
    await merge(j);
    S.settings.sync.seq = j.seq || since; await saveKV('settings', S.settings);
    // photos: send the ones added here (a few at a time), bring the ones added elsewhere
    if (!S.settings.sync.photosInit && S.photos.size) { for (const pid of S.photos.keys()) S.photoPend.add(pid); await saveKV('photoPend', [...S.photoPend]); S.settings.sync.photosInit = 1; await saveKV('settings', S.settings); }
    const ppend = [...S.photoPend].filter(pid => S.photos.has(pid));
    for (let i = 0; i < ppend.length; i += 15) {
      const part = ppend.slice(i, i + 15);
      const pr = await post({ photos: part.map(pid => ({ pid, data: S.photos.get(pid) })) });
      if (!pr.photosAt) break;                 // an older sheet program that cannot keep photos yet: keep them waiting
      await photoSent(part);
    }
    const pj = await get({ photos: S.settings.sync.photosAt || '0' });
    let latest = S.settings.sync.photosAt || '';
    for (const ph of pj.photos || []) { if (ph.data && !S.photoPend.has(ph.pid)) await putPhoto(ph.pid, ph.data, true); if (ph.at > latest) latest = ph.at; }
    if (latest !== (S.settings.sync.photosAt || '')) { S.settings.sync.photosAt = latest; await saveKV('settings', S.settings); }
    lastErr = ''; lastOk = Date.now();
  } catch (e) { lastErr = String(e.message || e); if (!quiet) console.warn('sync', e); }
  busy = false; changed();
}

async function markSent(list) {
  const db = await new Promise(r => { const q = indexedDB.open('muallim'); q.onsuccess = () => r(q.result); });
  const tx = db.transaction('events', 'readwrite'), st = tx.objectStore('events');
  for (const e of list) { e.sy = 1; st.put(e); }
  await new Promise(r => { tx.oncomplete = r; tx.onerror = r; });
}

// Google Sheets turns a class name like «6-1» into a DATE (1 June). The class is part of every id («6-1#08»), so take it from there.
const clsOf = id => String(id || '').split('#')[0];
function fixCls(o, id) { const c = clsOf(id); if (c && o.cls !== c) { o.cls = c; return true; } return false; }
async function merge(j) {
  for (const e of j.events || []) if (e.pid) fixCls(e, e.pid);
  for (const p of j.pupils || []) fixCls(p, p.id);
  await repairLocal();
  const have = new Map(S.events.map(e => [e.id, e]));
  const db = await new Promise(r => { const q = indexedDB.open('muallim'); q.onsuccess = () => r(q.result); });
  const tx = db.transaction('events', 'readwrite'), st = tx.objectStore('events');
  let n = 0;
  for (const e of j.events || []) {
    e.sy = 1; const old = have.get(e.id);
    if (!old) { S.events.push(e); st.put(e); n++; }
    else if ((e.dt || '') > (old.dt || '') && old.sy) { Object.assign(old, e); st.put(old); n++; }
  }
  await new Promise(r => { tx.oncomplete = r; tx.onerror = r; });
  if (n) S.events.sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0);
  // newer lists from another device (names, nicknames, seats)
  if (j.settings && S.settings.setup && j.pupils && j.pupils.length && (j.settings.listsAt || '') > (S.settings.listsAt || '')) {
    S.pupils = j.pupils; if (j.classes && j.classes.length) S.classes = j.classes; S.settings.listsAt = j.settings.listsAt;
    await saveKV('pupils', S.pupils); await saveKV('classes', S.classes); await saveKV('settings', S.settings);
  }
  // a new device: take the lists and settings from the sheet
  if (j.pupils && j.pupils.length && !S.pupils.length) { S.pupils = j.pupils; await saveKV('pupils', S.pupils); }
  if (j.classes && j.classes.length && !S.classes.length) { S.classes = j.classes; await saveKV('classes', S.classes); }
  // a scheme changed on another device (newer) reaches this one too
  if (j.settings && S.settings.setup && (j.settings.schemeAt || '') > (S.settings.schemeAt || '')) { for (const k of ['cols', 'quizzes', 'schemeAt', 'pass']) if (k in j.settings) S.settings[k] = j.settings[k]; await saveKV('settings', S.settings); }
  if (j.settings && !S.settings.setup) { const keep = S.settings.sync; Object.assign(S.settings, j.settings, { sync: keep, setup: true }); await saveKV('settings', S.settings); }
  return n;
}

// gentle schedule: soon after a record, every minute while open, and when the internet comes back
export function startSync() {
  const kick = (ms = 2500) => { clearTimeout(timer); timer = setTimeout(() => syncNow({ quiet: true }), ms); };
  addEventListener('online', () => kick(500));
  // coming back: bring the news; leaving the app: send at once
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(300); else syncNow({ quiet: true, force: true }); });
  setInterval(() => { if (!document.hidden) syncNow({ quiet: true }); }, 60000);
  kick(800);
  return kick;
}

// linking a device with no codes: the device makes its own long random key and sends it while the link window is open
export async function linkThisDevice() {
  const a = new Uint8Array(18); crypto.getRandomValues(a);
  const k = [...a].map(b => b.toString(36).padStart(2, '0')).join('').slice(0, 28);
  const r = await fetch(S.settings.sync.url, { method: 'POST', body: JSON.stringify({ claim: k }) });
  const j = await r.json();
  if (!j.claimed) throw new Error(j.err === 'closed' ? 'closed' : (j.err || 'no'));
  S.settings.sync.key = k; S.settings.sync.seq = 0; await saveKV('settings', S.settings);
  await sheetSync();
  return { err: lastErr };
}
// a linked device opens the window for another one (15 minutes)
export async function openForAnother() { return post({ open: 1 }); }

// a device that already received date-like class names (before this fix) is repaired in place, once
async function repairLocal() {
  let pu = false; for (const p of S.pupils) if (fixCls(p, p.id)) pu = true;
  if (pu) await saveKV('pupils', S.pupils);
  const bad = S.events.filter(e => e.pid && fixCls(e, e.pid));
  if (bad.length) {
    const db = await new Promise(r => { const q = indexedDB.open('muallim'); q.onsuccess = () => r(q.result); });
    const tx = db.transaction('events', 'readwrite'), st = tx.objectStore('events');
    for (const e of bad) st.put(e);
    await new Promise(r => { tx.oncomplete = r; tx.onerror = r; });
  }
  if (pu || bad.length) changed();
}
