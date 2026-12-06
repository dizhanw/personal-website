# System architecture — TSIS #01 portfolio

## Scope and source of truth

This document describes the implemented static MVP inspected on 2026-12-06 at
initial source revision `bfe02c9`, refreshed in the verification-suite change
to document the owner-requested English fallback. The runtime consists of
`index.html`, `styles.css`,
`app.js`, and `translations.js`, plus the original local `favicon.svg`,
all in the repository root. The release
refactor adds `.htaccess` as host-side configuration, not a browser asset. Paths in this
report are repository-relative. The diagrams describe current behavior rather
than a proposed backend or a future portfolio with additional content.

The site contains confirmed KBTU education information and the supplied technology
stack. Names, dated projects, completed subjects, hobbies, plans, and contact links
are omitted because verified details were not provided. Consequently, the dated
portfolio timeline in FR-02 is still pending. The architecture supports FR-01,
FR-03–FR-07 and the maintainability intent of NFR-06. InfinityFree HTTPS hosting
is the deployment target for FR-08; deployment has not been verified.

## Sitemap

There is one HTML document. The three languages are alternative presentations of
the same sections, not separate pages or routes. The locale is not encoded in the
URL; copying a section URL does not share the sender's selected language.

```text
/  (index.html; default language en)
|
+-- #top         Body start; brand link and footer return link
|
+-- Header       Sticky brand and QAZ/RUS/ENG language controls
|
+-- Navigation   Links to #about, #education, #skills
|
+-- #main        Main landmark; destination of keyboard skip link
|   +-- #about       Student role and KBTU introduction
|   +-- #education   Bachelor's studies, program, university, city
|   +-- #skills      Java, Python, C, SQL, JavaScript, Git
|
+-- Footer       Course label, privacy statement, link to #top
|
+-- Language status  Visually hidden polite live region
```

`QAZ/RUS/ENG` above is an ASCII transcription. The visible buttons are
`ҚАЗ | РУС | ENG`, with native-language accessible names `Қазақша`, `Русский`,
and `English`. The privacy heading has no fragment link of its own.

## Low-fidelity wireframes

These are schematic full-document layouts at the named CSS viewport widths,
not screenshots or fixed-height viewport captures. English labels make the ASCII
wireframes readable; all three locales use the same structure. Content may wrap
onto more lines in another language. Dimensions below assume a 16px root font.

### Desktop — 1280px

```text
+---------------------------------------------------------------------+
| Sticky header: centered inner wrapper, maximum 1056px                |
|  Personal portfolio                              QAZ | RUS | ENG     |
+---------------------------------------------------------------------+
|                 Centered page: maximum 832px                         |
|                 About   Education   Technologies                    |
|                                                                     |
|                 KBTU - Almaty                                       |
|                 Software Engineering                                |
|                 student                                             |
|                                                                     |
|                 I study at KBTU in Almaty.                           |
|                                                                     |
|                 ------------------------------------------------    |
|                 Education    Bachelor's studies                     |
|                              Computer Systems and Software          |
|                              Kazakh-British Technical University     |
|                              Almaty, Kazakhstan                      |
|                                                                     |
|                 ------------------------------------------------    |
|                 Technologies My tech stack:                         |
|                              Java, Python, C, SQL, JavaScript, Git  |
|                                                                     |
|                 ------------------------------------------------    |
|                 Personal portfolio - TSIS #01                        |
|                 Privacy                                             |
|                 No data collection, cookies, or analytics.           |
|                 Only the language preference is stored locally.     |
|                 Back to top                                         |
+---------------------------------------------------------------------+
```

The `.header-inner` wrapper is at most `66rem` including its padding. `.page`
is at most `52rem` including `2rem` horizontal padding on each side. At 1280px,
its usable content width is approximately 768px. Each `.detail-section` uses
`10rem minmax(0, 1fr)` columns with a `1.25rem` gap: section heading on the left,
content on the right. The introduction and footer span the content width.
Only the header sticks; the section navigation scrolls with the page.

### Mobile — 375px

```text
+-------------------------------------+
| Sticky header                       |
| Personal portfolio  QAZ | RUS | ENG  |
+-------------------------------------+
| About  Education  Technologies       |
|                                     |
| KBTU - Almaty                       |
| Software Engineering                |
| student                             |
|                                     |
| I study at KBTU in Almaty.           |
|                                     |
| ----------------------------------- |
| Education                           |
|                                     |
| Bachelor's studies                  |
| Computer Systems and Software       |
| Kazakh-British Technical University  |
| Almaty, Kazakhstan                  |
|                                     |
| ----------------------------------- |
| Technologies                        |
|                                     |
| My tech stack:                      |
| Java, Python, C, SQL,                |
| JavaScript, Git                     |
|                                     |
| ----------------------------------- |
| Personal portfolio - TSIS #01        |
| Privacy                             |
| No data collection, cookies,        |
| or analytics. Only the language      |
| preference is stored locally.       |
| Back to top                         |
+-------------------------------------+
```

