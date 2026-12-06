'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { TextDecoder } = require('node:util');

const root = path.resolve(__dirname, '..');
const read = (file) => new TextDecoder('utf-8', { fatal: true }).decode(fs.readFileSync(path.join(root, file)));
const html = read('index.html');
const css = read('styles.css');
const app = read('app.js');
const sandbox = { window: {} };
vm.runInNewContext(read('translations.js'), sandbox, { timeout: 1000 });
const translations = sandbox.window.portfolioTranslations;
const locales = ['en', 'ru', 'kk'];

// A small source parser for this project's explicit, well-formed HTML, not a
// browser or a complete implementation of HTML5 error recovery.
function parseHTML(source) {
  const document = { tag: '#document', attributes: {}, children: [] };
  const stack = [document];
  const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
  const tokens = source.match(/<!--[\s\S]*?-->|<![^>]*>|<\/?[a-zA-Z][a-zA-Z0-9:-]*(?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+/g) || [];
  for (const token of tokens) {
    if (/^<!/.test(token)) continue;
    if (/^<\//.test(token)) {
      const tag = token.match(/^<\/([^\s>]+)/)[1].toLowerCase();
      assert.equal(stack.at(-1).tag, tag, `Unbalanced closing tag ${tag}`);
      stack.pop();
    } else if (token.startsWith('<')) {
      const tag = token.match(/^<([^\s/>]+)/)[1].toLowerCase();
      const attributes = {};
      const raw = token.slice(tag.length + 1, token.endsWith('/>') ? -2 : -1);
      for (const match of raw.matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
        const name = match[1].toLowerCase();
        assert.ok(!Object.hasOwn(attributes, name), `Duplicate ${name} attribute`);
        attributes[name] = match[2] ?? match[3] ?? match[4] ?? '';
      }
      const node = { tag, attributes, children: [], parent: stack.at(-1) };
      stack.at(-1).children.push(node);
      if (!voidTags.has(tag) && !token.endsWith('/>')) stack.push(node);
    } else {
      stack.at(-1).children.push(token);
    }
  }
  assert.equal(stack.length, 1, 'Unclosed HTML element');
  const elements = [];
  function visit(node) {
    if (typeof node === 'string') return;
    if (node !== document) elements.push(node);
    node.children.forEach(visit);
  }
  visit(document);
  return elements;
}
const elements = parseHTML(html);
const tagged = (tag) => elements.filter((element) => element.tag === tag);
const text = (node) => node.children.map((child) => typeof child === 'string' ? child : text(child)).join('');
const decodeEntities = (value) => value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, entity) => {
  if (/^#x/i.test(entity)) return String.fromCodePoint(parseInt(entity.slice(2), 16));
  if (entity.startsWith('#')) return String.fromCodePoint(Number(entity.slice(1)));
  return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[entity.toLowerCase()];
});
const brokenText = (value) => /\uFFFD|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]|[ÐÑÃÂ][\u0080-\u00BF]|Р[џђЃѓ]|С[Ѓ‚Ђѓ]/u.test(value);

function validateTranslations(dictionary) {
  const expected = Object.keys(dictionary.en).sort();
  assert.ok(expected.length > 0);
  for (const locale of locales) {
    assert.deepEqual(Object.keys(dictionary[locale]).sort(), expected, `${locale}: translation key parity`);
    for (const key of expected) {
      const value = dictionary[locale][key];
      assert.equal(typeof value, 'string', `${locale}.${key}: expected string`);
      assert.ok(value.trim(), `${locale}.${key}: empty text`);
      assert.ok(!brokenText(value), `${locale}.${key}: corrupt Unicode or probable mojibake`);
      if (locale !== 'en' && key !== 'stack') {
        assert.match(value, /\p{Script=Cyrillic}/u, `${locale}.${key}: missing localized Cyrillic text`);
      }
    }
  }
  assert.match(Object.values(dictionary.kk).join(' '), /[ӘәҒғҚқҢңӨөҰұҮүІі]/u, 'Kazakh letters must survive decoding');
}

function accessibilityIssues(nodes) {
  const issues = [];
  const ids = new Map(nodes.filter((node) => node.attributes.id).map((node) => [node.attributes.id, node]));
  for (const node of nodes) {
    const a = node.attributes;
    if (node.tag === 'img' && !Object.hasOwn(a, 'alt')) issues.push('image missing alt');
    // Empty alt is permitted for decoration; a source scan cannot decide
    // whether an image is actually decorative or its description is accurate.
    if (node.tag === 'img' && a.alt && !a.alt.trim()) issues.push('image alt contains only whitespace');
    if (node.tag === 'button' && Object.hasOwn(a, 'data-language')) {
      if (!a['aria-label']?.trim()) issues.push('language button missing accessible name');
      if (a.type !== 'button' || !locales.includes(a.lang) || !['true', 'false'].includes(a['aria-pressed'])) {
        issues.push('language button semantics missing');
      }
    }
    for (const attribute of ['aria-labelledby', 'aria-describedby']) {
      for (const id of (a[attribute] || '').split(/\s+/).filter(Boolean)) {
        if (!ids.has(id)) issues.push(`unresolved ${attribute}`);
      }
    }
    if (Object.hasOwn(a, 'tabindex') && Number(a.tabindex) > 0) issues.push('positive tabindex');
  }
  return issues;
}

function securityIssues(source, filename) {
  const issues = [];
  const rules = [
    ['private key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
    ['GitHub credential', /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/],
    ['API credential', /\b(?:AIza[A-Za-z0-9_-]{30,}|AKIA[A-Z0-9]{16}|sk-(?:proj-)?[A-Za-z0-9_-]{20,})\b/],
    ['credential assignment', /["']?\b(?:api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret|password|secret)["']?\s*[:=]\s*["'][^"'\r\n]{8,}["']/i],
    ['JWT credential', /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/],
    ['credential in URL', /https?:\/\/[^\s/:@]+:[^\s/@]+@/i],
  ];
  source.split(/\r?\n/).forEach((line, index) => {
    for (const [rule, pattern] of rules) {
      if (pattern.test(line)) issues.push(`${filename}:${index + 1}: ${rule} (value redacted)`);
    }
    for (const match of line.matchAll(/(?<![\w])\+?\d[\d ().-]{7,}\d(?![\w])/g)) {
      const digits = match[0].replace(/\D/g, '');
      // Dates and small measurements are not telephone numbers. This remains
      // heuristic: spelling out a phone number can evade a source scan.
      if (digits.length >= 10 && digits.length <= 15 && !/^\d{4}-\d{2}-\d{2}$/.test(match[0])) {
        issues.push(`${filename}:${index + 1}: possible phone number (value redacted)`);
      }
    }
  });
  return issues;
}

function blankLinkIssues(source) {
  const issues = [];
  for (const node of parseHTML(source)) {
    if (node.tag !== 'a') continue;
    const attributes = node.attributes;
    const href = decodeEntities(attributes.href || '').trim();
    if (/^(?:javascript|vbscript):/i.test(href)) issues.push('executable link URL');
    if (attributes.target?.toLowerCase() === '_blank') {
      const rel = new Set((attributes.rel || '').toLowerCase().split(/\s+/));
      if (!rel.has('noopener') || !rel.has('noreferrer')) issues.push('unsafe new-tab link');
    }
  }
  return issues;
}

function allFiles(directory = root) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    // .git contains object databases and credential-related metadata, not
    // deployable source. Do not follow symlinks outside this repository.
    if (entry.name === '.git' || entry.isSymbolicLink()) return [];
    const filename = path.join(directory, entry.name);
    return entry.isDirectory() ? allFiles(filename) : [filename];
  });
}

