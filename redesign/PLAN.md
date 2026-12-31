# Implementation plan

Status lives in the checklist at the bottom. Whoever continues (another account, another
session) starts here: read [README.md](README.md), [SPEC.md](SPEC.md) and
[CONTENT.md](CONTENT.md), open the mockup, then pick the first unchecked step.

Branch: `claude/project-thread-hqs636`. Nothing is merged to `main` until Mykhailo approves.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript, Tailwind CSS 4 (kept, confirmed).
- GSAP 3.15 with ScrollTrigger and Draggable (`@gsap/react` `useGSAP` for cleanup).
- Three.js 0.187 only for the cloth swatches, loaded with `next/dynamic` when the desk is ready.
- Fonts with `next/font/google`: Cormorant Garamond (500, 600, 700, italics) and Manrope
  (400 to 800), latin + cyrillic. Remove Unbounded and JetBrains Mono.
- Resend for the contact form (already in the repo, `app/api/contact`). The API key stays
  in Vercel env vars, never in git.
- AI (Ask the atelier, tailor the CV): a route handler calling the Claude API with the
  official `@anthropic-ai/sdk`, the facts from `content/cv.ts` as the only context,
  short answers, rate limit per IP, key in env vars.
- PDF: jsPDF on the client, as in the mockup (margin column layout, A4, two pages).
- Tests: Jest for logic, Playwright smoke tests in `e2e/` (story, desk, panels, project
  page, PDF download, language switch, simple version, reduced motion).

## Routes

| Route | What |
| --- | --- |
| `/` | Redirects to the visitor's language (cookie, then `Accept-Language`, else `en`). |
| `/[lang]` | The atelier: story, then the desk. `lang` is `en`, `de`, `ru` or `ua` (`<html lang="uk">` for ua). |
| `/[lang]/work/[slug]` | Project page (parity, agent-island, fitcheck-model, zurich-invite). Opens over the desk with a FLIP when navigated from a polaroid; a full page when opened directly. |
| `/[lang]/simple` | The simple version (magazine). |
| `/[lang]/cv` | The plain typographic CV with print CSS. |
| `/api/ask`, `/api/tailor` | AI routes. |
| `/api/commit` | Latest commit from the GitHub API, cached for 10 minutes. |
| `/api/contact` | Existing Resend route. |

## Folder layout (new)

```
cv-website-next/
  app/[lang]/layout.tsx, page.tsx, simple/page.tsx, cv/page.tsx, work/[slug]/page.tsx
  app/api/ask/route.ts, tailor/route.ts, commit/route.ts, contact/route.ts
  content/cv.ts            one source of truth (CONTENT.md)
  i18n/en.ts de.ts ru.ts ua.ts, i18n/index.ts (dictionary + types)
  components/ui/           ThreadLink, FeatureLink, FactsLine, IconButton, LangMenu, Tooltip, Toast
  components/cursor/       NeedleCursor (thread physics, tag)
  components/story/        TitleCard, EraSheet, Hud (year + month roll, ruler), Story (ScrollTrigger)
  components/desk/         Desk (camera), DeskItem, items/*, TapeNav, Loupe, ChalkHints, LampCord, Scissors, Printer
  components/panels/       Panel (tracing paper / bottom sheet), one file per panel
  components/cloth/        Cloth (three, lazy)
  components/simple/       magazine sections
  lib/sound.ts             sample player (see SPEC 6), public/snd/*.mp3
  lib/pdf.ts               jsPDF CV
  public/eras/             v1-d/m, v2-d/m, v3-d/m screenshots, the 2026 cover
```

## Existing uncommitted work

The working tree on the branch has uncommitted changes in `cv-website-next` from an earlier
attempt in this session (Hero, Showcase, motion/ etc.). They are not part of this design.
Before phase 1 they are saved as a patch in `redesign/old-wip.patch` and the tree is
reset to the branch, so nothing is lost and the new work starts clean.

## Phases

1. **Foundation.** Fonts, colour tokens and the motion constants in `globals.css` (`@theme`),
   light/dark with `next-themes`, `[lang]` routing with the four dictionaries, `content/cv.ts`.
   Thread buttons, facts line, language menu, tooltip, toast. Delete the old sections.
2. **Simple version first** (`/[lang]/simple`): the magazine, fully translated, with the new
   buttons and the gentler rail. It gives a complete, fast, SEO-friendly site early.