Below `42rem` (normally 672px), section headings and content stack in one column.
At 375px, `.page` has `1.25rem` padding on each side, leaving approximately
335px for content. Both the header flex layout and navigation allow wrapping;
translated labels or enlarged text may cause the controls to occupy another row.
All links and buttons have minimum 44px width and height through one shared
CSS rule, including the brand, skip link, navigation, and footer link. There is no mobile drawer
or hamburger menu. The skip link becomes visible on focus above the header;
the language status region is never part of the visible layout.

## Runtime architecture and component responsibilities

These are logical components in ordinary files and DOM regions, not framework
components or custom elements.

| Component | Source | Responsibility and boundary |
| --- | --- | --- |
| Document shell and views | `index.html` | Semantic header, navigation, main sections, footer, skip link, and live region. Contains complete default English copy and disabled language buttons before controller initialization. |
| Presentation | `styles.css` | Mobile-first layout, a `42rem` desktop breakpoint, sticky header, contrast colors, focus indicators, anchor scroll offsets, and a subtle introductory animation. Reduced-motion preference disables animation and smooth scrolling. |
| Locale dictionary | `translations.js` | Exposes `window.portfolioTranslations` with `kk`, `ru`, and `en` objects sharing the same flat content keys. Includes titles, descriptions, body text, labels, and language-change messages. No network fetch or server lookup. |
| Controller | `app.js` | An immediately invoked function encapsulates locale initialization, validation, DOM updates, button event listeners, and optional preference persistence. Reads the dictionary through its single global property. |
| Browser services | Native DOM, fragment navigation, `localStorage` | Render the document, manage native focus and anchors, and store the locale per origin. No application router or database. |
| Static file host | Local HTTP server or intended InfinityFree document root | Delivers the runtime files and local SVG favicon. There is no application backend, compilation step, authentication, or API endpoint. |

### DOM rendering pipeline

1. The browser parses `index.html`, including UTF-8 metadata and real English
   content. The linked stylesheet controls layout; no client-side template
   engine is needed to create the page.
2. The two classic deferred scripts execute in document order after parsing:
   `translations.js` first, then `app.js`. The controller depends on the
   dictionary being available before it runs.
3. The controller caches DOM references for text, labels, metadata, language
   controls and OpenGraph locales, starts with `initialLocale = 'en'`,
   and tries to read the stored language. A supported saved value overrides the
   default; a missing, invalid, or unreadable value leaves English selected.
4. `applyLanguage(initialLocale)` updates the existing DOM. The controller then
   enables the language buttons and attaches their click handlers.
5. On a different supported language, `applyLanguage` builds English-backed
   per-key content and records the visible section offset from the sticky header
   (using pixel coordinates when no section applies) and temporarily adds
   `.locale-changing`. It sets the root
   `lang`, document title, description and OpenGraph text metadata through `[data-i18n-content]`,
   the active and alternate OpenGraph locale codes, every `[data-i18n]` element's
   `textContent`, every `[data-i18n-label]` element's `aria-label`, and each
   button's `aria-pressed` state.
6. After updating its in-memory locale, the controller reads section/header
   geometry to flush layout and restores the section-relative position with
   instant scrolling, removes `.locale-changing`, and optionally announces the localized change
   through `#language-status`.

The controller retains existing nodes, so a language button keeps focus. It
neither rewrites the URL fragment nor reloads the page. Scroll restoration
preserves section position relative to the actual sticky header, including header
wrapping. A visible fragment target is preferred; a stale offscreen fragment does
not override the current visible section. It does not preserve the exact line
within a translated paragraph, and document boundaries can still clamp scrolling.
Selecting the current language skips DOM updates and the announcement, but the
click handler still attempts to save that language preference.

Translation text is assigned as text rather than interpreted as HTML. Language
abbreviations and their native accessible names are fixed in markup with their
own `lang` attributes. Technical product names are intentionally unchanged.
There are no dates to localize in this MVP. If JavaScript fails or is disabled,
English content and native anchors remain usable, while language controls remain
disabled. A saved non-English locale may briefly follow the initial English markup
because stored preference is applied after document parsing.

### Navigation and client-side state

Section links use native `href="#..."` fragments. The browser updates the hash
and scrolls; `app.js` does not intercept navigation. CSS requests smooth scrolling
with `7rem` root scroll padding and `1rem` target scroll margin. Reduced-motion
users get automatic scrolling instead. The brand and footer return to `#top`;
the skip link targets the focusable `main` landmark.

