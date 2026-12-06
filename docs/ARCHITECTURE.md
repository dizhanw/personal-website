# Current system architecture

Application revision: 3ffb229. Public URL: https://dizhan.freehosting.dev/ .
This final description supersedes the original three-section MVP architecture.

## Sitemap

```text
index.html
  shared header: brand, language and theme controls
  shared navigation
  main: one visible view at a time
    #about: introduction, portrait, interests, sports, travel map
    #projects: three verified project summaries
    #movie-catalog: five-slide visual walkthrough
    #education: KBTU program and expected graduation
    #courses: grouped completed/current subjects
    #experience: owner-provided work history
    #skills: skills with project context
    #minesweeper: playable game, levels, progress and records
    #contact: safe GitHub/email/Telegram links
  shared privacy footer and draggable robot
```

## Wireframes

Desktop 1280 CSS px:
```text
+----------------------------------------------------------+
| Brand                     Theme      QAZ | RUS | ENG      |
+----------------------------------------------------------+
| About Projects Education Courses Experience Skills ...   |
|                                                          |
| Name / student role                 +-----------------+  |
| Introduction and internship status  | Portrait        |  |
| Projects / Education / Contact      | Profile fields  |  |
|                                     +-----------------+  |
| Interests: [Sports] [Interests] [Hobbies]                  |
| Animated football               Animated skiing          |
| World map: KZ, US, TR, GE                                 |
| Privacy footer                              movable robot|
+----------------------------------------------------------+
```

Mobile 375 CSS px:
```text
+-------------------------------+
| Brand                         |
| Theme        QAZ | RUS | ENG   |
+-------------------------------+
| Navigation wraps over rows    |
| Name and introduction         |
| Internship status             |
| Contextual action buttons     |
| Portrait / profile card       |
| Personal cards stack          |
| Sports cards stack            |
| World map and country list    |
| Privacy                       |
|                    robot      |
+-------------------------------+
```

Other selected views replace the main panel, keeping the shared header/footer.
The Minesweeper board scrolls internally so 44px cells do not widen the page.

## Components and rendering

index.html contains semantic default English content and first-party assets.
Deferred scripts load in dependency order: translations.js, minesweeper.js,
robot.js, app.js. app.js caches DOM references, reads supported locale/theme
preferences through try/catch, activates the hash view and renders translations
with textContent and safe attribute APIs. Runtime widgets mount against existing
DOM hosts. Each locale has 218 matching keys. Missing/empty strings fall back to
English. Language updates retain the current route, focus and reading offset.

The router uses fragments and native History API events. Only the selected main
section is visible; heading levels and aria-current are synchronized. A contextual
Movie Catalog link opens its own view. A native skip link focuses main.

## Storage

portfolio.language stores en/ru/kk; portfolio.theme stores dark/light.
portfolio.minesweeper stores a versioned validated snapshot, level, elapsed time,
flags/focus/mode and best times per level. A safe first reveal defers randomized
mine placement. Timers pause when the view/tab is hidden. portfolio.robot stores
validated normalized position, pause and minimize settings. No state is sent to a
backend. Read/write errors leave in-memory behavior usable.

## Architectural decisions

ADR-01: one client-side dictionary rather than three HTML copies. It provides
instant switching and shared structure with low maintenance. The trade-off is
English-only fallback metadata for crawlers that do not execute JavaScript;
independent locale URLs and complete social previews remain future work.

ADR-02: vanilla HTML/CSS/JS rather than a heavy SPA/backend framework. This fits
free InfinityFree hosting, a self-only CSP and a buildless source archive. The
trade-off is manual routing/state/lifecycle code and DOM-adapter tests instead
of framework-provided components and tooling.

ADR-03: validated local state instead of server accounts. It avoids credentials,
backend complexity and data collection. Records are per device/browser/origin,
can be edited by the device owner, and do not synchronize across devices.

## Editable diagrams

Sequence source: [language-navigation.mmd](diagrams/language-navigation.mmd).
Component source: [components.mmd](diagrams/components.mmd).

```mermaid
sequenceDiagram
    actor Visitor
    participant DOM as Header and HTML views
    participant App as app.js
    participant Dict as translations.js
    participant Store as localStorage
    Visitor->>DOM: Select Russian
    DOM->>App: Language button click
    App->>Dict: Read ru strings with per-key en fallback
    Dict-->>App: Localized content
    App->>DOM: Update lang, title, text, labels and metadata
    App->>DOM: Preserve view, focus and sticky-header offset
    App->>Store: Guarded write portfolio.language
    Visitor->>DOM: Follow Projects link
    DOM->>App: Native anchor click
    App->>DOM: Show projects, hide other views, update heading levels
    App->>DOM: Update fragment and focus selected view
    App->>DOM: Pause hidden slideshow / Minesweeper timer
    Note over App,Store: Storage failure leaves in-memory interaction usable
```

```mermaid
flowchart TB
    Host["InfinityFree HTTPS static hosting"] --> HTML["index.html: shell and nine views"]
    Apache[".htaccess: redirect and guarded headers"] -.configures.-> Host
    CSS["styles.css: layouts, two palettes, motion"] --> HTML
    Assets["Local portrait, slide WebPs and SVG graphics"] --> HTML
    Dictionary["translations.js: kk / ru / en dictionaries"] --> App["app.js: router, i18n, theme, slideshow"]
    App --> HTML
    App --> Game["minesweeper.js: model and controller"]
    App --> Robot["robot.js: pointer and keyboard control"]
    App <--> Storage["Origin-local storage; guarded access"]
    Game <--> Storage
    Robot <--> Storage
    Tests["Node built-in verification suite"] -.checks.-> App
    Tests -.checks.-> Game
    Tests -.checks.-> Robot
    Tests -.checks.-> HTML
```
