// tools/prerender.mjs
// translations.js の文言を HTML に直接書き込む（検索エンジンと JS を使わない環境向け）。
//   - index.html（英語）を上書きし、ja/index.html（日本語）を生成する。
//   - <head> の title / description / OGP / canonical / hreflang / 構造化データも言語ごとに出力する。
//   - ブラウザでは、これまでどおり script.js が data-i18n の文言を適用する（書き込む内容は同じ）。
// 使い方: リポジトリの直下で  node tools/prerender.mjs
// 文言（translations.js）や index.html を変えたら、もう一度実行して、差分をコミットする。
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://schwar999.github.io/tango-homepage'; // 公開アドレス（独自ドメインにしたら、ここを変えて、再実行する）

const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'translations.js'), 'utf8') + '\n;this.T = TRANSLATIONS;', ctx);
const T = ctx.T;

const META = {
  en: {
    lang: 'en', locale: 'en_US', url: SITE + '/',
    title: 'Tango: Vocab Flashcards', // ストアに登録している名前（App Store / Google Play の英語）
    description: 'Look up words and sentences in 60+ languages, save them to a deck with one tap, and review them with spaced-repetition flashcards. Free to start on Android and iOS.',
  },
  ja: {
    lang: 'ja', locale: 'ja_JP', url: SITE + '/ja/',
    title: 'Tango 単語帳 - 調べて保存・復習', // ストアに登録している名前（Google Play の日本語）
    description: '60以上の言語で単語や文を検索し、ワンタップでデッキに保存。忘れるころにフラッシュカードで復習できる、AI単語帳アプリ。AndroidとiOSに対応、無料で始められます。',
  },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const plain = (s) => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

function headBlock(m) {
  const t = T[m.lang];
  const faqCount = Object.keys(t).filter((k) => /^faq\d+Q$/.test(k)).length;
  const faq = Array.from({ length: faqCount }, (_, k) => k + 1).map((i) => ({
    '@type': 'Question',
    name: plain(t['faq' + i + 'Q']),
    acceptedAnswer: { '@type': 'Answer', text: plain(t['faq' + i + 'A']) },
  }));
  const app = {
    '@context': 'https://schema.org',
    '@type': 'MobileApplication',
    name: 'Tango',
    description: m.description,
    operatingSystem: 'Android, iOS',
    applicationCategory: 'EducationalApplication',
    inLanguage: m.lang,
    url: m.url,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' },
  };
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq };
  const other = m.lang === 'en' ? 'ja_JP' : 'en_US';
  return [
    '<!-- seo:start（tools/prerender.mjs が出力。直接編集しない） -->',
    '<title>' + esc(m.title) + '</title>',
    '<meta name="description" content="' + esc(m.description) + '">',
    '<link rel="canonical" href="' + m.url + '">',
    '<link rel="alternate" hreflang="en" href="' + SITE + '/">',
    '<link rel="alternate" hreflang="ja" href="' + SITE + '/ja/">',
    '<link rel="alternate" hreflang="x-default" href="' + SITE + '/">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Tango">',
    '<meta property="og:title" content="' + esc(m.title) + '">',
    '<meta property="og:description" content="' + esc(m.description) + '">',
    '<meta property="og:url" content="' + m.url + '">',
    '<meta property="og:image" content="' + SITE + '/tango_logo.png">',
    '<meta property="og:locale" content="' + m.locale + '">',
    '<meta property="og:locale:alternate" content="' + other + '">',
    '<meta name="twitter:card" content="summary">',
    '<meta name="twitter:title" content="' + esc(m.title) + '">',
    '<meta name="twitter:description" content="' + esc(m.description) + '">',
    '<meta name="twitter:image" content="' + SITE + '/tango_logo.png">',
    '<script type="application/ld+json">' + JSON.stringify(app) + '</script>',
    '<script type="application/ld+json">' + JSON.stringify(faqLd) + '</script>',
    '<!-- seo:end -->',
  ].join('\n    ');
}

function fillI18n(html, lang) {
  const t = T[lang];
  const re = /(<([a-zA-Z0-9]+)\b[^>]*?\sdata-i18n="([^"]+)"[^>]*>)([\s\S]*?)(<\/\2>)/g;
  return html.replace(re, (all, open, tag, key, inner, close) => (t[key] === undefined ? all : open + t[key] + close));
}

function setHead(html, m) {
  const block = headBlock(m);
  if (/<!-- seo:start/.test(html)) return html.replace(/<!-- seo:start[\s\S]*?<!-- seo:end -->/, block);
  html = html.replace(/\s*<title>[\s\S]*?<\/title>/, '').replace(/\s*<meta name="description"[\s\S]*?>\s*(?=<)/, '\n    ');
  return html.replace(/(<meta name="viewport"[^>]*>)/, '$1\n    ' + block);
}

// ストアへのリンクを、言語ごとのストアページに向ける（script.js の updateStoreLinks と同じ宛先）
function storeLinks(html, lang) {
  const ja = lang === 'ja';
  return html
    .replace(/https:\/\/apps\.apple\.com\/[a-z]{2}\/app\/[^"]*?id6786331672/g, ja ? 'https://apps.apple.com/jp/app/id6786331672' : 'https://apps.apple.com/us/app/tango-seach-and-stock/id6786331672')
    .replace(/https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.backpacks\.tango(&hl=[A-Za-z_]+)?/g, 'https://play.google.com/store/apps/details?id=com.backpacks.tango&hl=' + (ja ? 'ja' : 'en'));
}

function relocate(html) {
  // ja/ から見た相対パスにする（ページ内リンク・外部 URL・mailto はそのまま）
  return html.replace(/\b(href|src)="(?!#|https?:|mailto:|\/\/|\.\.\/)([^"]+)"/g, '$1="../$2"');
}

const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

// 英語（index.html を上書き）
let en = setHead(src, META.en);
en = en.replace(/<html lang="[^"]*"[^>]*>/, '<html lang="en">');
en = storeLinks(fillI18n(en, 'en'), 'en');
fs.writeFileSync(path.join(ROOT, 'index.html'), en);

// 日本語（ja/index.html を生成）
let ja = setHead(en, META.ja);
ja = ja.replace(/<html lang="[^"]*"[^>]*>/, '<html lang="ja" data-page-lang="ja">');
ja = storeLinks(fillI18n(ja, 'ja'), 'ja');
ja = relocate(ja);
fs.mkdirSync(path.join(ROOT, 'ja'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'ja', 'index.html'), ja);

console.log('prerendered: index.html (en), ja/index.html (ja)');