// Execute the actual controller with a deliberately minimal DOM adapter. This
// verifies logic and event wiring; it cannot measure browser layout or focus paint.
function boot({ saved, savedTheme, readBlocked = false, writeBlocked = false, accessBlocked = false, missingStorage = false, dictionary = translations, layout = {}, hash = '', initialScroll = 240, reducedMotion = false, movie = false } = {}) {
  function element(node) {
    const attributes = { ...node.attributes };
    return {
      attributes,
      id: attributes.id || '',
      tagName: node.tag.toUpperCase(),
      closest(tag) { let parent=node.parent; while(parent) { if(parent.tag === tag) return nodes[elements.indexOf(parent)]; parent=parent.parent; } return null; },
      hidden: false,
      removeAttribute(name) { delete attributes[name]; },
      getAttribute(name) { return attributes[name] ?? null; },
      focus() { document.activeElement = this; },
      content: attributes.content,
      dataset: Object.fromEntries(Object.entries(attributes).filter(([key]) => key.startsWith('data-')).map(([key, value]) => [key.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()), value])),
      textContent: text(node),
      disabled: Object.hasOwn(attributes, 'disabled'),
      setAttribute(name, value) { attributes[name] = String(value); },
      addEventListener(name, callback) { this[name] = callback; },
      querySelector(selector) { return this.querySelectorAll(selector)[0] || null; },
      querySelectorAll(selector) {
        return nodes.filter((item, index) => {
          const candidate = elements[index];
          const matches = selector.startsWith('[') ? Object.hasOwn(item.attributes, selector.slice(1, -1)) : candidate.tag === selector;
          if (!matches) return false;
          let parent = candidate.parent;
          while (parent) { if (parent === node) return true; parent = parent.parent; }
          return false;
        });
      },
      getBoundingClientRect() {
        if (this.hidden) return { top: 0, bottom: 0 };
        const currentLayout = layout[rootNode.lang] || {};
        if (node.tag === 'header') return { top: 0, bottom: currentLayout.headerHeight ?? 68 };
        const defaults = { about: 0, education: 500, skills: 900 };
        const section = currentLayout[attributes.id] || {};
        const top = (section.top ?? defaults[attributes.id] ?? 0) - window.scrollY;
        return { top, bottom: top + (section.height ?? 400) };
      },
    };
  }
  const nodes = elements.map(element);
  const find = (key) => nodes.filter((node) => Object.hasOwn(node.attributes, key));
  const buttons = find('data-language');
  const content = find('data-i18n');
  const labels = find('data-i18n-label');
  const altNodes = find('data-i18n-alt');
  const status = nodes.find((node) => node.attributes.id === 'language-status');
  const meta = nodes.find((node) => node.attributes.name === 'description');
  const metadata = find('data-i18n-content');
  const ogLocale = nodes.find((node) => node.attributes.property === 'og:locale');
  const ogAlternates = nodes.filter((node) => node.attributes.property === 'og:locale:alternate');
  const sportsToggle = nodes.find((node) => Object.hasOwn(node.attributes, 'data-sports-toggle'));
  const header = nodes[elements.findIndex((node) => node.tag === 'header')];
  const sections = nodes.filter((node, index) => elements[index].tag === 'section' && elements[index].parent?.tag === 'main');
  const links = nodes.filter((node, index) => elements[index].tag === 'a' && node.attributes.href?.startsWith('#'));
  const headings = nodes.filter((node, index) => /^h[123]$/.test(elements[index].tag) && node.closest('section'));
  const ids = nodes.filter((node) => node.id);
  const queries = [];
  const rootNode = nodes[elements.findIndex((node) => node.tag === 'html')];
  const classes = new Set();
  rootNode.classList = { add(name) { classes.add(name); }, remove(name) { classes.delete(name); } };
  rootNode.lang = rootNode.attributes.lang;
  rootNode.offsetHeight = 100;
  const store = new Map(saved === undefined ? [] : [['portfolio.language', saved]]);
  if (savedTheme !== undefined) store.set('portfolio.theme', savedTheme);
  const operations = [];
  const storage = {
    getItem(key) { operations.push(['read', key]); if (readBlocked) throw new Error('Storage access blocked'); return store.get(key) ?? null; },
    setItem(key, value) { operations.push(['write', key]); if (writeBlocked) throw new Error('Storage quota denied'); store.set(key, value); },
  };
  const document = {
    documentElement: rootNode,
    title: text(tagged('title')[0]),
    activeElement: buttons[0],
    hidden: false,
    addEventListener(name, callback) { this[name] = callback; },
    querySelectorAll(selector) {
      queries.push(selector);
      const values = { '[data-language]': buttons, '[data-i18n]': content, '[data-i18n-label]': labels, '[data-i18n-alt]': altNodes,
        'main h1, main h2, main h3': headings, 'main > section': sections, '.section-nav a': links.filter((node) => elements[nodes.indexOf(node)].parent?.attributes.class === 'section-nav'), 'a[href^="#"]': links, '[id]': ids, '[data-i18n-content]': metadata, 'meta[property="og:locale:alternate"]': ogAlternates };
      assert.ok(Object.hasOwn(values, selector), `Unexpected selector: ${selector}`);
      return values[selector];
    },
    querySelector(selector) { queries.push(selector); if (selector === '[data-robot]') return null; if (selector === '[data-theme-toggle]') return find('data-theme-toggle')[0]; if (selector === '[data-theme-label]') return find('data-theme-label')[0]; if (selector === '[data-movie-tour]') return movie ? find('data-movie-tour')[0] : null; if (selector === '[data-minesweeper]') return null; if (selector === '[data-sports-toggle]') return sportsToggle; if (selector === 'header') return header; assert.equal(selector, 'meta[property="og:locale"]'); return ogLocale; },
    getElementById(id) { assert.equal(id, 'language-status'); return status; },
  };
  const scrolls = [];
  const history = [hash];
  let historyIndex = 0;
  const listeners = {};
  const timers = new Map();
  let timerId = 0;
  const media = { matches: reducedMotion, addEventListener(name, callback) { this[name] = callback; } };
  const window = {
    portfolioTranslations: dictionary, location: { hash },
    addEventListener(name, handler) { (listeners[name] ||= []).push(handler); },
    history: {
      pushState(_state, _unused, fragment) { history.splice(++historyIndex); history.push(fragment); window.location.hash = fragment; },
      replaceState(_state, _unused, fragment) { history[historyIndex] = fragment; window.location.hash = fragment; },
      back() { if (historyIndex > 0) { window.location.hash = history[--historyIndex]; (listeners.popstate || []).forEach((handler) => handler()); (listeners.hashchange || []).forEach((handler) => handler()); } },
      forward() { if (historyIndex < history.length - 1) { window.location.hash = history[++historyIndex]; (listeners.popstate || []).forEach((handler) => handler()); (listeners.hashchange || []).forEach((handler) => handler()); } },
    },
    matchMedia() { return media; }, innerHeight: 700,
    setTimeout(callback) { timers.set(++timerId, callback); return timerId; },
    clearTimeout(id) { timers.delete(id); },
    scrollX: 0, scrollY: initialScroll,
    scrollTo(position) { scrolls.push(position); this.scrollX = position.left; this.scrollY = position.top; },
  };
  const context = { window, document };
  if (accessBlocked) Object.defineProperty(context, 'localStorage', { get() { throw new Error('Storage getter denied'); } });
  else if (!missingStorage) context.localStorage = storage;
  vm.runInNewContext(app, context, { timeout: 1000 });
  return { document, rootNode, buttons, content, labels, status, store, operations, scrolls, classes, meta, metadata, ogLocale, ogAlternates, queries, window, sections, header, altNodes, links, listeners, headings, sportsToggle, nodes, timers, media };
}

function assertLanguage(state, locale) {
  assert.equal(state.rootNode.lang, locale);
  assert.equal(state.document.title, translations[locale].title);
  assert.equal(state.meta.content, translations[locale].description);
  for (const node of state.metadata) assert.equal(node.content, translations[locale][node.dataset.i18nContent]);
  const ogLocales = { en: 'en_US', kk: 'kk_KZ', ru: 'ru_RU' };
  assert.equal(state.ogLocale.content, ogLocales[locale]);
  assert.deepEqual(state.ogAlternates.map((node) => node.content).sort(), Object.entries(ogLocales).filter(([code]) => code !== locale).map(([, value]) => value).sort());
  for (const node of state.content) assert.equal(node.textContent, translations[locale][node.dataset.i18n]);
  for (const node of state.altNodes) assert.equal(node.attributes.alt, translations[locale][node.dataset.i18nAlt]);
  for (const node of state.labels) assert.equal(node.attributes['aria-label'], translations[locale][node.dataset.i18nLabel]);
  assert.equal(state.buttons.filter((button) => button.attributes['aria-pressed'] === 'true').length, 1);
  assert.equal(state.buttons.find((button) => button.dataset.language === locale).attributes['aria-pressed'], 'true');
}

test('FR-04 / NFR-06: English keys exist in all locales with intact Unicode and nonempty strings', () => {
  validateTranslations(translations);
  for (const node of elements) {
    for (const attribute of ['data-i18n', 'data-i18n-label', 'data-i18n-content', 'data-i18n-alt']) {
      if (node.attributes[attribute]) assert.ok(Object.hasOwn(translations.en, node.attributes[attribute]));
    }
  }
});

test('Translation validator rejects missing, empty, undefined and corrupt values', () => {
  const key = 'heading';
  for (const bad of ['', undefined, '\uFFFD', '\u00D0\u009F', '\uD800']) {
    const copy = JSON.parse(JSON.stringify(translations));
    copy.kk[key] = bad;
    assert.throws(() => validateTranslations(copy));
  }
  const copy = JSON.parse(JSON.stringify(translations));
  delete copy.ru[key];
  assert.throws(() => validateTranslations(copy));
  assert.throws(() => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from([0xc3, 0x28])));
});

test('AC-01 / NFR-02: landmarks, headings, metadata, English fallback and synchronized content', () => {
  for (const tag of ['html', 'head', 'body', 'header', 'nav', 'main', 'footer', 'title']) assert.equal(tagged(tag).length, 1, tag);
  assert.equal(tagged('h1').length, 1);
  assert.deepEqual(tagged('section').map((node) => node.attributes.id), ['about', 'projects', 'movie-catalog', 'education', 'courses', 'experience', 'skills', 'minesweeper', 'contact']);
  assert.equal(tagged('html')[0].attributes.lang, 'en');
  const title = text(tagged('title')[0]).trim();
  assert.ok(title.length >= 15 && /KBTU|ҚБТУ|КБТУ/.test(title), 'Meaningful role-specific title');
  assert.equal(title, translations.en.title);
  assert.ok(tagged('meta').some((node) => node.attributes.charset?.toLowerCase() === 'utf-8'));
  const ids = elements.filter((node) => node.attributes.id).map((node) => node.attributes.id);
  assert.equal(ids.length, new Set(ids).size);
  assert.deepEqual(accessibilityIssues(elements), []);
  for (const node of elements.filter((node) => node.attributes['data-i18n'])) {
    assert.equal(decodeEntities(text(node)), translations.en[node.attributes['data-i18n']], 'Default text must match dictionary');
  }
  for (const section of tagged('section')) assert.ok(section.attributes['aria-labelledby']);
});

test('AC-05: native language controls, named group, skip target and declared keyboard focus', () => {
  const controls = tagged('button').filter((node) => node.attributes['data-language']);
  assert.deepEqual(controls.map((node) => node.attributes['data-language']).sort(), ['en', 'kk', 'ru']);
  const group = elements.find((node) => node.attributes.role === 'group');
  assert.ok(group.attributes['aria-label']?.trim());
  assert.ok(controls.every((button) => button.parent === group));
  assert.ok(tagged('nav')[0].attributes['aria-label']?.trim());
  const skip = tagged('a').find((node) => node.attributes.class === 'skip-link');
  assert.equal(skip.attributes.href, '#main');
  assert.equal(tagged('main')[0].attributes.tabindex, '-1');
  assert.match(css, /:focus-visible\s*\{[^}]*outline:\s*[3-9]px\s+solid/s);
  assert.match(css, /\.skip-link:focus\s*\{[^}]*transform:\s*translateY\(0\)/s);
  assert.ok(!/outline\s*:\s*(?:none|0)\s*[;}]/.test(css), 'No blanket focus suppression');
  const live = elements.find((node) => node.attributes.id === 'language-status');
  assert.equal(live.attributes.role, 'status');
  assert.equal(live.attributes['aria-live'], 'polite');
});

