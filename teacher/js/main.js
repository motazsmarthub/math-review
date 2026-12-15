// مساعد المعلّم — app frame and router.
import { S, openStore, onChange } from './store.js';
import { fill, h, $ } from './ui.js';
import { viewToday } from './views/today.js';
import { viewClass } from './views/cls.js';
import { viewPupil } from './views/pupil.js';
import { viewMarks } from './views/marks.js';
import { viewTV } from './views/tv.js';
import { viewSettings } from './views/settings.js';
import { viewTools } from './views/tools.js';
import { viewSeats } from './views/seats.js';
import { viewImport } from './views/importer.js';
import { viewTiers } from './views/tiers.js';
import { viewReview } from './views/review.js';
import { installRow } from './install.js';
import { startSync, syncState, linkThisDevice } from './sync.js';
import { takeRedirect, afterSignIn, driveSignIn, driveOn, preloadGoogle, signInMsg } from './drive.js';
import { toast } from './ui.js';
import { reviewFor, REVIEW_GRADES, GRADE_NAME } from './links.js';
import { applyScheme } from './model.js';
import { saveSettings } from './store.js';

const NAV = [
  { href: '#/', icon: '🏠', label: 'اليوم', match: r => r === '' },
  { href: '#/c', icon: '👥', label: 'الصفوف', match: r => r.startsWith('c') || r.startsWith('p/') },
  { href: '#/m', icon: '📊', label: 'الدرجات', match: r => r.startsWith('m') },
  { href: '#/more', icon: '☰', label: 'المزيد', match: r => r.startsWith('s') || r.startsWith('more') || r.startsWith('tools') || r.startsWith('tiers') || r.startsWith('import') }
];

let current = null;           // {route, render, dispose}
const keep = {};              // per-view state kept across re-renders (mode, scroll …)
export const state = keep;

