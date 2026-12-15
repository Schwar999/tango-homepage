// script.js
// メインページ用スクリプト
// - 言語の自動検出と切替
// - 翻訳テキストの反映
// - アプリUIを忠実に再現した検索デモアニメーション

// ===== 言語管理 =====

let currentLanguage = 'en';
let currentBilling = 'monthly';

/** プレミアムの料金設定（日本円・固定） */
const PREMIUM_PRICING = {
    monthly: { amount: 600, periodKey: 'perMonth' },
    annual:  { amount: 5800, periodKey: 'perYear' }
};

/** ブラウザ言語を検出して日本語なら'ja'を返す */
function detectLanguage() {
    const lang = navigator.language || navigator.userLanguage || '';
    return lang.startsWith('ja') ? 'ja' : 'en';
}

/** 言語を切り替えて全ページに翻訳を適用する */
function setLanguage(lang) {
    if (!TRANSLATIONS[lang]) return;
    currentLanguage = lang;

    // ドロップダウンと html 要素を同期
    const select = document.getElementById('languageSelect');
    if (select) select.value = lang;
    document.documentElement.lang = lang;

    updateContent();
    updatePricing();
    updateStoreLinks();

    // 次回訪問用に保存
    try { localStorage.setItem('tangoLang', lang); } catch(e) {}
}

/** ストアへのリンクを、表示言語のストアページに向ける（日本語: 日本のApp Store・Google Playの日本語ページ） */
function updateStoreLinks() {
    const ja = currentLanguage === 'ja';
    document.querySelectorAll('a[href*="apps.apple.com"]').forEach(a => {
        a.href = ja ? 'https://apps.apple.com/jp/app/id6786331672'
                    : 'https://apps.apple.com/us/app/tango-seach-and-stock/id6786331672';
    });
    document.querySelectorAll('a[href*="play.google.com/store/apps/details"]').forEach(a => {
        a.href = 'https://play.google.com/store/apps/details?id=com.backpacks.tango&hl=' + (ja ? 'ja' : 'en');
    });
}

/** data-i18n属性を持つ全要素に翻訳テキストを適用 */
function updateContent() {
    setTimeout(()=>{ if (window.runDemo) runDemo(); }, 0);
    const t = TRANSLATIONS[currentLanguage];
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (t[key] !== undefined) el.innerHTML = t[key];
    });
}

/**
 * プレミアム料金表示を言語・支払いサイクルで切り替える
 * 日本語: ¥600/月 または ¥5,800/年（トグルで切替、固定）
 * 英語: 金額を非表示にして「Price shown at checkout...」を表示
 */
function updatePricing() {
    const priceBlockEl   = document.getElementById('premiumPrice');
    const regionalNoteEl = document.getElementById('regionalNote');
    const toggleEl       = document.getElementById('billingToggle');
    const annualNoteEl   = document.getElementById('priceAnnualNote');
    const amountEl       = document.getElementById('priceAmount');
    const periodEl       = document.getElementById('pricePeriod');
    if (!priceBlockEl) return;

    if (currentLanguage === 'ja') {
        priceBlockEl.style.display = 'flex';
        if (regionalNoteEl) regionalNoteEl.style.display = 'none';
        if (toggleEl) toggleEl.style.display = 'flex';

        const plan = PREMIUM_PRICING[currentBilling];
        const t = TRANSLATIONS.ja;
        if (amountEl) amountEl.textContent = plan.amount.toLocaleString('ja-JP');
        if (periodEl) periodEl.textContent = t[plan.periodKey];

        if (annualNoteEl) {
            if (currentBilling === 'annual') {
                annualNoteEl.style.display = 'block';
                annualNoteEl.textContent = t.annualSavingsNote;
            } else {
                annualNoteEl.style.display = 'none';
            }
        }
    } else {
        priceBlockEl.style.display = 'none';
        if (toggleEl) toggleEl.style.display = 'none';
        if (annualNoteEl) annualNoteEl.style.display = 'none';
        if (regionalNoteEl) {
            regionalNoteEl.style.display = 'block';
            regionalNoteEl.textContent = TRANSLATIONS.en.pricingRegionalNote;
        }
    }
}

/** 月払い/年払いトグルのクリックを処理 */
function setBilling(billing) {
    if (!PREMIUM_PRICING[billing]) return;
    currentBilling = billing;
    document.querySelectorAll('.billing-toggle-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-billing') === billing);
    });
    updatePricing();
}

document.addEventListener('DOMContentLoaded', () => {
    const toggleEl = document.getElementById('billingToggle');
    if (toggleEl) {
        toggleEl.querySelectorAll('.billing-toggle-btn').forEach(btn => {
            btn.addEventListener('click', () => setBilling(btn.getAttribute('data-billing')));
        });
    }
});



