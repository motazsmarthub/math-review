"""Makes ONE self-contained HTML file of Number Snake that opens by itself: double-click it, or open it inside an
app's file viewer. No web server is needed (the real game needs one, because a browser does not load its script
files straight from the disk).

Inside the one file: the styles, every script, a stand-in question (one easy question instead of the review
program's), play time without limit, and a small folded "Try" panel on the first screen.
It is for TRYING the game only. The real game is index.html, beside the review program.

Usage (from anywhere):   python games/number-snake/check/make-onefile.py
Result:                  for-gaming-pc/number-snake-onefile.html   (run this again after any change to the game)
"""
import base64
import json
import re
import sys
import time
from pathlib import Path

GAME = Path(__file__).resolve().parent.parent
OUT = GAME.parent.parent / 'for-gaming-pc' / 'number-snake-onefile.html'

# The order matters: a file comes after the files it takes things from.
# bots.js and rules.js take from each other: bots.js goes first and reaches rules.js only when its functions run.
ORDER = ['words', 'maths', 'land', 'bots', 'rules', 'store', 'sound', 'skins', 'maps', 'art', 'film', 'help', 'report', 'game', 'main']
LATE = {('bots', 'rules')}

IMPORT = re.compile(r"^import (.+?) from '\./(\w+)\.js';[ \t]*$", re.M)
EXPORT = re.compile(r"^export (async function\*?|function\*?|const|let|class) ([A-Za-z_$][\w$]*)", re.M)


def stop(why):
    sys.exit('make-onefile: ' + why)


def module(name):
    """One script file as a closed box that hands out what it shares (the names after «export»)."""
    src = (GAME / 'js' / (name + '.js')).read_text(encoding='utf-8')

    def take(m):
        what, frm = m.group(1).strip(), m.group(2)
        if frm not in ORDER:
            stop(name + '.js takes from ' + frm + '.js, which is not in ORDER')
        late = (name, frm) in LATE
        if not late and ORDER.index(frm) > ORDER.index(name):
            stop(name + '.js takes from ' + frm + '.js, which comes later in ORDER')
        if what.startswith('* as '):
            return 'const ' + what[5:].strip() + ' = __m.' + frm + ';'
        names = [n.strip() for n in what.strip('{} ').split(',') if n.strip()]
        if late:
            lines = []
            for n in names:
                theirs, _, mine = n.partition(' as ')
                lines.append('const ' + (mine or theirs) + ' = (...args) => __m.' + frm + '.' + theirs + '(...args);')
            return ' '.join(lines)
        return 'const { ' + ', '.join(n.replace(' as ', ': ') for n in names) + ' } = __m.' + frm + ';'

    src = IMPORT.sub(take, src)
    if re.search(r'^import\b', src, re.M):
        stop(name + '.js has an import line this script cannot read (keep each import on one line)')
    shared = [m.group(2) for m in EXPORT.finditer(src)]
    src = EXPORT.sub(lambda m: m.group(1) + ' ' + m.group(2), src)
    if re.search(r'^export\b', src, re.M):
        stop(name + '.js has an export line this script cannot read')
    if '</script' in src:
        stop(name + '.js holds the text </script, which would end the one file early')
    return ('// ===================== js/' + name + '.js =====================\n'
            '__m.' + name + ' = (() => {\n' + src.rstrip() + '\nreturn { ' + ', '.join(shared) + ' };\n})();\n')


def swap(text, old, new, what):
    if text.count(old) != 1:
        stop('expected exactly one «' + what + '» in the page, found ' + str(text.count(old)))
    return text.replace(old, new)