| State | Location | Lifetime and behavior |
| --- | --- | --- |
| Selected locale during rendering | Closure variable `currentLocale` | Lives until navigation away or reload; validated against own dictionary keys with `Object.hasOwn`. |
| Preferred locale | `localStorage['portfolio.language']` | One of `kk`, `ru`, `en`; persists for this browser origin until cleared. Read during initialization, written after language clicks. Both operations catch failures. No expiry or cross-tab synchronization is implemented. |
| Current section | Native URL fragment | Managed by the browser, independently of the stored locale. |
| Viewport position | Temporary section reference, header-relative offset and pixel coordinates | Captured before translation; section/header geometry determines restoration after reflow. Not persisted. |

The application creates no cookies, tracking identifiers, user profiles or remote
state writes. InfinityFree independently uses its technical __test cookie and may
record server access logs; the privacy footer distinguishes this hosting behavior.
Preference storage is optional: if it is blocked, switching works for the current
page but the selection may not survive a reload. Local development and the
published HTTPS site have separate origin-scoped storage.

## Architectural Design Decision 1 — Shared client-side dictionary

**Decision:** Use one semantic HTML document and a static JavaScript dictionary
with matching locale keys, rather than separate `kk`, `ru`, and `en` HTML files.
The implementation is a JavaScript object assignment, not a fetched JSON file.

**Reasons and benefits:** This directly supports FR-04–FR-06: immediate language
changes, one shared section structure, and optional preference persistence.
Layout fixes apply once, and switching needs no additional requests or duplicated
page navigation. The small set of strings is delivered with the initial page.

**Trade-offs:** All three languages are downloaded even when only one is used.
The English fallback in HTML duplicates dictionary content and must remain
synchronized. Key parity is checked by `tests/verify.test.js`, and the renderer now
supplies per-key English fallback for missing or empty localized strings. JavaScript is needed
for Russian and Kazakh. Locale-specific shareable URLs, separate language search
pages, and `hreflang` alternate pages are not implemented. Separate HTML pages
would improve independent indexing and no-JavaScript language access, while
requiring duplicated markup or a generation step.

**Revisit when:** Search visibility per language, shareable language URLs, a much
larger content corpus, or complete no-JavaScript multilingual access becomes a
requirement. Preserve current truthful content and privacy constraints.

## Architectural Design Decision 2 — Vanilla CSS and JavaScript

**Decision:** Deliver semantic HTML, one CSS file, and two classic JavaScript
files without a heavy SPA framework, build pipeline, or backend runtime.

**Reasons and benefits:** This fits the free static InfinityFree target and
NFR-03–NFR-06. Only four runtime files need uploading. Browser-native buttons,
anchors, and document landmarks provide behavior without a router or component
runtime. System fonts and original CSS avoid external asset dependencies and
licensing overhead. The current functionality does not require server state.

**Trade-offs:** DOM selectors and dictionary keys form a manually maintained
contract; adding complex interactive features would increase coordination work.
There is no framework component lifecycle, typed translation schema, automatic
DOM reconciliation, or asset bundling. The dictionary uses a global property,
so script order matters. A framework could provide stronger composition tools
for a larger application but would introduce dependencies and typically a build
step. A prebuilt SPA can also run on static hosting; hosting compatibility alone
is not the reason to reject it. Server-rendered frameworks would require a
compatible runtime beyond this project's selected deployment model.

**Revisit when:** The site gains substantial shared interactive components,
complex state, or a requirement for tooling whose benefits outweigh its cost.

## Editable Mermaid sequence diagram

The Mermaid source below covers initialization, language switching (including
storage failure), and native section navigation. It can be edited as plain text
in this file; no Mermaid library is loaded by the portfolio itself.

```mermaid
sequenceDiagram
    actor User
    participant Browser as Browser and native navigation
    participant DOM as index.html DOM
    participant App as app.js controller
    participant Dict as translations.js dictionary
    participant Store as localStorage

    User->>Browser: Open portfolio
    Browser->>DOM: Parse English markup and apply styles.css
    Browser->>Dict: Execute first deferred script
    Dict-->>Browser: Expose window.portfolioTranslations
    Browser->>App: Execute second deferred script
    App->>Store: getItem("portfolio.language")
    alt Supported saved locale
        Store-->>App: kk, ru, or en
    else Missing, invalid, or blocked storage
        Store-->>App: null, invalid value, or exception
        Note over App: Keep default en; catch read failure
    end
    App->>Dict: Select validated locale strings
    App->>DOM: Update text, labels, metadata, lang, pressed state
    App->>DOM: Enable language buttons and bind click handlers

    User->>DOM: Activate language button by pointer or keyboard
    DOM->>App: Click event with data-language
    alt Different supported locale
        App->>Browser: Capture visible section offset from sticky header
        App->>DOM: Add locale-changing class
        App->>Dict: Read selected locale with per-key English fallback
        Dict-->>App: Localized content object
        App->>DOM: Set lang, title, description, text, ARIA state
        Note over App: Update currentLocale in memory
        App->>DOM: Measure translated section and header geometry
        App->>Browser: Restore section-relative offset with instant scrolling
        App->>DOM: Remove class and announce localized status
    else Already selected locale
        Note over App,DOM: No rendering or announcement
    end
    App->>Store: setItem("portfolio.language", locale)
    alt Storage available
        Store-->>App: Preference saved
    else Storage blocked
        Store-->>App: Exception caught; page remains usable
    end

    User->>DOM: Activate Technologies section link
    DOM->>Browser: Follow native href="#skills"
    Browser->>DOM: Update fragment and scroll to skills section
    Note over Browser,App: CSS controls motion; controller does not route navigation
```

