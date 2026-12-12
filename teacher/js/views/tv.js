// The class TV: praise only. A tap gives +1 in front of everyone. Never negatives, never marks.
import { S, klass, pupilsOf, live, addEvent, setDeleted } from '../store.js';
import { fill, h, avatar, toast } from '../ui.js';
import { dayOf } from '../model.js';
import { reviewFor } from '../links.js';

function weekStart() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); return d.toISOString(); }

export function viewTV(cls) {
  const c = klass(cls);
  const el = h('div', { class: 'tv' });
  if (!c) return { bare: true, el: h('p', { class: 'empty' }, 'هذا الصف غير موجود.') };
  let last = null;

  function draw() {
    const ps = pupilsOf(cls), ws = weekStart();
    const week = {}; for (const e of live()) if (e.cls === cls && e.k === 'part' && e.t >= ws) week[e.pid] = (week[e.pid] || 0) + (e.v || 1);
    layout(ps.length);
    fill(el, 
      h('div', { class: 'tvtop' },
        h('a', { class: 'tvx', href: '#/c/' + encodeURIComponent(cls), 'aria-label': 'خروج' }, '✕'),
        h('div', { class: 'tvtitle' }, c.title),
        h('span', { class: 'tvr' },
          h('a', { class: 'tvundo', href: reviewFor(c.grade), target: '_blank', rel: 'noopener', title: 'سؤال من برنامج المراجعة', 'aria-label': 'سؤال من برنامج المراجعة' }, '📚 سؤال'),
          last ? h('button', { class: 'tvundo', onclick: async () => { const e = last; last = null; await setDeleted(e); } }, 'تراجع') : null,
          document.fullscreenEnabled ? h('button', { class: 'tvundo', title: 'ملء الشاشة', 'aria-label': 'ملء الشاشة', onclick: () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }); } }, '⛶') : null)),
      // a phone held upright: the TV shows the class best sideways (when the phone's screen is sent to the TV)
      innerWidth < innerHeight && innerWidth < 700 ? h('p', { class: 'tvhint' }, '📱↔️ أدِر الهاتف بالعرض إذا كنت تعرضه على التلفاز') : null,
      h('div', { class: 'tvgrid' }, ps.map(p => h('button', { class: 'tvt', 'data-pid': p.id, onclick: ev => praise(p, ev.currentTarget) },
        h('span', { class: 'tvav' }, avatar(p, 96)),
        h('span', { class: 'tvn' }, p.nick || p.short),
        S.settings.tvStars && week[p.id] ? h('span', { class: 'tvs' }, '⭐'.repeat(Math.min(5, week[p.id])) + (week[p.id] > 5 ? '+' : '')) : null))));
  }

  // the whole class on ONE screen when it is wide (TV, laptop): columns from the screen's shape; phones scroll
  function layout(n) {
    // a small sideways screen (a phone sent to the TV) gets a thin top bar and compact tiles, so the whole class still fits
    const small = innerHeight < 520;
    const W = innerWidth - 32, H = innerHeight - (small ? 64 : 112), gap = small ? 6 : 12;
    let cols = Math.max(3, Math.ceil(Math.sqrt(n * W / H * 0.9)));
    let rows = Math.ceil(n / cols);
    const rowH = (H - gap * (rows - 1)) / rows;
    const fit = W > H && rowH >= 58;
    const compact = fit && rowH < 110;
    el.classList.toggle('fit', fit); el.classList.toggle('compact', compact);
    el.style.setProperty('--cols', fit ? cols : (W < 500 ? 3 : W < 800 ? 4 : 5));
    el.style.setProperty('--rowh', fit ? rowH + 'px' : 'auto');
    el.style.setProperty('--gap', gap + 'px');
    el.style.setProperty('--avs', fit ? Math.round(Math.min(rowH * (compact ? 0.42 : 0.58), (W / cols) * 0.6)) + 'px' : '88px');
  }
  const onResize = () => draw();
  addEventListener('resize', onResize);

  async function praise(p, t) {
    last = await addEvent({ cls, pid: p.id, k: 'part', v: 1, note: 'tv' });
    const tile = el.querySelector(`[data-pid="${CSS.escape(p.id)}"]`) || t;
    tile.classList.remove('glow'); void tile.offsetWidth; tile.classList.add('glow');
    const r = tile.getBoundingClientRect();
    const burst = h('div', { class: 'burst', style: { left: (r.left + r.width / 2) + 'px', top: (r.top + r.height / 2) + 'px' } },
      h('span', { class: 'plus' }, '+١'), ...Array.from({ length: 10 }, (_, i) => h('i', { style: { '--a': (i * 36) + 'deg' } })));
    document.body.append(burst); setTimeout(() => burst.remove(), 1400);
    const big = h('div', { class: 'tvbig' }, h('span', null, 'أحسنت يا ' + (p.nick || p.short.split(' ')[0])));
    document.body.append(big); setTimeout(() => big.remove(), 1600);
  }

  draw();
  try { if (!document.fullscreenElement && document.documentElement.requestFullscreen && matchMedia('(min-width: 900px)').matches) document.documentElement.requestFullscreen().catch(() => { }); } catch (e) { }
  return { bare: true, el, live: draw, dispose: () => { removeEventListener('resize', onResize); try { document.fullscreenElement && document.exitFullscreen(); } catch (e) { } } };
}
