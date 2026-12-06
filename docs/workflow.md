# MVP workflow — 2026-12-06

## Request and scope

Implement a buildless, semantic portfolio in `index.html`, `styles.css`, `app.js`,
and `translations.js`. Support kk/ru/en switching, locale storage, translated
metadata, a privacy statement, and reduced-motion-aware animation. Verify and
commit with the requested feature message. Sites skill consulted; the requested
existing local repository and InfinityFree target take precedence over Sites
hosting. Nothing was published or sent to a third party.

## Content decision

The prompt contains bracketed examples rather than confirmed personal details.
The owner answered “Use confirmed details only.” Include KBTU studies in Almaty,
the supplied bachelor's program, and Java, Python, C, SQL, JavaScript, Git.
Omit name, school, completed subjects, projects/dates, hobbies, future plans,
and contacts. Do not substitute sample projects or fabricate URLs. Bachelor’s
studies are described without implying a completed degree. Dates and evidence
links will be added only after the owner provides verified material.

## Engineering decisions and review

- User-requested root filenames supersede the baseline's proposed asset tree;
  update repository documentation to match.
- Keep complete Kazakh fallback markup so the site reads without JavaScript.
  All translated text is maintained in the dictionary; when editing Kazakh,
  keep fallback markup synchronized. Proper technology names remain unchanged.
- Reuse DOM nodes and set textContent, never interpret translation markup.
- Keep native button semantics, native anchor navigation, visible focus,
  accessible full language names, and a polite language status message.
- Save only the selected language. Catch both storage read and write failures.
- Restore the pixel scroll position after reflow. Focus and URL fragment remain
  unchanged; near the bottom, the browser may clamp to a shorter document.
- Use system fonts, original CSS, and no images, dependencies, trackers, or
  third-party requests. No asset attribution is required at this stage.

## Requirement mapping

FR-01 and FR-03: introduction, education, and supplied stack. Skill proficiency
and project evidence are not asserted. FR-04–FR-06 and AC-04: translation parity,
instant switching, root lang/title/description, saved and blocked storage.
FR-07 and AC-05: native section anchors and keyboard-operable controls. Public
contact/project links await owner data. FR-02/AC-02: dated timeline deferred
because no verified entries or dates exist. FR-08/AC-06: deployment deferred.
NFR-01–NFR-06: addressed through responsive CSS, semantic HTML, contrast, data
minimization, safe text rendering, a small runtime, and verification records.
Full release conformance is not claimed; see verification.md.

## Architecture report — 2026-12-06

Owner requested `docs/ARCHITECTURE.md` covering the implemented sitemap, desktop
1280px/mobile 375px wireframes, rendering/i18n/storage, two design decisions with
trade-offs, and editable sequence/component diagrams. Inspected the four runtime
files at `bfe02c9`; documented actual behavior and pending scope rather than
adding features. Maps to NFR-06 and explains FR-01, FR-03–FR-07. Reviewed document
anchors, code references, Mermaid participants/nodes, and whitespace; no runtime
changes or new browser acceptance claims. Commit and push this report to
`origin main` per the standing instruction.

## Acceptance suite and English fallback — 2026-12-06

Owner requested `tests/verify.test.js` using Node built-ins, covering translation
completeness/Unicode, accessibility source, security/privacy scans and English
fallback for invalid/blocked storage. This overrides the initial kk default;
AGENTS.md FR-06/AC-04 and the current architecture/README now say en. Historic
MVP notes above describe the earlier Kazakh fallback. Scope: FR-04–FR-07, AC-01,
AC-04, AC-05, and automated portions of NFR-01–NFR-06.

First run: 10 passes, 4 failures from the old default. Fixed controller fallback
and synchronized default HTML text, metadata, lang, labels and pressed state.
The existing storage exception handling, focus styles, translations, and privacy
checks needed no unrelated changes. Replaced the old duplicated verify.mjs
assertions with a compatibility entry point to the new suite. Added negative
fixtures to verify detectors catch invalid translations and synthetic exposures;
fixtures stay in memory and findings redact values. Final result: 14 passing
tests. No new dependency, private data or invented personal content was added.
See verification.md for scope limits and remaining manual/deployment acceptance.

## Static release refactor — 2026-12-06

Request: target index.html/styles.css/app.js cleanup, metadata and mobile targets,
Apache HTTPS/security configuration, verification, commit and push. Maps to
FR-04–FR-08, AC-04–AC-06 and NFR-01, NFR-02, NFR-04–NFR-06.

