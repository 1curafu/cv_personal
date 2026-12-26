/**
 * What the AI on the site knows about Mykhailo beyond content/cv.ts and the dictionaries.
 *
 * To teach it something, add a line; that is all. One fact per line, in English: the AI answers in
 * the visitor's language by itself. Anything written here can be told to any visitor, and this
 * repository is public. Never add private details: no address, phone, age or birth date,
 * nationality, family, health, permits, salary, or other people's names and contacts.
 *
 * Sources: his own answers of 22 December 2026, his public repositories, fitcheck.space and the App Store.
 */

/** Work. Used for questions and for tailoring the CV to a company. */
export const work: Record<string, string[]> = {
  Fitcheck: [
    'He builds Fitcheck alone: code, design and marketing.',
    'The idea came from his own problem of deciding what to wear in the morning, and from his love of fashion.',
    'How it works: photograph each piece once, the background is removed on the phone and tags are suggested; then pick an occasion (work, everyday, weekend, evening) and get three outfits from your own closet for the forecast, each with one line on why it works.',
    'The hardest part was getting really good outfits from the AI: pieces that go together in colour, fabric and formality and fit the weather and the occasion. Fitcheck compares all of that across the whole closet before it picks a look.',
    'Also in the app: a wear diary, Style DNA (your style read from your own closet) and sharing a look.',
    'Free plan: three daily looks for every occasion, three rerolls a day, up to 50 pieces. Pro adds unlimited rerolls and pieces, styling around one piece, check before you buy, packing mode, what to buy next and cost per wear. As of December 2026 Pro is CHF 5.90 a month or CHF 59 a year, with 7 days free.',
    'Privacy: cut-outs are made on the phone, photos are stored privately in the EU, the AI sees each photo once to suggest tags, and there are no tracking cookies.',
    'The web app speaks 12 languages. The iPhone app has been in the App Store since November 2026 and needs iOS 26. Android is in progress; there is no release date.',
    'User numbers and revenue are not published.',
  ],
  'Vela Works': [
    'His first big TypeScript project, built alone.',
    'Personal and team tasks with priorities, subtasks, comments, labels, attachments and Markdown notes; drag-and-drop Kanban, calendar and an analytics dashboard.',
    'Teams with roles (owner, admin, member), invitations by email, realtime updates and an inbox.',
    'Built with Next.js, React, TypeScript, PostgreSQL on Supabase, Prisma, Zod and Framer Motion. Security: row-level security on all tables, a content security policy and validated inputs.',
  ],
  'Trails Management': [
    'Built alone in May and June 2026 as a school module at BWZ Rapperswil for the tour company RappiTours, and shipped in small releases.',
    'Routes with several waypoints, walking or cycling, an elevation profile, a weather forecast, GPX import and export, search and filters, private invites and public share pages.',
    'Built with React, TypeScript, Vite, Tailwind, Zustand, Clerk, Supabase, Mapbox and OpenWeather.',
  ],
  'SkyLi Weathercast': [
    'Built in 2025 by two people; most of the commits are his.',
    'Weather from OpenWeather (current, hourly, daily, air quality, UV) and city search from Google Places, with animated backgrounds that follow the weather. Plain JavaScript with a small Node.js and Express server.',
  ],
  'This website': [
    'He made this portfolio, "Atelier Khimich": a desk you can touch, a magazine version, a plain CV and four languages.',
    'Built with Next.js, React, TypeScript, Three.js, his own WebGL and physics, GSAP and Tailwind. This assistant runs on Claude by Anthropic.',
  ],
  'Smaller public projects on GitHub': [
    'Convertor: an offline file converter for macOS in Swift that lives in the menu bar.',
    'Commander D: a command line with its own file system in C#, a school project by a team of four in November 2026, with tests and a shared Git workflow.',
    'A Python tool that searches Swiss rental portals every day and emails the new flats.',
    'BWTunes: a music shop page in HTML, CSS and JavaScript, a school project for two in 2024.',
    'A currency rates website from his Python course in 2023: Django, REST API, Celery, RabbitMQ, PostgreSQL, Docker and pytest. Django and Docker come from this course project; he does not list them as current skills.',
    'A template for running software projects with Claude Code: rules, plans, reviews and quality checks. It is the process Fitcheck is built with.',
  ],
  'Internship at Collana AG': [
    'In the two weeks of April 2026 he worked on a web application: the interface, and the API and logic behind it. The details belong to the company.',
    'Afterwards he was offered the full internship for his final IMS year, 2027/2028.',
  ],
  'Why hire him': [
    'He builds a whole product: idea, design, interface, API, database and release.',
    'There is a live product to check: Fitcheck is on the web and in the App Store.',
    'He picks up new things fast: German in a year, Swift and Kotlin for the sake of his own app.',
    'He brings code and taste together: technically strong, with an eye for design.',
  ],
  'How he works': [
    'Strengths: he finishes what he starts and ships it, cares about details, learns fast and works independently.',
    'He works openly with AI tools, mainly Claude Code: the AI helps to write code, while the decisions, the architecture and the checking are his.',
    'Most projects were his own work, but he has built three with others: Commander D, BWTunes and SkyLi.',
    'He enjoys all of it: fullstack web, frontend and design, mobile apps and products with AI.',
  ],
  'What he looks for': [
    'He works remotely or hybrid.',
    'Goals for the next years: finish the IMS, including the internship at Collana AG, and grow in a strong team with experienced developers.',
  ],
}

/** The person. Only for questions, never for a CV. */
export const personal: Record<string, string[]> = {
  'His way': [
    'He started programming in 2022 with a Python course, and because he wanted to understand how games are made.',
    'He has lived in Switzerland since 2022, learned German in a year and then got into the IMS. The reasons for the move are private.',
    'The IMS is a Swiss school for application developers with a vocational baccalaureate (BM); its last year is a full internship.',
    'He is most proud of two things: Fitcheck in the App Store, and his way in Switzerland.',
  ],
  'What he is working on in himself': [
    'He is a perfectionist and sometimes polishes details for too long.',
    'He takes on a lot at once and is learning to choose what matters most.',
    'He has worked alone a lot and wants more experience in a team.',
    'Kotlin and Android are the newest for him.',
  ],
  'Outside of code': ['Fashion and style; photo, video and 3D.'],
  'Is he available': [
    'He takes freelance work and projects, and listens to interesting offers. He is not actively looking for a job, and not looking for an internship: the one for 2027/2028 is set.',
  ],
  'Money and terms': ['Pay and project prices are discussed with him personally; there are no numbers here.'],
}

const lines = (topics: Record<string, string[]>) => Object.entries(topics).map(([topic, facts]) => `${topic}: ${facts.join(' ')}`)

export const workFacts = lines(work).join('\n')
export const personalFacts = lines(personal).join('\n')