## Editable Mermaid component diagram

This component view uses Mermaid flowchart notation to represent logical
components, since no framework-specific component model exists. Solid edges show
runtime relationships. Dotted edges identify document composition, device
resources, or the explicit absence of third-party asset dependencies.

```mermaid
flowchart TB
    Host["Static host: local HTTP server or intended InfinityFree"]
    ApacheRules["Apache configuration: .htaccess"]
    ApacheRules -->|HTTPS redirect and normal-response headers on Apache| Host

    subgraph Runtime["Browser: portfolio origin"]
        HTML["HTML shell: index.html"]
        Views["HTML views: header, navigation, about, education, skills, footer"]
        CSS["Presentation: styles.css"]
        App["Controller: app.js"]
        Dict["Content: translations.js / window.portfolioTranslations"]
        Storage[("Browser storage: portfolio.language")]
        Native["Native fragment navigation and focus"]
    end

    subgraph Device["Device resources"]
        Fonts["Installed system fonts; no font download"]
    end
    External["External assets: none in current implementation"]

    Host -->|serves| HTML
    Host -->|serves| CSS
    Host -->|serves| Dict
    Host -->|serves| App
    HTML -.->|contains| Views
    HTML -->|loads stylesheet| CSS
    HTML -->|defers first| Dict
    HTML -->|defers second| App
    CSS -->|styles| Views
    Views -->|language button click| App
    Dict -->|locale strings| App
    App -->|text and ARIA updates| Views
    App -->|lang, title, description| HTML
    App -->|read and write preference| Storage
    Views -->|anchor links| Native
    Native -->|scroll and fragment update| Views
    CSS -.->|system font stack| Fonts
    Runtime -.->|zero third-party asset requests| External
```

The external-assets node is an absence annotation, not a remote service called
by the site. The favicon is original, self-hosted `favicon.svg`; its origin matches the
self-only CSP. An early meta tag restricts default/script/style/object sources
to self; no CSP response header or framing restriction is claimed. No CDN, icon pack, external
font, image service, analytics script, or API integration is present. Repository
documentation links to external sources are not runtime page dependencies.

## Verification and report limits

The architecture report was checked against the inspected DOM structure,
selectors, locale keys, stylesheet breakpoint, and storage/control flow. The
wireframes are inferred from CSS, not new pixel-perfect browser measurements.
Mermaid sources were reviewed for participant/node consistency; no diagram
renderer was executed for the original documentation task. The subsequent
verification-suite change updates the default locale to English. See
`docs/verification.md` for automated checks, previously recorded local checks,
and remaining accessibility, content-review, performance, and deployment work.


## Release refactor notes — 2026-12-06

Language changes reuse cached DOM collections; no querySelector or
querySelectorAll runs inside applyLanguage. Metadata uses a shared
`data-i18n-content` contract and existing dictionary keys. The two local scripts
remain deferred and there are no third-party scripts. OpenGraph title,
description, site name, type, active locale, and two alternate locales are
supported; a real production URL/image and crawler-visible localized routes
remain deployment/future work as explained in README.md.

The minimal `.htaccess` checks HTTPS and provider proxy headers before a 301
redirect. Standard Header set directives are guarded by mod_headers availability.
Local Apache validation does not prove InfinityFree permits those overrides;
production permissions, redirects, certificate and response headers need live
verification. No SPA routing, cache-expiry policy or backend was added.


## Accepted review decisions — 2026-12-06

Implemented findings 1 (section-relative scroll), 2 (hosting-aware privacy), and
7 (per-key English fallback). Finding 4 was corrected to four self-only meta CSP
directives; no new Apache Header directive or unsupported meta frame-ancestors
was introduced. Finding 8's separate-language-URL proposal was explicitly rejected
by the owner; the single-document trade-off remains the selected architecture.
Findings 3, 5 and 6 remain outside this fix and retain their previously documented
hosting, content-evidence and accessibility acceptance limits.