Cached text/label/meta/OpenGraph nodes once at startup, eliminating repeated DOM
queries during switching. Removed the unused education-entry class, duplicate
link interaction/target rules and redundant CSS color-scheme declaration (the
head meta remains). All remaining CSS selectors/states and controller variables
serve current markup or behavior; no accessibility or reduced-motion states were
removed. Shared 44px minimum targets now cover brand and all anchors as well as
language buttons. The existing clamped heading typography is retained because
browser measurement confirmed readable wrapping with no overflow.

Reused title, description and brand dictionary values to localize OpenGraph
metadata; added active and alternate locale codes. Both scripts were already
local/deferred and remain so. No claim of download-size reduction or measured
Lighthouse improvement: added metadata increases the tiny runtime size. The
performance change is reduced repeated selector work and no extra network load.

Followed InfinityFree's documented proxy-aware redirects. Minimal .htaccess
uses guarded Header set directives and avoids Options/expiry/compression rules
that add provider-compatibility risk. Local Apache tests pass; recent provider
reports of header restrictions are documented as a production verification limit.
No hosted domain, deployment, or social preview image was invented. The missing
og:url/og:image and JavaScript-free crawlers' English-only metadata are recorded
in README.md. See verification.md for the exact test and browser results.

## Accepted and corrected independent review findings — 2026-12-06

Owner decisions: implement findings 1, 2, 7; implement finding 4 as an HTML meta
CSP instead of new Apache Header rules; reject separate language URLs from
finding 8. Scope maps to FR-04–FR-06, AC-04, NFR-02–NFR-04 and NFR-06. Findings
3, 5 and 6 were not authorized as additional implementation work.

Captured a visible fragment section or current reading section before language
changes; restore its offset from the measured sticky header after reflow. Cache
section/header references at initialization. Preserve pixels at page top or when
no main section applies; browser clamping remains normal at document boundaries.
Added geometry-based regressions for section/height changes, stale fragments,
page top and footer. Browser regression repeats the exact 320x400 review case.

Added per-key English fallback for missing, empty, whitespace-only and non-string
localized values across body text, metadata, labels and change announcements.
Fallback DOM text/label/status regions carry English lang; valid translations
retain the selected language. Negative unit tests mutate a private dictionary
copy and confirm restoration of normal Russian rendering after fallback.

Revised all three privacy strings, English fallback markup and NFR-03 to distinguish
application behavior from mandatory InfinityFree __test and possible access logs.
Added the exact four self-only CSP meta directives before any resource links.
Replaced the empty data favicon with original local favicon.svg so the CSP does
not block it; documented upload and MIT attribution. Existing .htaccess rules
are unchanged. Meta CSP is not presented as framing protection.

Verification: 21 automated tests pass. At 320x400, Kazakh-to-English switching at
#skills retains the heading near y=161 while the sticky header ends at y=117;
focus and fragment remain intact. Local browser console has no warnings/errors.
See verification.md for details and remaining deployed-provider checks.


## Final release and reporting update — 2026-12-06

The owner supplied CV/project/coursework sources and approved safe public facts,
portrait cropping, personalized interests and internship availability. Later
iterations introduced separate hash views, a five-slide Movie Catalog tour,
light/dark themes, a four-country map, Minesweeper persistence/levels/records and
an original transparent slim robot. The owner rejected the first robot silhouette
and ambiguous raised-hand gesture; the final version has lowered arms and nods.

Application release 3ffb229 was uploaded by the owner to InfinityFree and checked
at https://dizhan.freehosting.dev/ . Fresh final checks: 47 automated passes;
54 public view/locale/viewport checks at 375/1280px with no horizontal overflow;
15 game-grid width/locale checks at 320/375/768/1024/1440px; complete slide images,
locale/theme persistence, flag restoration and skip-link behavior. Screenshots,
raw logs and exact AI exchanges are retained in the assessment package.

Retrospective iterations: (1) baseline/MVP; (2) design/testing/review fixes;
(3) owner-led content/UX enhancements and launch. These are inferred from the
commit history, not invented historical sprint-board entries. No formal teacher
checkpoints occurred, according to the owner's statement. RM tested on iPhone
Safari and reported the site worked well; this is owner-reported feedback, not
an independently recorded device lab or version-specific browser audit.

The reporting change updates documentation and licensing only; browser assets
remain identical to the deployed application release. No private source PDF,
phone, grades or official transcript is included in deployable files.
