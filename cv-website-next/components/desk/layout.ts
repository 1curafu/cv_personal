import { projects, type ProjectSlug } from '@/content/cv'

/**
 * Where everything lies on the desk (SPEC 4), in desk pixels. The desk is 3600 × 2400;
 * the grown page sits in the middle. Positions come from the approved mockup.
 */
export const W = 3600
export const H = 2400

export type PanelKey = 'sheet' | 'fc' | 'work' | 'story' | 'talk' | 'skills' | 'ask' | 'cv' | 'contact'
export type OpenKey = PanelKey | ProjectSlug | 'scissors' | 'oldcv'
export const isProject = (key: string): key is ProjectSlug => projects.some(p => p.slug === key)
export type NavKey = 'overview' | 'fc' | 'work' | 'story' | 'talk' | 'skills' | 'ask' | 'cv' | 'contact'

export type Item = {
  id: string
  x: number
  y: number
  w: number
  h?: number
  /** Rotation in degrees. */
  r: number
  open?: OpenKey
  /** Only decoration: hidden from screen readers, not focusable. */
  decor?: boolean
  /** Can be picked up and thrown (phase 6). */
  drag?: boolean
  cls?: string
}

const polaroids: Record<ProjectSlug, Pick<Item, 'x' | 'y' | 'r'>> = {
  parity: { x: 2190, y: 500, r: -5 },
  'agent-island': { x: 2560, y: 585, r: 6 },
  'fitcheck-model': { x: 2920, y: 495, r: -4 },
  'zurich-invite': { x: 2190, y: 902, r: 4 },
  'after-effects-video': { x: 2560, y: 958, r: -4 },
}

export const ITEMS: Item[] = [
  { id: 'tape', x: 300, y: 2040, w: 1800, h: 46, r: -1.5, decor: true },
  { id: 'ring', x: 3215, y: 306, w: 190, h: 190, r: 0, decor: true },
  { id: 'spool', x: 650, y: 330, w: 110, h: 138, r: 8, decor: true },
  { id: 'scissors', x: 1880, y: 300, w: 220, h: 110, r: -12, open: 'scissors' },
  { id: 'stamp', x: 1400, y: 860, w: 170, h: 170, r: 0, decor: true },
  { id: 'fc', x: 1120, y: 500, w: 250, r: -7, open: 'fc', cls: 'it-fc' },
  { id: 'jacket', x: 830, y: 560, w: 200, h: 200, r: -14, open: 'fc', drag: true },
  { id: 'shoes', x: 860, y: 860, w: 180, h: 108, r: 10, open: 'fc', drag: true },
  { id: 'fctag', x: 1110, y: 1090, w: 280, r: 3, open: 'fc', drag: true },
  ...projects.map(({ slug }) => ({ id: slug, ...polaroids[slug], w: 300, open: slug, drag: true })),
  { id: 'story', x: 380, y: 1150, w: 660, r: -2, open: 'story' },
  { id: 'n1', x: 1085, y: 1395, w: 220, h: 220, r: -4, open: 'talk', drag: true },
  { id: 'n2', x: 1345, y: 1445, w: 220, h: 220, r: 5, open: 'talk', drag: true },
  { id: 'n3', x: 1095, y: 1680, w: 220, h: 220, r: 3, open: 'talk', drag: true },
  { id: 'n4', x: 1355, y: 1720, w: 220, h: 220, r: -6, open: 'talk', drag: true },
  { id: 'me', x: 1600, y: 1470, w: 210, r: 6, open: 'talk', drag: true },
  { id: 'cloth', x: 2110, y: 1390, w: 800, h: 540, r: 0 },
  { id: 'sklabel', x: 2170, y: 1935, w: 330, r: -2, open: 'skills' },
  { id: 'oldcv', x: 170, y: 600, w: 300, h: 390, r: -8, open: 'oldcv', drag: true },
  { id: 'ask', x: 1585, y: 1790, w: 250, h: 250, r: -3, open: 'ask' },
  { id: 'printer', x: 2990, y: 1580, w: 300, h: 120, r: 0, open: 'cv' },
  { id: 'env', x: 2960, y: 1050, w: 330, h: 220, r: -4, open: 'contact' },
  { id: 'card', x: 2990, y: 1330, w: 300, h: 172, r: 7, open: 'contact', drag: true },
]

/** The grown page in the middle of the desk (phase 5 grows it; here it shows the 2026 cover). */
export const SHEET = { x: 1500, y: 930, w: 600, h: 420 }

/** The items a camera move frames for each key. */
export const GROUPS: Record<OpenKey, string[]> = {
  sheet: ['sheet'],
  fc: ['fc', 'fctag', 'jacket', 'shoes'],
  work: projects.map(p => p.slug),
  parity: ['parity'],
  'agent-island': ['agent-island'],
  'fitcheck-model': ['fitcheck-model'],
  'zurich-invite': ['zurich-invite'],
  'after-effects-video': ['after-effects-video'],
  story: ['story'],
  talk: ['n1', 'n2', 'n3', 'n4', 'me'],
  skills: ['cloth', 'sklabel'],
  ask: ['ask'],
  cv: ['printer'],
  contact: ['env', 'card'],
  scissors: ['scissors'],
  oldcv: ['oldcv'],
}

/** The measuring tape at the bottom: section and its centimetre mark. */
export const NAV: [NavKey, number][] = [
  ['overview', 0],
  ['fc', 10],
  ['work', 20],
  ['story', 30],
  ['talk', 40],
  ['skills', 50],
  ['ask', 60],
  ['cv', 70],
  ['contact', 80],
]

/** Panel numbers, printed on the clip like a pattern piece. */
export const PNO: Record<PanelKey, string> = {
  sheet: '00',
  fc: '01',
  work: '02–06',
  story: '07',
  talk: '08',
  skills: '09',
  ask: '10',
  cv: '11',
  contact: '12',
}

/** Sticky-note colours for the four interview questions. */
export const STICKY = ['#EDE6D8', '#e9d39d', '#e7b79a', '#d9d0bd']

/** The red thread that stitches the desk together. */
export const THREAD =
  'M705 470 C 820 640, 1040 520, 1240 620 S 1600 380, 1980 420 S 2260 560, 2340 600 S 2620 600, 2700 720 S 2520 960, 2440 1060 S 2800 1100, 3120 1170'

/** Rectangle of a group of items, in desk pixels. */
export function rectOf(ids: string[]) {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const id of ids) {
    const r = id === 'sheet' ? SHEET : ITEMS.find(i => i.id === id)
    if (!r) continue
    const h = 'h' in r && r.h ? r.h : r.w * 1.1
    x0 = Math.min(x0, r.x)
    y0 = Math.min(y0, r.y)
    x1 = Math.max(x1, r.x + r.w)
    y1 = Math.max(y1, r.y + h)
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}
