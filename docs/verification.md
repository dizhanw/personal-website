# MVP verification — 2026-12-06

## Version under test

The initial MVP results below belong to the feature commit titled
`feat: implement initial multilingual personal website MVP` (`c6a6198`).
The later verification-suite audit is recorded in the next section. Historical
MVP measurements describe that original implementation, not new browser runs.
Local URL tested: http://127.0.0.1:8000/. No public deployment URL exists.

## Automated acceptance audit — 2026-12-06

Command: `node --test tests/verify.test.js`, Node.js v24.22.3. The suite uses only
Node built-in modules and can run from any working directory. The old command,
`node tests/verify.mjs`, delegates to the same suite for compatibility.

### Findings and fixes

The first run produced **10 passes and 4 failures**. All four failures relate to
the old Kazakh default: fallback HTML was Kazakh, missing/invalid preference
selected Kazakh, blocked storage selected Kazakh, and the switching test's first
Kazakh click was already selected and therefore correctly produced no status
announcement. There was no storage exception escaping the existing try/catch;
the new English fallback requirement, rather than error catching, was unmet.

The owner explicitly requested English for invalid or blocked storage, superseding
the previous Kazakh-default acceptance criterion. Changed `initialLocale` to `en`
and synchronized the HTML lang, default title/description/content/labels, and
initial pressed language. Updated AGENTS.md FR-06/AC-04, README, architecture,
and the old verification entry point to prevent contradictory defaults.
No security exposures, translation defects, missing labels/landmarks, or missing
focus CSS declarations were found by these automated checks. No unrelated
accessibility markup changes were needed.

After fixes: **14 tests pass, 0 fail**. Coverage includes:

- Exact key parity against English, string type/nonempty checks, fatal UTF-8
  decoding, replacement/lone-surrogate/common mojibake detection, Cyrillic text
  in localized prose, and presence of Kazakh-specific letters. Negative fixtures
  demonstrate rejection of missing/empty/undefined/corrupt translation values.
- Semantic landmarks, one h1, labeled sections, a meaningful localized title,
  synchronized default markup, image alternatives, unique IDs, valid ARIA
  references, named native language buttons/group, skip target, no positive
  tabindex, visible-focus CSS, live status, and reduced-motion declarations.
- Recursive working-tree text scan, including ignored work/output files, for
  common credential formats, secret assignments, private keys, credential URLs,
  JWTs and plausible phone numbers. Unsafe new-tab links and executable link
  schemes are checked in HTML files. Findings report only rule and location,
  never secret values. Excludes .git metadata, symlinks and binary content.
- Negative in-memory fixtures prove the scanners reject exposed credentials,
  phones, unsafe new-tab links, missing alt text and missing language labels.
- Missing/invalid/inherited-property locale names; blocked storage reads,
  blocked global storage access, absent storage, write/quota failures; saved
  valid locales, repeated switching, localized text/metadata/ARIA, persistence,
  retained DOM/focus reference, and scroll-restoration calls.
- Resolving local assets/anchors, deferred script order, locale-only storage,
  no forms/tracking or unsafe translation rendering, source color contrast,
  declared responsive breakpoint, and the uncompressed runtime size budget.

These are source and simulated-DOM checks, not browser automation or proof of
all AGENTS.md acceptance criteria. The lightweight HTML parser is tailored to
this project's explicit markup. UTF-8 and mojibake checks cannot certify
translation accuracy; heuristic security scans cannot guarantee the absence of
all possible secrets or encoded personal data. Image description accuracy and decorative classification require human review;
empty alt is allowed for decoration. Focus painting, layout, actual screen-reader
behavior, and network behavior still require browser audits.
Historical browser checks below were not rerun for this task. The release limits
at the end of this document remain open.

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


## Release refactor audit — 2026-12-06

### Cleanup and automated regression checks

`node --test tests/verify.test.js`: **17 tests pass, 0 fail** using Node.js
v24.22.3. Existing translation/security/accessibility/storage coverage remains.
Added assertions for default and switched OpenGraph values/alternate locales,
no repeated DOM queries on language clicks, deferred local scripts, shared 44px
control declarations, and HTTPS/header directive regression checks. Syntax
checks pass for app.js and tests/verify.test.js. No CSS states were removed merely
because they were not visible in the default screenshot.

### Mobile typography and touch targets