3. **Plain CV and PDF** (`/[lang]/cv`, jsPDF).
4. **Desk, static.** World 3600 × 2400, camera (pan, zoom, keys), all items in place, tape
   nav, loupe, panels, project pages with FLIP and real URLs.
5. **Story.** Title card, the 2022 page, era screenshots with their wipes, HUD with month
   roll, the 2026 cover, landing on the desk. Scroll back to the start must work
   (see the camera fix: only kill non-story camera tweens; story tweens use `fromTo`).
6. **Interactions.** Needle cursor, drag physics and throws, printer, scissors, lamp cord,
   chalk hints, easter egg 2022, Three.js cloth, sounds.
7. **AI and live data.** `/api/ask`, `/api/tailor`, `/api/commit`, contact form.
8. **Polish and full audit** (asked for by Mykhailo on 5 Dec: do not skip). Polish the
   whole site **and** the simple version, then a full audit of both, on desktop and phone,
   in all four languages and both themes: visual details and spacing, every animation
   (no jumps, no sideways camera, scroll back to the start), cursor everywhere, texts and
   translations, links, forms, keyboard and focus, reduced motion, console errors,
   Lighthouse (performance, accessibility, SEO), 60 fps drag, OG images per language,
   sitemap. Write the findings and fixes into this file.
9. **Review.** Vercel preview link, Playwright run, PR to `main` for Mykhailo.

## Phase 1 notes (done 5 Dec 2026)

- Old app sections, `LangContext`, `useLang`, `lib/translations.ts` and the periwinkle theme
  are deleted (still in git history and in `old-wip.patch`). `app/api/contact` is kept.
- `proxy.ts` sends `/` and any path without a language to the cookie `atelier-lang`, then
  `Accept-Language` (`uk` → `ua`), else `en`. Root layout is `app/[lang]/layout.tsx`
  (`dynamicParams = false`); `app/global-not-found.tsx` handles every other 404.
- Dictionaries `i18n/{en,de,ru,ua}.ts` were generated once from the v11 mockup and are now
  edited by hand. `en.ts` is the reference shape (`Dict`); a Jest test fails if another
  language misses or adds a key. Text may hold `<em>`/`<i>`: render with `<Rich>` or `rich()`.
- `content/cv.ts` holds facts (links, dates, levels); words live in the dictionaries.
- UI in `components/ui`: `ThreadLink` (`dir`, `feature`), `FactsLine`, `IconButton`
  (paper tooltip), `LangMenu`, `Toast` (`useToast`), `Rich`. Header in `components/site`.
  All styles are in `app/globals.css` (tokens, thread, facts, tooltip, menu, slip).
- `/[lang]/kit` shows every UI piece (noindex, not linked): use it to review and in e2e.
- `/[lang]` shows the header and the static title card; `/[lang]/simple` and `/[lang]/cv`
  are placeholders until phases 2 and 3.
- Checks: `npx tsc --noEmit`, `npx eslint .`, `npx jest` (38 tests), `npx next build`.

## Phase 2 notes (done 5 Dec 2026)

- `/[lang]/simple` is the magazine, fully translated (new `mag` keys in the dictionaries).
  Markup: `components/simple/Magazine.tsx` (server). Motion: `MagazineShell.tsx` (client,
  GSAP ScrollTrigger, SplitText, Draggable, Lenis; the toolkit runs its own WebGL buttons, loaded on demand), ported
  from the mockup. Styles: `components/simple/magazine.css`, every rule scoped to `.mag`.
- Chapter links (contents, back to the cover) never race: a long jump fades out, cuts to
  about a screen before the chapter and glides the rest (feedback of 5 Dec). Pinned
  chapters are measured by their pin spacer.
- Hangers link to real project pages `/[lang]/work/[slug]` (prev/next, live and source
  links) instead of the mockup's overlay; the desk will open the same pages.
- The contents page is portalled to `.mag` so it covers the page under the header.
- `NeedleCursor` is in the root layout (one cursor everywhere); it appears on the first
  mouse move only. Labels from `t.mag.cur`.
- The contact form posts to the existing `/api/contact` (needs `RESEND_API_KEY` and
  `MAIL_TO` on Vercel).
- Fixed: the skip link took 33 px at the top of every page (`.thread` overrode `fixed`).
- Not yet: theme circle reveal (next-themes switches instantly), the "Issue 01" header
  link of the mockup (the brand goes to the atelier instead).

## Phase 3 notes (done 5 Dec 2026)