test('Accessibility and link scanners catch deliberately unsafe in-memory fixtures', () => {
  assert.ok(accessibilityIssues(parseHTML('<img src="x.png">')).length);
  assert.ok(accessibilityIssues(parseHTML('<button data-language="en" type="button"></button>')).length);
  assert.deepEqual(accessibilityIssues(parseHTML('<img src="x.png" alt="">')), []);
  for (const rel of ['', 'noopener', 'noreferrer']) {
    assert.ok(blankLinkIssues(`<a target='_blank' rel='${rel}' href='https://example.com'>Link</a>`).length);
  }
  assert.deepEqual(blankLinkIssues('<a rel="noreferrer noopener" target="_blank" href="https://example.com">Link</a>'), []);
});

test('NFR-03 / NFR-04: scan all working-tree text files for secrets, phones and unsafe blank links', (t) => {
  const issues = [];
  let scanned = 0;
  for (const filename of allFiles()) {
    const relative = path.relative(root, filename);
    const bytes = fs.readFileSync(filename);
    if (bytes.includes(0)) continue; // Binary artifacts are not text source.
    let source;
    try { source = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch { issues.push(`${relative}: invalid UTF-8 text`); continue; }
    scanned++;
    issues.push(...securityIssues(source, relative));
    if (/\.html?$/i.test(filename)) issues.push(...blankLinkIssues(source).map((issue) => `${relative}: ${issue}`));
  }
  t.diagnostic(`Scanned ${scanned} text files, including ignored workspace files; excluded .git metadata, symlinks and binary files.`);
  assert.deepEqual(issues, [], 'Potential security/privacy exposures; values are intentionally redacted');
});

test('Secret and phone scanner detects synthetic exposures without printing their values', () => {
  const samples = [
    ['api', 'key'].join('_') + ' = ' + JSON.stringify('x'.repeat(32)),
    ['gh', 'p_'].join('') + 'a'.repeat(36),
    ['-----BEGIN ', 'PRIVATE KEY-----'].join(''),
    ['+', '7', '701', '234', '5678'].join(''),
    ['https://user', ':', 'pass', '@example.com'].join(''),
  ];
  for (const sample of samples) assert.ok(securityIssues(sample, 'synthetic').length);
  assert.deepEqual(securityIssues('2026-12-06; 375px; 500 KB; TSIS #01', 'synthetic'), []);
});

test('NFR-03 / NFR-04: safe rendering, no tracking, and only language/theme preference persistence', () => {
  assert.ok(!/\.innerHTML\s*=|\beval\s*\(|document\.cookie\s*=|fetch\s*\(|XMLHttpRequest|sendBeacon\s*\(/.test(app));
  assert.equal(tagged('form').length, 0);
  for (const node of elements) {
    assert.ok(Object.keys(node.attributes).every((key) => !/^on/i.test(key)), 'No inline event handlers');
  }
  const scripts = tagged('script');
  assert.deepEqual(scripts.map((node) => node.attributes.src), ['translations.js', 'minesweeper.js', 'robot.js', 'app.js']);
  assert.ok(scripts.every((node) => Object.hasOwn(node.attributes, 'defer')));
  assert.deepEqual(blankLinkIssues(html), []);
  const state = boot();
  for (const button of state.buttons) button.click();
  assert.ok(state.operations.every(([, key]) => ['portfolio.language', 'portfolio.theme'].includes(key)));
  assert.equal(state.store.size, 1);
  for (const locale of locales) assert.ok(translations[locale].privacy.trim());
});

test('AC-04: missing or invalid saved locale falls back to English', () => {
  for (const saved of [undefined, '', 'invalid', 'en-US', 'EN', '__proto__', 'constructor', 'toString']) assertLanguage(boot({ saved }), 'en');
});

test('AC-04: blocked reads, denied storage getter, or absent storage fall back to English', () => {
  for (const options of [{ readBlocked: true }, { accessBlocked: true }, { missingStorage: true }]) {
    const state = boot(options);
    assertLanguage(state, 'en');
    for (const button of state.buttons) {
      assert.equal(button.disabled, false);
      assert.doesNotThrow(() => button.click());
      assertLanguage(state, button.dataset.language);
    }
  }
});

test('AC-04: valid saved locales survive initialization and writes denied after load do not break switching', () => {
  for (const saved of locales) {
    const state = boot({ saved, writeBlocked: true });
    assertLanguage(state, saved);
    for (const button of state.buttons) {
      assert.doesNotThrow(() => button.click());
      assertLanguage(state, button.dataset.language);
      assert.equal(state.store.get('portfolio.language'), saved);
    }
  }
});

test('FR-05 / FR-06: switching updates content, metadata and state, persists, and retains existing focus', () => {
  const state = boot();
  for (const button of state.buttons) {
    state.document.activeElement = button;
    state.window.scrollY = 240;
    button.click();
    assertLanguage(state, button.dataset.language);
    assert.equal(state.document.activeElement, button);
    assert.equal(state.store.get('portfolio.language'), button.dataset.language);
    assert.equal(state.classes.has('locale-changing'), false);
    assert.equal(state.status.textContent, translations[button.dataset.language].changed);
    const scroll = state.scrolls.at(-1);
    assert.equal(scroll.left, 0);
    assert.equal(scroll.top, 240);
    assert.equal(scroll.behavior, 'instant');
    assertLanguage(boot({ saved: state.store.get('portfolio.language') }), button.dataset.language);
  }
});

test('FR-07: anchors and relative assets resolve without invented destinations', () => {
  const ids = new Set(elements.map((node) => node.attributes.id).filter(Boolean));
  for (const node of elements) {
    for (const attribute of ['href', 'src']) {
      if (!Object.hasOwn(node.attributes, attribute)) continue;
      const value = node.attributes[attribute];
      assert.ok(value.trim());
      if (value.startsWith('#')) assert.ok(ids.has(value.slice(1)), 'Anchor must resolve');
      else if (!value.startsWith('data:')) {
        const approvedContacts = new Set(['https://github.com/dizhanw', 'https://t.me/dizhanw', 'mailto:dizhanm@gmail.com', 'https://www.naturalearthdata.com/about/terms-of-use/']);
        if (/^(?:https?:|mailto:)/i.test(value)) {
          assert.equal(node.tag, 'a', 'Remote assets remain prohibited');
          assert.ok(approvedContacts.has(value), 'Only approved contacts and the map source attribution are allowed');
        } else {
          assert.ok(fs.existsSync(path.join(root, value)), 'Local asset must exist');
        }
      }
    }
  }
});

test('NFR-01 / NFR-02 / NFR-05: declared responsive/motion rules, contrast and transfer budget', () => {
  assert.match(css, /@media\s*\(min-width:\s*42rem\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*scroll-behavior:\s*auto[\s\S]*animation:\s*none/);
  const colors = Object.fromEntries([...css.matchAll(/--([\w-]+):\s*#([\da-f]{6})/gi)].map((match) => [match[1], match[2]]));
  function luminance(hex) {
    return hex.match(/../g).map((part) => parseInt(part, 16) / 255)
      .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
      .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
  }
  const ratio = (one, two) => (Math.max(luminance(one), luminance(two)) + .05) / (Math.min(luminance(one), luminance(two)) + .05);
  for (const background of ['paper', 'surface']) {
    for (const key of ['ink', 'muted', 'accent', 'success']) assert.ok(ratio(colors[background], colors[key]) >= 4.5, `${key} text on ${background}`);
    assert.ok(ratio(colors[background], colors['control-border']) >= 3, `Control outline on ${background}`);
  }
  assert.ok(ratio(colors.accent, colors.paper) >= 4.5, 'Primary button text contrast');
  const bytes = ['index.html', 'styles.css', 'app.js', 'translations.js', 'minesweeper.js', 'robot.js', 'favicon.svg', 'assets/images/dizhan-portrait.webp', 'assets/images/movie-catalog/slide-1.webp'].reduce((sum, file) => sum + fs.statSync(path.join(root, file)).size, 0);
  assert.ok(bytes <= 500000, 'Uncompressed runtime already below compressed transfer budget');
});


test('Release metadata: localized OpenGraph tags, description and cached rendering nodes', () => {
  const type = tagged('meta').find((node) => node.attributes.property === 'og:type');
  assert.equal(type.attributes.content, 'website');
  for (const property of ['og:title', 'og:description', 'og:site_name']) {
    const node = tagged('meta').find((node) => node.attributes.property === property);
    assert.ok(node, property);
    assert.equal(node.attributes.content, translations.en[node.attributes['data-i18n-content']]);
  }
  const state = boot();
  const queryCount = state.queries.length;
  for (const button of state.buttons) {
    button.click();
    assertLanguage(state, button.dataset.language);
  }
  assert.equal(state.queries.length, queryCount, 'Language changes must not query the DOM again');
  for (const script of tagged('script')) {
    assert.ok(Object.hasOwn(script.attributes, 'defer'), 'No parser-blocking runtime scripts');
    assert.ok(!/^https?:/.test(script.attributes.src), 'No remote script dependency');
  }
});

test('Release mobile controls: shared 44px targets include brand, navigation and footer', () => {
  assert.match(css, /a,\s*button\s*\{[^}]*min-width:\s*44px;[^}]*min-height:\s*44px/s);
  assert.match(css, /a\s*\{[^}]*display:\s*inline-flex;[^}]*align-items:\s*center/s);
  assert.match(css, /font-size:\s*clamp\(2\.1rem,\s*6vw,\s*3\.7rem\)/);
});

test('Release Apache configuration: HTTPS guards and standard security headers', () => {
  const config = read('.htaccess');
  assert.match(config, /^RewriteEngine On$/m);
  assert.match(config, /^RewriteCond %\{HTTPS\} off$/m);
  assert.match(config, /^RewriteCond %\{HTTP:X-Forwarded-Proto\} !https \[NC\]$/m);
  assert.match(config, /^RewriteCond %\{HTTP:CF-Visitor\}/m);
  assert.match(config, /^RewriteRule \^ https:\/\/%\{HTTP_HOST\}%\{REQUEST_URI\} \[L,R=301\]$/m);
  assert.match(config, /Header set X-Content-Type-Options "nosniff"/);
  assert.match(config, /Header set Referrer-Policy "strict-origin-when-cross-origin"/);
  assert.ok(!/^Options\b/m.test(config), 'Avoid provider-restricted Options overrides');
});


test('AC-04 regression: retain navigated section offset when translation and sticky header sizes change', () => {
  for (const nextHeaderHeight of [68, 117, 150]) {
    const state = boot({ saved: 'kk', hash: '#skills', initialScroll: 0, layout: {
      kk: { headerHeight: 117, skills: { top: 931 } },
      en: { headerHeight: nextHeaderHeight, skills: { top: 819 } },
    } });
    state.window.scrollY = 803;
    const skills = state.sections.find((node) => node.attributes.id === 'skills');
    const before = skills.getBoundingClientRect().top - state.header.getBoundingClientRect().bottom;
    const button = state.buttons.find((node) => node.dataset.language === 'en');
    state.document.activeElement = button;
    button.click();
    const after = skills.getBoundingClientRect().top - state.header.getBoundingClientRect().bottom;
    assert.equal(after, before, 'Keep section offset below actual header, not old pixel scroll');
    assert.equal(state.window.scrollY, 819 - nextHeaderHeight - before);
    assert.equal(state.window.location.hash, '#skills');
    assert.equal(state.document.activeElement, button);
  }
});

test('AC-04 regression: language changes retain the visible view and reading position', () => {
  const state = boot({ initialScroll: 0, hash: '#education', layout: {
    en: { education: { top: 500 }, skills: { top: 2000 } },
    ru: { education: { top: 600 }, skills: { top: 2200 } },
  } });
  state.window.scrollY = 520;
  state.buttons.find((node) => node.dataset.language === 'ru').click();
  assert.equal(state.window.scrollY, 620, 'Translate within the selected education view without losing position');
  const top = boot({ initialScroll: 0 });
  top.buttons[0].click();
  assert.equal(top.window.scrollY, 0);
  const footer = boot();
  footer.window.scrollY = 2000;
  footer.buttons[0].click();
  assert.equal(footer.window.scrollY, 2000, 'No visible section: use normal pixel restoration');
});

test('FR-04 regression: missing, undefined, empty and whitespace locale values fall back per key to English', () => {
  for (const bad of [undefined, '', '   ', null, 17]) {
    const dictionary = JSON.parse(JSON.stringify(translations));
    for (const key of ['heading', 'description', 'navigation', 'changed', 'title']) dictionary.kk[key] = bad;
    delete dictionary.kk.intro;
    const state = boot({ dictionary });
    assert.doesNotThrow(() => state.buttons[0].click());
    assert.equal(state.rootNode.lang, 'kk');
    assert.equal(state.document.title, translations.en.title);
    assert.equal(state.meta.content, translations.en.description);
    assert.equal(state.status.textContent, translations.en.changed);
    assert.equal(state.status.lang, 'en');
    for (const key of ['heading', 'intro']) {
      const node = state.content.find((element) => element.dataset.i18n === key);
      assert.equal(node.textContent, translations.en[key]);
      assert.equal(node.lang, 'en');
    }
    const navigation = state.labels.find((node) => node.dataset.i18nLabel === 'navigation');
    assert.equal(navigation.attributes['aria-label'], translations.en.navigation);
    assert.equal(navigation.lang, 'en');
    assert.equal(state.content.find((node) => node.dataset.i18n === 'educationTitle').textContent, translations.kk.educationTitle);
    const queryCount = state.queries.length;
    state.buttons[1].click();
    assertLanguage(state, 'ru');
    assert.equal(state.content.find((node) => node.dataset.i18n === 'heading').lang, 'ru');
    assert.equal(state.queries.length, queryCount);
  }
});

test('Review security/privacy: early self-only meta CSP and hosting disclosure in all locales', () => {
  const policy = tagged('meta').find((node) => node.attributes['http-equiv']?.toLowerCase() === 'content-security-policy');
  assert.ok(policy);
  const directives = Object.fromEntries(policy.attributes.content.split(';').map((value) => value.trim().split(/\s+/)).filter(([key]) => key).map(([key, ...values]) => [key, values]));
  for (const key of ['default-src', 'script-src', 'style-src', 'object-src']) assert.deepEqual(directives[key], ["'self'"]);
  assert.ok(html.indexOf('Content-Security-Policy') < html.indexOf('<link'), 'CSP precedes resource loading');
  assert.ok(!Object.hasOwn(directives, 'frame-ancestors'), 'Unsupported meta framing directive must not imply protection');
  assert.equal(tagged('link').find((node) => node.attributes.rel === 'icon').attributes.href, 'favicon.svg');
  for (const locale of locales) {
    assert.match(translations[locale].privacy, /InfinityFree/);
    assert.match(translations[locale].privacy, /__test/);
    assert.match(translations[locale].privacy, /IP/);
  }
});


test('Expanded portfolio: verified course categories, current status, projects and safe CV contacts', () => {
  const completed = elements.filter((node) => node.attributes['data-course-status'] === 'completed');
  const current = elements.filter((node) => node.attributes['data-course-status'] === 'in-progress');
  assert.equal(completed.length, 21, 'Distinct completed courses: repeated semester enrollments are consolidated');
  assert.equal(current.length, 6, 'Autumn 2026 courses must remain in progress');
  assert.equal(tagged('details').filter((node) => node.attributes.class?.includes('course-group')).length, 6);
  assert.equal(tagged('summary').filter((node) => node.parent.attributes.class?.includes('course-group')).length, 6);
  assert.ok(!tagged('details').some((node) => node.attributes.class === 'about-details'));
  for (const summary of tagged('summary')) assert.ok(text(summary).trim());
  for (const node of current) assert.ok(text(node).includes('2026–2027'));
  for (const id of ['movie-heading', 'churn-heading', 'university-heading']) {
    assert.ok(elements.some((node) => node.attributes.id === id));
  }
  assert.ok(!/\bGPA\b|tel:|\.pdf(?:["?#]|$)/i.test(html), 'No grades, phone links or original CV download');
  assert.ok(tagged('a').some((node) => node.attributes.href === '#projects' && node.parent?.attributes.class === 'actions'));
  const portrait = tagged('img').find((node) => node.attributes.src === 'assets/images/dizhan-portrait.webp');
  assert.equal(portrait.attributes.width, '484');
  assert.equal(portrait.attributes.height, '605');
  assert.equal(portrait.attributes.alt, translations.en.photoAlt);
  assert.equal(portrait.attributes['data-i18n-alt'], 'photoAlt');
});


test('View navigation: contextual links show one screen, move focus and preserve native modified clicks', () => {
  for (const locale of locales) {
    for (const motion of [false, true]) {
      const state = boot({ saved: locale, initialScroll: 0, reducedMotion: motion, layout: {
        [locale]: { headerHeight: 117, education: { top: 1800 }, skills: { top: 3200 } },
      } });
      for (const id of ['education', 'skills']) {
        const link = state.links.find((node) => node.attributes.href === '#'+id);
        let prevented = false;
        link.click({ button: 0, preventDefault() { prevented = true; } });
        assert.equal(prevented, true);
        assert.equal(state.window.location.hash, '#'+id);
        const target = state.sections.find((node) => node.id === id);
        assert.equal(state.document.activeElement, target);
        assert.equal(state.window.scrollY, 0);
        assert.equal(state.scrolls.at(-1).behavior, 'instant');
        assert.deepEqual(state.sections.filter((section) => !section.hidden).map((section) => section.id), [id]);
      }
      state.links.find((node) => node.attributes.href === '#top').click({ button: 0, preventDefault() {} });
      assert.equal(state.window.scrollY, 0);
      const currentHash = state.window.location.hash;
      state.links.find((node) => node.attributes.href === '#education').click({ button: 0, ctrlKey: true, preventDefault() { assert.fail('Modified clicks keep native behavior'); } });
      assert.equal(state.window.location.hash, currentHash);
    }
  }
});

test('Developer theme: dark surfaces, truthful profile, localized CTAs and unchanged CSP', () => {
  assert.ok(tagged('meta').some((node) => node.attributes.name === 'color-scheme' && node.attributes.content === 'dark light'));
  for (const color of ['#0b0f17','#111827','#1f2937','#e5e7eb','#38bdf8','#10b981']) assert.ok(css.toLowerCase().includes(color));
  assert.match(css, /--mono:[^;]*ui-monospace[^;]*Menlo[^;]*Consolas/);
  assert.match(css, /radial-gradient/);
  assert.ok(!/url\(\s*['"]?https?:/i.test(css), 'No external CSS asset');
  assert.equal(tagged('aside').filter((node) => node.attributes.class === 'profile-card').length, 1);
  for (const locale of locales) {
    for (const key of ['profileStatus','profileLocation','profileFocus','ctaViewProjects','ctaEducation','ctaExploreSkills','ctaContact','ctaBackTop']) assert.ok(translations[locale][key]?.trim());
    assert.ok(!translations[locale].profileStatus.includes('open_to'), 'Do not fabricate job-seeking status');
  }
  for (const id of ['about','projects','movie-catalog','education','courses','experience','skills','minesweeper','contact']) {
    const section = tagged('section').find((node) => node.attributes.id === id);
    assert.equal(section.attributes.tabindex, '-1');
    const sourceLinks = elements.filter((node) => node.tag === 'a' && node.attributes.href?.startsWith('#'));
    assert.ok(sourceLinks.some((node) => { let parent=node.parent; while(parent) { if(parent===section) return true; parent=parent.parent; } return false; }), `${id}: contextual navigation`);
  }
});


test('View router: reload/deep links, invalid routes, history and language selection', () => {
  const click = (state, id) => state.links.find((link) => link.attributes.href === '#'+id).click({button:0,preventDefault(){}});
  const visible = (state) => state.sections.filter((section) => !section.hidden).map((section) => section.id);
  for (const locale of locales) {
    const state = boot({saved:locale});
    assert.deepEqual(visible(state), ['about']);
    click(state,'projects');
    assert.deepEqual(visible(state), ['projects']);
    assert.equal(state.rootNode.dataset.activeView, 'projects');
    assert.equal(state.headings.find((node) => node.id === 'projects-heading').attributes['aria-level'], '1');
    assert.equal(state.headings.find((node) => node.id === 'movie-heading').attributes['aria-level'], '2');
    assert.equal(state.links.find((link) => link.attributes.href === '#projects').attributes['aria-current'], 'page');
    click(state,'courses');
    assert.deepEqual(visible(state), ['courses']);
    state.window.history.back();
    assert.deepEqual(visible(state), ['projects']);
    state.window.history.forward();
    assert.deepEqual(visible(state), ['courses']);
    for (const button of state.buttons) {
      button.click();
      assert.deepEqual(visible(state), ['courses']);
      assert.equal(state.window.location.hash, '#courses');
      assertLanguage(state,button.dataset.language);
    }
    assert.deepEqual(visible(boot({hash:'#projects',saved:locale})), ['projects']);
    assert.deepEqual(visible(boot({hash:'#not-a-route',saved:locale})), ['about']);
    click(state,'main');
    assert.deepEqual(visible(state), ['courses'], 'Skip link keeps the current screen');
    assert.equal(state.document.activeElement.id, 'main');
  }
  assert.match(css, /main > section\[hidden\]\s*\{\s*display:\s*none\s*!important/);
});


test('Personal about view: current interests, career choice and controllable accessible sports scenes', () => {
  const about = tagged('section').find((node) => node.attributes.id === 'about');
  const aboutText = text(about);
  assert.ok(!aboutText.includes('Django / DRF'));
  assert.ok(!aboutText.includes('My experience spans'));
  assert.ok(!elements.some((node) => node.attributes.class === 'hero-tags'));
  assert.equal(tagged('svg').filter((node) => node.attributes.class === 'sports-scene').length, 2);
  for (const svg of tagged('svg')) {
    assert.equal(svg.attributes['aria-hidden'], 'true');
    assert.equal(svg.attributes.focusable, 'false');
  }
  for (const locale of locales) {
    assert.match(translations[locale].intro, /Software Engineering/);
    assert.match(translations[locale].intro, /AI Engineering/);
    for (const key of ['sportHistory','interestsText','hobbiesText','footballTitle','skiTitle']) assert.ok(translations[locale][key]);
    const state = boot({saved:locale});
    assert.equal(state.sportsToggle.disabled, false);
    assert.equal(state.sportsToggle.textContent, translations[locale].pauseSports);
    state.sportsToggle.click();
    assert.equal(state.classes.has('sports-paused'), true);
    assert.equal(state.sportsToggle.textContent, translations[locale].resumeSports);
    state.buttons[1].click();
    assert.equal(state.sportsToggle.textContent, translations.ru.resumeSports);
    state.sportsToggle.click();
    assert.equal(state.classes.has('sports-paused'), false);
    assert.equal(state.sportsToggle.textContent, translations.ru.pauseSports);
  }
  assert.match(css, /\.sports-motion\s*\{\s*animation-play-state:\s*paused/);
  assert.match(css, /prefers-reduced-motion:\s*reduce[\s\S]*\.sports-motion\s*\{\s*animation:\s*none\s*!important/);
});

const { Game } = require('../minesweeper.js');
const makeGame = (options = {}) => new Game({ random: () => 0.5, ...options });

test('Minesweeper: intermediate board, safe opening, exact counts and non-repeating layouts', () => {
  const game = makeGame();
  assert.equal(game.cells.length, 256);
  assert.equal(game.state, 'ready');
  game.reveal(119);
  assert.equal(game.cells.filter((cell) => cell.mine).length, 40);
  for (const index of [119, ...game.neighbors(119)]) assert.equal(game.cells[index].mine, false);
  assert.ok(game.opened > 1);
  game.cells.forEach((cell, index) => {
    const y = Math.floor(index / 16), x = index % 16;
    const expected = game.cells.filter((other, n) => other.mine && n !== index && Math.abs(Math.floor(n / 16) - y) <= 1 && Math.abs(n % 16 - x) <= 1).length;
    assert.equal(cell.adjacent, expected);
  });
  const next = makeGame({ previousLayout: game.signature });
  next.reveal(119);
  assert.notEqual(next.signature, game.signature, 'Repeated random output still produces a different board');
  assert.equal(next.cells.filter((cell) => cell.mine).length, 40);
});

test('Minesweeper: flags, invalid actions, flag limit and victory lock', () => {
  const game = makeGame();
  game.toggleFlag(0);
  assert.equal(game.reveal(0), false);
  assert.equal(game.state, 'ready');
  for (let i = 1; i < 40; i++) game.toggleFlag(i);
  assert.equal(game.toggleFlag(40), false);
  assert.equal(game.flags, 40);
  for (let i = 0; i < 40; i++) game.toggleFlag(i);
  for (const invalid of [-1, 256, 1.5, NaN]) {
    assert.equal(game.reveal(invalid), false);
    assert.equal(game.toggleFlag(invalid), false);
    assert.equal(game.chord(invalid), false);
  }
  game.reveal(0);
  assert.equal(game.toggleFlag(0), false);
  game.cells.forEach((cell, index) => { if (!cell.mine) game.reveal(index); });
  assert.equal(game.state, 'won');
  assert.equal(game.opened, 216);
  assert.equal(game.flags, 40);
  assert.ok(game.cells.filter((cell) => cell.mine).every((cell) => cell.flagged));
  assert.equal(game.toggleFlag(255), false);
  assert.equal(game.reveal(255), false);
});

test('Minesweeper: loss reveals mines and a new instance resets all gameplay state', () => {
  const game = makeGame();
  game.reveal(0);
  const mine = game.cells.findIndex((cell) => cell.mine);
  game.reveal(mine);
  assert.equal(game.state, 'lost');
  assert.equal(game.exploded, mine);
  assert.ok(game.cells.filter((cell) => cell.mine).every((cell) => cell.revealed));
  const signature = game.signature;
  assert.equal(game.toggleFlag(mine), false);
  assert.equal(game.reveal(255), false);
  assert.equal(game.signature, signature);
  const fresh = makeGame({ previousLayout: signature });
  assert.equal(fresh.state, 'ready');
  assert.equal(fresh.flags, 0);
  assert.equal(fresh.opened, 0);
  assert.ok(fresh.cells.every((cell) => !cell.mine && !cell.revealed && !cell.flagged));
});

test('Minesweeper: chording opens safe neighbors; incorrect flags can trigger a mine', () => {
  for (const incorrect of [false, true]) {
    const game = makeGame();
    game.reveal(0);
    const index = game.cells.findIndex((cell, index) => {
      const neighbors = game.neighbors(index);
      return cell.revealed && cell.adjacent > 0
        && neighbors.filter((n) => !game.cells[n].mine && !game.cells[n].revealed).length >= cell.adjacent;
    });
    assert.ok(index >= 0, 'Fixture has a numbered frontier');
    const neighbors = game.neighbors(index);
    assert.equal(game.chord(index), false, 'No matching flag count');
    const flags = incorrect ? neighbors.filter((n) => !game.cells[n].mine && !game.cells[n].revealed).slice(0, game.cells[index].adjacent)
      : neighbors.filter((n) => game.cells[n].mine);
    flags.forEach((n) => game.toggleFlag(n));
    const opened = game.opened;
    assert.equal(game.chord(index), true);
    if (incorrect) assert.equal(game.state, 'lost');
    else { assert.notEqual(game.state, 'lost'); assert.ok(game.opened > opened); }
  }
});

test('Minesweeper: invalid configurations rejected and accessible localized controls declared', () => {
  for (const options of [{ rows: 0 }, { columns: 100 }, { mines: 0 }, { mines: 256 }, { random: null }]) assert.throws(() => new Game(options), RangeError);
  const nav = tagged('nav').find((node) => node.attributes.class === 'section-nav');
  const anchors = nav.children.filter((node) => typeof node !== 'string');
  assert.deepEqual(anchors.slice(-2).map((node) => node.attributes.href), ['#minesweeper', '#contact']);
  const board = elements.find((node) => Object.hasOwn(node.attributes, 'data-game-board'));
  assert.equal(board.attributes.role, 'grid');
  assert.equal(board.attributes['aria-rowcount'], '16');
  assert.equal(board.attributes['aria-colcount'], '16');
  const status = elements.find((node) => Object.hasOwn(node.attributes, 'data-game-message'));
  assert.equal(status.attributes['aria-live'], 'polite');
  for (const locale of locales) {
    assert.ok(translations[locale].gameTitle);
    assert.ok(translations[locale].gameKeyboard);
    assert.ok(translations[locale].gameCellLabel.includes('{state}'));
  }
});

test('Minesweeper controls: pointer flags, explicit modes, keyboard selection and restart', () => {
  let focused;
  const created = [];
  function node() {
    return {
      dataset: {}, attributes: {}, children: [], listeners: {}, textContent: '',
      append(child) { child.parent = this; this.children.push(child); },
      replaceChildren() { this.children = []; },
      setAttribute(key, value) { this.attributes[key] = String(value); },
      addEventListener(key, callback) { this.listeners[key] = callback; },
      focus() { focused = this; },
      closest() { return this.dataset.cell === undefined ? null : this; },
      contains(child) { while (child) { if (child === this) return true; child = child.parent; } return false; },
    };
  }
  const controls = Object.fromEntries(['board','viewport','message','mines','time','new','flag-mode','level','difficulty','record','storage','fallback'].map((key) => [key, node()]));
  const section = { hidden: false };
  const host = { addEventListener(type, callback) { assert.equal(type, 'keydown'); modeShortcut = callback; }, closest() { return section; }, querySelector(selector) { return controls[selector.slice(11, -1)]; } };
  let modeShortcut;
  const context = { window: { addEventListener() {} }, Intl, Date, setInterval: () => 1, clearInterval() {}, document: { addEventListener() {}, createElement() { const item = node(); created.push(item); return item; } } };
  vm.runInNewContext(read('minesweeper.js'), context);
  context.window.PortfolioMinesweeper.mount(host, { text: (key) => translations.en[key], locale: () => 'en' });
  const cells = created.filter((item) => item.dataset.cell !== undefined);
  const board = controls.board;
  function input(type, index, extra = {}) {
    let prevented = false;
    board.listeners[type]({ target: cells[index], preventDefault() { prevented = true; }, ...extra });
    return prevented;
  }
  assert.equal(cells.length, 256);
  assert.equal(controls['flag-mode'].attributes['aria-pressed'], 'false');
  assert.equal(controls['flag-mode'].textContent, translations.en.gameOpenMode);
  assert.equal(input('contextmenu', 12), true);
  assert.equal(cells[12].textContent, '⚑');
  assert.equal(controls.mines.textContent, '39');
  input('click', 12, { shiftKey: true });
  assert.equal(cells[12].textContent, '');
  controls['flag-mode'].listeners.click();
  assert.equal(controls['flag-mode'].attributes['aria-pressed'], 'true');
  assert.equal(controls['flag-mode'].textContent, translations.en.gameFlagMode);
  input('click', 13);
  assert.equal(cells[13].textContent, '⚑');
  assert.equal(cells[13].dataset.current, 'true');
  input('keydown', 13, { key: 'ArrowDown' });
  assert.equal(focused, cells[29]);
  assert.equal(cells[13].dataset.current, 'false');
  assert.equal(cells[29].dataset.current, 'true');
  assert.equal(cells.filter((cell) => cell.tabIndex === 0).length, 1);
  input('keydown', 29, { key: 'f' });
  assert.equal(cells[29].textContent, '⚑');
  controls['flag-mode'].listeners.click();
  assert.equal(board.dataset.mode, 'open');
  input('click', 0);
  assert.ok(cells[0].className.includes('is-open'));
  assert.equal(cells[0].dataset.current, 'true', 'Rendering retains selection');
  controls.new.listeners.click();
  assert.equal(controls.mines.textContent, '40');
  assert.equal(controls.time.textContent, '000');
  assert.equal(board.dataset.mode, 'open');
  assert.equal(focused, cells[0]);
  assert.ok(cells.every((cell) => !cell.className.includes('is-flagged')));
  const shortcut = { key: 'ь', code: 'KeyM', target: { closest: () => null }, preventDefault() {} };
  modeShortcut(shortcut);
  assert.equal(board.dataset.mode, 'flag', 'Physical M works with a Cyrillic layout');
  modeShortcut({ ...shortcut, repeat: true });
  assert.equal(board.dataset.mode, 'flag', 'Held key does not repeatedly toggle');
  modeShortcut(shortcut);
  assert.equal(board.dataset.mode, 'open');
  section.hidden = true;
  modeShortcut(shortcut);
  assert.equal(board.dataset.mode, 'open', 'Shortcut only runs on the game view');
  section.hidden = false;
  modeShortcut({ ...shortcut, ctrlKey: true });
  modeShortcut({ ...shortcut, target: { closest: () => ({}) } });
  assert.equal(board.dataset.mode, 'open', 'Browser shortcuts and editable inputs are preserved');
});

test('Movie Catalog tour: source images, five slides only, localized descriptions and deferred loading', () => {
  const directory = 'assets/images/movie-catalog';
  assert.deepEqual(fs.readdirSync(path.join(root, directory)).sort(), [1,2,3,4,5].map((n) => `slide-${n}.webp`));
  const slides = elements.filter((node) => Object.hasOwn(node.attributes, 'data-movie-slide'));
  assert.equal(slides.length, 5);
  const movieSection = tagged('section').find((node) => node.attributes.id === 'movie-catalog');
  assert.ok(!/members|thank you/i.test(text(movieSection)));
  for (let index = 0; index < slides.length; index++) {
    const image = slides[index].children.flatMap((node) => typeof node === 'string' ? [] : node.children).find((node) => node?.tag === 'img');
    assert.equal(image.attributes['data-src'], `${directory}/slide-${index + 1}.webp`);
    assert.ok(!image.attributes.src, 'Full slides are not requested on initial portfolio load');
    assert.equal(image.attributes.width, '1280');
    assert.equal(image.attributes.height, '720');
    for (const locale of locales) assert.ok(translations[locale][image.attributes['data-i18n-alt']]);
  }
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.movie-slide[^}]*animation:\s*none/);
});

test('Movie Catalog tour: navigation, playback, language switching and background cleanup', () => {
  for (const locale of locales) {
    const state = boot({ movie: true, saved: locale });
    const get = (key) => state.nodes.find((node) => Object.hasOwn(node.attributes, key));
    const slides = state.nodes.filter((node) => Object.hasOwn(node.attributes, 'data-movie-slide'));
    const host = get('data-movie-tour');
    const counter = get('data-movie-status');
    const visible = () => slides.findIndex((slide) => !slide.hidden);
    const navigate = (id) => state.links.find((link) => link.attributes.href === '#'+id).click({button:0,preventDefault(){}});
    assert.equal(state.timers.size, 0);
    assert.equal(visible(), -1);
    navigate('movie-catalog');
    assert.equal(visible(), 0);
    assert.equal(state.timers.size, 1);
    assert.equal(host.dataset.playing, 'true');
    assert.equal(slides[0].querySelector('img').getAttribute('src'), 'assets/images/movie-catalog/slide-1.webp');
    assert.equal(slides[1].querySelector('img').getAttribute('src'), null);
    state.timers.values().next().value();
    assert.equal(visible(), 1);
    assert.equal(state.timers.size, 1, 'Exactly one timer after automatic transition');
    get('data-movie-play').click();
    assert.equal(state.timers.size, 0);
    assert.equal(counter.attributes['aria-live'], 'polite');
    get('data-movie-next').click();
    assert.equal(visible(), 2);
    for (const button of state.buttons) {
      button.click();
      assert.equal(visible(), 2, 'Language changes retain the current slide');
      assert.ok(counter.textContent.includes(translations[button.dataset.language].movieSlide3Title));
      assert.equal(get('data-movie-play').textContent, translations[button.dataset.language].movieTourPlay);
    }
    host.keydown({key:'ArrowLeft',preventDefault(){}});
    assert.equal(visible(), 1);
    get('data-movie-play').click();
    assert.equal(state.timers.size, 1);
    state.document.hidden = true;
    state.document.visibilitychange();
    assert.equal(state.timers.size, 0);
    state.document.hidden = false;
    state.document.visibilitychange();
    assert.equal(state.timers.size, 1);
    state.media.matches = true;
    state.media.change();
    assert.equal(state.timers.size, 0);
    navigate('projects');
    assert.equal(state.timers.size, 0);
    assert.equal(visible(), -1);
  }
  const reduced = boot({movie:true,reducedMotion:true,hash:'#movie-catalog'});
  assert.equal(reduced.timers.size, 0, 'Reduced-motion preference disables automatic playback on entry');
  const deepLink = boot({movie:true,hash:'#movie-catalog'});
  assert.equal(deepLink.rootNode.dataset.activeView, 'movie-catalog');
  assert.equal(deepLink.timers.size, 1);
});

test('Theme preference: restore, toggle, translate and preserve current view without extra storage', () => {
  for (const savedTheme of ['dark', 'light']) {
    for (const locale of locales) {
      const state = boot({saved:locale,savedTheme,hash:'#projects'});
      const button = state.nodes.find((node) => Object.hasOwn(node.attributes, 'data-theme-toggle'));
      const label = state.nodes.find((node) => Object.hasOwn(node.attributes, 'data-theme-label'));
      assert.equal(state.rootNode.dataset.theme, savedTheme);
      assert.equal(label.textContent, translations[locale][savedTheme === 'dark' ? 'themeToLight' : 'themeToDark']);
      assert.equal(button.disabled, false);
      state.document.activeElement = button;
      state.window.scrollY = 180;
      button.click();
      const changed = savedTheme === 'dark' ? 'light' : 'dark';
      assert.equal(state.rootNode.dataset.theme, changed);
      assert.equal(state.store.get('portfolio.theme'), changed);
      assert.equal(state.store.get('portfolio.language'), locale);
      assert.equal(state.document.activeElement, button);
      assert.equal(state.window.scrollY, 180);
      assert.equal(state.rootNode.dataset.activeView, 'projects');
      for (const language of state.buttons) {
        language.click();
        assert.equal(state.rootNode.dataset.theme, changed);
        assert.equal(label.textContent, translations[language.dataset.language][changed === 'dark' ? 'themeToLight' : 'themeToDark']);
      }
      assert.equal(boot({savedTheme:state.store.get('portfolio.theme')}).rootNode.dataset.theme, changed);
      assert.ok(state.operations.every(([, key]) => ['portfolio.theme','portfolio.language'].includes(key)));
    }
  }
});

test('Theme preference: invalid codes and blocked storage retain a usable theme switch', () => {
  for (const savedTheme of [undefined,'','LIGHT','invalid','__proto__','constructor']) assert.equal(boot({savedTheme}).rootNode.dataset.theme, 'dark');
  for (const options of [{readBlocked:true},{writeBlocked:true},{accessBlocked:true},{missingStorage:true}]) {
    const state = boot(options);
    const button = state.nodes.find((node) => Object.hasOwn(node.attributes, 'data-theme-toggle'));
    assert.doesNotThrow(() => button.click());
    assert.equal(state.rootNode.dataset.theme, 'light');
    assert.doesNotThrow(() => button.click());
    assert.equal(state.rootNode.dataset.theme, 'dark');
  }
});

test('Theme palettes: AA text, controls, buttons and Minesweeper indicators in both modes', () => {
  const variables = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*#([\da-f]{6});/gi)].map((match) => [match[1], match[2]]));
  const dark = variables(css.match(/:root\s*\{([^}]+)\}/)[1]);
  const light = {...dark,...variables(css.match(/:root\[data-theme="light"\]\s*\{([^}]+)\}/)[1])};
  const luminance = (hex) => hex.match(/../g).map((part) => parseInt(part,16)/255).map((channel) => channel<=.04045 ? channel/12.92 : ((channel+.055)/1.055)**2.4).reduce((sum,channel,index)=>sum+channel*[.2126,.7152,.0722][index],0);
  const ratio = (a,b) => (Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
  for (const [name, colors] of Object.entries({dark,light})) {
    for (const background of ['paper','surface']) {
      for (const text of ['ink','soft','muted','accent','success','game-danger']) assert.ok(ratio(colors[text],colors[background])>=4.5, `${name}: ${text} on ${background}`);
      assert.ok(ratio(colors['control-border'],colors[background])>=3, `${name}: control border`);
    }
    for (const background of ['accent','accent-hover']) assert.ok(ratio(colors['primary-ink'],colors[background])>=4.5, `${name}: primary button on ${background}`);
    assert.ok(ratio(colors['success-ink'],colors.success)>=4.5, `${name}: flag mode button`);
    for (const background of ['game-open','game-hover']) {
      for (let n=1;n<=6;n++) assert.ok(ratio(colors['number-'+n],colors[background])>=4.5, `${name}: number ${n} on ${background}`);
      assert.ok(ratio(colors['game-focus'],colors[background])>=3, `${name}: selected cell`);
    }
    assert.ok(ratio(colors['game-flag'],colors['game-covered'])>=4.5, `${name}: flags`);
    assert.ok(ratio(colors['game-hover-ring'],colors['game-hover'])>=3, `${name}: hovered cell`);
    assert.ok(ratio(colors['game-exploded-ink'],colors['game-exploded-bg'])>=4.5, `${name}: exploded mine`);
  }
});

test('Owner-confirmed availability: internship status and language/theme privacy disclosure', () => {
  assert.ok(elements.some((node) => node.attributes['data-i18n'] === 'internshipAvailability'));
  for (const locale of locales) {
    assert.ok(translations[locale].internshipAvailability);
    assert.ok(translations[locale].profileStatus);
  }
  assert.match(translations.en.privacy, /language, theme/);
  assert.match(translations.ru.privacy, /язык и тему/);
  assert.match(translations.kk.privacy, /тіліңіз бен тақырыбыңызды/);
});

test('Travel map: owner-confirmed countries, accessible text and placement at the end of About', () => {
  const about = tagged('section').find((node) => node.attributes.id === 'about');
  const children = about.children.filter((node) => typeof node !== 'string');
  assert.equal(children.at(-1).attributes.class, 'travel-block');
  const list = elements.filter((node) => Object.hasOwn(node.attributes, 'data-travel-country'));
  assert.deepEqual(list.map((node) => node.attributes['data-travel-country']), ['kz','us','tr','ge']);
  const visited = elements.filter((node) => Object.hasOwn(node.attributes, 'data-visited-country'));
  assert.deepEqual(visited.map((node) => node.attributes['data-visited-country']).sort(), ['ge','kz','tr','us']);
  assert.ok(visited.every((node) => node.tag === 'path' && node.attributes.d.length > 100));
  assert.equal(elements.filter((node) => node.attributes.class === 'map-country').length + visited.length, 177);
  const pins = elements.filter((node) => Object.hasOwn(node.attributes, 'data-map-pin'));
  assert.deepEqual(pins.map((node) => node.attributes['data-map-pin']), ['kz','us','tr','ge']);
  const map = tagged('svg').find((node) => node.attributes.class === 'world-map');
  assert.equal(map.attributes.viewbox, '0 0 1000 500');
  assert.equal(map.attributes['aria-hidden'], 'true', 'Country list and caption provide the accessible equivalent');
  assert.equal(map.attributes.focusable, 'false');
  assert.deepEqual(['travelKz','travelUs','travelTr','travelGe'].map((key) => translations.ru[key]), ['Казахстан','США','Турция','Грузия']);
  for (const locale of locales) {
    const state = boot({saved:locale});
    assert.equal(state.content.find((node) => node.dataset.i18n === 'travelIntro').textContent, translations[locale].travelIntro);
    for (const key of ['travelKz','travelUs','travelTr','travelGe']) assert.ok(translations[locale][key]);
  }
  const credit = tagged('a').find((node) => node.attributes.class === 'map-credit');
  assert.equal(credit.attributes.href, 'https://www.naturalearthdata.com/about/terms-of-use/');
  assert.match(css, /\.world-map\s*\{[^}]*width:\s*100%/);
  assert.match(css, /\.map-country\.is-visited\s*\{[^}]*fill:\s*var\(--success\)/);
});

const { LEVELS, readSavedState } = require('../minesweeper.js');

function bootSavedGame({ data = new Map(), readBlocked = false, writeBlocked = false, saved } = {}) {
  if (saved !== undefined) data.set('portfolio.minesweeper', typeof saved === 'string' ? saved : JSON.stringify(saved));
  let clock = 100000, timerId = 0, focused;
  const timers = new Map(), pageEvents = {}, documentEvents = {};
  const storage = { getItem(key) { if (readBlocked) throw new Error('Read denied'); return data.get(key) ?? null; },
    setItem(key,value) { if (writeBlocked) throw new Error('Write denied'); data.set(key,value); } };
  function node() {
    return { dataset:{}, attributes:{}, children:[], listeners:{}, textContent:'',
      append(child) { child.parent=this; this.children.push(child); },
      replaceChildren() { this.children.forEach((child) => { child.parent=null; }); this.children=[]; },
      setAttribute(key,value) { this.attributes[key]=String(value); },
      addEventListener(key,callback) { this.listeners[key]=callback; },
      focus() { focused=this; },
      closest(selector) { return selector==='[data-cell]' && this.dataset.cell!==undefined ? this : null; },
      contains(child) { while(child) { if(child===this)return true; child=child.parent; } return false; },
    };
  }
  const controls = Object.fromEntries(['board','viewport','message','mines','time','new','flag-mode','level','difficulty','record','storage','fallback'].map((key)=>[key,node()]));
  const section={hidden:false};
  const host={querySelector(selector) { return controls[selector.slice(11,-1)]; },closest(){return section;},addEventListener() {}};
  const document={hidden:false,createElement:node,addEventListener(key,callback){documentEvents[key]=callback;}};
  const context={window:{localStorage:storage,addEventListener(key,callback){pageEvents[key]=callback;}},document,Intl,
    Date:class extends Date { static now(){return clock;} },setInterval(callback){timers.set(++timerId,callback);return timerId;},clearInterval(id){timers.delete(id);}};
  vm.runInNewContext(read('minesweeper.js'),context);
  const api=context.window.PortfolioMinesweeper.mount(host,{text:(key)=>translations.en[key],locale:()=> 'en'});
  const cells=()=>controls.board.children.flatMap((row)=>row.children.map((wrapper)=>wrapper.children[0]));
  const click=(index,flag=false)=>controls.board.listeners[flag?'contextmenu':'click']({target:cells()[index],preventDefault(){}});
  return {api,controls,data,storage,timers,document,documentEvents,pageEvents,cells,click,
    advance(ms){clock+=ms;[...timers.values()].forEach((callback)=>callback());},
    get focused(){return focused;},
    changeLevel(level){controls.level.value=level;controls.level.listeners.change();}};
}

test('Saved Minesweeper: all difficulties round-trip ready, playing, won and lost states', () => {
  for (const configuration of Object.values(LEVELS)) {
    const game=new Game({...configuration,random:()=>.5});
    game.toggleFlag(game.cells.length-1);
    assert.deepEqual(Game.restore(game.snapshot(),configuration).snapshot(),game.snapshot());
    game.toggleFlag(game.cells.length-1);game.reveal(0);
    const restored=Game.restore(game.snapshot(),configuration);
    assert.deepEqual(restored.snapshot(),game.snapshot());
    assert.equal(restored.opened,game.opened);
    assert.deepEqual(restored.cells.map((cell)=>cell.adjacent),game.cells.map((cell)=>cell.adjacent));
    const lost=Game.restore(game.snapshot(),configuration);
    lost.reveal(lost.cells.findIndex((cell)=>cell.mine));
    assert.equal(Game.restore(lost.snapshot(),configuration).state,'lost');
    game.cells.forEach((cell,index)=>{if(!cell.mine)game.reveal(index);});
    assert.equal(Game.restore(game.snapshot(),configuration).state,'won');
  }
});

test('Saved Minesweeper: malformed cells, forged states and oversized storage are rejected safely', () => {
  const game=makeGame();game.reveal(0);const valid=game.snapshot();
  for(const change of [
    {columns:1000000},{state:'unknown'},{mineCells:[]},{flagged:[-1]},{revealed:['0']},
    {flagged:[2,2]},{revealed:[...valid.revealed,valid.mineCells[0]]},{state:'won'},
    {state:'lost',exploded:-1},{revealed:null},{flagged:Array(500).fill(0)},
  ]) assert.throws(()=>Game.restore({...valid,...change},LEVELS.intermediate),TypeError);
  for(const raw of ['null','{}','{','x'.repeat(20001),JSON.stringify({version:1,level:'__proto__'})]) {
    const restored=readSavedState({getItem:()=>raw});assert.equal(restored.game,null);
  }
  assert.equal(readSavedState({getItem(){throw new Error('Denied');}}).game,null);
  const state=bootSavedGame({saved:'malformed',writeBlocked:true});
  assert.doesNotThrow(()=>state.click(0));
  assert.ok(state.controls.storage.textContent.includes('unavailable'));
  assert.ok(state.cells()[0].className.includes('is-open'));
});

test('Saved Minesweeper: reload restores flags, mode, focus and elapsed time; hidden games pause', () => {
  const state=bootSavedGame();state.api.setActive(true);state.click(0);
  const flag=state.cells().findIndex((cell)=>!cell.className.includes('is-open'));
  state.click(flag,true);state.controls['flag-mode'].listeners.click();state.advance(7000);
  state.pageEvents.pagehide();
  const snapshot=JSON.parse(state.data.get('portfolio.minesweeper'));
  assert.equal(snapshot.elapsed,7);assert.equal(snapshot.flagMode,true);assert.equal(snapshot.focusIndex,flag);
  const reload=bootSavedGame({data:state.data});
  assert.equal(reload.controls.time.textContent,'007');
  assert.ok(reload.controls.storage.textContent.includes('restored'));
  assert.equal(reload.cells()[flag].textContent,'⚑');
  assert.equal(reload.cells()[flag].tabIndex,0);
  assert.equal(reload.controls.board.dataset.mode,'flag');
  assert.deepEqual(reload.cells().map((cell)=>cell.className),state.cells().map((cell)=>cell.className));
  reload.api.setActive(true);reload.advance(3000);assert.equal(reload.controls.time.textContent,'010');
  reload.api.setActive(false);reload.advance(120000);assert.equal(reload.controls.time.textContent,'010');
  reload.api.setActive(true);reload.document.hidden=true;reload.documentEvents.visibilitychange();
  reload.advance(120000);assert.equal(reload.controls.time.textContent,'010');
  reload.document.hidden=false;reload.documentEvents.visibilitychange();reload.advance(2000);
  assert.equal(reload.controls.time.textContent,'012');
  reload.changeLevel('expert');assert.equal(reload.cells().length,480);assert.equal(reload.controls.mines.textContent,'99');
  assert.equal(reload.controls.board.attributes['aria-colcount'],'30');
  reload.changeLevel('beginner');assert.equal(reload.cells().length,81);assert.equal(reload.controls.mines.textContent,'10');
  assert.equal(reload.controls.time.textContent,'000');
});

function nearWin(level, elapsed, records) {
  const game=new Game({...LEVELS[level],random:()=>.5});game.reveal(0);
  game.cells.forEach((cell,index)=>{if(!cell.mine)game.reveal(index);});
  const snapshot=game.snapshot();
  const last=game.cells.findIndex((cell)=>!cell.mine && cell.adjacent>0);
  snapshot.state='playing';snapshot.flagged=[];snapshot.revealed=snapshot.revealed.filter((index)=>index!==last);
  return {saved:{version:1,level,game:snapshot,elapsed,records,flagMode:false,focusIndex:last,previousLayout:''},last};
}

test('Saved Minesweeper: wins update only faster records, persist per level, and losses never count', () => {
  const initial=nearWin('beginner',7,{beginner:20,intermediate:42});
  const state=bootSavedGame({saved:initial.saved});state.api.setActive(true);state.advance(2000);state.click(initial.last);
  assert.equal(state.controls.message.dataset.state,'won');
  let saved=JSON.parse(state.data.get('portfolio.minesweeper'));
  assert.equal(saved.records.beginner,9);assert.equal(saved.records.intermediate,42);
  assert.equal(state.controls.record.textContent,'9 s');
  const reload=bootSavedGame({data:state.data});assert.equal(reload.controls.record.textContent,'9 s');
  const slower=nearWin('beginner',30,saved.records);
  const next=bootSavedGame({saved:slower.saved});next.api.setActive(true);next.click(slower.last);
  saved=JSON.parse(next.data.get('portfolio.minesweeper'));assert.equal(saved.records.beginner,9);
  next.changeLevel('intermediate');assert.equal(next.controls.record.textContent,'42 s');
  next.changeLevel('expert');assert.equal(next.controls.record.textContent,translations.en.gameNoRecord);
  next.click(0);saved=JSON.parse(next.data.get('portfolio.minesweeper'));
  next.click(saved.game.mineCells[0]);
  assert.equal(next.controls.message.dataset.state,'lost');
  assert.equal(JSON.parse(next.data.get('portfolio.minesweeper')).records.expert,undefined);
});

const { clampPosition, readSettings } = require('../robot.js');

function bootRobot({ data=new Map(), reduced=false, blocked=false, saved }={}) {
  if(saved!==undefined)data.set('portfolio.robot',typeof saved==='string'?saved:JSON.stringify(saved));
  let focused;
  const storage={getItem(key){if(blocked)throw new Error('Denied');return data.get(key)??null;},setItem(key,value){if(blocked)throw new Error('Denied');data.set(key,value);}};
  const events={},timers=new Map();let timer=0;
  function node(){const captured=new Set();return {hidden:false,attributes:{},listeners:{},dataset:{},style:{},
    setAttribute(key,value){this.attributes[key]=String(value);},addEventListener(key,callback){this.listeners[key]=callback;},
    focus(){focused=this;},setPointerCapture(id){captured.add(id);},hasPointerCapture(id){return captured.has(id);},releasePointerCapture(id){captured.delete(id);}};}
  const controls=Object.fromEntries(['handle','pause','minimize','show','expanded'].map((key)=>[key,node()]));
  const host=node();host.hidden=true;
  host.querySelector=(selector)=>selector==='.robot-expanded'?controls.expanded:controls[selector.slice(12,-1)];
  host.getBoundingClientRect=()=>({left:parseFloat(host.style.left)||0,top:parseFloat(host.style.top)||0,width:host.dataset.minimized==='true'?46:72,height:host.dataset.minimized==='true'?44:162});
  const media={matches:reduced,addEventListener(key,callback){this[key]=callback;}};
  const window={localStorage:storage,innerWidth:1280,innerHeight:720,matchMedia:()=>media,addEventListener(key,callback){events[key]=callback;},setTimeout(callback){timers.set(++timer,callback);return timer;},clearTimeout(id){timers.delete(id);}};
  const context={window,document:{querySelector(){return {getBoundingClientRect:()=>({bottom:70})};}}};
  vm.runInNewContext(read('robot.js'),context);
  const api=window.PortfolioRobot.mount(host,{text:(key)=>translations.en[key]});
  return {host,controls,data,media,events,window,api,timers,get focused(){return focused;}};
}

test('Robot: storage validation and viewport clamping reject malformed positions', () => {
  const bounds={minX:8,maxX:240,minY:78,maxY:550};
  assert.deepEqual(clampPosition({x:-200,y:10000},bounds),{x:8,y:550});
  assert.deepEqual(clampPosition({x:NaN,y:Infinity},bounds),{x:240,y:550});
  for(const raw of ['null','{}','{',JSON.stringify({version:1,x:'5px',y:1,paused:false,minimized:false}),JSON.stringify({version:1,x:-1,y:1,paused:false,minimized:false})]) {
    assert.deepEqual(readSettings({getItem:()=>raw}),{x:1,y:1,paused:false,minimized:false});
  }
  assert.deepEqual(readSettings({getItem(){throw new Error('Denied');}}),{x:1,y:1,paused:false,minimized:false});
});

test('Robot: mouse/touch drag, pointer cancellation, keyboard movement and restoration', () => {
  const state=bootRobot();const handle=state.controls.handle;
  assert.equal(state.host.hidden,false);
  const initial=state.host.getBoundingClientRect();
  const pointer={button:0,isPrimary:true,pointerId:1,clientX:initial.left+30,clientY:initial.top+30,preventDefault(){}};
  handle.listeners.pointerdown(pointer);
  handle.listeners.pointermove({...pointer,clientX:pointer.clientX-200,clientY:pointer.clientY-100,pointerType:'touch'});
  handle.listeners.pointerup(pointer);
  assert.equal(parseFloat(state.host.style.left),initial.left-200);
  assert.equal(parseFloat(state.host.style.top),initial.top-100);
  assert.equal(state.host.dataset.dragging,'false');
  assert.equal(state.focused,handle);
  handle.listeners.keydown({key:'ArrowLeft',preventDefault(){}});
  assert.equal(parseFloat(state.host.style.left),initial.left-212);
  const restored=bootRobot({data:state.data});
  assert.equal(restored.host.style.left,state.host.style.left);
  assert.equal(restored.host.style.top,state.host.style.top);
  handle.listeners.pointerdown(pointer);handle.listeners.pointercancel(pointer);
  assert.equal(state.host.dataset.dragging,'false');
  state.window.innerWidth=320;state.window.innerHeight=500;state.events.resize();
  assert.ok(parseFloat(state.host.style.left)<=240);
  assert.ok(parseFloat(state.host.style.top)<=330);
  handle.listeners.keydown({key:'Home',preventDefault(){}});
  assert.equal(parseFloat(state.host.style.left),240);
  assert.equal(parseFloat(state.host.style.top),330);
});

test('Robot: minimize, pause, focus return and reduced-motion support remain usable without storage', () => {
  const state=bootRobot({blocked:true});
  state.controls.pause.listeners.click();assert.equal(state.host.dataset.paused,'true');
  state.controls.minimize.listeners.click();assert.equal(state.host.dataset.minimized,'true');assert.equal(state.focused,state.controls.show);
  state.controls.show.listeners.click();assert.equal(state.host.dataset.minimized,'false');assert.equal(state.focused,state.controls.handle);
  const reduced=bootRobot({reduced:true});assert.equal(reduced.host.dataset.paused,'true');assert.equal(reduced.controls.pause.disabled,true);
  reduced.media.matches=false;reduced.media.change();assert.equal(reduced.controls.pause.disabled,false);
  reduced.controls.pause.listeners.click();assert.equal(reduced.host.dataset.paused,'false');
  reduced.media.matches=true;reduced.media.change();assert.equal(reduced.host.dataset.paused,'true');
});

test('Robot appearance and privacy: transparent narrow mascot, original vector art and disclosed local storage', () => {
  const rule=css.match(/\.robot-widget\s*\{([^}]+)\}/)[1];
  assert.match(rule,/width:\s*72px/);assert.match(rule,/background:\s*transparent/);assert.match(rule,/border:\s*0/);
  assert.ok(!elements.some((node)=>node.attributes.class==='robot-wave'));
  assert.match(css,/robot-nod/);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.robot-art \*\s*\{\s*animation:\s*none/);
  assert.equal(tagged('script').find((node)=>node.attributes.src==='robot.js').attributes.defer,'');
  for(const locale of locales){
    for(const key of ['robotMove','robotPause','robotResume','robotMinimize','robotShow','gameStorageUnavailable'])assert.ok(translations[locale][key]);
    assert.match(translations[locale].privacy,/Minesweeper|Сап[её]р/);
    assert.match(translations[locale].privacy,/robot|робот/);
  }
  for(const filename of ['robot.js','minesweeper.js'])assert.ok(!/innerHTML\s*=|\beval\s*\(|fetch\s*\(|document\.cookie\s*=/.test(read(filename)));
});
