/* (Motaz, 18 Dec) A GUEST — nobody signed in to the grade-6 / grade-7 program on this device (no «pupil» and no teacher key, the
   program's own localStorage on the same site) — gets only a 2-minute TASTE of a game per day, then a screen sends him to his grade
   to solve and earn play time. Signed-in pupils and the teacher are not touched (each game keeps its own play-time rules). */
(function(){
  /* (24 Dec) the VALUE counts, not only the key: after signing out the program leaves «null», and an empty teacher key is «""» */
  var LIM=120000,K='guestTaste',has=function(k){try{var v=localStorage.getItem(k);return v!=null&&v!==''&&v!=='null'&&v!=='""'&&v!=='{}'}catch(e){return false}};
  var playing=function(){var d=document.body.dataset,s=d.rush||d.snake||d.runner;return !s||s==='playing'||s==='quiz'||s==='hide'||s==='intro'};   /* the menu, the skins and a pause do not use up his two minutes */
  var P=['g6r-','g7r-','g6t-','g7t-'];for(var i=0;i<P.length;i++)if(has(P[i]+'pupil')||has(P[i]+'tkey'))return;
  var day=new Date().toDateString(),st;try{st=JSON.parse(localStorage.getItem(K)||'null')}catch(e){}if(!st||st.d!==day)st={d:day,ms:0};
  var save=function(){try{localStorage.setItem(K,JSON.stringify(st))}catch(e){}};
  var css=document.createElement('style');css.textContent='#gtPill{position:fixed;top:6px;left:50%;transform:translateX(-50%);z-index:2147483600;background:rgba(30,18,52,.78);color:#fff;font:800 13px/1.6 Tahoma,Arial,sans-serif;border-radius:999px;padding:.1em .8em;direction:rtl;pointer-events:none}'+
   '#gtEnd{position:fixed;inset:0;z-index:2147483647;background:rgba(20,12,40,.92);display:flex;align-items:center;justify-content:center;direction:rtl;font-family:Tahoma,Arial,sans-serif}'+
   '#gtEnd .b{background:#fff;border-radius:22px;padding:1.4em 1.3em;max-width:22em;margin:1em;text-align:center;color:#2b1d3d;box-shadow:0 12px 40px rgba(0,0,0,.4)}#gtEnd h2{margin:.2em 0 .4em;font-size:1.4em}#gtEnd p{margin:.3em 0 1em;line-height:1.7}'+
   '#gtEnd a{display:inline-block;margin:.25em;padding:.6em 1.1em;border-radius:14px;color:#fff;font-weight:800;text-decoration:none;font-size:1.05em}';
  document.head.appendChild(css);
  var root=location.pathname.replace(/\/games\/.*$/,'/'),pill=null;
  function end(){if(document.getElementById('gtEnd'))return;try{if(window.__gameStop)window.__gameStop()}catch(e){}var o=document.createElement('div');o.id='gtEnd';
    o.innerHTML='<div class="b"><h2>🎮 انتهت تجربتك للعبة!</h2><p>ادخل صفّك ، وسجّل باسمك ، وحلّ الأسئلة… فتربح وقتًا للعب.</p><a href="'+root+'g6/" style="background:#1565c0">📘 الصف السادس</a><a href="'+root+'g7/" style="background:#2e7d32">📗 الصف السابع</a></div>';
    document.body.appendChild(o);if(pill)pill.remove();
    ['keydown','pointerdown','touchstart','wheel'].forEach(function(t){addEventListener(t,function(e){if(!e.target.closest||!e.target.closest('#gtEnd a')){e.stopPropagation();e.preventDefault()}},{capture:true,passive:false})})}
  function fmt(ms){var s=Math.max(0,Math.ceil((LIM-ms)/1000));return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
  function start(){if(st.ms>=LIM)return end();pill=document.createElement('div');pill.id='gtPill';document.body.appendChild(pill);
    var last=Date.now();setInterval(function(){var n=Date.now();if(!document.hidden&&playing()){st.ms+=Math.min(n-last,2000);save()}last=n;
      pill.textContent='⏱ تجربة اللعبة: '+fmt(st.ms);if(st.ms>=LIM)end()},1000);pill.textContent='⏱ تجربة اللعبة: '+fmt(st.ms)}
  if(document.body)start();else addEventListener('DOMContentLoaded',start);
})();
