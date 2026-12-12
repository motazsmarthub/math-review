// «قل أو اكتب»: the teacher says (or types) a sentence like «زيد سالم ما حل الواجب» and the app turns it into records.
// No subscription: the phone's own free voice typing + a reader of the usual class sentences (names, and words like شارك / نسي / ما حل / إزعاج).
// It always SHOWS what it understood first; nothing is recorded until the teacher presses «سجّل».
import { S, pupilsOf, addEvents, setDeleted, klass } from './store.js';
import { h, sheet, toast, avatar, fill, vibrate } from './ui.js';

const norm = s => String(s || '').replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[،,.!؟?]/g, ' ').replace(/عبد\s+/g, 'عبد').replace(/\s+/g, ' ').trim();
const words = s => norm(s).split(' ').filter(Boolean);

// what each kind of sentence means (checked in this order; the first that fits wins for that part of the sentence)
const RULES = [
  { k: 'hw', v: 0, label: '📘 لم يحلّ الواجب', re: /(ما|لم|مب|مو) ?(حل|حلو|سوى|سوا|يحل|كتب)|بدون واجب|ناسي الواجب|نسي الواجب/ },
  { k: 'hw', v: 0.5, label: '📘 الواجب ناقص', re: /واجب(ه)? ناقص|حل نص|ناقص الواجب/ },
  { k: 'hw', v: 1, label: '📘 حلّ الواجب', re: /حل (ال)?واجب|سوى (ال)?واجب|واجب(ه)? كامل/ },
  { k: 'forgot', v: 1, label: '🎒 نسي الكتاب أو الأدوات', re: /(نسي|نسوا|ناسي|ناسين|ما جاب|ما جابوا|ما يب|ما يابوا|بدون|ما عنده|ما عندهم|ما معه|ما معهم) (ال)?(كتاب|كتابه|ادوات|ادواته|دفتر|دفتره|مسطره|فرجار)/ },
  { k: 'beh', v: -0.5, label: '⚠️ سلوك', re: /ازعاج|يزعج|ازعج|سوالف|يسولف|يتكلم|كلام جانبي|تنمر|يتنمر|استهزا|يستهزي|ضرب|ما التزم|لم يلتزم|عناد|يعاند|تاخر|متاخر|الهاتف|التلفون|جوال|يلعب/, reason: true },
  { k: 'hots', v: 1, label: '💡 فكرة متميّزة', re: /فكره|متميز|ذكي|عبقري|حل صعب|سؤال صعب|تفكير/ },
  { k: 'part', v: 1, label: '⭐ +١ مشاركة', re: /شارك|مشارك|جاوب|اجاب|زايد|زائد|\+ ?1|ممتاز|احسن|صح/ },
  { k: 'quiz', label: '📝 درجة القصير', re: /(القصير|الاختبار|اختبار)\s*(\d+(\.\d+)?)/, num: 2 },
  { k: 'note', label: '🗒️ ملاحظة خاصّة', re: /ملاحظه|لاحظ|انتبه/ }
];
const BEH_WORDS = [['ازعاج|يزعج|ازعج', 'إزعاج الزملاء'], ['سوالف|يسولف|يتكلم|كلام', 'كلام جانبي'], ['تنمر|يتنمر|استهزا|يستهزي|ضرب', 'استهزاء أو تنمّر'],
  ['ما التزم|لم يلتزم|عناد|يعاند', 'لم يلتزم بالتعليمات'], ['تاخر|متاخر', 'تأخّر عن الحصّة'], ['الهاتف|التلفون|جوال', 'استعمال الهاتف'], ['يلعب', 'لعب في الحصّة']];

