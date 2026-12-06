# Dizhan Mashirov — personal portfolio

Public website: https://dizhan.freehosting.dev/
Repository: https://github.com/dizhanw/personal-website
Deployed application revision: `3ffb229` (6 December 2026).

## Overview

An original static portfolio for Software Engineering TSIS 01 at KBTU, with
Kazakh, Russian and English content. Hash navigation shows one main view at a
time: About, Projects, Movie Catalog tour, Education, Coursework, Experience,
Skills, Minesweeper and Contact. The shared header provides language and theme
controls. There is no backend, authentication, build step, dependency package,
form submission, analytics service or paid integration.

The website presents owner-approved facts. The previous high school and exact
project dates were not supplied and are not invented. The report identifies
these content limitations rather than claiming complete chronological evidence.

## Structure

```text
index.html                  semantic views, inline map and original robot SVG
styles.css                  responsive layouts, two palettes, reduced motion
translations.js             218 keys each in kk / ru / en
app.js                      hash router, i18n, themes and project slideshow
minesweeper.js               game model, validated snapshots, levels and records
robot.js                    pointer/keyboard dragging and optional settings
favicon.svg                 original local icon
.htaccess                   HTTPS redirect and guarded security-header rules
assets/images/              portrait and five compressed presentation slides
tests/verify.test.js         47 dependency-free Node tests
docs/ARCHITECTURE.md         current architecture and wireframes
docs/diagrams/*.mmd          editable sequence and component diagram sources
docs/verification.md         historical checks plus final evidence summary
docs/workflow.md             historical workflow plus final iteration record
```

## Local run and verification

Run `python3 -m http.server 8010`, then open http://127.0.0.1:8010/ .
Run `node --test tests/verify.test.js` with Node.js 24 or another compatible version.
The recorded final run uses Node.js v24.22.3: 47 pass, 0 fail.
A Python static server does not exercise Apache .htaccess behavior.

## Features and storage

Language switching updates root lang, text, accessible labels and metadata, with
per-key English fallback and guarded localStorage access. A theme switch saves
the selected palette. Movie Catalog opens a five-slide animated walkthrough;
full-size images load only when visited. Its original screenshots are in English,
with localized controls/descriptions; it is not a deployed Django backend.

Minesweeper offers 9x9/10, 16x16/40 and 16x30/99 configurations. Its first reveal
and neighbors are safe. Saved snapshots are validated before restoration; records
are per level and stored on the device. Time pauses when the game is hidden.
The original slim helmeted SVG robot can be dragged by mouse/touch or moved with
arrow keys, paused or minimized. Reduced-motion preferences are respected.

The four origin-local keys are portfolio.language, portfolio.theme,
portfolio.minesweeper and portfolio.robot. Blocking storage does not prevent use.
InfinityFree may apply its __test technical cookie and server access logs; this
hosting behavior is distinguished from the application's lack of tracking.

## InfinityFree deployment

Use the domain's htdocs directory. Upload index.html, styles.css, app.js,
translations.js, minesweeper.js, robot.js, favicon.svg, .htaccess and assets/.
Keep index.html directly in htdocs. Do not upload .git, private PDFs, transcripts,
work/, outputs/, local reports or source-only tests. The release ZIP contains
only deployable files; the submission source archive is a different artifact.

Use a valid HTTPS certificate before enforcing redirects. The existing guarded
Header rules require host support; successful browser rendering does not prove
all headers were delivered. Restore the prior known-good files if deployment
fails. Public browser checks succeeded; non-browser curl HEAD/GET probes returned
an empty response, so response-header/redirect status assertions remain unverified.

## Attribution and license

Original code, CSS, favicon and SVG robot/sports artwork use the MIT license in
LICENSE. The helmet is an original drawing inspired by a futuristic electronic-
music aesthetic; no third-party mascot or logo asset is embedded. System fonts
are used; there are no downloaded fonts or icon libraries.

The owner supplied the portrait and requested a conventional crop excluding a
second person. The published WebP contains only the owner. The five Movie Catalog
images are rendered from the owner-supplied project presentation, pages 1–5;
team/thank-you slides and the raw PDF are not published. These personal/team media
are not represented as third-party MIT-licensed code.

World boundaries derive from Natural Earth Admin 0 Countries, 1:110m, v5.1.1,
by Tom Patterson, Nathaniel Vaughn Kelso and contributors (public domain):
https://www.naturalearthdata.com/about/terms-of-use/ . Source attribution is retained
in the HTML and visible on the website.

## Verification limits

Automated assertions and browser-assisted checks do not establish full WCAG AA
conformance. A complete screen-reader/text-spacing/200% zoom audit, an automated
accessibility audit and three-run mobile Lighthouse medians per locale remain
unrecorded. Public essential content works; full social previews remain limited
because og:url/og:image and locale-specific crawler URLs are not implemented.
Historical audit notes describe old revisions; use the final entry for release status.