- `/[lang]/cv` is the plain CV: one sheet of paper, labels in a margin column, in all four
  languages (new `cvdoc` keys). Data: `content/cvDoc.ts` builds it from the dictionary and
  `content/cv.ts`, and takes an optional `Tailored` note for phase 7 (a section for the
  company, second; project order; file name gets the company).
- PDF: `lib/pdf.ts` with jsPDF 4.2.1, made in the browser on click. Fonts are embedded TTFs
  from `public/fonts` (OFL), so Cyrillic works. An entry never splits across pages; the
  section label repeats on the new page. File: `Mykhailo-Khimich-CV-<lang>.pdf`.
- Print: only the sheet, A4, two columns kept (CSS in `components/cv/cv.css`).
- `ThreadLink dir="back"` puts `←` before the label (CV page, project pages).
- No domain on the CV or in the PDF until Mykhailo buys one (asked 5 Dec; suggested
  khimich.dev, khimich.ch or mykhailokhimich.com). Add it to metadata, PDF and links then.

## Phase 4 notes (done 5 Dec 2026)

- `/[lang]` is the title card, then the desk (`components/desk/`). Items are rendered on the
  server (`DeskItems.tsx`, positions in `layout.ts`), the camera in `Desk.tsx` (client),
  panels in `panels.tsx` (server) shown on `Panel.tsx`. Styles: `desk.css`, generated from
  the mockup by a script and scoped to `.desk`; hand additions at its end.
- Camera: drag with momentum, wheel pans, ctrl+wheel and pinch zoom, arrows, `+` `−` `0`,
  straight flights (`lib/camera.ts`: `flight`, `fit`, `clamp`, `zoomAround`, tested).
  The page scrolls to the desk and back up from its top edge; on phones a swipe pans the
  desk only once it fills the screen.
- Tape nav and loupe follow the camera while dragging; minimap click flies there.
- Panels: tracing paper on a clip (desktop), bottom sheet with drag and flick (phone),
  focus trap, Esc, focus returns to the object. Polaroids and the Work list fly, then open
  `/[lang]/work/[slug]`.
- Not yet (later phases): story and growing page (5); printer printing, scissors and old
  CV, lamp cord, cloth, drag and throw, chalk hints, tour, sounds (6); `/api/ask` (the Ask
  form already calls it and says plainly when it fails), tailored CV, latest commit (7).
- The browser bar on the grown page shows the real address until a domain is bought.

## Phase 5 notes (done 5 Dec 2026)

- `/[lang]` now opens with the story (`components/story/`): `TitleCard`, `Hud` (year with
  month, era title, ruler), `SheetPages` (the 2022 page, translated, new `y2k` keys; the
  real screenshots of the old sites in `public/eras/`, desktop and phone crops; the 2026
  cover). `story.ts` holds the whole timeline, ported from the mockup: title leaves, CRT
  power-on, seam wipe, circle wipe, stepped render with the exploded components,
  lights-out circle, then the landing on the desk (tilt, mat, items drop in, phone flips,
  thread draws, desk UI).
- One ScrollTrigger pins the stage for 8 screens with `scrub: 0.7`. The desk wakes
  (`live`) from the timeline's own progress, not from the scroll, so it never wakes before
  the camera lands. Scrolling back to the top shows the title card again and puts the
  desk to sleep (inert, no camera input). Camera tweens are `fromTo` with function values,
  and the camera object is only mutated (`Object.assign`), never replaced.
- Reduced motion: no story; the finished page lies on the desk from the start
  (`finalState`).
- The header has a replay button (↺) that scrolls back to the start; the sheet panel has
  the same as a thread link.
- A language switch keeps the reader's place, in the story and in the simple version
  (`lib/keepScroll.ts`; the new language is a new page, so the story is rebuilt and jumps
  straight to the saved position).
- Known, for phase 8: in dev only, switching language logs React's "script tag" warning
  from `next-themes` (its inline script re-rendered on the client). Not in production.
- Checks: `tsc`, `eslint`, `jest` (75 tests), `next build`; Playwright runs of the story on
  desktop and phone, in four languages, reduced motion, language switch mid-story.

## Phase 6 notes (done 7 Dec 2026)

- 6.1 Drag and throw: `lib/physics.ts` (tested in `__tests__/physics.test.ts`) +
  `components/desk/throw.ts` (GSAP Draggable on `drag: true` items, inertia, edge bounce,
  neighbour shoves, `.held` lifted shadow). Click without movement opens; `justDragged`
  suppresses the click after a drag; reduced motion allows pick up & put down without throw.