TRY_STYLE = """
      /* ---- only in the single-file copy ---- */
      .backapp { display: none !important; }
      #sn-try { position: fixed; top: 8px; left: 8px; z-index: 9999; direction: ltr; text-align: left;
        font: 14px/1.4 system-ui, Tahoma, sans-serif; color: #2a1a3a; }
      /* (only on the first screen: not while a round, its cards or a shelf are open) */
      body:not([data-snake='menu']) #sn-try { display: none; }
      body:has(.sn-play) #sn-try { display: none; }
      #sn-try button { font: inherit; font-weight: 700; cursor: pointer; border-radius: 10px; border: 2px solid #4a148c;
        background: #fff; color: #4a148c; padding: 3px 9px; margin: 2px; }
      #sn-try button.on { background: #4a148c; color: #fff; }
      #sn-try-box { margin-top: 6px; background: rgba(255, 255, 255, 0.96); border-radius: 12px; padding: 8px 10px;
        max-width: min(92vw, 430px); max-height: 80vh; overflow: auto; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3); }
      #sn-try-box p { margin: 4px 0; }
      #sn-demo-cap { position: fixed; left: 50%; top: 262px; transform: translateX(-50%); z-index: 9998; width: max-content;
        max-width: 92%; box-sizing: border-box; padding: 6px 12px; border-radius: 12px; background: rgba(20, 12, 34, 0.82);
        color: #fff; font: 700 14px/1.35 system-ui, sans-serif; direction: ltr; text-align: center; pointer-events: none; }
      #sn-demo-stop { position: fixed; left: 8px; bottom: 8px; z-index: 9999; font: 700 12px system-ui, sans-serif;
        padding: 4px 9px; border-radius: 9px; border: 0; background: rgba(20, 12, 34, 0.75); color: #fff; }
      #sn-demo-cap.low { top: 330px; }
      #sn-demo-cap[hidden], #sn-demo-stop[hidden] { display: none; }
      #sn-try-box b { display: inline-block; min-width: 5.2em; }
"""

TRY_PANEL = """
    <!-- The folded "Try" panel (only in the single-file copy): sets what the NEXT round starts with. -->
    <div id="sn-try">
      <button type="button" id="sn-try-pill">Try &#9662;</button>
      <button type="button" id="sn-demo-pill">&#9654; Watch the demo</button>
      <button type="button" id="sn-boss-pill">&#9654; Watch the boss</button>
      <button type="button" id="sn-speed-pill">&#9201; Measure speed</button>
      <div id="sn-try-box" hidden>
        <p><b style="min-width:0">What I need from you:</b> 1) press <b style="min-width:0">Measure speed</b> once and
          leave the phone alone for two minutes; when the results show, tell me "done" (or press Copy and paste them).
          2) press <b style="min-width:0">Watch the boss</b> and tell me which stage or move looks wrong.
          3) open the snake shelf: is it plain which snake is yours? Build __BUILD__.</p>
        <p><button type="button" id="sn-speed-last">Show the last speed results</button></p>
        <p>Pick what the next round starts with, then press the green play button.</p>
        <p data-k="event"><b>Event</b>
          <button type="button" data-v="">as usual</button><button type="button" data-v="rain">number rain</button
          ><button type="button" data-v="duel">number duel</button><button type="button" data-v="runaway">golden dhub</button></p>
        <p data-k="try"><b>New</b>
          <button type="button" data-v="">as usual</button><button type="button" data-v="boss">the boss comes</button
          ><button type="button" data-v="bounty">a price on my head</button><button type="button" data-v="falcon">my falcon</button></p>
        <p data-k="map"><b>Map</b>
          <button type="button" data-v="">the chosen one</button><button type="button" data-v="desert">desert</button
          ><button type="button" data-v="oasis">oasis</button><button type="button" data-v="beach">beach</button
          ><button type="button" data-v="night">night</button><button type="button" data-v="snow">snow</button></p>
        <p data-k="abfilm"><b>Ability film</b>
          <button type="button" data-v="">as usual</button><button type="button" data-v="magnet">magnet</button
          ><button type="button" data-v="turbo">speed</button><button type="button" data-v="shield">shield</button
          ><button type="button" data-v="freeze">freeze</button><button type="button" data-v="double">double</button></p>
        <p data-k="grade"><b>Grade</b>
          <button type="button" data-v="6">6</button><button type="button" data-v="7">7</button></p>
        <p data-k="open"><b>Skins, maps</b>
          <button type="button" data-v="">as earned</button><button type="button" data-v="1">all open</button></p>
        <p data-k="fps"><b>Speed meter</b>
          <button type="button" data-v="">off</button><button type="button" data-v="1">on</button></p>
        <p data-k="nohints"><b>First hints</b>
          <button type="button" data-v="">as a new pupil</button><button type="button" data-v="1">skip</button></p>
        <p><button type="button" id="sn-try-new">Start again as a new pupil</button></p>
        <p><small>This copy is for trying only: the question is a stand-in (3 × 4), and play time has no limit.</small></p>
      </div>
    </div>
    <script>
      // (plain script, before the game: the game reads window.__SNAKE_ONE.test each time a round starts)
      window.__SNAKE_ONE = { test: 'mockquiz=1', mock: __MOCK__, build: '__BUILD__' };
      (function () {
        var pick = { event: '', try: '', map: '', abfilm: '', grade: '6', nohints: '', open: '', fps: '1' };
        var box = document.getElementById('sn-try-box');
        function show() {
          var q = 'mockquiz=1';
          Object.keys(pick).forEach(function (k) {
            if (pick[k]) q += '&' + k + '=' + pick[k];
          });
          window.__SNAKE_ONE.test = q;
          box.querySelectorAll('p[data-k] button').forEach(function (b) {
            b.classList.toggle('on', pick[b.parentNode.dataset.k] === b.dataset.v);
          });
        }
        box.addEventListener('click', function (e) {
          var b = e.target.closest('p[data-k] button');
          if (!b) return;
          pick[b.parentNode.dataset.k] = b.dataset.v;
          show();
        });
        document.getElementById('sn-try-pill').onclick = function () {
          box.hidden = !box.hidden;
        };
        document.getElementById('sn-try-new').onclick = function () {
          try {
            Object.keys(localStorage).forEach(function (k) {
              if (/^snake/i.test(k)) localStorage.removeItem(k);
            });
          } catch (e) {
            // no storage here: a reload alone forgets everything
          }
          location.reload();
        };
        show();
      })();
    </script>
    <script>
__DEMO__
    </script>
"""


