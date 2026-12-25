/* One click shows one thing (Motaz, 25 Dec: «Look at the specific thing that you're expecting to look at»).
   show/index.html is the page he opens: a strip above, the program below in a frame (g6/?test=1&show=teacher). This file runs inside the
   program: it goes to the exact place and answers by itself at a human pace. Loaded only when the address has ?show= ; ?test=1 keeps everything in the test store, so nobody's progress is touched. */
const G = window.__G6, W = ms => new Promise(r => setTimeout(r, ms)), $ = s => document.querySelector(s), vis = e => e && e.getBoundingClientRect().width > 0;
const GR = /الصف السابع/.test(document.title) || G.SK['g7-area'] ? 7 : 6, url = new URLSearchParams(location.search), NAME = url.get('show');
/* a first-time visitor's welcome tour, notice, video question and fun pop-ups must not cover the thing being shown (test store only) */
{ const P = 'g6t-'; for (const [k, v] of [['toured', 1], ['typeDetected', 1], ['notice', 1], ['funOn', 0], ['vidAsked', Object.keys(G.SK)]]) try { localStorage.setItem(P + k, JSON.stringify(v)) } catch (e) {} }
const press = e => { if (!e) return; const o = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true }; e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)); e.click() };
const clean = () => document.querySelectorAll('.splash,#vidAskOv,#tourOv,#padDim,#filmOv').forEach(e => e.remove());
function ring(e, ms = 2600) { if (!vis(e)) return; const b = e.getBoundingClientRect(), d = document.createElement('div');
  d.style.cssText = `position:fixed;left:${b.left - 8}px;top:${b.top - 8}px;width:${b.width + 16}px;height:${b.height + 16}px;border:4px solid #ff9d00;border-radius:16px;z-index:2147483000;pointer-events:none;box-shadow:0 0 0 6px #ff9d0044`;
  document.body.append(d); d.animate([{ transform: 'scale(1.25)', opacity: 0 }, { transform: 'none', opacity: 1 }], 350); setTimeout(() => d.remove(), ms) }
async function open(key, want, mode = 'steps') {
  const mk = G.SK[key].make; let q = null; if (want) for (let i = 0; i < 600 && !(q && want(q)); i++) q = mk();
  if (q) G.SK[key].make = () => q; location.hash = '#s-' + key;
  for (let i = 0; i < 60 && !(G.S && G.S.key === key && $('.st')); i++) { await W(150); press(document.getElementById('vaNo')) }
  clean(); press($('#primeAd .pax')); const m = $(`.seg button[data-m="${mode}"]`); if (m && G.S.mode !== mode) press(m);
  if (q) { G.newQ(); G.SK[key].make = mk } await calm() }
const calm = async () => { for (let i = 0; i < 60; i++) { await W(150); const k = window.__kit && __kit.state(); if (!G.S.busy && !(k && (k.BUSY || k.TRAV))) return } };
async function type(s) { for (const c of String(s)) { press($(`#dock .pad button[data-d="${c === '-' ? 'neg' : c}"]`) || (c === '-' ? null : null)); await W(380) } }
async function answer() { const S = G.S, i = S.i, a = G.cur() && G.cur().a; if (!a) return;
  if (a.k === 'ch') { const b = $(`.st.now [data-c="${a.c}"]`); ring(b, 700); await W(600); press(b) }
  else if (a.k === 'int' || a.k === 'dec') await type(a.v);
  else if (a.k === 'frac') { const [n, d] = a.v; S.box = 1; G.render(); await type(n); S.box = 2; G.render(); await type(d) }
  for (let t = 0; t < 50 && S.i === i && !S.done; t++) await W(60);
  if (S.i === i && !S.done) { press(document.getElementById('chk')); for (let t = 0; t < 30 && S.i === i && !S.done; t++) await W(60) } }
const same = q => { const m = (q.steps || []).filter(s => s.m).map(s => JSON.stringify(s.m)); return new Set(m).size < m.length };

const SHOWS = {
  async teacher(ok) {
    await open('g-tri', q => q.steps.length > 2 && q.steps[0].a && q.steps[0].a.k === 'int'); if (!ok()) return; await W(1200); await answer(); await W(3600); if (!ok()) return;
    await calm(); const a = G.cur() && G.cur().a; if (a && a.k === 'int') { await type(a.v === 11 ? 12 : 11); await W(300); press(document.getElementById('chk')) } else if (a && a.k === 'ch') press([...document.querySelectorAll('.st.now [data-c]')].find(b => +b.dataset.c !== a.c));
    await W(3800); if (!ok()) return; const h = document.getElementById('hint'); ring(h, 900); await W(800); press(h); await W(7000); if (!ok()) return;
    while (ok() && G.cur() && !G.S.done && !$('.win')) { await answer(); await W(1700) } },
  async angle(ok) {
    await open('g-tri', same); for (let n = 0; n < 6 && ok() && G.cur() && !G.S.done; n++) { await answer(); await W(1500); if (n > 0) ring($('.fig svg'), 1300) } },
  async dec(ok) {
    await open('u3-dec', q => /١٧[^]*٢٠/.test(String(q.m || q.q))); for (let n = 0; n < 6 && ok() && G.cur() && !G.S.done; n++) { const b = document.getElementById('scrb'); if (vis(b)) { ring(b, 1300); await W(1300); press(b); return } await answer(); await W(1500) } },
  async buttons(ok) {
    await open('g-tri'); await W(800); const s = document.getElementById('set'); ring(s, 1500); await W(1400); if (!ok()) return; press(s); await W(900); ring($('[data-kitpick]') && $('[data-kitpick]').parentNode, 2500) },
  async cup(ok) {
    await open('g-tri', q => q.steps.length < 4); while (ok() && G.cur() && !G.S.done && !$('.win')) { await answer(); await W(900) } await W(900); const w = $('.win'); if (w) w.scrollIntoView({ block: 'center', behavior: 'smooth' }) },
  async half(ok) {
    await open('g7-composite', q => q.steps.some(s => s.lbl === 'المثلّث')); for (let n = 0; n < 5 && ok() && G.cur() && !G.S.done; n++) { await answer(); await W(1500); if (n === 0 || n === 1) ring($('.st.now'), 1500) } },
  async sum(ok) {
    await open('g7-stats', q => q.steps.some(s => s.lbl === 'المجموع')); for (let n = 0; n < 12 && ok() && G.cur() && !G.S.done; n++) { const on = G.cur().lbl === 'المجموع'; if (on) ring($('.st.now .runrow'), 1200); await W(on ? 1300 : 200); await answer(); await W(on ? 900 : 300) } },
  async medals() { clean(); const t = $('.tile'); if (t) { t.scrollIntoView({ block: 'center' }); await W(500); ring(t, 3000) } },
};
const cur = SHOWS[NAME];
if (cur) { await W(700); document.querySelectorAll('.ov').forEach(e => e.remove()); try { await cur(() => true) } catch (e) { console.warn('show', e) } }
