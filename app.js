(() => {
  'use strict';

  const translations = window.portfolioTranslations;
  const storageKey = 'portfolio.language';
  const root = document.documentElement;
  const buttons = document.querySelectorAll('[data-language]');
  const status = document.getElementById('language-status');
  const textNodes = document.querySelectorAll('[data-i18n]');
  const labelNodes = document.querySelectorAll('[data-i18n-label]');
  const metadataNodes = document.querySelectorAll('[data-i18n-content]');
  const ogLocale = document.querySelector('meta[property="og:locale"]');
  const ogAlternates = document.querySelectorAll('meta[property="og:locale:alternate"]');
  const ogLocales = { kk: 'kk_KZ', ru: 'ru_RU', en: 'en_US' };
  const isSupported = (locale) => Object.hasOwn(translations, locale);
  let currentLocale;

  function applyLanguage(locale, announce = false) {
    if (!isSupported(locale) || locale === currentLocale) return;
    const content = translations[locale];
    const position = { left: window.scrollX, top: window.scrollY };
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
    });
    labelNodes.forEach((element) => {
      element.setAttribute('aria-label', content[element.dataset.i18nLabel]);
    });
    buttons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.language === locale));
    });
    currentLocale = locale;
    // Flush layout before restoring the viewport; existing nodes retain focus.
    void root.offsetHeight;
    window.scrollTo({ ...position, behavior: 'instant' });
    root.classList.remove('locale-changing');
    if (announce) status.textContent = content.changed;
  }

  let initialLocale = 'en';
  try {
    const savedLocale = localStorage.getItem(storageKey);
    if (isSupported(savedLocale)) initialLocale = savedLocale;
  } catch {
    // Storage may be unavailable; reading and switching languages still work.
  }
  applyLanguage(initialLocale);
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
