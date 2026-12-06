(() => {
  'use strict';

  const translations = window.portfolioTranslations;
  const storageKey = 'portfolio.language';
  const root = document.documentElement;
  const buttons = document.querySelectorAll('[data-language]');
  const status = document.getElementById('language-status');
  const textNodes = document.querySelectorAll('[data-i18n]');
  const altNodes = document.querySelectorAll('[data-i18n-alt]');
  const labelNodes = document.querySelectorAll('[data-i18n-label]');
  const metadataNodes = document.querySelectorAll('[data-i18n-content]');
  const ogLocale = document.querySelector('meta[property="og:locale"]');
  const ogAlternates = document.querySelectorAll('meta[property="og:locale:alternate"]');
  const sportsToggle = document.querySelector('[data-sports-toggle]');
  let sportsPaused = false;
  const header = document.querySelector('header');
  const sections = Array.from(document.querySelectorAll('main > section'));
  const sectionLinks = document.querySelectorAll('a[href^="#"]');
  const scrollTargets = new Map(Array.from(document.querySelectorAll('[id]'), (element) => [element.id, element]));
  const viewHeadings = Array.from(document.querySelectorAll('main h1, main h2, main h3'), (element) => ({
    element, view: element.closest('section').id, level: Number(element.tagName.slice(1)),
  }));
  const navLinks = document.querySelectorAll('.section-nav a');
  const views = new Map(sections.map((section) => [section.id, section]));
  let currentView;
  const ogLocales = { kk: 'kk_KZ', ru: 'ru_RU', en: 'en_US' };
  const isSupported = (locale) => Object.hasOwn(translations, locale);
  let currentLocale;
  let minesweeperUI;

  function captureReadingPosition() {
    const position = { left: window.scrollX, top: window.scrollY };
    if (position.top === 0) return position;
    const headerBottom = header.getBoundingClientRect().bottom;
    const fragment = window.location.hash.slice(1);
    // Prefer the navigated section while it is visible; otherwise preserve the
    // section currently crossing the reading line below the sticky header.
    const section = sections.find((element) => {
      const rect = element.getBoundingClientRect();
      return !element.hidden && element.id === fragment && rect.bottom > headerBottom && rect.top < window.innerHeight;
    }) || sections.find((element) => !element.hidden && element.getBoundingClientRect().bottom > headerBottom);
    if (section) {
      position.section = section;
      position.offset = section.getBoundingClientRect().top - headerBottom;
    }
    return position;
  }

  function applyLanguage(locale, announce = false) {
    if (!isSupported(locale) || locale === currentLocale) return;
    const content = {};
    const contentLanguages = {};
    for (const key of Object.keys(translations.en)) {
      const value = translations[locale][key];
      const hasTranslation = typeof value === 'string' && value.trim().length > 0;
      content[key] = hasTranslation ? value : translations.en[key];
      contentLanguages[key] = hasTranslation ? locale : 'en';
    }
    const position = captureReadingPosition();
    // Avoid smooth scrolling and scroll anchoring while translated text reflows.
    root.classList.add('locale-changing');
    root.lang = locale;
    document.title = content.title;
    metadataNodes.forEach((element) => {
      element.content = content[element.dataset.i18nContent];
    });
    ogLocale.content = ogLocales[locale];
    const alternateLocales = Object.keys(ogLocales).filter((code) => code !== locale);
    ogAlternates.forEach((element, index) => {
      element.content = ogLocales[alternateLocales[index]];
    });
    textNodes.forEach((element) => {
      element.textContent = content[element.dataset.i18n];
      element.lang = contentLanguages[element.dataset.i18n];
    });
    altNodes.forEach((element) => {
      element.setAttribute('alt', content[element.dataset.i18nAlt]);
    });
    labelNodes.forEach((element) => {
      element.setAttribute('aria-label', content[element.dataset.i18nLabel]);
      element.lang = contentLanguages[element.dataset.i18nLabel];
    });
    buttons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.language === locale));
    });
    if (sportsToggle) {
      sportsToggle.textContent = content[sportsPaused ? 'resumeSports' : 'pauseSports'];
      sportsToggle.lang = contentLanguages[sportsPaused ? 'resumeSports' : 'pauseSports'];
    }
    currentLocale = locale;
    if (minesweeperUI) minesweeperUI.refreshLanguage();
    // Geometry reads flush layout. Retain the section's offset from the current
    // header, including when a translated brand makes the header wrap.
    const top = position.section
      ? window.scrollY + position.section.getBoundingClientRect().top
        - header.getBoundingClientRect().bottom - position.offset
      : position.top;
    window.scrollTo({ left: position.left, top, behavior: 'instant' });
    root.classList.remove('locale-changing');
    if (announce) {
      status.lang = contentLanguages.changed;
      status.textContent = content.changed;
    }
  }

  function showView(id, focus = false) {
    const nextView = views.has(id) ? id : 'about';
    sections.forEach((section) => { section.hidden = section.id !== nextView; });
    navLinks.forEach((link) => {
      if (link.getAttribute('href') === '#' + nextView) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    viewHeadings.forEach(({ element, view, level }) => {
      element.setAttribute('aria-level', String(view === nextView && nextView !== 'about' ? Math.max(1, level - 1) : level));
    });
    currentView = nextView;
    root.dataset.activeView = nextView;
    window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
    if (focus) views.get(nextView).focus({ preventScroll: true });
  }

  function syncView() {
    const requestedView = window.location.hash.slice(1);
    const nextView = views.has(requestedView) ? requestedView : 'about';
    if (!views.has(requestedView)) window.history.replaceState(null, '', '#' + nextView);
    if (nextView !== currentView) showView(nextView, currentView !== undefined);
  }

  function navigateToSection(event, link) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const fragment = link.getAttribute('href');
    const target = scrollTargets.get(fragment.slice(1));
    if (!target) return;
    event.preventDefault();
    if (target.id === 'main') {
      target.focus({ preventScroll: true });
      const top = Math.max(0, window.scrollY + target.getBoundingClientRect().top
        - header.getBoundingClientRect().bottom - 16);
      window.scrollTo({ left: 0, top, behavior: 'instant' });
      return;
    }
    const nextView = views.has(target.id) ? target.id : 'about';
    if (window.location.hash !== '#' + nextView) window.history.pushState(null, '', '#' + nextView);
    showView(nextView, true);
  }

  sectionLinks.forEach((link) => {
    link.addEventListener('click', (event) => navigateToSection(event, link));
  });
  window.addEventListener('popstate', syncView);
  window.addEventListener('hashchange', syncView);

  let initialLocale = 'en';
  try {
    const savedLocale = localStorage.getItem(storageKey);
    if (isSupported(savedLocale)) initialLocale = savedLocale;
  } catch {
    // Storage may be unavailable; reading and switching languages still work.
  }
  if (sportsToggle) {
    sportsToggle.disabled = false;
    sportsToggle.addEventListener('click', () => {
      sportsPaused = !sportsPaused;
      root.classList[sportsPaused ? 'add' : 'remove']('sports-paused');
      const key = sportsPaused ? 'resumeSports' : 'pauseSports';
      const value = translations[currentLocale][key];
      const localized = typeof value === 'string' && value.trim().length > 0;
      sportsToggle.textContent = localized ? value : translations.en[key];
      sportsToggle.lang = localized ? currentLocale : 'en';
    });
    root.classList.add('sports-ready');
  }
  root.classList.add('single-view');
  syncView();
  applyLanguage(initialLocale);
  const gameHost = document.querySelector('[data-minesweeper]');
  if (gameHost && window.PortfolioMinesweeper) {
    minesweeperUI = window.PortfolioMinesweeper.mount(gameHost, {
      locale: () => currentLocale,
      text: (key) => {
        const value = translations[currentLocale][key];
        return typeof value === 'string' && value.trim() ? value : translations.en[key];
      },
    });
  }
  buttons.forEach((button) => {
    button.disabled = false;
    button.addEventListener('click', () => {
      const locale = button.dataset.language;
      applyLanguage(locale, true);
      try {
        localStorage.setItem(storageKey, locale);
      } catch {
        // Preference persistence is optional when browser storage is blocked.
      }
    });
  });
})();