def main():
    page = (GAME / 'index.html').read_text(encoding='utf-8')
    css = (GAME / 'css' / 'snake.css').read_text(encoding='utf-8')
    # the font files (fonts/, CFG.POLISH) go inside as data, so the one file needs nothing beside it
    def font_data(m):
        data = (GAME / 'fonts' / m.group(1)).read_bytes()
        return 'url(data:font/woff2;base64,' + base64.b64encode(data).decode('ascii') + ')'
    css = re.sub(r'url\(\.\./fonts/([\w.-]+\.woff2)\)', font_data, css)
    if '../fonts/' in css:
        stop('css/snake.css names a font file this script could not put inside')
    mock = (GAME / 'check' / 'mock-quiz.html').read_text(encoding='utf-8')
    # inside the one file the stand-in page has no address of its own, so it cannot name one to post to
    mock = swap(mock, ', location.origin);', ", '*');", 'the stand-in page posting to its own address')

    code = 'const __m = {};\n' + ''.join(module(n) for n in ORDER)
    mock_text = json.dumps(mock, ensure_ascii=False).replace('</', '<\\/')

    # (the first line is changed before the stand-in page, which has such a line of its own, is put inside)
    page = swap(page, '<!doctype html>',
                '<!doctype html>\n<!-- MADE by games/number-snake/check/make-onefile.py from the game\'s own files.'
                ' Do not edit this file: change the game, then run the script again. For TRYING the game only. -->',
                'doctype line')
    # (a short plain description, for the private phone-test page: it names nobody and nothing saved)
    page = swap(page, '<title>ثعبان الأرقام</title>',
                '<title>ثعبان الأرقام</title>\n    <meta name="claude:search" content="Number Snake, a snake io style'
                ' maths game in Arabic for school pupils, test copy. Steer a snake with a finger, eat food to grow,'
                ' and answer questions at oases to grow faster. Five colourful maps: desert, oasis, beach, night and'
                ' snow, with a boss snake on each." />',
                'title line')
    page = swap(page, '<link rel="stylesheet" href="css/snake.css" />',
                '<style>\n' + css + TRY_STYLE + '    </style>', 'link to css/snake.css')
    page = swap(page, '<script type="module" src="js/main.js"></script>',
                TRY_PANEL.replace('__MOCK__', mock_text).replace('__BUILD__', time.strftime('b%d-%H%M'))
                .replace('__DEMO__', (GAME / 'check' / 'demo.js').read_text(encoding='utf-8')).strip('\n')
                + '\n    <script type="module">\n' + code + '    </script>', 'script js/main.js')

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(page, encoding='utf-8', newline='\n')
    print('made', OUT, '(' + str(round(len(page.encode('utf-8')) / 1024)) + ' KB)')


main()