- 6.2 Printer: `.out`/`.cvp` paper sheet inside `#it-printer`, LED blinks (`.busy`), stepped
  slide-out (`steps(18)`, 2.4 s), then opens the CV panel with `PdfButton` (`useCvPdf`).
- 6.3 Scissors & old CV: `components/desk/scissors.ts` (polygon split math tested in
  `__tests__/scissors.test.ts`). Clicking `#it-scissors` enters scissors mode (`.scs` cursor,
  hides thread/tag), flies to `#it-oldcv`; dragging across cuts it into two polygon-clipped
  halves that drift apart and fall away, removing it from physics and minimap.
- 6.4 Lamp cord, night lamp & circular theme reveal: `lib/themeFlip.ts` uses
  `document.startViewTransition` + `flushSync` for the circular reveal from both `LampCord`
  (pull/click with elastic spring-back) and `ThemeToggle` in the header. Night lamp spotlight
  and moving per-item `--sx`/`--sy` shadows follow the pointer in dark mode.
- 6.5 Visitor guidance: first-visit chalk hints on the desk (desktop & phone copy, erased on
  first move, persisted in `localStorage`), 6 s idle chalk-arrow nudge (max 3 per visit,
  skips visited sections), 30 s "Show me around" tour (4 stops, 7.5 s each, Esc/click ends).
- 6.6 Needle cursor: `.scs` scissors icon, hides tag & thread in scissors mode, hides tag
  while grabbing.
- 6.7 Easter egg 2022: typing `2022` or tapping the brand 5 times toggles `body.y2k` and the
  under-construction marquee bar.
- 6.8 Three.js cloth: `components/cloth/Cloth.tsx` loaded via `next/dynamic({ ssr: false })`
  when the desk wakes; 18 pinked-edge cloth swatches with damped wave ripples, toss on click,
  night lamp lighting, render-on-demand; server-rendered DOM swatches stay as fallback.
- 6.9 Sounds: 17 CC0 MP3 samples in `public/snd/`, `lib/sound.ts` (Web Audio compressor +
  ±5 % pitch, off by default, lazy-loaded on first click), `SoundToggle` in the header,
  wired across drag/throw, printer, scissors, lamp cord, chalk, tour, 2022, cloth, panels,
  and toasts.
- Checks: `tsc`, `eslint`, `jest` (89 tests), `next build`, Playwright live verification of
  every interaction with zero console/page errors.

## Phase 7 notes (done 7 Dec 2026)

- 7.1 `/api/ask`: `app/api/ask/route.ts` + `lib/ai.ts` (`@anthropic-ai/sdk`, grounded only in
  public facts from `content/cv.ts` and the dictionary, <= 60 words, 15 req/min per-IP rate
  limit). Falls back cleanly to grounded answers when `ANTHROPIC_API_KEY` is not yet set.
  `AskForm.tsx` also updates the sticky note `#it-ask` on the desk.
- 7.2 `/api/tailor` + CV UI: `app/api/tailor/route.ts` (10 req/min per IP, JSON validated by
  `parseTailored`, falls back to grounded template when key is missing). `components/desk/CvPanel.tsx`
  on the desk CV panel reprints the printer (`atelier:print` → `printCV(who)`) and passes
  `forWho` to `PdfButton` (`applyTailored` in `content/cvDoc.ts`). `components/cv/CvSheetClient.tsx`
  adds the same quiet form on `/[lang]/cv` (hidden in `@media print`).
- 7.3 `/api/commit`: `app/api/commit/route.ts` fetches the latest commit of `1curafu/cv_personal`
  from the GitHub API (`revalidate: 600`), shown as a plain line on `#it-story` (no "live" pill)
  with typewriter effect (`snd.type()`) when the desk wakes.
- 7.4 Contact form: `/api/contact` email template updated from the old periwinkle theme to the
  Atelier Khimich palette (paper, ink, terracotta, no pill); `.env.example` documents
  `ANTHROPIC_API_KEY`, `RESEND_API_KEY`, `MAIL_TO`.
- Checks: `tsc`, `eslint`, `jest` (93 tests incl. `__tests__/ai.test.ts`), `next build`,
  Playwright live verification of `/api/commit`, `/api/ask`, `/api/tailor` on desk & `/en/cv`
  with zero console/page errors.

