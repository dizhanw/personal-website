(() => {
  'use strict';

  const translations = window.portfolioTranslations;
  const storageKey = 'portfolio.language';
  const root = document.documentElement;
  const themeButton = document.querySelector('[data-theme-toggle]');
  const themeLabel = document.querySelector('[data-theme-label]');
  const themeStorageKey = 'portfolio.theme';
  let currentTheme = 'dark';
  try {
    const savedTheme = localStorage.getItem(themeStorageKey);
    if (savedTheme === 'light' || savedTheme === 'dark') currentTheme = savedTheme;
  } catch {
    // Theme switching remains available without storage access.
  }
  root.dataset.theme = currentTheme;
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
  let movieTour;
  let robotUI;

  function renderThemeLabel() {
    if (!themeLabel) return;
    const key = currentTheme === 'dark' ? 'themeToLight' : 'themeToDark';
    const value = translations[currentLocale || 'en'][key];
    const localized = typeof value === 'string' && value.trim();
    themeLabel.textContent = localized ? value : translations.en[key];
    themeLabel.lang = localized ? (currentLocale || 'en') : 'en';
  }

  function mountMovieTour(host) {
    const slides = Array.from(host.querySelectorAll('[data-movie-slide]'));
    const previous = host.querySelector('[data-movie-prev]');
    const next = host.querySelector('[data-movie-next]');
    const play = host.querySelector('[data-movie-play]');
    const counter = host.querySelector('[data-movie-status]');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let index = 0;
    let active = false;
    let playing = false;
    let timer;
    const text = (key) => {
      const value = translations[currentLocale][key];
      return typeof value === 'string' && value.trim() ? value : translations.en[key];
    };

    function schedule() {
      window.clearTimeout(timer);
      if (active && playing && !document.hidden) {
        timer = window.setTimeout(() => { index = (index + 1) % slides.length; render(); }, 7000);
      }
    }

    function render() {
      slides.forEach((slide, position) => {
        slide.hidden = !active || position !== index;
        if (!slide.hidden) {
          const image = slide.querySelector('img');
          // Request full slides only when visited, keeping the home page light.
          if (!image.getAttribute('src')) image.setAttribute('src', image.dataset.src);
        }
      });
      host.dataset.playing = String(playing && active && !document.hidden);
      play.textContent = text(playing ? 'movieTourPause' : 'movieTourPlay');
      const summary = text('movieTourStatus').replace('{current}', String(index + 1))
        .replace('{total}', String(slides.length)).replace('{title}', text('movieSlide' + (index + 1) + 'Title'));
      // Automatic transitions must not repeatedly interrupt screen readers.
      counter.setAttribute('aria-live', playing ? 'off' : 'polite');
      counter.textContent = summary;
      schedule();
    }

    function move(direction) {
      playing = false;
      index = (index + direction + slides.length) % slides.length;
      render();
    }

    host.querySelector('[data-movie-fallback]').hidden = true;
    [previous, next, play].forEach((button) => { button.disabled = false; });
    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    play.addEventListener('click', () => { playing = !playing; render(); });
    host.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        move(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    document.addEventListener('visibilitychange', render);
    motion.addEventListener('change', () => { if (motion.matches) { playing = false; render(); } });
    return {
      refreshLanguage: render,
      setActive(value) {
        active = value;
        index = 0;
        playing = active && !motion.matches;
        render();
      },
    };
  }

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
    renderThemeLabel();
    if (minesweeperUI) minesweeperUI.refreshLanguage();
    if (movieTour) movieTour.refreshLanguage();
    if (robotUI) robotUI.refreshLanguage();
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
      if (link.getAttribute('href') === '#' + (nextView === 'movie-catalog' ? 'projects' : nextView)) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    viewHeadings.forEach(({ element, view, level }) => {
      element.setAttribute('aria-level', String(view === nextView && nextView !== 'about' ? Math.max(1, level - 1) : level));
    });
    currentView = nextView;
    root.dataset.activeView = nextView;
    if (movieTour) movieTour.setActive(nextView === 'movie-catalog');
    if (minesweeperUI) minesweeperUI.setActive(nextView === 'minesweeper');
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
  if (themeButton) {
    themeButton.disabled = false;
    themeButton.addEventListener('click', () => {
      currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = currentTheme;
      renderThemeLabel();
      try {
        localStorage.setItem(themeStorageKey, currentTheme);
      } catch {
        // Applying a theme does not depend on saving the preference.
      }
    });
  }
  const movieHost = document.querySelector('[data-movie-tour]');
  if (movieHost) {
    movieTour = mountMovieTour(movieHost);
    movieTour.setActive(currentView === 'movie-catalog');
  }
  const gameHost = document.querySelector('[data-minesweeper]');
  if (gameHost && window.PortfolioMinesweeper) {
    minesweeperUI = window.PortfolioMinesweeper.mount(gameHost, {
      locale: () => currentLocale,
      text: (key) => {
        const value = translations[currentLocale][key];
        return typeof value === 'string' && value.trim() ? value : translations.en[key];
      },
    });
    minesweeperUI.setActive(currentView === 'minesweeper');
  }
  const robotHost = document.querySelector('[data-robot]');
  if (robotHost && window.PortfolioRobot) {
    robotUI = window.PortfolioRobot.mount(robotHost, {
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
