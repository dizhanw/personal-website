# Personal portfolio — TSIS #01

An original, multilingual personal portfolio for a Software Engineering course,
built through a traceable vibe-coding workflow. The intended audience is course
assessors, peers, and prospective collaborators. The portfolio will present a
verified introduction, reverse-chronological projects and learning, evidence-based
skills, and owner-approved public links in Kazakh (`kk`), Russian (`ru`), and
English (`en`).

The visual direction is minimalist and content-focused, inspired conceptually
by Andrej Karpathy's and Mihail Eric's personal websites. Content and assets must
be original or properly licensed. No achievements or personal facts are assumed.

## Current status and engineering baseline

**Initial working static MVP.** Education and technologies are available in
Kazakh, Russian, and English. The owner explicitly selected confirmed details
only. No personal name, school, subjects, dated projects, hobbies, plans, or
contact links were supplied, so those details are omitted. No sample achievements,
placeholder copy, or invented URLs are published.

[AGENTS.md](AGENTS.md) defines eight functional requirements, six non-functional
requirements, and six user stories with acceptance criteria. See
[verification](docs/verification.md) for local results and outstanding release
checks. The site has not been deployed to InfinityFree.

Use semantic HTML5, modern CSS, and vanilla JavaScript, with UTF-8 and a structured
translation dictionary. No paid services, heavy backend framework, database,
authentication simulation, analytics, or sensitive personal data. Prefer a system
font stack and no external dependencies. Hosting targets InfinityFree's free
subdomain with HTTPS.

## Folder structure

The browser runtime files, original SVG favicon, and Apache `.htaccess`
configuration live at the root.
`work/` and `outputs/` are ignored workspace directories, not deployment content.

```text
.
├── AGENTS.md
├── README.md
├── favicon.svg             # Original local icon, compatible with self-only CSP
├── index.html              # Semantic layout and complete English fallback
├── .htaccess               # HTTPS redirect and response security headers
├── styles.css              # Responsive layout and reduced-motion support
├── app.js                  # Language switching and optional persistence
├── translations.js         # Matching kk/ru/en content dictionaries
├── tests/verify.test.js     # Node built-in acceptance and security suite
└── docs/
    ├── workflow.md         # Decisions and requirement mapping
    └── verification.md     # Evidence and remaining release checks
```

## Local development

