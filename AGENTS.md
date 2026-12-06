# Engineering baseline — TSIS #01

## Scope and audience

Build an original, public personal portfolio for a Software Engineering course.
Serve course assessors, peers, and prospective collaborators with a concise
introduction, a dated learning/project timeline, skills supported by evidence,
and owner-approved public links. Use a minimalist, content-focused layout with
restrained typography and reverse-chronological entries. Karpathy's and Mihail
Eric's personal sites are conceptual inspiration; do not copy their content,
branding, or assets.

Use static HTML5, modern CSS, and vanilla JavaScript on InfinityFree's free
hosting, a free subdomain, and HTTPS. No paid services, backend framework,
database, fake authentication, login simulation, application-level tracking, or personal-data collection by the application.
InfinityFree may apply its mandatory technical browser-verification cookie and
server access logging; disclose this hosting behavior separately.
Exclude IIN, home addresses, phone numbers, grades, official documents, secrets,
and other private identifiers. Never invent achievements, dates, affiliations,
or proficiency. Until the owner supplies facts, keep explicit draft placeholders
out of production. Public contact links require owner approval.

The owner has supplied and approved the final public content: KBTU studies,
selected projects and coursework, work experience, interests, internship availability,
a cropped portrait, safe contact links, and visits to Kazakhstan, the United States,
Türkiye and Georgia. The earlier confirmed-details-only MVP is historical. Do not
invent missing school details, awards, exact project dates or proficiency claims.
The owner authorized Minesweeper persistence, light/dark themes and a draggable
robot. Store only the four documented origin-local keys: portfolio.language,
portfolio.theme, portfolio.minesweeper and portfolio.robot. No game data is sent
to a server. Report limitations honestly; the Google Docs report is the final
assessment narrative, not a claim of full WCAG certification.

## Coding and content conventions

- Use UTF-8 for all files and declare it early in every HTML document. Use
  semantic landmarks, one main heading, ordered heading levels, real buttons
  for actions, and anchors for navigation.
- Keep layout in `styles.css`, behavior in `app.js`, and
  all translatable content in `translations.js`, a structured
  dictionary with identical content keys under `kk`, `ru`, and `en`.
- Translate navigation, headings, body text, dates, accessible names, image
  descriptions, and status messages. Proper names and URLs may remain unchanged.
  Set the root `lang` to the active `kk`, `ru`, or `en`; mark embedded passages
  in another language with their own `lang` attribute. Format dates with the
  active locale while retaining machine-readable ISO dates in `time` elements.
- Provide an instant, keyboard-operable Қазақша / Русский / English switcher
  on every view. Keep the current section, focus, and scroll position when
  changing languages. Default to `en`; remember the chosen locale in
  local storage, and handle unavailable storage without breaking switching.
- Use mobile-first responsive CSS and flexible layouts. Avoid fixed text
  heights, hover-only interaction, and truncation of translated text.
- Target WCAG 2.2 AA: text contrast at least 4.5:1 (3:1 for large text),
  visible keyboard focus, keyboard access, skip navigation, and reduced-motion
  support. Relevant non-text UI contrast must be at least 3:1.
- Give every image an `alt` attribute: descriptive and translated for meaningful
  images, empty for decoration. Supply intrinsic dimensions; compress images
  and lazy-load images outside the initial viewport.
- Prefer a system font stack and no dependencies. Use original assets when
  possible; record the source, author, license, and required notice for each
  external font, icon, or image before adding it. Do not use unlicensed assets.
- Render translation strings as text, not untrusted HTML. Do not use `eval`,
  inline event handlers, credentials, mixed-content resources, or public forms.
  Protect new-tab external links with `rel="noopener noreferrer"`.
- Use relative, case-correct asset paths and static section anchors so the
  deployment needs no build tool or server-side routing. Use descriptive names
  and small functions; comment decisions and constraints rather than obvious code.

## Functional requirements

| ID | Required behavior | Acceptance mapping |
| --- | --- | --- |
| FR-01 | Show a concise owner-verified introduction and clear links to portfolio sections. | US-01 / AC-01 |
| FR-02 | Present dated learning and project entries in reverse chronological order, with truthful descriptions and evidence links where available. | US-02 / AC-02 |
| FR-03 | Show skills with supporting project or learning context; avoid invented credentials or ratings. | US-03 / AC-03 |
| FR-04 | Provide complete Kazakh, Russian, and English content from a shared translation dictionary. | US-04 / AC-04 |
| FR-05 | Switch language instantly on every view, updating visible text, accessible labels, localized dates, and document language without a reload. | US-04 / AC-04 |
| FR-06 | Restore a valid saved locale on return; use English when missing or invalid, and fall back to English when storage is blocked. | US-04 / AC-04 |
| FR-07 | Let visitors navigate all sections and follow owner-approved public profile/project links with a keyboard or pointer. | US-05 / AC-05 |
| FR-08 | Serve the same complete static portfolio through the free InfinityFree subdomain over HTTPS, with working anchors and assets. | US-06 / AC-06 |

## Non-functional requirements