Fresh in-app-browser checks of actual 320px, 375px, and 1280px CSS viewports in
kk/ru/en: no horizontal document overflow; every anchor/button (including the
skip link's box) measures at least 44px by 44px. Heading font size is 33.6px on
both mobile widths and 59.2px at 1280px. Inspected the 375px screenshot: readable
wrapping, intact navigation and language controls. Browser reported no warnings
or errors during the checks. Active title/description and OpenGraph title/locale
updated correctly for all three languages. Temporary viewport override was reset
and the test tab and preview server were closed afterward.

### Apache HTTPS and security headers

The system Apache 2.4.67 validated an isolated temporary server config with
`Syntax OK`. Real requests on loopback port 8081 exercised the actual .htaccess:
plain HTTP returned 301 to HTTPS preserving `/index.html?probe=1`; requests with
X-Forwarded-Proto=https or CF-Visitor indicating HTTPS returned 200 instead of
looping. Both 200 responses included X-Content-Type-Options=nosniff and
Referrer-Policy=strict-origin-when-cross-origin. Header set targets normal
responses; headers on redirects/error responses are not claimed. Apache and
its temporary copies were shut down/removed after testing. Python's static
preview alone cannot exercise .htaccess.

Rules follow the provider's [HTTPS redirect guide](https://forum.infinityfree.com/t/how-to-force-all-traffic-to-https/49322/1).
Apache documents [Header overrides](https://httpd.apache.org/docs/2.4/mod/mod_headers.html)
in .htaccess, but [recent provider reports](https://forum.infinityfree.com/t/does-we-have-any-new-rules-or-changes-towards-htaccess-file/120917)
describe restrictions. IfModule checks module availability, not AllowOverride
permissions or host-specific filters. Actual InfinityFree acceptance and response
headers remain unverified until upload to a real subdomain; no deployment
credentials or public site URL were supplied. Do not mark AC-06 passed.

### Metadata and remaining limits

OpenGraph text/locale fields are synchronized in all three browser languages.
A full social object still needs a real og:url and approved og:image, as required
by the [Open Graph protocol](https://ogp.me/). These cannot be supplied truthfully
from the current inputs. Crawlers without JavaScript receive English fallback
metadata; language-specific crawlable pages are not implemented. Live HTTPS,
Lighthouse medians, full screen-reader/zoom/reduced-motion checks and owner review
remain pending as previously recorded. This is release preparation, not proof of
a deployed release.


## Accepted review fixes — 2026-12-06

### Section-relative scrolling (finding 1)

Added automated geometry regressions for translated section movement, header
heights of 68/117/150px, stale offscreen fragments, top-of-page and footer pixel
fallback. Tests execute the real controller using the existing Node DOM adapter.
The adapter now models document coordinates and scroll position; these geometry
fixtures complement, rather than substitute for, browser verification.

Reproduced the original review flow in the local in-app browser at 320x400:
select Kazakh, follow Technologies, then directly click English in the visible
sticky header. Before: scrollY=803, heading top=161.164px, header bottom=117px.
After: scrollY=691, heading top=161.266px, header bottom=117px. The approximately
0.1px difference comes from browser rounding. Heading remains visible; #skills
and focused English button remain intact; there is no horizontal overflow.
Viewport override was reset, tab closed and preview server stopped afterward.

### Hosting-aware privacy (finding 2)

All kk/ru/en strings and default English HTML now disclose mandatory technical
__test and possible IP/URL/user-agent access logs separately from the application's
lack of tracking cookies/analytics and locale-only preference. NFR-03 was revised.
Tests check dictionary completeness, default markup parity, and hosting disclosure
in each locale. Actual hosting cookie/log behavior still needs deployment review.

### Per-key fallback (finding 7)

Negative tests replace localized values with undefined, empty/whitespace strings,
null and numbers and delete another key entirely. Body text, metadata, accessible
labels and status announcements fall back to English without throwing. Text,
label and status regions carry English lang; switching to complete Russian copy
restores localized content and lang. Existing strict translation-completeness tests
remain in place so runtime fallback does not conceal incomplete committed copy.

### Corrected CSP (finding 4)

Meta CSP precedes resource links and contains exactly default-src, script-src,
style-src and object-src with self-only values. Self-hosted original favicon.svg
replaces the data icon; asset resolution and budget tests include the SVG.
The local browser produced zero CSP warnings/errors and both scripts executed.
No new Header directives were added; .htaccess is unchanged. Meta CSP does not
provide frame-ancestors protection, and local success does not verify compatibility
with InfinityFree's browser challenge. That remains a deployment check.

### Final automated result and scope

`node --test tests/verify.test.js`: **21 pass, 0 fail** on Node.js v24.22.3.
Syntax and Git whitespace checks pass. Finding 8's separate-language URLs were
rejected; no duplicate locale pages were created. Findings 3, 5 and 6 retain their
previously recorded hosting/content/manual-accessibility limits. Earlier pixel
scroll and cookie-free descriptions in historical audit sections describe prior
revisions and are superseded by this entry.


## Final application verification — 2026-12-06

Application commit: 3ffb2298e69413392bc7a8ddc3e823119eb1e93c.
Public URL: https://dizhan.freehosting.dev/ .
Node.js v24.22.3: node --test tests/verify.test.js => 47 pass, 0 fail.
Syntax checks pass for app.js, translations.js, minesweeper.js and robot.js.
Each locale contains 218 nonempty matching keys. Conservative initial runtime
assets total 412,728 bytes uncompressed, below the 500,000-byte project ceiling;
this is a file-size check, not a measured network or Lighthouse score.

Fresh public browser-assisted evidence covers nine views at 375/1280 CSS px in
kk/ru/en (54 combinations), each with one visible view and no horizontal page
overflow. Minesweeper also passed overflow checks at 320/375/768/1024/1440px in
all three locales. Recorded screenshots cover English dark desktop, Russian
light desktop, Kazakh mobile, Movie Catalog and saved Minesweeper. All five
slide images loaded at natural width 1280. A flag on cell 0 survived reload;
the original flag state was restored after the test. Theme/language persisted.
The skip link focused main and preserved the selected route. Browser warnings
and errors were empty in the recorded session. The exact in-app engine version
was not exposed. Viewport overrides were reset.

Owner-reported user test: RM, iPhone Safari, 6 December 2026, overall feedback
that the website worked well. No device model, browser version or task-by-task
measurements were provided, so those details are not invented. No teacher
supervision checkpoint was held, according to the owner.

Limits: full screen-reader/text-spacing/200% zoom review, an automated
accessibility audit and three-run Lighthouse medians per locale remain
unrecorded. Source/header tests do not prove production response headers.
Public HTTPS rendered, but non-browser curl HEAD/GET probes returned an empty
response; redirect codes and response-header delivery are not claimed. Meta
CSP is present and browser console showed no CSP errors; it is not framing
protection. Project-specific dates and previous school remain owner-unsupplied.
Historical entries above describe previous revisions and are superseded by
this final-release section where their claims differ.