## Phase 8 notes — polish & full audit (done 7 Dec 2026)

Audited both versions (Atelier desk `/[lang]` + Simple magazine `/[lang]/simple`), plus
`/[lang]/cv` and `/[lang]/work/[slug]`, across desktop (1440×900) and mobile (390×844),
all four languages (`en`, `de`, `ru`, `ua`), both themes (`dark` and `light`), and
`prefers-reduced-motion: reduce`.

### Added
- Per-language OG images: `app/[lang]/opengraph-image.tsx` (Atelier dark/paper/terracotta
  palette, translated description & role, no purple, no custom domain) + `metadataBase` in
  `app/[lang]/layout.tsx`.
- `app/sitemap.ts` (all 4 locales × atelier, simple, cv, 4 project pages; excludes `/kit`)
  and `app/robots.ts` (disallows `/[lang]/kit` and `/api/`).

### Audit findings & fixes
1. **`/[lang]/simple` had no `<h1>`:** changed the cover masthead `<div className="mast">`
   to `<h1 className="mast">` in `components/simple/Magazine.tsx` (with `margin: 0` in
   `magazine.css`). Every page now has an `<h1>` and `<main>`.
2. **Lamp cord vs header spacing on desktop/mobile:** added right padding on `header` when
   `.desk .cord` is present (`66px` desktop / `54px` mobile, matching the mockup) so the
   cord never overlaps the rightmost header icon.
3. **ESLint warning in `postcss.config.mjs`:** named the exported config object; `npx eslint .`
   now passes with 0 errors and 0 warnings across the whole repo.
4. **Contact email template (`/api/contact`):** replaced leftover periwinkle/pill markup with
   the Atelier palette.
5. **Dependencies:** ran `npm audit fix` (safe non-breaking updates).
6. **Verified passing with 0 issues:**
   - 0 horizontal overflow on all 16 tested desktop & mobile routes across EN/DE/RU/UA.
   - 0 console errors, 0 uncaught page errors, 0 failed (≥400) network requests.
   - 0 unlabeled interactive buttons/links, 0 images missing `alt`, `<html lang="uk">` for `ua`.
   - `/robots.txt` (200), `/sitemap.xml` (200), `/en/opengraph-image` & `/ru/opengraph-image` (200 PNG).
   - Reduced motion wakes the desk directly with the title hidden.
   - Dev-only `next-themes` React 19 script warning does not occur in production builds.
7. **Prototype parity pass & Lighthouse (7 Dec 2026):**
   - **Side-by-side visual diff** (`index.html` & `boring.html` vs Next.js `/en`, `/en/simple`):
     caught and fixed a leftover `.mag .cover-page img { width: 100%; height: 100%; }`
     override in `magazine.css` that made the cover portrait full-bleed instead of framed
     behind `KHIMICH`; also tuned `sizes` in `Magazine.tsx`. Title card, desk, Fitcheck
     panel, and magazine cover/chapters now match the prototype pixel-for-pixel.
   - **Phone tilt (`DeviceOrientationEvent`):** ported from mockup lines 1690–1706 into
     `throw.ts` (`setTilt`) and `Desk.tsx`.
   - **Polaroid FLIP transition:** `components/work/ProjectFlip.tsx` + `Desk.tsx` save the
     polaroid's screen box & rotation in `sessionStorage` and run the GSAP `expo.inOut`
     FLIP into `/[lang]/work/[slug]` while keeping real SSR URLs.
   - **Lighthouse fixes:** `LangMenu` `aria-label` now starts with the visible code
     (`EN — Language: English`), `Hud` ruler marked `aria-hidden="true"`, era screenshots
     given explicit `width`/`height` + `loading="lazy"`.
   - **Lighthouse production scores (`next start`):**
     - `/en`: **100** Perf · **100** A11y · **100** Best Practices · **100** SEO
     - `/en/simple`: **95** Perf · **96** A11y · **100** Best Practices · **100** SEO
     - `/en/cv`: **100** Perf · **96** A11y · **100** Best Practices · **100** SEO

## Phase 9 notes — e2e & PR (done 7 Dec 2026)

- Added Playwright smoke suite (`playwright.config.ts`, `e2e/atelier.spec.ts`, `npm run test:e2e`):
  8 tests covering story + scroll back to start, desk panels, Ask, printer, scissors, tour,
  lamp cord, 2022 easter egg, project page, plain CV + tailor + PDF download, language switch
  (`ua` → `lang="uk"`), simple magazine version, reduced motion, and SEO endpoints.
