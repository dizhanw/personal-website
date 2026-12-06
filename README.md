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

**Documentation baseline only.** There is no website implementation or deployment
yet. This task creates only `AGENTS.md` and `README.md`; HTML, CSS, JavaScript,
translations, assets, and verification records belong to subsequent tasks.

The baseline is defined in [AGENTS.md](AGENTS.md): eight functional requirements
(FR-01–FR-08), six non-functional requirements (NFR-01–NFR-06), and six user stories
(US-01–US-06), each with Given/When/Then acceptance criteria (AC-01–AC-06).
Runtime acceptance checks remain pending until implementation exists.

Use semantic HTML5, modern CSS, and vanilla JavaScript, with UTF-8 and a structured
translation dictionary. No paid services, heavy backend framework, database,
authentication simulation, analytics, or sensitive personal data. Prefer a system
font stack and no external dependencies. Hosting targets InfinityFree's free
subdomain with HTTPS.

## Folder structure

Only `AGENTS.md` and `README.md` are deliverables in this baseline. `work/` and
`outputs/` are pre-existing workspace directories, not deployment content.
The following tree describes the **planned** implementation; its website files
and `docs/` records have not been created:

```text
.
├── AGENTS.md                 # Scope, conventions, requirements, acceptance
├── README.md                 # Setup, deployment, attribution, code license
├── index.html                # Planned semantic single-page portfolio
├── assets/
│   ├── css/styles.css        # Planned mobile-first presentation
│   ├── js/main.js            # Planned navigation and language switching
│   ├── js/translations.js    # Planned matching kk/ru/en content dictionaries
│   └── images/               # Planned optimized, licensed images if needed
└── docs/
    ├── workflow.md           # Planned prompts, decisions, requirement mapping
    └── verification.md       # Planned checks, evidence, tested commit and URL
```

## Local development

No package installation or build step is planned. Once `index.html` and its assets
exist, run a local static server from the repository root with Python 3:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local site](http://127.0.0.1:8000) and stop the server with Ctrl+C.
At this baseline the server would display a directory listing, not a portfolio.
Use HTTP serving for implementation checks instead of relying on `file://` behavior.

Validate all three languages, saved-locale and blocked-storage behavior,
keyboard and screen-reader access, contrast, responsive layouts, translations,
links, console/network behavior, and the performance budget in `AGENTS.md`.
Record actual results in the future verification log; do not mark planned checks
as passed. Review original facts and translated prose with the owner.

## Traceability

Map each future change to requirement and acceptance IDs. Record prompt summaries,
assumptions, human review, decisions, and verification in the planned `docs/`
records. Use focused Git commits. Release evidence must identify a tested commit,
tool/browser versions, locale and viewport coverage, public URL, and any remaining
limitations. Never commit credentials or private course documents.

## Deploy to InfinityFree

These are future deployment instructions; no account setup, upload, or publication
is part of this baseline task.

1. Create a free hosting account with [InfinityFree](https://www.infinityfree.com/)
   and choose an available free subdomain. Keep account credentials outside Git.
2. In the hosting dashboard/control panel, identify the document root assigned
   to that subdomain. It is an `htdocs` directory; some domains have their own
   domain-specific `htdocs`. Confirm the selected domain's directory before upload.
3. Complete and locally verify the implementation. Record the intended release
   commit. Use the online File Manager or FTP to upload only `index.html` and
   runtime `assets/`, preserving their structure and filename case. The index
   belongs directly inside the assigned document root. Remove the host's default
   welcome index if it conflicts with the intended entry page.
4. Do not upload `.git/`, `AGENTS.md`, `README.md`, `docs/`, `work/`, `outputs/`,
   credentials, or other development/private files. No backend or build command
   is required. Use relative asset paths and section anchors.
5. Open the exact free subdomain over HTTPS and verify a valid certificate.
   InfinityFree documents automatic SSL for free subdomains; use the assigned
   hostname rather than assuming a `www` variant is covered. If HTTPS is not
   valid, consult the dashboard and current provider guidance before release.
   Use HTTPS for every external asset/link where supported and check for mixed
   content. Verify HTTP redirects to HTTPS; if it does not, configure a redirect
   using the provider-supported method and retest.
6. Verify the deployed page and anchors in all three languages on mobile and
   desktop. Check keyboard use, image alternatives, language persistence,
   asset requests, external links, console errors, privacy, and performance.
   Record the public URL and tested commit in `docs/verification.md` after that
   file exists. Keep a known-good release copy for manual rollback by re-upload.

Provider references, checked for this baseline on 2026-12-06:

- [InfinityFree hosting and upload options](https://www.infinityfree.com/)
- [Document roots and the default welcome page](https://forum.infinityfree.com/t/why-do-i-see-the-default-welcome-page/49317/1)
- [Free-subdomain SSL behavior](https://forum.infinityfree.com/t/changes-to-ssl-for-free-subdomains/110169)

## Attribution and licensing

No external icons, fonts, images, or source code are included in this baseline.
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
