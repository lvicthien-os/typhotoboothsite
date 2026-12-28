/*!
 * lit-i18n: Việt / English cho các web và app LIT. Mã nguồn giữ tiếng Việt, từ điển en là { "câu gốc": "English" }.
 * Câu có biến ghi {0}, {1}…; số ít / số nhiều ghi {0|photo|photos}.
 * Trang web:  <script src="/i18n/lit-i18n.js" data-dict="/i18n/en.js"></script>  và đặt <lit-lang></lit-lang> ở chỗ cần nút chọn.
 * Bản gốc nằm ở E:\APP\LIT-I18N, các dự án dùng bản chép: sửa ở đó rồi chạy node cli.mjs copy.
 */
(function (root) {
  'use strict';
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const VI = /[ăâđêôơưàảãạáằẳẵặắầẩẫậấèẻẽẹéềểễệếìỉĩịíòỏõọóồổỗộốờởỡợớùủũụúừửữựứỳỷỹỵý]/i;

  /** Hàm dịch thuần, dùng được cả ngoài trình duyệt (Electron main). Không có trong từ điển thì trả nguyên văn. */
  function makeTranslator(dict) {
    const exact = new Map();
    const lower = new Map();
    const patterns = [];
    // "· {0} mục" được tra không kèm dấu ngăn khi một dòng bị tách thành nhiều phần
    const slots = (s) => [...new Set([...s.matchAll(/\{(\d+)[|}]/g)].map((m) => m[1]))].sort().join();
    const lead = /^\s*[·•|—–]\s+/;
    dict = { ...dict };
    for (const k of Object.keys(dict)) {
      const bare = k.replace(lead, '');
      if (bare.length > 1 && !dict[bare] && dict[k]) dict[bare] = dict[k].replace(lead, '');
      // "**3 frame** thiết kế riêng": phần in đậm và phần còn lại hiện thành các đoạn chữ rời
      if (k.includes('**') && dict[k]) {
        const a = k.split('**'), b = dict[k].split('**');
        if (a.length === b.length) a.forEach((x, i) => { x = x.trim(); if (x && !dict[x]) dict[x] = b[i].trim() || ' '; });
      }
      // "{0} mục · {1} đang bật" cũng cho nghĩa của từng phần
      const a = k.split(/\s+·\s+/), b = (dict[k] || '').split(/\s+·\s+/);
      if (a.length > 1 && a.length === b.length) a.forEach((x, i) => { if (!dict[x] && slots(x) === slots(b[i])) dict[x] = b[i]; });
    }
    for (const k in dict) {
      if (!dict[k]) continue;
      const key = norm(k).normalize('NFC');
      if (/\{\d+\}/.test(key)) {
        const ids = [];
        const lits = key.split(/\{\d+\}/).filter((x) => /\p{L}/u.test(x));
        if (!lits.length) continue;
        const re = key.split(/(\{\d+\})/).map((x) => {
          const m = x.match(/^\{(\d+)\}$/);
          if (!m) return escRe(x);
          ids.push(+m[1]);
          return '([\\s\\S]*?)';
        }).join('');
        const letters = lits.join('').replace(/[^\p{L}]/gu, '').length;
        patterns.push({ head: /^[^\p{L}{]*\p{L}/u.test(key), re: new RegExp('^' + re + '$', 'u'), ids, letters, need: lits.sort((a, b) => b.length - a.length)[0], out: dict[k] });
      } else {
        exact.set(key, dict[k]);
        lower.set(key.toLowerCase(), dict[k]);
      }
    }
    patterns.sort((a, b) => b.letters - a.letters);
    const cache = new Map();

    function whole(s, depth) {
      const hit = exact.get(s);
      if (hit !== undefined) return hit;
      if (s === s.toUpperCase() && s !== s.toLowerCase()) {
        const low = lower.get(s.toLowerCase());
        if (low !== undefined) return low.toUpperCase();
      }
      for (const p of patterns) {
        if (!s.includes(p.need)) continue;
        const m = s.match(p.re);
        if (!m) continue;
        const raw = {};
        const val = {};
        p.ids.forEach((id, i) => { raw[id] = m[i + 1]; val[id] = depth < 3 ? tr(m[i + 1], depth + 1) : m[i + 1]; });
        // mẫu bắt đầu bằng biến ("{0} ảnh") chỉ nhận khi phần biến không còn là câu tiếng Việt
        // mẫu ít chữ ("Ảnh {0}") không được nuốt cả một câu tiếng Việt chưa có trong từ điển
        if (p.letters < 8 && Object.values(val).some((v) => VI.test(v) && (!p.head || v.split(' ').length > 5))) continue;
        return p.out.replace(/\{(\d+)(?:\|([^|{}]*)\|([^{}]*))?\}/g, (_, id, one, many) =>
          one === undefined ? (val[id] ?? '') : (String(raw[id]).trim() === '1' ? one : many));
      }
      return undefined;
    }

    function parts(s, depth) {
      for (const sep of [/(\n+)/, /(\s+[·•|]\s+)/, /(\s+[—–]\s+)/, /((?<=[.!?…])\s+)/, /(:\s+)/]) {
        const list = s.split(sep);
        if (list.length < 3) continue;
        const out = list.map((x, i) => (i % 2 ? x : tr(x, depth + 1)));
        if (out.some((x, i) => x !== list[i])) return out.join('');
      }
      return undefined;
    }

    function tr(input, depth = 0) {
      const src = String(input);
      if (!/\p{L}/u.test(src)) return src;
      const cached = cache.get(src);
      if (cached !== undefined) return cached;
      const body = src.trim().normalize('NFC');
      const s = norm(body);
      let out = whole(s, depth);
      if (out === undefined) {
        const m = s.match(/^([^\p{L}\p{N}{]*)([\s\S]*?)([^\p{L}\p{N}}]*)$/u);
        if (m && (m[1] || m[3])) {
          const core = whole(m[2], depth);
          if (core !== undefined) out = m[1] + core + m[3];
        }
      }
      if (out === undefined && depth < 4) out = parts(body, depth);
      const res = out === undefined ? src : src.match(/^\s*/)[0] + out + src.match(/\s*$/)[0];
      if (cache.size > 5000) cache.clear();
      cache.set(src, res);
      return res;
    }
    const t = (s) => tr(s);
    /** Chỉ khớp nguyên câu, không ghép từng phần; không khớp trả undefined. */
    t.whole = (s) => whole(norm(String(s).normalize('NFC')), 0);
    return t;
  }

  const api = { makeTranslator, lang: 'vi', t: (s) => s };
  root.LitI18n = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  // ---------- Trình duyệt ----------
  const KEY = 'lit_lang';
  const me = document.currentScript;
  const dictUrl = me && me.dataset.dict;
  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const SKIP = 'script,style,textarea,code,pre,noscript,[translate="no"],[contenteditable=""],[contenteditable="true"]';
  let translate = null;
  let observer = null;
  const nodes = new WeakMap(); // text node -> { orig, shown }
  const attrs = new WeakMap(); // element -> { tên: { orig, shown } }
  const back = new Map(); // bản dịch -> câu gốc, để nhận lại chữ mà code trang đọc ra rồi ghi vào

  function readLang() {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'vi') { saveLang(q); return q; }
    try { const v = localStorage.getItem(KEY); if (v === 'en' || v === 'vi') return v; } catch { /* bị chặn */ }
    return /(?:^|; )lit_lang=en/.test(document.cookie) ? 'en' : 'vi';
  }
  function saveLang(v) {
    try { localStorage.setItem(KEY, v); } catch { /* bị chặn */ }
    const dom = /(^|\.)litstudio\.app$/.test(location.hostname) ? ';domain=litstudio.app' : '';
    try { document.cookie = `${KEY}=${v};path=/;max-age=31536000;samesite=lax${dom}`; } catch { /* app */ }
  }

  function remember(store, now) {
    if (store && store.shown === now) return store.orig;
    return back.get(now) ?? now;
  }
  const on = () => api.lang === 'en' && translate;

  /** Dịch một dãy text node liền nhau: React tách "Còn {n} ngày" thành nhiều node nên phải ghép lại mới đủ câu. */
  function doRun(run) {
    const origs = run.map((n) => remember(nodes.get(n), n.data));
    let out = origs;
    if (on()) {
      out = null;
      if (run.length > 1) {
        const all = origs.join('');
        const w = translate.whole(all);
        if (w !== undefined) {
          const first = origs.findIndex((x) => x.trim());
          out = origs.map((_, i) => (i === first ? all.match(/^\s*/)[0] + w + all.match(/\s*$/)[0] : ''));
        }
      }
      if (!out) out = origs.map((x) => translate(x));
    }
    run.forEach((n, i) => {
      nodes.set(n, { orig: origs[i], shown: out[i] });
      if (out[i] !== origs[i] && out[i].trim() && origs[i].trim() && run.length === 1) back.set(out[i], origs[i]);
      if (n.data !== out[i]) n.data = out[i];
    });
  }
  function doChildren(el) {
    if (el.tagName === 'OPTION' && !el.hasAttribute('value')) el.setAttribute('value', el.value);
    let run = [];
    for (let n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) run.push(n);
      else if (n.nodeType === 1 && run.length) { doRun(run); run = []; }
    }
    if (run.length) doRun(run);
  }
  function doAttrs(el) {
    const names = el.tagName === 'INPUT' && /^(button|submit|reset)$/.test(el.type) ? [...ATTRS, 'value']
      : el.tagName === 'META' ? (/^(description|og:title|og:description)$/.test(el.name || el.getAttribute('property')) ? ['content'] : []) : ATTRS;
    for (const a of names) {
      const now = el.getAttribute(a);
      if (!now) continue;
      const box = attrs.get(el) || {};
      const orig = remember(box[a], now);
      const shown = on() ? translate(orig) : orig;
      box[a] = { orig, shown };
      attrs.set(el, box);
      if (shown !== now) el.setAttribute(a, shown);
    }
  }
  function walk(el) {
    if (el.nodeType !== 1 || el.closest(SKIP)) {
      if (el.nodeType === 1 && el.tagName === 'TEXTAREA' && !el.closest('[translate="no"]')) doAttrs(el);
      return;
    }
    doAttrs(el);
    doChildren(el);
    for (const c of el.children) walk(c);
  }
  function onChange(list) {
    const parents = new Set();
    for (const m of list) {
      if (m.type === 'attributes') { if (!m.target.closest('[translate="no"]')) doAttrs(m.target); continue; }
      const p = m.type === 'characterData' ? m.target.parentElement : m.target;
      if (p && p.nodeType === 1) parents.add(p);
      if (m.type === 'childList') for (const n of m.addedNodes) if (n.nodeType === 1 && n.isConnected) walk(n);
    }
    for (const p of parents) if (p.isConnected && !p.closest(SKIP)) doChildren(p);
    observer.takeRecords(); // bỏ các thay đổi do chính bộ dịch ghi
  }
  function refresh() {
    document.documentElement.lang = api.lang;
    walk(document.documentElement);
    if (observer) observer.takeRecords();
  }
  function start() {
    if (!observer) {
      observer = new MutationObserver(onChange);
      observer.observe(document.documentElement, { childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS, 'value', 'content'], subtree: true });
    }
    refresh();
  }
  /** Nạp từ điển đã có sẵn (app đóng gói chung với mã). */
  api.load = (dict) => {
    translate = makeTranslator(dict);
    api.t = (s) => (api.lang === 'en' ? translate(s) : s);
    if (api.lang === 'en' && !waiting) start();
  };
  const loadDict = () => new Promise((ok, no) => {
    if (translate) return ok();
    if (!dictUrl) return no(new Error('Thiếu từ điển'));
    const s = document.createElement('script');
    s.src = dictUrl;
    s.onload = () => { if (root.LIT_EN) api.load(root.LIT_EN); ok(); };
    s.onerror = () => { s.remove(); no(new Error('Không tải được từ điển')); };
    document.head.append(s);
  });
  api.setLang = async (v) => {
    const next = v === 'en' ? 'en' : 'vi';
    if (next === 'en') await loadDict();
    api.lang = next;
    saveLang(next);
    waiting = false;
    if (next === 'en') start();
    else if (observer) { observer.disconnect(); observer = null; refresh(); }
    root.dispatchEvent(new CustomEvent('lit-lang', { detail: next }));
  };
  /** Trang dựng sẵn từ máy chủ rồi React gắn vào (Next.js): gọi sau khi React gắn xong, để không lệch nội dung. */
  api.ready = () => { if (!waiting) return; waiting = false; if (api.lang === 'en') loadDict().then(start, () => {}); };
  let waiting = !!(me && me.hasAttribute('data-wait'));

  // Hộp thoại của trình duyệt và ngày giờ
  for (const fn of ['alert', 'confirm', 'prompt']) {
    const old = root[fn];
    if (typeof old === 'function') root[fn] = (m, ...rest) => old.call(root, m === undefined ? '' : api.t(String(m)), ...rest);
  }
  const locale = (l) => (api.lang === 'en' && typeof l === 'string' && /^vi\b/i.test(l) ? 'en-GB' : l);
  for (const fn of ['toLocaleDateString', 'toLocaleTimeString', 'toLocaleString']) {
    const old = Date.prototype[fn];
    Date.prototype[fn] = function (l, o) { return old.call(this, locale(l), o); };
  }

  // Nút chọn ngôn ngữ
  if (root.customElements && !customElements.get('lit-lang')) {
    customElements.define('lit-lang', class extends HTMLElement {
      connectedCallback() {
        if (!this.shadowRoot) {
          const sh = this.attachShadow({ mode: 'open' });
          sh.innerHTML = `<style>
:host{display:inline-flex;flex:none;vertical-align:middle;color:inherit}
:host([float]){position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:900;background:rgba(20,22,30,.82);color:#fff;border-radius:99px}
div{display:inline-flex;align-items:center;border:1px solid color-mix(in srgb,currentColor 28%,transparent);border-radius:99px;padding:2px}
button{all:unset;box-sizing:border-box;min-width:34px;height:34px;padding:0 8px;border-radius:99px;text-align:center;font:700 12.5px/34px system-ui,sans-serif;letter-spacing:.03em;cursor:pointer;opacity:.72}
button:hover{opacity:1}
button[aria-pressed=true]{opacity:1;background:color-mix(in srgb,currentColor 16%,transparent)}
button:focus-visible{outline:2px solid currentColor;outline-offset:1px;opacity:1}
:host([compact]) div{border:0;padding:0}
:host([compact]) button{min-width:44px;height:44px;line-height:44px}
:host([compact]) button[aria-pressed=true]{display:none}
@media print{:host{display:none}}
</style><div role="group" aria-label="Ngôn ngữ / Language"><button type="button" data-l="vi" lang="vi" title="Tiếng Việt" aria-label="Tiếng Việt">VI</button><button type="button" data-l="en" lang="en" title="English" aria-label="English">EN</button></div>`;
          sh.addEventListener('click', (e) => {
            const b = e.target.closest('button');
            if (b) api.setLang(b.dataset.l).catch(() => {});
          });
        }
        this.paint = () => this.shadowRoot.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === api.lang)));
        this.paint();
        root.addEventListener('lit-lang', this.paint);
      }
      disconnectedCallback() { root.removeEventListener('lit-lang', this.paint); }
    });
  }

  api.lang = readLang();
  document.documentElement.lang = api.lang;
  if (api.lang === 'en' && dictUrl && !waiting) {
    // Nạp từ điển ngay trong lúc trang đang dựng để không thấy tiếng Việt chớp lên trước
    if (document.readyState === 'loading' && me && !me.defer && !me.async) {
      root.__litI18nGo = () => { if (root.LIT_EN) api.load(root.LIT_EN); };
      document.write(`<script src="${dictUrl.replace(/"/g, '&quot;')}"><\/script><script>__litI18nGo()<\/script>`);
    } else loadDict().catch(() => {});
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