// ===== デモ: 検索 → 追加 → フラッシュカード =====
const DEMO = {
  en: { typed:'break the ice', tag:'Idiom', ph:'Enter a word', word:'break the ice', read:'/breɪk ði aɪs/', pos:'idiom', def:'To ease tension and get a conversation started.',
    hintL:'Usage hint', hint:'Used to start a friendly conversation with people you have just met.', etyL:'Etymology', ety:'A figure of speech: breaking ice to clear a path for ships.', synL:'Synonyms', syn:['warm up','get the ball rolling'], relL:'Related words', rel:['icebreaker','small talk','conversation starter'],
    exL:'Examples', ex:'He told a joke to break the ice.', tr:'', sel:'Select a deck:', deck:'My Vocabulary', add:'+ Add to Deck', added:'Added to deck',
    nav:['Search','Decks','History'], stT:'Study streak', stCL:'Current streak', stLL:'Longest streak', stU:'days', stGL:"Today's goal", miniW:'abjure', miniR:'/æbˈdʒʊr/', miniC:'1 / 3', decks:'Decks', prog:"Today's Progress 0/1", words:'1 word', flip:'Tap to flip', rate:['Forgot','Hard','Good','Easy'], next:'Next review: tomorrow' },
  ja: { typed:'break the ice', tag:'イディオム', ph:'単語を入力', word:'break the ice', read:'/breɪk ði aɪs/', pos:'イディオム', def:'初対面の緊張をほぐし、会話のきっかけを作ること。',
    hintL:'使い方のヒント', hint:'初対面の相手と打ち解けたいときに使う表現です。', etyL:'語源', ety:'船のために氷を割って進路を開くことから、という説があります。', synL:'類義語', syn:['warm up','get the ball rolling'], relL:'関連語', rel:['icebreaker','small talk','conversation starter'],
    exL:'例文', ex:'He told a joke to break the ice.', tr:'冗談を言って、場の空気をほぐした。', sel:'デッキを選択:', deck:'マイ単語帳', add:'+ デッキに追加', added:'デッキに追加しました',
    nav:['検索','デッキ','履歴'], stT:'連続学習', stCL:'現在の連続', stLL:'最長', stU:'日', stGL:'今日の目標', miniW:'abjure', miniR:'/æbˈdʒʊr/', miniC:'1 / 3', decks:'デッキ', prog:'今日の進捗 0/1', words:'1語', flip:'タップでめくる', rate:['忘れた','難しい','覚えた','簡単'], next:'次回の復習: 明日' }
};
const $d = id => document.getElementById(id);
let demoT = [];
function at(ms, fn) { demoT.push(setTimeout(fn, ms)); }
function dmShow(id) {
  ['dmHome','dmSearch','dmDecks','dmFlash'].forEach(s => $d(s).classList.toggle('on', s === id));
  const k = (id === 'dmDecks' || id === 'dmFlash') ? 1 : 0;
  document.querySelectorAll('.dm-nav span').forEach((n, i) => n.classList.toggle('on', i === k));
}
function dmScroll(to, dur) {
  const el = $d('dmScroll'), from = el.scrollTop, t0 = performance.now();
  (function f(t) { const p = Math.min(1, (t - t0) / dur); el.scrollTop = from + (to - from) * p; if (p < 1) requestAnimationFrame(f); })(t0);
}
function dmBuild(d) {
  $d('dmPh').textContent = d.ph; $d('dmTag').textContent = d.tag + ' ×'; $d('dmTag2').textContent = d.tag + ' ×';
  document.querySelectorAll('.dm-nav em').forEach((e, i) => e.textContent = d.nav[i]);
  const chips = a => a.map(x => `<i>${x}</i>`).join('');
  $d('dmRes').innerHTML = `<div class="r-card"><div class="r-word"><span>${d.word}</span><span><i></i><i></i><i></i></span></div>
    <span class="r-pos">${d.pos}</span><span class="r-read">${d.read}</span><div class="r-def">${d.def}</div>
    <div class="r-box" style="background:#FFF8E1;border-color:#FFE082;color:#6D4C00"><b>${d.hintL}</b>${d.hint}</div>
    <div class="r-box" style="background:#F3E5F5;border-color:#CE93D8;color:#4A148C"><b>${d.etyL}</b>${d.ety}</div>
    <div class="r-box" style="background:#E8F5E9;border-color:#A5D6A7;color:#1B5E20"><b>${d.synL}</b>${chips(d.syn)}</div>
    <div class="r-box" style="background:#E3F2FD;border-color:#90CAF9;color:#0D47A1"><b>${d.relL}</b>${chips(d.rel)}</div>
    <div class="r-ex">${d.ex}<small>${d.tr}</small></div></div>
    <div class="r-deck"><small>${d.sel}</small><div class="r-sel"><span>${d.deck}</span><span>▾</span></div><span class="r-btn" id="dmAdd">${d.add}</span></div>`;
  $d('dmStT').textContent = d.stT; $d('dmStCL').textContent = d.stCL; $d('dmStLL').textContent = d.stLL; $d('dmStGL').textContent = d.stGL;
  document.querySelectorAll('.dmStU').forEach(e => e.textContent = d.stU);
  $d('dmMiniN').textContent = d.deck + '  ' + d.miniC; $d('dmMiniW').textContent = d.miniW; $d('dmMiniR').textContent = d.miniR; $d('dmMiniT').textContent = d.flip;
  $d('dmDecksT').textContent = d.decks; $d('dmDeckN').textContent = d.deck; $d('dmDeckW').textContent = d.words; $d('dmProgT').textContent = d.prog;
  $d('dmFN').textContent = d.deck; $d('dmFW').textContent = d.word; $d('dmFP').textContent = d.read; $d('dmFT').textContent = d.flip;
  $d('dmBack').innerHTML = `<span>${d.def}</span><i style="font-style:italic">${d.ex}</i><small>${d.tr}</small>`;
  document.querySelectorAll('#dmRate span').forEach((e, i) => { e.textContent = d.rate[i]; e.classList.remove('press'); });
}
function runDemo() {
  demoT.forEach(clearTimeout); demoT = [];
  const d = DEMO[currentLanguage] || DEMO.en; dmBuild(d);
  dmShow('dmHome'); $d('dmTyped').textContent = ''; $d('dmPh').style.display = ''; $d('dmInput').classList.remove('f');
  $d('dmTag').classList.remove('on'); $d('dmLoad').hidden = false; $d('dmRes').hidden = true; $d('dmScroll').scrollTop = 0;
  $d('dmNext').textContent = ''; $d('dmFront').hidden = false; $d('dmBack').hidden = true; $d('dmDeckCard').classList.remove('press');
  document.querySelector('.dm-prog i').style.width = '0';
  let t = 900;
  at(t, () => { $d('dmInput').classList.add('f'); $d('dmPh').style.display = 'none'; });
  [...d.typed].forEach((ch, i) => at(t + 300 + i * 150, () => { $d('dmTyped').textContent += ch; }));
  t += 300 + d.typed.length * 150 + 500;
  at(t, () => $d('dmTag').classList.add('on')); t += 1100;
  at(t, () => { $d('dmQ').textContent = d.typed; $d('dmTag2').classList.add('on'); dmShow('dmSearch'); }); t += 1200;
  at(t, () => { $d('dmLoad').hidden = true; $d('dmRes').hidden = false; }); t += 1500;
  at(t, () => dmScroll(150, 1500)); t += 2300;
  at(t, () => dmScroll($d('dmScroll').scrollHeight, 1500)); t += 2300;
  at(t, () => $d('dmAdd').classList.add('press')); t += 450;
  at(t, () => { const b = $d('dmAdd'); b.classList.add('done'); b.textContent = '✓ ' + d.added; }); t += 1600;
  at(t, () => dmShow('dmDecks')); t += 900;
  at(t, () => document.querySelector('.dm-prog i').style.width = '0'); t += 1900;
  at(t, () => $d('dmDeckCard').classList.add('press')); t += 450;
  at(t, () => dmShow('dmFlash')); t += 1500;
  at(t, () => { $d('dmFront').hidden = true; $d('dmBack').hidden = false; }); t += 2600;
  at(t, () => $d('dmGood').classList.add('press')); t += 500;
  at(t, () => { $d('dmNext').textContent = d.next; }); t += 2800;
  at(t, runDemo);
}
function cacheDemoElements() {}
function startDemo() { runDemo(); }

