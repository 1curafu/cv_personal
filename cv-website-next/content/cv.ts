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

export type ProjectSlug = 'vela' | 'trails' | 'sky'

export type Project = {
  slug: ProjectSlug
  name: string
  year: number
  stack: string[]
  live: string
  code: string
}

/** In the order they lie on the desk; dictionary arrays (`short`, `pjx`, `projectsLong`) use the same order. */
export const projects: Project[] = [
  {
    slug: 'vela',
    name: 'Vela Works',
    year: 2026,
    stack: ['Next.js', 'TypeScript', 'Supabase'],
    live: 'https://www.vela.works/',
    code: 'https://github.com/1curafu/Task-Manager',
  },
  {
    slug: 'trails',
    name: 'Trails Management',
    year: 2026,
    stack: ['React', 'TypeScript', 'Supabase'],
    live: 'https://trails-management-app.vercel.app',
    code: 'https://github.com/bwz-imst24a-projects/trails-management-app-mykhailo',
  },
  {
    slug: 'sky',
    name: 'SkyLi Weathercast',
    year: 2025,
    stack: ['JavaScript', 'Node', 'APIs'],
    live: 'https://skyli-weathercast.onrender.com/',
    code: 'https://github.com/1curafu/SkyLi-Weathercast',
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

export type Skill = { name: string; level: 1 | 2 | 3 | 4 | 5; core: boolean }

/** Level out of five; `core` skills are the terracotta swatches. */
export const skills: Skill[] = [
  { name: 'TypeScript', level: 5, core: true },
  { name: 'React', level: 5, core: true },
  { name: 'JavaScript', level: 5, core: true },
  { name: 'Next.js', level: 4, core: true },
  { name: 'Supabase', level: 4, core: true },
  { name: 'Tailwind', level: 4, core: true },
  { name: 'Swift', level: 3, core: true },
  { name: 'Kotlin', level: 2, core: false },
  { name: 'HTML & CSS', level: 5, core: false },
  { name: 'Responsive UI', level: 4, core: false },
  { name: 'REST APIs', level: 4, core: false },
  { name: 'Auth & Data', level: 3, core: false },
  { name: 'Python', level: 3, core: false },
  { name: 'C#', level: 3, core: false },
  { name: 'SQL', level: 3, core: false },
  { name: 'Git', level: 4, core: false },
  { name: 'Bash', level: 3, core: false },
  { name: 'Angular', level: 1, core: false },
]

/** What this site itself is built with. */
const SITE = ['TypeScript', 'React', 'Next.js', 'Tailwind', 'HTML & CSS', 'Responsive UI', 'Git']

/** Where a tool is at work, taken from the stacks above; `site` stands for this website. */
export function usedIn(skill: string): string[] {
  const at = (stack: readonly string[]) => stack.includes(skill) || (skill === 'REST APIs' && stack.includes('APIs'))
  return [...[fitcheck, ...projects].filter(p => at(p.stack)).map(p => p.name), ...(SITE.includes(skill) ? ['site'] : [])]
}

export const references = 'Two teachers from BWZ Rapperswil, available on request.'
