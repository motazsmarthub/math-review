// The help menu (his wish, 15 Dec: "everything that would possibly need an explanation is inside of that help
// menu"). Opened from the start screen («مساعدة») and from the pause card. Its words are all in words.js (W.help):
// sections of questions, each opening to its answer, and a search box that keeps only the questions and answers
// holding the word typed. CFG.HELP = false hides both buttons.

import { W } from './words.js';

// (Arabic letters that are written in more than one way are made the same before comparing: أ إ آ → ا, ة → ه,
// ى → ي, and the short vowel marks are dropped, so «الضب» finds «الضبّ»)
const plain = (t) =>
  t
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();

/** Open the help menu inside `parent`; `onClose` runs when it is closed. */
export function openHelp(parent, onClose = () => {}) {
  const box = document.createElement('div');
  box.className = 'sn-shelf sn-help';
  box.innerHTML = `
    <div class="sn-shelf-in">
      <div class="sn-shelf-bar"><button type="button" data-close>${W.close}</button><b>${W.helpTitle}</b></div>
      <input class="sn-help-find" type="search" placeholder="${W.helpFind}" aria-label="${W.helpFind}">
      ${W.help
        .map(
          (sec) => `<section class="sn-help-sec"><h3>${sec.t}</h3>${sec.q
            .map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`)
            .join('')}</section>`,
        )
        .join('')}
      <p class="sn-help-none" hidden>${W.helpNone}</p>
    </div>`;
  parent.appendChild(box);
  const close = () => {
    box.remove();
    onClose();
  };
  box.querySelector('[data-close]').addEventListener('click', close);
  const find = box.querySelector('.sn-help-find');
  find.addEventListener('input', () => {
    const want = plain(find.value.trim());
    let any = false;
    for (const sec of box.querySelectorAll('.sn-help-sec')) {
      let here = false;
      for (const d of sec.querySelectorAll('details')) {
        const hit = !want || plain(d.textContent).includes(want);
        d.hidden = !hit;
        // (a search opens what it found)
        d.open = !!want && hit;
        here ||= hit;
      }
      sec.hidden = !here;
      any ||= here;
    }
    box.querySelector('.sn-help-none').hidden = any;
  });
  return box;
}
