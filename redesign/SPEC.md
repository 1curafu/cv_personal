# Atelier Khimich: design and behaviour spec

This is the agreed design for the new site. The working mockup is in
[`mockups/atelier/index.html`](mockups/atelier/index.html) (open it through a local server,
for example `npx serve redesign/mockups/atelier`). The simple version is
[`mockups/atelier/boring.html`](mockups/atelier/boring.html).

Where this file and the mockup differ, this file wins: it already includes the feedback
from 5 December 2026 that the mockup does not have yet (see "Open fixes" at the end).

## 1. Idea

The whole site is a designer's desk (an atelier). It opens with a short story:

1. Title card: "Every site starts ugly."
2. Scrolling grows the page through its real history: a 2022 plain HTML joke, then real
   screenshots of the old CV sites from git (March 2025, November 2025 Bootstrap,
   June 2026 Next.js), then the new 2026 page.
3. The 2026 page is the **magazine cover** of the simple version (KHIMICH masthead,
   portrait, "The app with 400k lines", "From a Python course to founder"). So the story
   ends exactly where the simple version starts.
4. The page then lies on a dark cutting-mat desk. Every object on the desk is a section.

The simple version is the earlier "magazine" idea (Issue 01) as a calm, normal website for
people who do not want the desk. Both versions share one content source.

## 2. Look

- Colours (Fitcheck palette). Dark: background `#0E0E10`, text `#EDE6D8`, accent `#B86A47`.
  Light: background `#EDE6D8`, text `#0E0E10`, accent `#9A5236`. Paper `#f2ece1`.
  **No purple anywhere.** No harsh colours.
- Fonts: only two families, Cormorant Garamond (display, italic for accents) and Manrope
  (text, UI). Times New Roman is allowed only for the word "ugly" on the title card and in
  the 2022 joke page. No monospace fonts.
- Forbidden: kicker labels everywhere, **pills and chips**, bento grids, cards with
  coloured borders, "AI slop" look. Mockup notes are only for review, never on the site.

### 2.1 Buttons and links: "thread" style (replaces every pill)

The user finds pill buttons outdated. Every button on both versions uses one of these:

- **Thread link** (default action): Manrope 600, 14 to 15 px, the label followed by an arrow
  (`↗` external, `→` inside the site, `↓` download, `↵` submit). Under it a 1.5 px
  accent-coloured stitched line (dashed, 6 px dash, 4 px gap). On hover the stitches close
  into a solid line from left to right (about 0.35 s, `expo.out`) and the arrow moves 3 px
  in its direction. On press the label dips 1 px. Focus: a dashed outline 2 px from the
  label, the same "stitch" language.
- **Feature link** (the one main action of a section, like "Open Fitcheck"): the same, but
  the label is Cormorant Garamond italic 28 to 36 px, and the thread is 2 px.
- **Facts line** (replaces chips such as "Web + iOS", "Android soon"): one line of small
  Manrope 600 text with letter spacing, items separated by thin 1 px vertical rules, no
  borders and no backgrounds.
- **Icon buttons** in the header: 40 px hit area, no filled circle. Hover shows a 4 px
  accent dot under the icon; a paper tooltip names it.

### 2.2 Language menu

The header shows the current language as text (`EN` with a small chevron). Clicking it
drops a small paper card (same paper and terracotta pin as the notes ticket) that unfolds
from the top (0.35 s, slight rotation settling to 0). It lists:

English · Deutsch · Русский · Українська, in Cormorant Garamond 22 px, each with its code
on the right in small Manrope. The current one has a stitched underline. Arrow keys move,
Enter picks, Esc or a click outside closes. Roles: `button` with `aria-haspopup="menu"`,
`menu` with `menuitemradio`. The choice is kept (cookie for the server, localStorage for
the mockup) and the URL changes to `/de`, `/ru`, `/ua`.

## 3. Motion

- One motion system: durations 0.22 s, 0.5 s, 1 s; easings `expo.out` and `power3.inOut`.
- Story: GSAP ScrollTrigger, pinned, scrubbed. Wipes per era (a terracotta seam, a circle,
  a top-to-bottom render with chalk marks on real components and an exploded view, then
  lights out into the cover).
- HUD on the left: big year with the last digit rolling, plus a small italic **month**
  next to it (because two eras share 2025 and two share 2026): "2025 March" → "2025
  November", "2026 June" → "2026 now". The ruler under it fills when the era changes
  (CSS transition), not with a separate scrubbed tween.
- Desk camera: pan by drag, wheel and pinch zoom, arrow keys pan, `+` and `−` zoom, `0`
  shows the whole desk. Fly-to uses a zoom-out, move, zoom-in curve.