// find the pupils named in the text (full or short name, nickname); returns [{p, at}] in reading order
export function findPupils(text, cls) {
  const W = words(text), ps = cls ? pupilsOf(cls) : S.pupils.filter(p => !p.gone);
  // «وعمر»: the joined «و» (and) is not part of the name
  const eq = (w, n) => w === n || (w && w.length > 3 && w[0] === 'و' && w.slice(1) === n);
  const hits = [];
  for (const p of ps) {
    const nameW = words(p.name), shortW = words(p.short), nick = p.nick ? words(p.nick) : null;
    let best = null;
    for (let i = 0; i < W.length && !best; i++) {
      // first name + family name (the usual way), or the first two words of the full name, or the nickname
      if (shortW.length >= 2 && eq(W[i], shortW[0]) && W[i + 1] === shortW[1]) best = { at: i, len: 2, score: 3 };
      else if (nameW.length >= 2 && eq(W[i], nameW[0]) && W[i + 1] === nameW[1]) best = { at: i, len: 2, score: 2 };
      else if (nick && nick.every((n, j) => j ? W[i + j] === n : eq(W[i], n))) best = { at: i, len: nick.length, score: 3 };
    }
    if (best) hits.push(Object.assign({ p }, best));
  }
  // one word alone (first name or family name), only if exactly one boy in the class has it
  for (let i = 0; i < W.length; i++) {
    if (hits.some(x => i >= x.at && i < x.at + x.len)) continue;
    const same = ps.filter(p => { const s = words(p.short); return eq(W[i], s[0]) || eq(W[i], s[s.length - 1]); });
    if (same.length === 1 && !hits.some(x => x.p.id === same[0].id)) hits.push({ p: same[0], at: i, len: 1, score: 1 });
  }
  return hits.sort((a, b) => a.at - b.at);
}

// split the sentence at each name: what follows a name (until the next name) is about him; «الكل / الجميع» = the whole class
export function understand(text, cls) {
  const W = words(text), hits = findPupils(text, cls), out = [];
  const segs = hits.map((x, i) => ({ who: [x.p], from: x.at + x.len, to: i + 1 < hits.length ? hits[i + 1].at : W.length }));
  // «فلان وفلان ما حلوا الواجب»: names with nothing between them share the words after the last one
  for (let i = segs.length - 2; i >= 0; i--) {
    const between = W.slice(segs[i].from, segs[i].to).join(' ');
    if (!between || between === 'و' || between === 'و ' ) { segs[i + 1].who = segs[i].who.concat(segs[i + 1].who); segs.splice(i, 1); }
  }
  segs.forEach((s, i) => s.prev = segs[i - 1]);
  for (const s of segs) {
    const part = W.slice(s.from, s.to).join(' ');
    const acts = [];
    for (const r of RULES) {
      const m = part.match(r.re); if (!m) continue;
      if (acts.some(a => a.k === r.k)) continue;
      if (r.k === 'part' && acts.some(a => a.k === 'beh' || (a.k === 'hw' && a.v === 0))) continue;   // «ما حل صح» is not participation
      const a = { k: r.k, v: r.v, label: r.label };
      if (r.num) { a.v = Number(m[r.num]); a.label += ': ' + a.v; }
      if (r.reason) { const bw = BEH_WORDS.find(([re]) => new RegExp(re).test(part)); a.note = bw ? bw[1] : 'ملاحظة'; a.label += ' – ' + a.note; }
      if (r.k === 'note') { a.note = text.trim(); }
      acts.push(a);
    }
    if (!acts.length && s.prev && s.prev.acts.length && /(^| )مع$/.test(s.prev.part)) acts.push(...s.prev.acts);
    s.acts = acts; s.part = part;
    for (const p of s.who) for (const a of acts) out.push(Object.assign({ p }, a));
    if (!acts.length) for (const p of s.who) out.push({ p, k: null, label: '❓ لم أفهم ما المطلوب له' });
  }
  return { hits, items: out };
}

