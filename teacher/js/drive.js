// «ادخل بحساب جوجل»: for any teacher, with nothing to set up. The data is saved in files the app makes in the teacher's
// OWN Google Drive (folder «مساعد المعلّم»). The app can see ONLY the files it made (permission drive.file). There is no
// server in between and no codes: the same button on the phone and on the computer, and both see the same classes,
// records and photos.
// Files: events-<device>.json  each device writes only ITS OWN records (so two devices never overwrite each other)
//        meta.json             classes, names and settings (the newest lists and scheme win)
//        photos.json           the pupils' small photos (the newest photo of each pupil wins)
// Google's key lasts one hour. When it runs out, the records wait on the device and the cloud in the top bar asks for one
// tap (Google allows its small window to open only after a tap).
import { S, saveKV, changed, putPhoto, putEvents, metaSig } from './store.js';

export const CLIENT_ID = '301261321936-b04vaslojkceba4upjil07l6aceue7ck.apps.googleusercontent.com';
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const API = 'https://www.googleapis.com/drive/v3', UP = 'https://www.googleapis.com/upload/drive/v3/files';
// the test copies on this PC (localhost) use their own folder, so test names never mix with a teacher's real data
const FOLDER = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'مساعد المعلّم – تجربة' : 'مساعد المعلّم';
const TK = 'muallim.gtok', ST = 'muallim.gst', NEED = 'needTap';

let tok = null; try { tok = JSON.parse(localStorage.getItem(TK) || 'null'); } catch (e) { }
let busy = false, lastErr = '', lastOk = 0, lastRun = 0;
const D = () => S.settings.drive || (S.settings.drive = {});
export const driveOn = () => !!(S.settings.drive && S.settings.drive.on);
const tokenOk = () => !!(tok && tok.exp > Date.now() + 90e3);
function setTok(t, sec) { tok = { t, exp: Date.now() + (Number(sec) || 3599) * 1000 }; try { localStorage.setItem(TK, JSON.stringify(tok)); } catch (e) { } }
function dropTok() { tok = null; try { localStorage.removeItem(TK); } catch (e) { } }

// this device's records: the ones it made, and the ones it changed last
const mine = e => (e.by || e.dev) === S.dev;
const ownWaiting = () => { const at = D().evAt; return S.events.filter(e => mine(e) && (!at || (e.dt || e.t) >= at)).length; };
export function driveState() {
  const on = driveOn();
  return { on, busy, err: lastErr, ok: lastOk, email: on ? D().email || '' : '', needTap: on && !tokenOk(), pending: on ? ownWaiting() + S.drivePend.size : 0 };
}

