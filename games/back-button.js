/* The «رجوع إلى البرنامج» button of every game (one file for all games; load it after the <a class="backapp">).
   It finds its own free corner, so it never covers a word or a button of the game:
   - it looks at a grid of points under itself; a point is taken when a button is there, or when real letters are there (not just a big
     container that has text somewhere inside: that made the old copies think every corner was taken);
   - the four corners are tried in order; if none is free the button shrinks to its arrow and tries again; then the least covered one wins.
   (24 Dec 2026: the old copies cleared the position with '' and the stylesheet's left/top came back, so the button stretched over the page.) */
(function () {
  var b = document.querySelector('.backapp');
  if (!b) return;
  var words = b.textContent, C = [['left', 'top'], ['right', 'top'], ['left', 'bottom'], ['right', 'bottom']], at = 0, small = false;
  function place(k, s) {
    var st = b.style;
    st.left = st.right = st.top = st.bottom = 'auto';
    st[C[k][0]] = 'calc(env(safe-area-inset-' + C[k][0] + ') + 8px)';
    st[C[k][1]] = 'calc(env(safe-area-inset-' + C[k][1] + ') + ' + (C[k][1] === 'top' ? '10px' : '12px') + ')';
    if (s !== small) {
      small = s;
      b.textContent = s ? '→' : words;
      st.minWidth = s ? '40px' : '';
      st.textAlign = 'center';
    }
  }
  function letters(e, x, y) {
    for (var n = e.firstChild; n; n = n.nextSibling) {
      if (n.nodeType !== 3 || !n.nodeValue.trim()) continue;
      var r = document.createRange();
      r.selectNodeContents(n);
      var L = r.getClientRects();
      for (var i = 0; i < L.length; i++) if (x > L[i].left - 5 && x < L[i].right + 5 && y > L[i].top - 3 && y < L[i].bottom + 3) return true;
    }
    return false;
  }
  function taken() {
    var r = b.getBoundingClientRect(), hits = 0;
    if (!r.width) return 0;
    b.style.visibility = 'hidden';
    for (var i = 0; i < 5; i++)
      for (var j = 0; j < 3; j++) {
        var x = r.left + 2 + ((r.width - 4) * i) / 4, y = r.top + 2 + ((r.height - 4) * j) / 2, e = document.elementFromPoint(x, y);
        if (!e || e.closest('.backapp') || getComputedStyle(e).visibility === 'hidden') continue;
        if (e.closest('button,a,input,select,label') || letters(e, x, y)) hits++;
      }
    b.style.visibility = '';
    return hits;
  }
  function check(first) {
    if (!b.offsetParent && getComputedStyle(b).display === 'none') return;
    if (first !== true && !taken() && !small) return;
    var best = null;
    for (var s = 0; s < 2; s++) {
      for (var n = 0; n < 4; n++) {
        var k = first === true ? n : (at + n) % 4;
        place(k, !!s);
        var h = taken();
        if (!h) {
          at = k;
          return;
        }
        if (s && (!best || h < best[0])) best = [h, k];
      }
    }
    at = best[1];
    place(at, true);
  }
  /* Leaving. history.back() keeps the pupil's place in the program; a game may stand one step deeper (Number Rush keeps a step so
     that the phone's back button pauses), and a page opened straight from a link has nowhere to go back to: then the site's front page.
     (24 Dec: on the pause card this button only carried the race on.) */
  var late = 0;
  b.onclick = null;
  b.addEventListener('click', function (e) {
    e.preventDefault();
    window.__leaving = true;
    var inSite = document.referrer.indexOf(location.origin + '/') === 0, deep = history.state && history.state.mgRunner ? 2 : 1;
    if (inSite && history.length > deep) history.go(-deep);
    else return location.replace('../../');
    late = setTimeout(function () {
      location.replace('../../');
    }, 1200);
  });
  // (he came back to this page with the browser's own arrows: it is alive again)
  addEventListener('pageshow', function () {
    window.__leaving = false;
    clearTimeout(late);
  });
  check(true);
  setInterval(check, 800);
  addEventListener('resize', function () {
    check(true);
  });
})();