- `prefers-reduced-motion`: no story, the desk appears directly, no physics, no shaking.

## 4. Desk objects and what they open

| Object | Opens |
| --- | --- |
| Phone, jacket, shoes, Fitcheck tag | Fitcheck panel (founder, status, stack, steps, Open Fitcheck, App Store) |
| Three polaroids | Project page with its own URL `/[lang]/work/[slug]` (FLIP from the polaroid) |
| Sewing pattern (git graph) | Story panel, latest commit from the GitHub API |
| Four question stickies + photo | Interview panel |
| Fabric swatches (Three.js cloth, 18 skills) | Skills panel with stitch levels out of 5 |
| "Ask the atelier" sticky | AI answers only from the desk facts |
| Printer | Prints the CV; PDF download; "print for a company" (AI tailors the summary) |
| Envelope and card | Contact panel and letter form (Resend) |
| Scissors | Cut the "old CV" joke sheet along a drawn line |
| The grown page in the middle | Opens the simple version |
| Lamp cord (top right) | Pull to switch light and dark, circular reveal from the cord |

Panels are tracing paper on a clip, laid out like a garment spec sheet. On phones they are
bottom sheets you can drag.

Other desk UI: measuring-tape navigation at the bottom (the marker follows the camera
**while** you drag, not only after you stop), a loupe minimap on the right, chalk hints on
the first visit, paper-slip toasts, a needle cursor with a thread and a garment tag naming
the object under it. The tag is never shown during the story.

## 5. Cursor

One cursor everywhere, including the simple version: the needle with a physics thread and
a tag. On touch devices there is no custom cursor. Inside the simple version the tag says
"Open" over links and "Drag" over the clothes rail.

## 6. Sound (off by default)

Short real recordings, CC0 ("SFX Kit by Wyzowl", from the npm package `@fastmotion/sfx`),
mono MP3, peak −3 dB, about 100 KB in total. Loaded only after the user turns sound on.
Played through Web Audio with a compressor and ±5 % random pitch.

| Action | Sound |
| --- | --- |
| Pointer over the cloth | fabric rustle, louder when faster, panned left or right |
| Swatch tossed / lands | swish / soft fabric |
| Item picked up / dropped | paper touch / knock or card, by speed |
| Panel, project page, simple version open | paper slide / page turn |
| Scissors | snip; a cut is two snips |
| Lamp cord | switch click |
| Printer | ratchet ×5 |
| Chalk hints appear / erased | chalk / eraser |
| Latest commit typing | keyboard |
| 2022 easter egg | glitch |
| Toast | tape |

## 7. Languages

EN, DE, RU, UA, all four kept. Everything visible is translated: title card, HUD, ruler,
nav, cursor tags, hints, desk notes, panels, project pages, simple version, plain CV and
PDF (the PDF stays English unless the visitor's language is chosen; offer both). Long RU,
UA and DE titles use a smaller title size. Base texts for projects and the timeline come
from `cv-website-next/lib/translations.ts`.

## 8. Simple version (magazine, Issue 01)

Cover (masthead KHIMICH, portrait smaller than full-bleed, three cover lines), contents,
chapter openers, Fitcheck spread with a phone, projects on a clothes rail, interview,
git-log archive, skills as garment tags, terracotta back cover with "Let's talk".
Same header (brand, language menu, theme, contents), same cursor, same buttons. Hangers on
the rail swing gently: at most about 4 degrees and settle within a second.

## 9. Content

Single source of truth: `content/cv.ts` (see [CONTENT.md](CONTENT.md) for the confirmed
facts). Desk, panels, simple version, plain CV, PDF and AI prompts all read from it.
Private data (address, phone, birth date, nationality, references' contacts) never goes on
the site or in the public PDF.

## 10. Accessibility and performance

- Every desk object is a focusable button with a name; panels and pages trap focus and
  return it; Esc closes the top layer; skip link to the simple version.
- Contrast AA in both themes.
- Three.js and the story code load lazily; the title card is plain HTML and CSS.
- Images: AVIF/WebP via `next/image`, blur-up placeholders.
- Targets: LCP under 2.5 s on 4G, no layout shift, 60 fps while dragging on a mid phone.

## 11. Open fixes (feedback of 5 December 2026, not yet in the mockup)

1. Simple version overlay: the lamp cord shows over it, and the cursor disappears (the
   atelier hides its needle and the magazine has its own dot). Hide the cord, keep one
   cursor.
2. The 2026 era page should be the magazine cover (section 1).
3. Replace every pill and chip with the thread style (section 2.1), on both versions.
4. Language switch becomes the paper menu (section 2.2).
5. Hangers on the rail shake too much (section 8).
6. Full bug pass over both versions.