function route() { return decodeURIComponent(location.hash.replace(/^#\/?/, '')); }

export function go(r) { location.hash = '#/' + r; }

function frame(r, content, opts = {}) {
  const app = $('#app');
  app.className = opts.bare ? 'bare' : '';
  fill(app, 
    opts.bare ? null : h('header', { class: 'top' },
      opts.back ? h('a', { class: 'back', href: opts.back, 'aria-label': 'رجوع' }, '‹') : h('span', { class: 'logo' }, '✓'),
      h('div', { class: 'ttl' }, opts.title || 'مساعد المعلّم', opts.sub && h('small', null, opts.sub)),
      h('div', { class: 'tacts' }, opts.actions || [], cloud())),
    h('main', { class: 'main ' + (opts.mainClass || '') }, content),
    opts.bare ? null : h('nav', { class: 'bnav' }, NAV.map(n => h('a', { href: n.href, class: n.match(r) ? 'on' : '' }, h('span', { class: 'ni' }, n.icon), h('span', null, n.label)))));
}

function render(keepScroll) {
  const r = route();
  const y = keepScroll ? window.scrollY : 0;
  if (current && current.dispose) current.dispose();
  let v;
  const [a, b] = [r.split('/')[0], r.split('/').slice(1).join('/')];
  if (a === 'link') v = viewLink(b);
  else if (!S.settings.setup && a !== 's') v = viewSettings('', { first: true });
  else if (a === '') v = viewToday();
  else if (a === 'c') v = b ? viewClass(b) : viewToday({ classesOnly: true });
  else if (a === 'p') v = viewPupil(b);
  else if (a === 'm') v = viewMarks(b);
  else if (a === 'tv') v = viewTV(b);
  else if (a === 's') v = viewSettings(b);
  else if (a === 'tools') v = viewTools(b);
  else if (a === 'seats') v = viewSeats(b);
  else if (a === 'import') v = viewImport(b);
  else if (a === 'tiers') v = viewTiers(b);
  else if (a === 'review') v = viewReview(b);
  else if (a === 'more') v = viewMore();
  else v = viewToday();
  current = v;
  frame(r, v.el, v);
  if (keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
}

function viewMore() {
  const item = (href, icon, label, sub) => h('a', { class: 'row link', href }, h('span', { class: 'rico' }, icon), h('span', { class: 'rmain' }, label, sub && h('small', null, sub)), h('span', { class: 'chev' }, '‹'));
  return {
    title: 'المزيد',
    el: h('div', { class: 'list' },
      installRow(),
      ...REVIEW_GRADES.map(g => h('a', { class: 'row link', href: reviewFor(g), target: '_blank', rel: 'noopener' }, h('span', { class: 'rico' }, '📚'), h('span', { class: 'rmain' }, 'برنامج المراجعة – الصف ' + GRADE_NAME[g], h('small', null, 'للطلاب: الدروس والأسئلة ، تعرض منه سؤالًا على التلفاز')), h('span', { class: 'chev' }, '↗'))),
      item('#/tiers', '🏆', 'لوحات الترتيب', 'السلوك ، المشاركة ، المستوى الحقيقي ، وترتيب الصفوف'),
      item('#/import', '📥', 'أدخل ملفًّا', 'درجات تيمز ، نتائج فورمز ، Excel ، CSV ، صور الطلاب'),
      item('#/tools', '🧰', 'وسائل المعلّم', 'اختيار طالب ، مؤقّت ، السبّورة التفاعلية (قريبًا)'),
      item('#/s', '⚙️', 'الإعدادات', 'الصفوف والقوائم ، الصور ، الفصل الدراسي ، النسخ الاحتياطي'),
      item('#/s/scheme', '🧮', 'توزيع الدرجات', 'الأعمدة وطريقة حساب كلّ عمود'),
      item('#/s/sync', '☁️', 'الحفظ في جوجل', saveWhere()))
  };
}

// re-render the current view when data changes, unless the view handles it itself
// a new device that just received its classes from Google leaves the welcome page by itself
let wasSetup = null;
onChange(() => {
  applyScheme();
  if (wasSetup === false && S.settings.setup && route().split('/')[0] !== 's') { wasSetup = true; render(false); return; }
  wasSetup = !!S.settings.setup;
  if (current && current.live) current.live(); else render(true);
});
window.addEventListener('hashchange', () => render(false));

(async function start() {
  try {
    await openStore();
    wasSetup = !!S.settings.setup;
    applyScheme();
    // back from Google's sign-in page (iPhone home-screen app): finish signing in
    const back = takeRedirect();
    render(false);
    if (back) afterSignIn().then(r => toast(r.err ? 'دخلت ، لكنّ الحفظ لم يكتمل: ' + r.err : 'دخلت بحساب جوجل ✓', { kind: r.err ? 'bad' : '' })).catch(e => toast('لم يتمّ الدخول: ' + e.message, { kind: 'bad' }));
    if (driveOn()) preloadGoogle().catch(() => { });
  } catch (e) {
    console.error(e);
    $('#app').replaceChildren(h('div', { class: 'boot err' }, 'تعذّر فتح التخزين على هذا الجهاز. جرّب متصفّحًا آخر ، أو أغلق وضع التصفّح الخاص.'));
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
})();

export const rerender = () => render(true);

export const saveWhere = () => S.settings.drive && S.settings.drive.on ? 'في حسابك ' + (S.settings.drive.email || '') : S.settings.sync.url ? 'في جدولك على جوجل' : 'على هذا الجهاز فقط';

// the small cloud in the top bar: is everything saved in the teacher's Google account?
function cloud() {
  const st = syncState();
  if (!st.on) return null;
  // Google's key lasts an hour: one tap opens it again (Google's small window may only open after a tap)
  if (st.needTap) {
    const t = st.pending ? `${st.pending} تسجيلًا ينتظر: اضغط ليُحفظ في حسابك على جوجل` : 'اضغط ليتّصل بحسابك على جوجل';
    return h('button', { class: 'cloud wait', title: t, 'aria-label': t, onclick: () => driveSignIn().then(r => toast(r.err ? 'لم يُحفظ: ' + r.err : 'حُفظ في حسابك على جوجل ✓', { kind: r.err ? 'bad' : '' })).catch(e => toast(signInMsg(e), { kind: 'bad', ms: 6000 })) }, '☁', h('small', null, '↻'));
  }
  const txt = st.busy ? '…' : st.err ? '!' : st.pending ? String(st.pending) : '✓';
  const t = st.err ? 'لم يُحفظ: ' + st.err : st.pending ? `${st.pending} تسجيلًا لم يُحفظ بعد` : 'كلّ شيء محفوظ في حسابك على جوجل';
  return h('a', { class: 'cloud' + (st.err ? ' bad' : st.pending ? ' wait' : ''), href: '#/s/sync', title: t, 'aria-label': t }, '☁', h('small', null, txt));
}
let kick = () => { };
onChange(() => { const st = syncState(); if (st.on && st.pending && !st.busy) kick(); const c = document.querySelector('.top .cloud'); if (c) c.replaceWith(cloud() || document.createComment('')); });
setTimeout(() => { kick = startSync(); }, 1500);

// a new device opens the link the teacher sent himself: it links itself and brings the classes and records from his sheet.
// The linking runs ONCE per link (saving settings re-renders the app; it must not start the linking again).
let linking = null;
function viewLink(id) {
  const el = h('div', { class: 'card hello' }, h('h2', null, 'ربط هذا الجهاز…'), h('p', { class: 'muted' }, 'لحظة واحدة.'));
  const show = res => {
    if (res.ok) fill(el, h('h2', null, 'رُبط هذا الجهاز ✓'), h('p', null, res.r.err ? 'لكنّ الاستقبال لم يكتمل: ' + res.r.err : 'وصلت الصفوف والتسجيلات من جدولك.'),
      h('div', { class: 'frow' }, h('a', { class: 'btn pri big', href: '#/' }, 'ابدأ')));
    else fill(el, h('h2', null, 'لم يُربط'), h('p', null, String(res.e.message) === 'closed' ? 'انتهت ربع الساعة. من الجهاز المربوط اضغط «اربط جهازًا آخر» مرّة أخرى ، ثمّ افتح الرابط الجديد.' : 'لم يتمّ الربط: ' + res.e.message),
      h('div', { class: 'frow' }, h('a', { class: 'btn', href: '#/' }, 'رجوع')));
  };
  if (!linking || linking.id !== id) {
    linking = { id, p: (async () => {
      try {
        if (!/^[\w-]{20,}$/.test(id)) throw new Error('الرابط غير صحيح');
        S.settings.sync.url = 'https://script.google.com/macros/s/' + id + '/exec';
        await saveSettings();
        return { ok: true, r: await linkThisDevice() };
      } catch (e) { return { ok: false, e }; }
    })() };
  }
  linking.p.then(show);
  return { title: 'مساعد المعلّم', el, live: () => { } };
}
