// ai.js
// AI 連携: チャット見本の表示アニメ（画面に入ったら、順に出る）と、コピーボタン。
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // チャットの見本: JS が無い・動きを減らす設定のときは、最初から全部見える
  var chats = document.querySelectorAll('.ai-chat');
  for (var i = 0; i < chats.length; i++) {
    (function (c) {
      if (reduce || !('IntersectionObserver' in window)) return;
      c.classList.add('pre');
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            c.classList.remove('pre');
            c.classList.add('go');
            io.disconnect();
          }
        });
      }, { threshold: 0.35 });
      io.observe(c);
    })(chats[i]);
  }

  // コピーボタン: data-copy="prev" は、直前の要素の文字をコピーする
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }
  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest ? ev.target.closest('[data-copy]') : null;
    if (!btn) return;
    var src = btn.previousElementSibling;
    if (!src) return;
    var text = src.textContent.trim();
    var done = function () {
      var lang = (document.documentElement.lang || 'en').slice(0, 2);
      var t = (window.TRANSLATIONS && window.TRANSLATIONS[lang]) || {};
      var label = btn.innerHTML;
      btn.textContent = t.aiCopied || 'Copied';
      btn.classList.add('done');
      setTimeout(function () { btn.innerHTML = label; btn.classList.remove('done'); }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else {
      fallbackCopy(text);
      done();
    }
  });
})();