// ===== その他のユーティリティ =====

/** フッターの年号を自動設定 */
function setCurrentYear() {
    const el = document.getElementById('currentYear');
    if (el) el.textContent = new Date().getFullYear();
}

/** スムーズスクロール */
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });
}

/** IntersectionObserverでカードをフェードイン */
function initScrollAnimations() {
    const observer = new IntersectionObserver(
        entries => entries.forEach(entry => {
            if (entry.isIntersecting) entry.target.classList.add('visible');
        }),
        { threshold: 0.15 }
    );
    document.querySelectorAll('.feature-card, .step, .community-inner, .pricing-card').forEach(el => {
        el.classList.add('fade-in');
        observer.observe(el);
    });
}


// ===== 初期化 =====
document.addEventListener('DOMContentLoaded', () => {
    // 言語: ページ指定（data-page-lang）→ 保存済み → ブラウザ検出 → 英語 の優先順
    let lang = 'en';
    try { lang = localStorage.getItem('tangoLang') || detectLanguage(); } catch(e) { lang = detectLanguage(); }
    // /ja/ など、言語ごとの URL では、そのページの言語を優先する（保存済みの言語より先）
    const pageLang = document.documentElement.getAttribute('data-page-lang');
    if (pageLang && TRANSLATIONS[pageLang]) lang = pageLang;
    setLanguage(lang);

    // Lucideアイコンを生成（data-lucide属性をSVGに変換）
    void 0;

    setCurrentYear();
    initSmoothScroll();
    initScrollAnimations();

    // デモアニメーション（少し遅らせてページ描画を優先）
    setTimeout(startDemo, 600);
});

document.addEventListener('DOMContentLoaded', () => {
  const f = document.getElementById('flip'); if (!f) return;
  f.addEventListener('click', () => f.classList.toggle('flipped'));
  document.querySelectorAll('.ui-rate span').forEach(b => b.addEventListener('click', () => f.classList.remove('flipped')));
});
