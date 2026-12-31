/**
 * One source of truth for the facts on the site (see redesign/CONTENT.md).
 * Words that change with the language live in the dictionaries (i18n/*.ts);
 * names, dates, links and levels live here.
 *
 * Never add private details: no address, phone, birth date, nationality,
 * or the references' contacts. This repository and the site are public.
 */

export const person = {
  name: 'Mykhailo Khimich',
  role: 'Fullstack developer · founder of Fitcheck',
  place: 'Rapperswil-Jona, Switzerland',
  email: 'mykhailo.khimich@icloud.com',
  links: {
    linkedin: 'https://www.linkedin.com/in/mykhailo-khimich/',
    github: 'https://github.com/1curafu',
  },
} as const

export const fitcheck = {
  name: 'Fitcheck',
  since: 2026,
  site: 'https://fitcheck.space/',
  appStore: 'https://apps.apple.com/us/app/fitcheck-closet-outfits/id6829193550',
  stack: ['Next.js', 'TypeScript', 'Swift', 'Kotlin'],
  linesOfCode: '400k',
} as const

export type ProjectSlug = 'parity' | 'agent-island' | 'fitcheck-model' | 'zurich-invite' | 'after-effects-video'

export type Project = {
  slug: ProjectSlug
  name: string
  year: number
  stack: string[]
  status: 'openSource' | 'early' | 'experiment' | 'film'
  code?: string
}

/** Desk, magazine, CV and dictionary arrays (short, pjx, projectsLong) share this order. */
export const projects: Project[] = [
  {
    slug: 'parity',
    name: 'Parity',
    year: 2026,
    stack: ['Swift', 'Metal', 'macOS'],
    status: 'openSource',
    code: 'https://github.com/1curafu/parity',
  },
  {
    slug: 'agent-island',
    name: 'Agent Island',
    year: 2026,
    stack: ['Swift', 'SwiftUI', 'AppKit'],
    status: 'early',
    code: 'https://github.com/1curafu/agent-island',
  },
  {
    slug: 'fitcheck-model',
    name: 'Fitcheck AI',
    year: 2026,
    stack: ['Python', 'scikit-learn', 'ONNX'],
    status: 'experiment',
  },
  {
    slug: 'zurich-invite',
    name: 'Zurich Invite',
    year: 2026,
    stack: ['Blender', 'Python'],
    status: 'film',
  },
  {
    slug: 'after-effects-video',
    name: 'After Effects Video',
    year: 2026,
    stack: ['After Effects', 'Python', 'JavaScript'],
    status: 'openSource',
    code: 'https://github.com/1curafu/after-effects-video',
  },
]

export const projectBySlug = (slug: string) => projects.find(p => p.slug === slug)

export const experience = [
  { what: 'Founder', where: 'Fitcheck', from: '2026', to: 'now' },
  { what: 'Intern', where: 'Collana AG', from: 'Apr 2026', to: 'Apr 2026', note: 'Two weeks; full internship secured for 2027/28' },
] as const

export const education = [
  { what: 'Informatikmittelschule (IMS), application development with BM', where: 'BWZ Rapperswil', from: 'Aug 2023', to: 'now' },
  { what: 'Full Python course (Django)', where: '', from: '2022', to: '2023' },
  { what: 'German integration course', where: 'BWZ Rapperswil', from: 'Aug 2022', to: 'Jul 2023' },
  { what: 'Secondary school', where: 'Fastiv Lyceum No. 1, Ukraine', from: '2015', to: '2022' },
  { what: 'Primary school', where: 'Fastiv Lyceum No. 1, Ukraine', from: '2011', to: '2015' },
] as const

export const languages = [
  { name: 'Ukrainian', level: 'native' },
  { name: 'German', level: 'advanced' },
  { name: 'English', level: 'advanced' },
  { name: 'Russian', level: 'advanced' },
  { name: 'French', level: 'basic' },
] as const

export type Skill = {
  name: string
  level: 1 | 2 | 3 | 4 | 5
  core: boolean
  /** what its button in the magazine is made of; left out, it gets the next material in turn */
  made?: 'horn' | 'pearl' | 'brass' | 'wood' | 'enamel'
}

/**
 * Level out of five; `core` skills are the terracotta swatches. A new tool is one more line
 * here: it gets a swatch on the desk and a button in the magazine by itself.
 */
export const skills: Skill[] = [
  { name: 'TypeScript', level: 5, core: true, made: 'horn' },
  { name: 'React', level: 5, core: true, made: 'pearl' },
  { name: 'JavaScript', level: 5, core: true, made: 'horn' },
  { name: 'Next.js', level: 4, core: true, made: 'pearl' },
  { name: 'Supabase', level: 4, core: true, made: 'brass' },
  { name: 'Tailwind', level: 4, core: true, made: 'pearl' },
  { name: 'Swift', level: 3, core: true, made: 'enamel' },
  { name: 'Kotlin', level: 2, core: false, made: 'enamel' },
  { name: 'HTML & CSS', level: 5, core: false, made: 'pearl' },
  { name: 'Responsive UI', level: 4, core: false, made: 'pearl' },
  { name: 'REST APIs', level: 4, core: false, made: 'brass' },
  { name: 'Auth & Data', level: 3, core: false, made: 'brass' },
  { name: 'Python', level: 3, core: false, made: 'horn' },
  { name: 'C#', level: 3, core: false, made: 'horn' },
  { name: 'SQL', level: 3, core: false, made: 'brass' },
  { name: 'Git', level: 4, core: false, made: 'wood' },
  { name: 'Bash', level: 3, core: false, made: 'wood' },
  { name: 'Angular', level: 1, core: false, made: 'pearl' },
]

/** What this site itself is built with. */
const SITE = ['TypeScript', 'React', 'Next.js', 'Tailwind', 'HTML & CSS', 'Responsive UI', 'Git']

/** What each project (and this website, `site`) is made of, by the names in `skills`. */
export const madeOf: { key: string; tools: string[] }[] = [
  ...[fitcheck, ...projects].map(p => ({
    key: p.name,
    tools: skills.filter(s => p.stack.some(tool => tool === s.name)).map(s => s.name),
  })),
  { key: 'site', tools: SITE },
]

/** Where a tool is at work; `site` stands for this website. */
export const usedIn = (skill: string) => madeOf.filter(p => p.tools.includes(skill)).map(p => p.key)

export const references = 'Two teachers from BWZ Rapperswil, available on request.'