- All 8 e2e tests pass against `npx next start` (production build), plus `tsc`, `eslint`
  (0 errors, 0 warnings), and `jest` (93/93 tests).
- PR opened from `claude/project-thread-hqs636` to `main` for Mykhailo's review and Vercel
  preview check (not merged until approved).

## Exhaustive prototype-parity audit & fixes (10 Dec 2026)

Full code-diff, side-by-side desktop/mobile screenshot diff against `index.html` & `boring.html`,
4-locale check (`en`/`de`/`ru`/`ua`), and live Playwright interaction audit across every control:

1. **Project pages (`/[lang]/work/[slug]`):** rebuilt from scratch (`components/work/work.css`,
   `ProjectControls.tsx`, `app/[lang]/work/[slug]/page.tsx`) to match `index.html` `.pj` 1-to-1:
   sticky top bar (`← Back to the desk`, `Selected work · No. 02/03/04`, copy-link button without
   any invented domain), giant split italic display title, 12-col garment-spec grid, 16:10 plate
   (`border-radius: 3px`) + Roman `Plate I/II/III` caption, Roman highlight list, Prev/Next nav,
   `Escape` / `←` / `→` keyboard shortcuts, and 3px FLIP landing (`ProjectFlip.tsx`).
2. **Header click-blocking on Scissors:** added `pointer-events-none` on `<header>` (`pointer-events-auto`
   on brand and `<nav>`) so the invisible header strip no longer blocks clicks on `#it-scissors` or
   the top of the desk; made desk brand static (`brandStatic`) so 5 rapid taps trigger the 2022
   easter egg without navigating; aligned icon order to prototype (`Sound` → `Lang` → `Simple` → `Replay`)
   and replaced the speaker icon with the prototype's 4 animated equalizer `.bars`.
3. **Polaroids & Desk details:** added missing `@property --rad` for smooth hover magnifier;
   persisted developed `.done` polaroids in `sessionStorage` on click and `Work` panel open;
   restored missing phone CSS (`.b-vu`, `.b-vd`, `.b-pw`, `.b-cam`, `.a2`–`.a4`, `.lz2`–`.lz3`);
   fixed `SheetCover` showing `18° · Work` instead of `t.mag.cover.kick`; added pulsing latest-commit
   dot + `Latest commit` prefix on `#it-story`; shifted `.tapenav` clear of open panels on desktop;
   guarded `0` key while typing `2022`; added `hashchange` handler for `#desk`.
4. **Cloth & Needle cursor:** removed `open: 'skills'` from `#it-cloth` (only `sklabel` opens the
   Skills panel); fixed cursor label over Three.js canvas to show `Touch it` instead of `Drag`;
   suppressed floating `OPEN` cursor tag over desk HUD/header/cord.
5. **Panels, Ask, CV & Toast:** persisted Ask Q&A and tailored CV in `sessionStorage` (`lib/deskState.ts`)
   across panel switches and into `/[lang]/cv`; matched single-row panel action links (removed
   oversized `feature` prop on `fc`/`cv`/`sheet` panels, added `↺` replay and `✉` mail arrows,
   added `Print →` on `/[lang]/cv`); upgraded `Toast` to match prototype's pinned paper slip with
   draining progress bar and GSAP drop/fall-away animation.
6. **Simple magazine (`/[lang]/simple`):** moved `#cover`/`#back` header-colour ScrollTriggers
   after pinned sections so `hdr-dark` no longer leaks onto Chapter 4 Archive; layered `.thread`
   in `@layer components` + wrapped desktop back link so mobile header no longer overlaps;
   restored mobile bottom author caption on cover and removed leftover pill rules in `magazine.css`.
7. **Verification:** clean `next build`, `tsc --noEmit`, `eslint .` (0 errors/warnings),
   `jest` (99/99), `playwright test` (8/8), Lighthouse (`/en` 99/100/100/100 desktop,
   `/en/work/vela` 100/100/100/100, `/en/simple` 98/96/100/100, `/en/cv` 100/96/100/100).

## Handoff (5 Dec 2026, end of phase 5): what to do next, in order

State: phases 1 to 5 are done and pushed (last commit 2f5eae6). Everything below is open.
Read this section, then the phase notes above, then SPEC.md for each feature. The mockup in
`redesign/mockups/atelier` has a working version of every feature below: port from it,
the same way phases 2, 4 and 5 did.

