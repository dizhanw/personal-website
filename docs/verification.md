# MVP verification — 2026-12-06

## Version under test

This record belongs to the feature commit titled
`feat: implement initial multilingual personal website MVP`. Its Git hash is
reported after committing; `git log -1 --format='%h %s' -- docs/verification.md`
identifies the recorded revision without embedding a self-referential hash.
Local URL tested: http://127.0.0.1:8000/. No public deployment URL exists.

## Passed local checks

- Node.js v24.22.3: `node --check app.js`, `node --check translations.js`, and
  `node tests/verify.mjs` pass. The dependency-free harness checks dictionary
  key parity and nonempty values in all locales, referenced translation keys,
  invalid/missing/saved locale handling, throwing storage reads/writes,
  text/title/ARIA updates, locale-only persistence, viewport restoration calls,
  unique IDs, all anchors and referenced files, and one h1. Simulated DOM checks
  do not replace browser verification.
- Runtime files total 15,739 bytes uncompressed, well below the 500 KB budget.
  No external fonts, images, scripts, APIs, or analytics are loaded.
- Computed text contrast against #fafbf9: ink #172b24 14.37:1,
  muted #526259 6.22:1, accent #205e45 7.36:1. All exceed 4.5:1.
- Python 3.9.6 HTTP server successfully served the page and runtime assets;
  the in-app browser rendered Kazakh, Russian, and English content.
- In-app browser responsive checks: actual CSS viewport widths 320, 375, 768,
  1024, and 1440 in all three locales; no horizontal page overflow at any width.
  Viewport requests were adjusted for the preview browser's existing zoom;
  measured innerWidth, rather than requested viewport values, determined coverage.
- Browser interactions confirmed full visible language replacement, translated
  titles and root lang, focus remaining on the selected language button,
  English preference surviving reload, keyboard Enter activating Russian,
  and the technologies anchor updating the fragment to #skills.
- Mobile screenshot inspected: readable type, wrapped technology list, clear
  section divisions, and usable language controls. Browser console contained
  no warnings or errors during these interactions. Temporary viewport override
  was reset and the verification tab closed afterward.
- Source review: UTF-8, semantic landmarks, skip link, native buttons, visible
  focus, descriptive language names, reduced-motion rule, no image alternatives
  needed (no images), no forms, secrets, cookies, fake links, or example claims.

## Remaining acceptance and limits

- Owner review of translations and facts is still needed; machine-authored
  translation accuracy is not described as independently verified.
- FR-02/AC-02 timeline entries and skill evidence remain pending real dated
  project/course information. Unspecified personal sections and contacts are
  intentionally omitted under the owner's confirmed-details-only instruction.
- Full keyboard tab-order/skip-link audit, screen-reader testing, 200% zoom,
  reduced-motion browser emulation, and an automated accessibility audit have
  not been completed. Partial local evidence is not full WCAG AA certification.
- Viewport restoration is covered in the behavior harness; varying document
  heights may clamp the viewport at the bottom. No real-browser scroll-stability
  assertion was recorded.
- InfinityFree upload, HTTPS/certificate checks, deployed network checks, and
  the required three-run mobile Lighthouse medians per locale remain pending.
  FR-08/AC-06 and full NFR release acceptance therefore remain open.