export function openSay(cls) {
  const c = cls ? klass(cls) : null;
  let rec = null, listening = false;
  const ta = h('textarea', { rows: 3, class: 'roster', placeholder: 'مثل: زيد سالم ما حل الواجب ، وعمرو ناصر شارك' });
  const res = h('div', { class: 'sayres' });
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = SR ? h('button', { class: 'btn mic', onclick: toggle }, '🎤 تكلّم') : null;
  function toggle() {
    if (listening) { rec && rec.stop(); return; }
    rec = new SR(); rec.lang = 'ar-KW'; rec.interimResults = true; rec.continuous = false;
    const before = ta.value ? ta.value + ' ' : '';
    rec.onresult = e => { let t = ''; for (const r of e.results) t += r[0].transcript; ta.value = before + t; };
    rec.onend = () => { listening = false; mic.classList.remove('on'); mic.textContent = '🎤 تكلّم'; read(); };
    rec.onerror = e => { toast(e.error === 'not-allowed' ? 'اسمح للمتصفّح باستعمال الميكروفون' : 'لم أسمع جيّدًا ، حاول مرّة أخرى'); };
    rec.start(); listening = true; mic.classList.add('on'); mic.textContent = '⏹ أنهِ'; vibrate();
  }
  function read() {
    const { items } = understand(ta.value, cls);
    if (!ta.value.trim()) { fill(res); return; }
    if (!items.length) { fill(res, h('p', { class: 'warn' }, 'لم أجد اسم طالب في الجملة. اذكر الاسم الأوّل واسم العائلة.')); return; }
    const keep = items.map(it => !!it.k);
    fill(res,
      h('p', { class: 'muted' }, 'هذا ما فهمته. أزل علامة ما لا تريده ، ثمّ سجّل:'),
      h('div', { class: 'list' }, items.map((it, i) => h('label', { class: 'row sayit' + (it.k ? '' : ' no') },
        it.k ? h('input', { type: 'checkbox', checked: true, onchange: e => keep[i] = e.target.checked }) : h('span', { class: 'rico' }, '❓'),
        avatar(it.p, 36), h('span', { class: 'rmain' }, it.p.short, h('small', null, it.label))))),
      h('div', { class: 'frow end' }, h('button', { class: 'btn pri', onclick: save }, 'سجّل')));
    async function save() {
      const list = items.filter((it, i) => it.k && keep[i]).map(it => ({ cls: it.p.cls, pid: it.p.id, k: it.k, v: it.v, note: it.note || (it.k === 'part' || it.k === 'hw' ? 'بالصوت' : undefined) }));
      if (!list.length) return;
      const evs = await addEvents(list);
      close();
      toast(`سُجّل ${evs.length}`, { undo: async () => { for (const e of evs) await setDeleted(e); }, ms: 6000 });
    }
  }
  const close = sheet(`قل أو اكتب${c ? ' – ' + c.title : ''}`, h('div', null,
    h('p', { class: 'muted' }, 'اذكر اسم الطالب ثمّ ما حدث. يمكن أكثر من طالب في جملة واحدة.'),
    ta, h('div', { class: 'frow' }, mic, h('button', { class: 'btn', onclick: read }, 'افهم')),
    res,
    h('details', { class: 'muted small' }, h('summary', null, 'ما الذي يفهمه؟'),
      h('p', null, 'شارك / جاوب صح ← مشاركة. فكرة متميّزة / ذكي ← تفكير. نسي الكتاب / ما جاب الأدوات ← نسيان. ما حلّ الواجب / حلّ الواجب / واجبه ناقص. إزعاج / يسولف / تنمّر / ما التزم / تأخّر / الهاتف ← سلوك. القصير ١٥ ← درجة القصير. ملاحظة … ← ملاحظة خاصّة.'),
      h('p', null, 'يستعمل الكتابة الصوتيّة المجّانيّة في الهاتف ، ولا يحتاج اشتراكًا. لا يُسجَّل شيء قبل أن تضغط «سجّل».'))), { wide: true });
  ta.addEventListener('input', () => { clearTimeout(ta._t); ta._t = setTimeout(read, 600); });
  setTimeout(() => ta.focus(), 80);
}
