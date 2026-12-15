// «📲 ثبّت البرنامج على جهازك» (his ask, 15 Dec), the same way as the review program's welcome page:
// Android and computers → the system's own install window, one tap; iPhone / iPad (Safari has no install window) → three big
// steps. On Android the installed app keeps the browser's data; on iPhone the home-screen app has its OWN storage, so it
// says to press «ادخل بحساب جوجل» there to bring the data.
import { changed } from './store.js';
import { h, sheet, toast } from './ui.js';

let ev = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; changed(); });
addEventListener('appinstalled', () => { ev = null; changed(); toast('✓ ثُبّت البرنامج: تجده بين برامج جهازك', { ms: 5000 }); });

export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isSamsung = () => /SamsungBrowser/.test(navigator.userAgent);

// the row for «المزيد» and the welcome page
export function installRow() {
  if (isInstalled()) return h('div', { class: 'row' }, h('span', { class: 'rico' }, '✓'), h('span', { class: 'rmain' }, 'البرنامج مثبّت على هذا الجهاز', h('small', null, 'يفتح من أيقونته كأيّ برنامج ، ويعمل بلا إنترنت')));
  return h('button', { class: 'row link install', onclick: install },
    h('span', { class: 'rico' }, '📲'),
    h('span', { class: 'rmain' }, 'ثبّت البرنامج على جهازك', h('small', null, ev ? 'بلمسة واحدة: يصير أيقونة على شاشتك ويعمل بلا إنترنت' : isIOS() ? 'ثلاث خطوات في سفاري' : 'يصير أيقونة على شاشتك ويعمل بلا إنترنت')),
    h('span', { class: 'chev' }, '‹'));
}

export async function install() {
  if (ev) {
    const e = ev; ev = null;
    e.prompt();
    const c = await e.userChoice.catch(() => ({}));
    if (c.outcome === 'accepted' && isSamsung()) toast('في متصفّح سامسونج: إن لم تجد الأيقونة ، اضغط سهم التنزيل ⬇ في شريط العنوان ثمّ «إضافة».', { ms: 8000 });
    changed();
    return;
  }
  if (isIOS()) {
    sheet('ثبّته على الآيفون أو الآيباد', h('div', { class: 'insteps' },
      h('ol', null,
        h('li', null, 'افتح هذا الرابط في ', h('b', null, 'سفاري'), '.'),
        h('li', null, 'اضغط زرّ ', h('b', null, '«⋯»'), ' أو زرّ المشاركة ', h('span', { class: 'big' }, '⬆️'), ' في أسفل الشاشة.'),
        h('li', null, 'اختر ', h('b', null, '«إضافة إلى الصفحة الرئيسية»'), ' ، ثمّ ', h('b', null, '«إضافة»'), '.')),
      h('p', { class: 'note' }, '📌 البرنامج المثبّت في الآيفون له ذاكرة منفصلة: افتحه من أيقونته ، واضغط ', h('b', null, '«ادخل بحساب جوجل»'), ' فتصل صفوفك وتسجيلاتك.'),
      h('div', { class: 'arrow' }, '⬇')));
    return;
  }
  // no install window offered (it was dismissed before, or this browser has none): the browser's own menu
  sheet('ثبّت البرنامج', h('div', { class: 'insteps' },
    h('p', null, 'من قائمة المتصفّح:'),
    h('ul', null,
      h('li', null, h('b', null, 'Chrome:'), ' اضغط ', h('b', null, '⋮'), ' أعلى الشاشة ، ثمّ ', h('b', null, '«تثبيت التطبيق»'), ' أو ', h('b', null, '«إضافة إلى الشاشة الرئيسية»'), '.'),
      h('li', null, h('b', null, 'متصفّح سامسونج:'), ' اضغط سهم التنزيل ', h('b', null, '⬇'), ' في شريط العنوان ، أو ', h('b', null, '☰'), ' ثمّ ', h('b', null, '«إضافة الصفحة إلى» ← «الشاشة الرئيسية»'), '.'),
      h('li', null, h('b', null, 'الحاسوب:'), ' اضغط أيقونة التثبيت في آخر شريط العنوان.')),
    h('p', { class: 'muted small' }, 'إذا ثبّتّه من المتصفّح نفسه الذي تستعمله الآن ، تبقى بياناتك كما هي.')));
}