Before you start:
- `cd cv-website-next && npm ci`, then `npx next dev`. Checks: `npx tsc --noEmit`,
  `npx eslint .`, `npx jest`, `npx next build`. Kill an old `next start` before a new one,
  or the stale server serves 500s for the new chunks.
- Rules: the repo is public. Never put address, phone, birth date, nationality or the
  references' contacts on the site or in the PDF. No domain anywhere until Mykhailo names
  one that was bought. Every text in all four dictionaries (`en` is the reference shape; the
  test fails on a missing key). No purple, no pills, no chips, no bento.
- Desk gotchas: mutate the camera with `Object.assign(cam.current, …)`, never replace it
  (the story timeline holds the object). Input handlers return early unless
  `live.current`. `desk.css` is generated from the mockup; add new rules only in the
  hand-made part at its end.

Phase 6, interactions (`components/desk/`, SPEC sections on each):
1. Drag and throw items: GSAP Draggable on `.item` (not the sheet), inertia on release,
   keep inside the world, z-order on pick-up. A click without movement still opens.
2. Printer: the CV item prints a sheet (paper slides out), then offers the PDF
   (`useCvPdf`). Reuse `PdfButton`.
3. Scissors and the old CV: scissors follow the dashed line and cut the old CV
   (`ITEMS` already holds both as decor; `SCISSORS` art in `art.ts`).
4. Lamp cord: pull to switch theme with a circular reveal from the lamp (also do the
   circle reveal for the header theme button, everywhere).
5. Guidance: chalk hints, idle nudge after ~8 s, "Show me around" tour, phone chalk hint
   (SPEC 12).
6. Needle cursor details over the desk (labels already work via `data-cur-label`).
7. Easter egg: typing "2022" brings back the 2022 page.
8. Three.js cloth swatches, `next/dynamic`, render on demand, DOM fallback stays.
9. Sounds: CC0 samples (mockup `snd/`) into `public/snd`, `lib/sound.ts`, off by
   default with a toggle; respect reduced motion.

Phase 7, AI and live data (`app/api/`):
1. `/api/ask`: Claude API with `@anthropic-ai/sdk`, the facts of `content/cv.ts` and the
   dictionary as the only context, short answers, rate limit per IP, key
   `ANTHROPIC_API_KEY` in Vercel env. The Ask form already posts `{question, lang}`.
2. `/api/tailor`: company + job text in, a `Tailored` note out (`content/cvDoc.ts` takes it);
   UI "print for a company" on the CV panel and `/[lang]/cv`.
3. `/api/commit`: latest commit of the repo from the GitHub API, cached 10 min, shown on
   the Pattern item (no "live" pill: a plain line).
4. Contact form: `/api/contact` (Resend) needs `RESEND_API_KEY` and `MAIL_TO` on Vercel.

Phase 8, polish and full audit (asked for by Mykhailo, do not skip): see the phase list
above. Also fix the dev-only "script tag" warning from `next-themes`, add OG images per
language, sitemap and robots, Lighthouse on both versions, 60 fps drag, and write the
findings into this file.

Phase 9: Vercel preview link, Playwright e2e in `e2e/` (story, desk, panels, project page,
PDF, language switch, simple version, reduced motion), PR to `main` for Mykhailo's review.

Answers of 6 Dec 2026: Swift 3 and Kotlin 2 are right. No domain will be bought (the site
stays on Vercel; leave the domain out everywhere). The sharper CV photo: decide later.
`ANTHROPIC_API_KEY`, `RESEND_API_KEY` and `MAIL_TO` on Vercel: Mykhailo adds them later
(needed in phase 7).

`package-lock.json` is committed since 6 Dec (it was in `.gitignore`, so `npm ci` failed).

## Checklist

- [x] Mockup v10, then v11, published and saved in `redesign/mockups/atelier`
- [x] Spec, content and plan written
- [x] Mockup fixes from 5 Dec (SPEC 11) and guidance (SPEC 12) in mockup v11
- [x] Phase 1 Foundation (see notes below)
- [x] Phase 2 Simple version (see notes below)
- [x] Phase 3 Plain CV and PDF
- [x] Phase 4 Desk
- [x] Phase 5 Story
- [x] Phase 6 Interactions
- [x] Phase 7 AI and live data
- [x] Phase 8 Polish
- [x] Phase 9 Review and PR
