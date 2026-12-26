# Atelier Khimich

My portfolio and CV, built as a designer's desk. The page grows through its own history, from a plain 2022 HTML page to today's site, then lands on a cutting mat where every object opens a part of my work.

**Live site:** https://cv-personal-hazel.vercel.app/

The application lives in [`cv-website-next/`](./cv-website-next). The design spec and the original mockups are in [`redesign/`](./redesign).

## Two versions, one content

| Version | Address | What it is |
| --- | --- | --- |
| The desk | `/en` | A scroll story that ends on a desk you can drag, zoom and touch |
| The magazine | `/en/simple` | The same content as a calm fashion magazine, Issue 01 |

Project pages (`/en/work/…`) and a plain CV page (`/en/cv`) belong to both. Every page exists in English (`en`), German (`de`), Russian (`ru`) and Ukrainian (`ua`), in a dark and a light theme. A visitor without a language in the address is sent to the one their browser asks for.

## What it does

- **Desk:** throwable paper and polaroids, 3D fabric swatches with simulated cloth, scissors that cut the old CV, a printer that prints the new one, and a lamp cord that switches the theme.
- **Ask the atelier:** questions about my work, answered by Claude from the facts on this site only. Without an API key it answers from prepared texts.
- **Tailored CV:** name a company or a role and the CV is adapted to it, then saved as a PDF.
- **Contact form:** messages arrive by email through Resend.
- **Live details:** the weather in Rapperswil-Jona and the latest commit of this repository.
- **Reduced motion:** visitors who ask their system for less movement get the finished desk without the story.

## Tech

| Area | Used |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript 5 |
| Styling | Tailwind CSS 4, CSS custom properties, next-themes |
| Motion | GSAP (ScrollTrigger, Draggable, SplitText), Lenis |
| 3D and physics | Three.js, own WebGL and physics for the sewing buttons |
| Services | Anthropic SDK, Resend, Open-Meteo, GitHub API, Upstash Redis (optional) |
| PDF | jsPDF |
| Tests | Jest, React Testing Library, Playwright |
| Hosting | Vercel |

Cormorant Garamond and Manrope are bundled from Fontsource as local WOFF2 files. The PDF uses the TrueType files in `public/fonts`. Once dependencies are installed, the build needs no access to Google Fonts.

## Project structure

```text
cv-website-next/
├── app/
│   ├── [lang]/        Desk, /simple, /work/[slug], /cv
│   └── api/           ask, tailor, contact, weather, commit
├── components/        desk, story, cloth, cursor, simple (magazine), work, cv, site, ui
├── content/           Facts shared by both versions: projects, skills, CV
├── i18n/              One dictionary per language
├── lib/               Physics, camera, theme, sound, PDF and AI helpers
├── __tests__/         Unit tests (Jest)
├── e2e/               Browser tests (Playwright)
└── proxy.ts           Sends visitors to their language
```

## Getting started

You need Node.js 20.9 or newer.

```bash
git clone https://github.com/1curafu/cv_personal.git
cd cv_personal/cv-website-next
npm install
cp .env.example .env
npm run dev
```

Then open http://localhost:3000.

### Environment variables

The site runs without any of them; only the contact form needs its keys to send mail. Set the same ones in the Vercel project settings.

| Variable | Needed for |
| --- | --- |
| `RESEND_API_KEY`, `MAIL_TO` | The contact form |
| `MAIL_FROM` | Sender address, once you have your own domain in Resend |
| `ANTHROPIC_API_KEY` | Live answers and tailored CVs |
| `ANTHROPIC_MODEL` | Another Claude model than the default |
| `AI_DAILY_CAP` | Limit of Claude calls a day (300 by default; shared between instances with Upstash) |
| `GITHUB_TOKEN` | A higher rate limit for the latest commits |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Rate limits shared between instances |
| `NEXT_PUBLIC_SITE_URL` | The public address, if it is not the Vercel one |

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serves the production build |
| `npm run lint` | ESLint |
| `npm test` | Unit tests |
| `npm run test:e2e` | Browser tests against a production build (run `npm run build` first) |

## Contact

- Email: mykhailo.khimich@icloud.com
- GitHub: [@1curafu](https://github.com/1curafu)
- LinkedIn: [Mykhailo Khimich](https://www.linkedin.com/in/mykhailo-khimich/)

## License

GNU General Public License v3. See [LICENSE](./LICENSE).