| ID | Quality | Measurable acceptance and verification |
| --- | --- | --- |
| NFR-01 | Responsiveness | At 320, 375, 768, 1024, and 1440 CSS px, all three locales have no horizontal page overflow, clipping, or overlapping controls. At 200% zoom, content remains readable and usable. Verify in browser responsive mode. |
| NFR-02 | Accessibility | Meet WCAG 2.2 AA for implemented content. Verify the contrast thresholds above, full keyboard navigation without traps, visible focus, meaningful heading/landmark order, image alternatives, correct language announcements, and reduced motion. Use an automated audit plus manual keyboard and screen-reader checks; automated results alone do not prove conformance. |
| NFR-03 | Privacy | Zero excluded personal data, application analytics, tracking cookies, collection forms, or unnecessary application storage. Application storage is limited to locale, theme, Minesweeper progress/best times and robot settings. Disclose InfinityFree’s mandatory technical __test cookie and possible server access logs (IP addresses, requested URLs, user-agent data). Review deployed cookies, storage, and network requests separately from application behavior. |
| NFR-04 | Security | HTTPS loads without certificate or mixed-content errors; no secrets, executable translation markup, or unsafe new-tab links. Verify source and browser console/network on the deployed site; verify that `.git` and private materials were not uploaded. |
| NFR-05 | Performance | Total initial first-party transfer, including initially loaded images, is at most 500 KB compressed. Median of three Lighthouse mobile performance runs is at least 90 on the deployed home page in each locale. Record audit version/settings and results; hosting variability is a reported limitation, not a presumed pass. |
| NFR-06 | Maintainability | No build/backend dependency; identical translation key sets across all three locales; content separate from rendering; requirement-linked changes and verification evidence in Git. Verify key parity, static local serving, and traceable commits before release. |

## User stories and Given/When/Then acceptance criteria

### US-01 — Understand the owner

As a visitor, I want a clear introduction so I can understand the owner's focus.

**AC-01 (FR-01; NFR-01, NFR-02, NFR-03):** Given owner-approved public facts,
when I open the portfolio in any supported language on mobile or desktop, then
I see a readable introduction, one main heading, and navigation to all sections,
without private identifiers or unsupported claims.

### US-02 — Inspect progress

As a course assessor, I want a chronological record so I can assess real work.

**AC-02 (FR-02; NFR-02, NFR-03):** Given verified entries with dates, when I
open the timeline, then entries appear newest first, dates are localized and
machine-readable, descriptions remain factual, and available evidence links
lead to their declared public destinations. Missing evidence is not fabricated.

### US-03 — Understand skills

As a collaborator, I want evidence-based skills so I can judge relevant experience.

**AC-03 (FR-03; NFR-02, NFR-03):** Given owner-verified skills and supporting
work, when I inspect the skills section in any locale, then each listed skill
has supporting context and no invented achievement, grade, or proficiency score.

### US-04 — Read in my language

As a Kazakh-, Russian-, or English-speaking visitor, I want immediate language
selection so I can read the entire portfolio comfortably.

**AC-04 (FR-04, FR-05, FR-06; NFR-01, NFR-02, NFR-03, NFR-06):** Given any
view and a valid, missing, or invalid saved locale, when I load the page, then
the valid saved locale is used or English is the default. When I select each of
the three languages, then all translatable text, dates, accessible labels, and
root `lang` update without reloading or losing my section, focus, or scroll
position. Reloading retains the choice if storage works; blocked storage causes
no exception and switching still works. Dictionary key sets match exactly.

### US-05 — Navigate accessibly

As a keyboard or assistive-technology user, I want usable navigation so I can
reach content and public links independently.

**AC-05 (FR-07; NFR-01, NFR-02, NFR-04):** Given the portfolio in any locale,
when I use Tab, Shift+Tab, Enter, and Space as appropriate, then I can use skip
navigation, reach every section, operate language controls, and follow public
links with visible focus and no traps. Links describe their destinations and
new-tab links include the required protection.

### US-06 — Visit a reliable published site

As a remote visitor, I want a secure, fast public URL so I can view the work
without installing software or creating an account.

**AC-06 (FR-08; NFR-01–NFR-06):** Given the release uploaded to the free
InfinityFree subdomain, when I visit its HTTPS URL and section anchors in each
locale, then all assets and navigation work without login, certificate errors,
mixed content, or console errors. The release meets the documented quality
checks, and recorded verification identifies the tested commit and public URL.

## Traceable vibe-coding workflow and release gate

Owner instruction: use branch `main` and remote `origin` at
`https://github.com/dizhanw/personal-website`. After every commit, push to
`origin main` and verify the push succeeded. If a push fails, report the failure
and preserve local commits; do not force-push or overwrite remote history.

1. Start each implementation task with the affected FR, NFR, US, and AC IDs,
   owner-supplied facts, assumptions, and intended changes. Keep prompts and
   decision notes concise and free of secrets or private data.
2. Review generated code and translated content before accepting it. The owner
   verifies personal claims and language accuracy; do not report unreviewed
   translations as verified.
3. Make focused commits. Record the request/prompt summary, decisions, affected
   requirement IDs, checks performed, results, and limitations in future
   `docs/workflow.md`; record the tested commit, date, browser/tool versions,
   viewport/locale coverage, and supporting evidence in `docs/verification.md`.
4. Run checks appropriate to the change. Before release, verify every AC and
   NFR, translation completeness, public links, asset licenses, and privacy.
   A requirement passes only with recorded evidence; pending work stays pending.
5. Publish only deployable website files after the implementation is authorized
   and checked. Preserve release traceability and a previous known-good version
   for rollback. Record local MVP checks separately from deployment acceptance; do not claim
   that omitted content or unperformed release checks pass.