// ---------- Google's sign-in window ----------
let gisP = null, client = null, waiting = null;
export function preloadGoogle() {
  if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
  return gisP || (gisP = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => res(); s.onerror = () => { gisP = null; s.remove(); rej(new Error('لا إنترنت')); };
    document.head.appendChild(s);
  }));
}
// an iPhone app added to the home screen cannot use Google's small window: it goes to Google's page and comes back
const homeScreenIphone = () => navigator.standalone === true;
const home = () => location.origin + location.pathname.replace(/index\.html$/, '');
// Browsers open Google's window only DURING the tap: so nothing may be awaited before it opens. The script is loaded
// beforehand (preloadGoogle on the welcome page, the saving page and when signed in); if it is not ready yet, the tap
// waits for it and tries (it may then be blocked, and the message asks for one more tap).
function getToken({ choose } = {}) {
  if (homeScreenIphone()) return redirectAuth(choose);
  if (window.google && google.accounts && google.accounts.oauth2) return askGoogle(choose);
  return preloadGoogle().then(() => askGoogle(choose));
}
function askGoogle(choose) {
  return new Promise((res, rej) => {
    if (!client) client = google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID, scope: SCOPE,
      callback: r => { const w = waiting; waiting = null; if (!w) return; if (r && r.access_token) { setTok(r.access_token, r.expires_in); w.res(); } else w.rej(new Error(r && r.error === 'access_denied' ? 'denied' : (r && r.error) || 'no')); },
      error_callback: e => { const w = waiting; waiting = null; if (w) w.rej(new Error(e && e.type === 'popup_closed' ? 'closed' : e && e.type === 'popup_failed_to_open' ? 'blocked' : (e && e.type) || 'no')); }
    });
    waiting = { res, rej };
    const o = { prompt: choose ? 'select_account' : '' };
    if (!choose && D().email) o.login_hint = D().email;
    client.requestAccessToken(o);
  });
}
function redirectAuth(choose) {
  const st = Math.random().toString(36).slice(2) + Date.now().toString(36);
  try { localStorage.setItem(ST, st); } catch (e) { }
  const p = new URLSearchParams({ client_id: CLIENT_ID, redirect_uri: home(), response_type: 'token', scope: SCOPE, state: st, include_granted_scopes: 'true' });
  if (choose) p.set('prompt', 'select_account'); else if (D().email) p.set('login_hint', D().email);
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + p);
  return new Promise(() => { });
}
// on start: Google sends the teacher back with the key in the address (#access_token=…). Returns true when signed in.
export function takeRedirect() {
  const hs = location.hash;
  if (!/(access_token|error)=/.test(hs) || !/state=/.test(hs)) return false;
  const p = new URLSearchParams(hs.replace(/^#\/?/, ''));
  let want = ''; try { want = localStorage.getItem(ST) || ''; localStorage.removeItem(ST); } catch (e) { }
  history.replaceState(null, '', home() + (S.settings.setup ? '#/s/sync' : '#/'));
  if (!p.get('access_token') || !want || p.get('state') !== want) return false;
  setTok(p.get('access_token'), p.get('expires_in'));
  return true;
}

// the button «ادخل بحساب جوجل» (and the cloud when the hour is over). Call it from a tap.
export async function driveSignIn(opts = {}) {
  await getToken(opts);
  return afterSignIn();
}
export async function afterSignIn() {
  const d = D();
  const j = await (await api(`${API}/about?fields=user(emailAddress)`)).json();
  const mail = (j.user && j.user.emailAddress) || '';
  if (!d.on || (d.email && mail && d.email !== mail)) {
    // first time on this device (or another account): send everything this device has, take everything that is there
    Object.assign(d, { on: true, folder: '', seen: {}, evAt: '', evSig: '', metaSig: '' });
    for (const pid of S.photos.keys()) S.drivePend.add(pid);
    await saveKV('drivePend', [...S.drivePend]);
  }
  d.email = mail;
  await saveKV('settings', S.settings); changed();
  return driveSync({ force: true });
}
export async function driveSignOut() {
  const t = tok && tok.t; dropTok();
  try { if (t && window.google && google.accounts) google.accounts.oauth2.revoke(t, () => { }); } catch (e) { }
  D().on = false; await saveKV('settings', S.settings); changed();
}

// ---------- Drive ----------
async function api(url, opt = {}) {
  if (!tokenOk()) throw new Error(NEED);
  const r = await fetch(url, Object.assign({}, opt, { headers: Object.assign({ Authorization: 'Bearer ' + tok.t }, opt.headers || {}) }));
  if (r.status === 401) { dropTok(); throw new Error(NEED); }
  if (!r.ok) { let m = ''; try { m = (await r.json()).error.message; } catch (e) { } const er = new Error(m || 'Drive ' + r.status); er.status = r.status; throw er; }
  return r;
}
const qs = s => encodeURIComponent(s);
async function folder() {
  const d = D();
  if (d.folder) return d.folder;
  const j = await (await api(`${API}/files?q=${qs(`name='${FOLDER}' and mimeType='application/vnd.google-apps.folder' and trashed=false`)}&orderBy=createdTime&fields=files(id)`)).json();
  d.folder = (j.files && j.files[0] && j.files[0].id) ||
    (await (await api(`${API}/files?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: FOLDER, mimeType: 'application/vnd.google-apps.folder' }) })).json()).id;
  await saveKV('settings', S.settings);
  return d.folder;
}
async function listIn(fid) {
  const j = await (await api(`${API}/files?q=${qs(`'${fid}' in parents and trashed=false`)}&pageSize=1000&fields=files(id,name,modifiedTime)`)).json();
  return j.files || [];
}
// files are kept small (gzip) when the browser can; reading takes both
async function read(id) {
  const b = new Uint8Array(await (await api(`${API}/files/${id}?alt=media`)).arrayBuffer());
  const txt = b[0] === 0x1f && b[1] === 0x8b ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : new TextDecoder().decode(b);
  return JSON.parse(txt);
}
async function pack(obj) {
  const s = JSON.stringify(obj);
  if (typeof CompressionStream === 'function') return new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
  return new Blob([s]);
}
async function write(fid, files, name, obj) {
  const blob = await pack(obj), have = files.find(f => f.name === name);
  let r;
  if (have) r = await api(`${UP}/${have.id}?uploadType=media&fields=id,name,modifiedTime`, { method: 'PATCH', headers: { 'Content-Type': 'application/octet-stream' }, body: blob });
  else {
    const b = 'muallim' + Math.random().toString(36).slice(2);
    const body = new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, parents: [fid] })}\r\n--${b}\r\nContent-Type: application/octet-stream\r\n\r\n`, blob, `\r\n--${b}--`]);
    r = await api(`${UP}?uploadType=multipart&fields=id,name,modifiedTime`, { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body });
  }
  const f = await r.json(), i = files.findIndex(x => x.name === name);
  if (i >= 0) files[i] = f; else files.push(f);
  return f;
}

// ---------- one round: bring what changed elsewhere, send what changed here ----------
export async function driveSync({ force } = {}) {
  if (!driveOn() || busy || !navigator.onLine) return driveState();
  if (!tokenOk()) { changed(); return driveState(); }
  // between taps in class: at most every 20 seconds (leaving the app or pressing the button sends at once)
  if (!force && Date.now() - lastRun < 20000) return driveState();
  busy = true; lastRun = Date.now(); changed();
  const d = D();
  try {
    const fid = await folder();
    let files;
    try { files = await listIn(fid); } catch (e) { if (e.status === 404) { d.folder = ''; files = await listIn(await folder()); } else throw e; }
    const seen = d.seen || (d.seen = {});
    // 1) bring
    for (const f of files) {
      const m = /^events-(.+)\.json$/.exec(f.name);
      if (!m || m[1] === S.dev || seen[f.name] === f.modifiedTime) continue;
      await mergeEvents(await read(f.id)); seen[f.name] = f.modifiedTime;
    }
    const mf = files.find(f => f.name === 'meta.json');
    if (mf && seen['meta.json'] !== mf.modifiedTime) { if (await mergeMeta(await read(mf.id))) d.metaSig = metaSig(); seen['meta.json'] = mf.modifiedTime; }
    const pf = files.find(f => f.name === 'photos.json');
    let pobj = null;
    if (pf && seen['photos.json'] !== pf.modifiedTime) { pobj = await read(pf.id); await mergePhotos(pobj); seen['photos.json'] = pf.modifiedTime; }
    await saveKV('settings', S.settings);
    // 2) send: this device's records, in its own file
    // It also carries the records of devices that have no file in Drive (e.g. the phone that reached this computer through
    // the Google Sheet), so nothing this device knows is left out; when that device signs in too, the newest copy wins.
    const inDrive = new Set(files.map(f => (/^events-(.+)\.json$/.exec(f.name) || [])[1]).filter(Boolean));
    const keep = S.events.filter(e => { const w = e.by || e.dev; return w === S.dev || !inDrive.has(w); });
    let last = ''; for (const e of keep) { const x = e.dt || e.t || ''; if (x > last) last = x; }
    const esig = keep.length + '|' + last;
    if (ownWaiting() || !d.evAt || d.evSig !== esig) {
      const stamp = new Date().toISOString();
      const own = keep.map(e => { const o = Object.assign({}, e); delete o.sy; delete o.sq; return o; });
      if (own.length) await write(fid, files, `events-${S.dev}.json`, own);
      d.evAt = stamp; d.evSig = esig;
    }
    // the lists and settings: only from a device that has lists (an empty new device must never wipe them)
    const ms = metaSig();
    if (S.pupils.length && S.classes.length && d.metaSig !== ms) {
      const set = Object.assign({}, S.settings); delete set.sync; delete set.drive;
      const f = await write(fid, files, 'meta.json', { app: 'muallim', at: new Date().toISOString(), pupils: S.pupils, classes: S.classes, settings: set });
      seen['meta.json'] = f.modifiedTime; d.metaSig = ms;
    }
    // photos added here: put them into the shared photos file (read it fresh so nothing of the other devices is lost)
    const send = [...S.drivePend].filter(pid => S.photos.has(pid));
    if (send.length) {
      if (!pobj) pobj = pf ? await read(pf.id) : {};
      for (const pid of send) pobj[pid] = { d: S.photos.get(pid), at: S.photoAt[pid] || new Date().toISOString() };
      const f = await write(fid, files, 'photos.json', pobj);
      seen['photos.json'] = f.modifiedTime;
    }
    if (S.drivePend.size) { S.drivePend.clear(); await saveKV('drivePend', []); }
    await saveKV('settings', S.settings);
    lastErr = ''; lastOk = Date.now();
  } catch (e) {
    lastErr = e.message === NEED ? '' : String(e.message || e);
    if (e.message !== NEED) console.warn('drive', e);
  }
  busy = false; changed();
  return driveState();
}

async function mergeEvents(list) {
  const have = new Map(S.events.map(e => [e.id, e])), put = [];
  let added = 0;
  for (const e of list || []) {
    if (!e || !e.id) continue;
    const old = have.get(e.id);
    if (!old) { e.sy = 1; S.events.push(e); put.push(e); added++; }
    else if ((e.dt || '') > (old.dt || '')) { Object.assign(old, e); old.sy = 1; put.push(old); }
  }
  await putEvents(put);
  if (added) S.events.sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0);
  if (put.length) changed();
}
async function mergeMeta(j) {
  if (!j || j.app !== 'muallim') return false;
  const set = j.settings || {}, s = S.settings;
  let tookAll = false;
  if (!s.setup && !S.pupils.length) {
    // a new device: take the classes, names and settings as they are (and do not send them straight back)
    const keep = { sync: s.sync, drive: s.drive };
    if (j.pupils && j.pupils.length) { S.pupils = j.pupils; await saveKV('pupils', S.pupils); }
    if (j.classes && j.classes.length) { S.classes = j.classes; await saveKV('classes', S.classes); }
    Object.assign(s, set, keep, { setup: !!S.pupils.length || !!s.setup });
    tookAll = true;
  } else {
    if (j.pupils && j.pupils.length && (set.listsAt || '') > (s.listsAt || '')) {
      // the newer lists win, but a class only this device has is kept (classes are never deleted in the app)
      const rc = new Set((j.classes || []).map(c => c.id)), rp = new Set(j.pupils.map(p => p.id));
      const extraC = S.classes.filter(c => !rc.has(c.id)), extraP = S.pupils.filter(p => !rp.has(p.id) && !rc.has(p.cls));
      S.pupils = j.pupils.concat(extraP); if (j.classes && j.classes.length) S.classes = j.classes.concat(extraC); s.listsAt = set.listsAt;
      await saveKV('pupils', S.pupils); await saveKV('classes', S.classes);
    }
    if ((set.schemeAt || '') > (s.schemeAt || '')) for (const k of ['cols', 'quizzes', 'schemeAt', 'pass']) if (k in set) s[k] = set[k];
  }
  await saveKV('settings', s); changed();
  return tookAll;
}
async function mergePhotos(obj) {
  for (const pid in obj || {}) {
    const p = obj[pid];
    if (!p || !p.d || S.drivePend.has(pid)) continue;
    if (!S.photos.has(pid) || (p.at || '') > (S.photoAt[pid] || '')) await putPhoto(pid, p.d, true, p.at);
  }
}
// what to tell the teacher when Google's sign-in did not finish
export function signInMsg(e) {
  const m = String(e && e.message || e);
  if (m === 'closed') return 'أُغلقت نافذة جوجل قبل أن تكتمل. حاول مرّة أخرى.';
  if (m === 'blocked') return 'المتصفّح منع نافذة جوجل. اضغط الزرّ مرّة أخرى (صارت جاهزة) ، وإن تكرّر فاسمح بالنوافذ المنبثقة لهذا الموقع.';
  if (m === 'denied') return 'لم تُعطِ الإذن. البرنامج يحتاجه ليحفظ ملفّاته في حسابك.';
  return 'لم يتمّ الدخول: ' + m;
}