No package installation or build step is required. Run a local static server
from the repository root with Python 3:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local site](http://127.0.0.1:8000) and stop the server with Ctrl+C.
Use HTTP serving for implementation checks instead of relying on `file://` behavior.

Validate all three languages, saved-locale and blocked-storage behavior,
keyboard and screen-reader access, contrast, responsive layouts, translations,
links, console/network behavior, and the performance budget in `AGENTS.md`.
Record actual results in the verification log; do not mark planned checks
as passed. Review original facts and translated prose with the owner.

Run the repeatable checks with Node.js 18 or newer (development only):

```sh
node --check app.js
node --check translations.js
node --test tests/verify.test.js
```

The behavior harness uses a simulated DOM and storage; it complements browser
checks and does not establish screen-reader or complete WCAG conformance.
With JavaScript disabled, the English page remains readable and navigation works;
language buttons become available when JavaScript loads. A missing, invalid, or
unreadable saved locale defaults to English. Valid saved Kazakh and Russian
preferences are retained. Storage write failures do not interrupt switching.

## Metadata and social previews

The default English description and OpenGraph title, description, site name,
website type, locale, and alternate locales are present in HTML. The same
localized title/description/brand dictionary values update metadata when switching
to Kazakh or Russian; locale codes are `en_US`, `kk_KZ`, and `ru_RU`.

No live subdomain or preview image has been supplied, so `og:url` and `og:image`
are intentionally omitted. Add the real public HTTPS URL and a licensed preview
image before claiming a complete OpenGraph social preview. Crawlers that do not
execute JavaScript see English metadata. The owner explicitly retained the single-document architecture; separate HTML
URLs per language were rejected because of their maintenance cost.
No translation request or remote asset is fetched when switching.

## Review fixes and privacy boundaries

Language changes retain the visible section's offset relative to the measured
sticky header, preferring the current fragment when its section is still visible.
At the top of the page or outside the main sections, normal pixel restoration
applies. Browsers may clamp scrolling at document boundaries. Missing, non-string,
empty, or whitespace-only localized values fall back per key to English; fallback
text and accessible-label containers are marked with `lang="en"`.

The application adds no tracking cookies or analytics and persists only the
language preference. InfinityFree independently uses the mandatory technical
`__test` browser-verification cookie and may keep access logs containing IP
addresses, requested URLs and user-agent information for security/performance.
The footer describes this distinction in all three languages; NFR-03 reflects it.
Deployment still requires reviewing the actual provider cookies and requests.

An early HTML CSP meta tag sets `default-src`, `script-src`, `style-src`, and
`object-src` to `'self'`, exactly as approved. The local favicon replaces the
previous `data:` icon because it would violate that policy. No CSP Header rule
was added to Apache. Meta CSP cannot enforce `frame-ancestors`; framing protection
is not claimed. Existing nosniff/referrer Header rules are unchanged. Validate
provider challenge behavior after upload before claiming deployed compatibility.

## Traceability

Map each future change to requirement and acceptance IDs. Record prompt summaries,
assumptions, human review, decisions, and verification in the `docs/`
records. Use focused Git commits. Release evidence must identify a tested commit,
tool/browser versions, locale and viewport coverage, public URL, and any remaining
limitations. Never commit credentials or private course documents.

## Deploy to InfinityFree

These are future deployment instructions; no account setup, upload, or publication
is part of this local implementation task. The Python preview server ignores
`.htaccess`; Apache configuration must be checked separately.

1. Create a free hosting account with [InfinityFree](https://www.infinityfree.com/)
   and choose an available free subdomain. Keep account credentials outside Git.
2. In the hosting dashboard/control panel, identify the document root assigned
   to that subdomain. It is an `htdocs` directory; some domains have their own
   domain-specific `htdocs`. Confirm the selected domain's directory before upload.
3. Complete and locally verify the implementation. Record the intended release
   commit. Use the online File Manager or FTP to upload only `index.html`,
   `styles.css`, `app.js`, `translations.js`, `favicon.svg`, and `.htaccess`, preserving filename case.
   Ensure the upload tool shows dotfiles so `.htaccess` is included. The index
   belongs directly inside the assigned document root. Remove the host's default
   welcome index if it conflicts with the intended entry page.
4. Do not upload `.git/`, `AGENTS.md`, `README.md`, `docs/`, `work/`, `outputs/`,
   `tests/`, credentials, or other development/private files. No backend or build command
   is required. Use relative asset paths and section anchors.
5. Open the exact free subdomain over HTTPS and verify a valid certificate.
   InfinityFree documents automatic SSL for free subdomains; use the assigned
   hostname rather than assuming a `www` variant is covered. If HTTPS is not
   valid, consult the dashboard and current provider guidance before release.
   Use HTTPS for every external asset/link where supported and check for mixed
   content. Verify HTTP redirects to HTTPS; if it does not, configure a redirect
   using the supplied proxy-aware `.htaccess` and retest. It requests a 301
   redirect preserving the path/query and sets `X-Content-Type-Options: nosniff`
   and `Referrer-Policy: strict-origin-when-cross-origin` on normal responses.
   An absent `mod_headers` is guarded, but provider restrictions on `Header`
   overrides can still cause errors. Confirm the actual response headers on
   InfinityFree; local Apache success does not certify hosting permissions.
6. Verify the deployed page and anchors in all three languages on mobile and
   desktop. Check keyboard use, image alternatives, language persistence,
   asset requests, external links, console errors, privacy, and performance.
   Record the public URL and tested commit in `docs/verification.md`.
   Keep a known-good release copy for manual rollback by re-upload.

Provider references, checked for this baseline on 2026-12-06:

- [InfinityFree hosting and upload options](https://www.infinityfree.com/)
- [Document roots and the default welcome page](https://forum.infinityfree.com/t/why-do-i-see-the-default-welcome-page/49317/1)
- [Proxy-aware HTTPS redirect](https://forum.infinityfree.com/t/how-to-force-all-traffic-to-https/49322/1)
- [Current hosting restrictions discussion](https://forum.infinityfree.com/t/does-we-have-any-new-rules-or-changes-towards-htaccess-file/120917)
- [Free-subdomain SSL behavior](https://forum.infinityfree.com/t/changes-to-ssl-for-free-subdomains/110169)

## Attribution and licensing

The code-bracket favicon (`favicon.svg`) is original project artwork under the
MIT license below. No third-party icons, fonts, images, or source code are included.
Use system fonts by default. Before introducing third-party assets, add an entry
here with the asset name, author, source URL, license and license URL, required
notice, and modifications. Preserve required notices in the deployed artifact.
System fonts are supplied by the visitor's device and are not redistributed.
Design inspiration does not grant permission to copy another site's materials.

Original project code is licensed under MIT, reproduced below. Third-party assets
retain their own licenses. The code license does not authorize reuse of personal
identity, biographies, or images without their owners' permission.

### MIT License

Copyright (c) 2026 TSIS #01 portfolio contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
