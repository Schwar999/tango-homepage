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

    // 次回訪問用に保存
    try { localStorage.setItem('tangoLang', lang); } catch(e) {}
}

/** data-i18n属性を持つ全要素に翻訳テキストを適用 */
function updateContent() {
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


// ===== 検索デモアニメーション =====
// 【フロー】
// ホーム画面 → ホームの検索バーでタイピング → 画面遷移 → 上部バーに完成クエリ表示 → 結果表示

const DEMO_EXAMPLES = [
    {
        query:   'stair in Spanish',
        word:    'escalera',
        reading: '/es.ka.ˈle.ra/',
        senses: [
            { pos: 'noun', def: 'A staircase. Used for indoor or outdoor stairs in a building.', example: 'La escalera está a la derecha.' }
        ],
        hint:    'Used when talking about stairs in buildings.',
        funFact: '"Escalera" is also Spanish for "ladder" — the same word covers both, unlike in English.'
    },
    {
        query:   'forgive in French',
        word:    'pardonner',
        reading: '/paʁ.dɔ.ne/',
        senses: [
            { pos: 'verb', def: 'To forgive; to excuse someone for a fault or mistake.', example: 'Je te pardonne pour tout.' }
        ],
        hint:    'Used in both formal and informal situations.',
        funFact: '"Pardonner" shares its root with the English word "pardon" — both come from Latin perdonare.'
    },
    {
        query:   'bank',
        word:    'bank',
        reading: '/bæŋk/',
        senses: [
            { pos: 'noun', def: 'A financial institution that holds and manages money.', example: 'I need to deposit this check at the bank.' },
            { pos: 'noun', def: 'The land alongside a river or lake.', example: 'We had a picnic on the river bank.' }
        ],
        hint:    'Two unrelated meanings, same spelling — Tango sorts them out for you.',
        funFact: '"Bank" (the financial kind) comes from Italian banca ("bench") — medieval money changers worked at a bench in the marketplace.'
    }
];

let demoIndex = 0;
let demoTimer = null;

// デモに使うDOM要素（一度だけ取得してキャッシュ）
let elHome, elSearchScreen, elSearchText, elLoading, elResult;
let elWord, elReading, elSensesContainer, elHint, elHintBox, elFunFactBox, elFunFact;
let elHomeInput, elHomeTyped, elHomeCursor, elHomePlaceholder;

/** DOM要素をキャッシュする */
function cacheDemoElements() {
    elHome             = document.getElementById('demoHome');
    elSearchScreen     = document.getElementById('demoSearchScreen');
    elSearchText       = document.getElementById('demoSearchText');
    elLoading          = document.getElementById('demoLoading');
    elResult           = document.getElementById('demoResult');
    elWord             = document.getElementById('demoWord');
    elReading          = document.getElementById('demoReading');
    elSensesContainer  = document.getElementById('demoSenses');
    elHint             = document.getElementById('demoHint');
    elHintBox          = document.getElementById('demoHintBox');
    elFunFactBox       = document.getElementById('demoFunFactBox');
    elFunFact          = document.getElementById('demoFunFact');
    // ホーム画面の入力要素
    elHomeInput        = document.getElementById('demoHomeInput');
    elHomeTyped        = document.getElementById('demoHomeTyped');
    elHomeCursor       = document.getElementById('demoHomeCursor');
    elHomePlaceholder  = document.getElementById('demoHomePlaceholder');
}

// ===== 画面表示制御 =====

/** ホーム画面を表示し、検索画面を隠す */
function showHomeScreen() {
    if (elHome)         elHome.style.display         = 'flex';
    if (elSearchScreen) elSearchScreen.style.display = 'none';
}

/**
 * 検索画面へ遷移する
 * 上部バーには完成したクエリをそのままセット（タイピングなし）
 * @param {string} query - 表示するクエリテキスト
 */
function transitionToSearchScreen(query) {
    if (elHome)         elHome.style.display         = 'none';
    if (elSearchScreen) elSearchScreen.style.display = 'flex';
    // 上部バーに完成クエリを一括セット
    if (elSearchText)   elSearchText.textContent     = query;
    // ローディングと結果をリセット
    if (elLoading)      elLoading.classList.remove('visible');
    if (elResult)       elResult.classList.remove('visible');
}

// ===== ホーム画面入力操作 =====

/** ホーム入力欄を初期状態（プレースホルダー表示）にリセットする */
function resetHomeInput() {
    if (elHomeTyped)       elHomeTyped.textContent  = '';
    if (elHomePlaceholder) elHomePlaceholder.style.display = 'inline';
    if (elHomeCursor)      elHomeCursor.style.display      = 'none';
    if (elHomeInput)       elHomeInput.classList.remove('active');
}

/** ホーム入力欄をアクティブ状態にする（青いフォーカスボーダー） */
function activateHomeInput() {
    if (elHomePlaceholder) elHomePlaceholder.style.display = 'none';
    if (elHomeCursor)      elHomeCursor.style.display      = 'inline';
    if (elHomeInput)       elHomeInput.classList.add('active');
}

/**
 * ホーム画面の検索バーに1文字ずつタイピングアニメーションを行う
 * @param {string}   text   - タイプするテキスト
 * @param {Function} onDone - 完了コールバック
 */
function typeInHomeInput(text, onDone) {
    if (!elHomeTyped) { onDone(); return; }

    let i = 0;
    function typeChar() {
        if (i < text.length) {
            elHomeTyped.textContent += text[i];
            i++;
            demoTimer = setTimeout(typeChar, 58);
        } else {
            onDone();
        }
    }
    typeChar();
}

// ===== 結果表示 =====

/**
 * 意味ブロック（品詞バッジ・定義・例文）を動的に描画する。
 * アプリの詳細セクションと同じ構成: 意味が複数ある場合のみ番号バッジを表示。
 * @param {Array} senses - [{pos, def, example}, ...]
 */
function renderSenses(senses) {
    if (!elSensesContainer) return;
    elSensesContainer.innerHTML = '';
    const showNumber = senses.length >= 2;

    senses.forEach((sense, i) => {
        const block = document.createElement('div');
        block.className = 'demo-sense-block';

        const numHtml = showNumber
            ? `<span class="demo-sense-num">${i + 1}</span>`
            : '';
        const posHtml = sense.pos
            ? `<span class="demo-pos-badge">${sense.pos}</span>`
            : '';

        block.innerHTML = `
            <div class="demo-sense-header">${numHtml}${posHtml}</div>
            <p class="demo-def-text">${sense.def}</p>
            <div class="demo-example-row">
                <span class="demo-example-num">1.</span>
                <span class="demo-example-sentence">${sense.example}</span>
                <div class="demo-example-icons">
                    <i data-lucide="copy" class="demo-example-icon"></i>
                    <i data-lucide="volume-2" class="demo-example-icon demo-icon-blue"></i>
                </div>
            </div>
        `;
        elSensesContainer.appendChild(block);
    });

    // 動的に追加したLucideアイコンを描画
    if (window.lucide) lucide.createIcons();
}

/** ローディングドットを表示したあとに結果カードをフェードインさせる */
function showLoadingThenResult(example) {
    if (elLoading) elLoading.classList.add('visible');

    demoTimer = setTimeout(() => {
        if (elLoading) elLoading.classList.remove('visible');

        // 結果データをセット
        if (elWord)    elWord.textContent    = example.word;
        if (elReading) elReading.textContent = example.reading;
        renderSenses(example.senses || []);

        if (elHintBox) elHintBox.style.display = example.hint ? 'flex' : 'none';
        if (elHint)    elHint.textContent      = example.hint || '';

        if (elFunFactBox) elFunFactBox.style.display = example.funFact ? 'flex' : 'none';
        if (elFunFact)    elFunFact.textContent       = example.funFact || '';

        if (elResult) elResult.classList.add('visible');

        // 2.5秒後に次のサイクルへ
        demoTimer = setTimeout(nextCycle, 2500);
    }, 750);
}

/** 結果を消してホームへ戻り、次の例へ */
function nextCycle() {
    if (elResult) elResult.classList.remove('visible');

    demoTimer = setTimeout(() => {
        demoIndex = (demoIndex + 1) % DEMO_EXAMPLES.length;
        runDemo();
    }, 500);
}

/**
 * デモの1サイクルを実行する
 * 【フロー】ホーム表示 → ホーム入力でタイピング → 画面遷移 → ローディング → 結果表示
 */
function runDemo() {
    const example = DEMO_EXAMPLES[demoIndex];

    // 1. ホーム画面を表示・入力リセット
    showHomeScreen();
    resetHomeInput();

    // 2. 1秒後にホームの検索バーでタイピング開始
    demoTimer = setTimeout(() => {
        activateHomeInput();

        typeInHomeInput(example.query, () => {
            // 3. タイピング完了後、0.45秒待って画面遷移（「検索した」感を演出）
            demoTimer = setTimeout(() => {

                // 4. 検索画面へ遷移（上部バーに完成クエリを表示）
                transitionToSearchScreen(example.query);

                // 5. 画面遷移から0.3秒後にローディング開始
                demoTimer = setTimeout(() => {
                    showLoadingThenResult(example);
                }, 300);

            }, 450);
        });
    }, 1000);
}

/** デモアニメーションのエントリーポイント */
function startDemo() {
    cacheDemoElements();
    if (!elHome) return; // デモ要素がなければスキップ
    showHomeScreen();
    runDemo();
}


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
    // 言語: 保存済み → ブラウザ検出 → 英語 の優先順
    let lang = 'en';
    try { lang = localStorage.getItem('tangoLang') || detectLanguage(); } catch(e) { lang = detectLanguage(); }
    setLanguage(lang);

    // Lucideアイコンを生成（data-lucide属性をSVGに変換）
    lucide.createIcons();

    setCurrentYear();
    initSmoothScroll();
    initScrollAnimations();

    // デモアニメーション（少し遅らせてページ描画を優先）
    setTimeout(startDemo, 600);
});
