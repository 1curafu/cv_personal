import type { ProjectSlug } from '@/content/cv'

// Static artwork shared by the desk, the magazine and the project transitions.
const cover = (file: string) =>
  `<svg aria-hidden="true"><image width="100%" height="100%" href="/work/${file}.webp" preserveAspectRatio="xMidYMid slice"/></svg>`

export const ART: Record<ProjectSlug, string> = {
  parity: cover('parity-card'),
  'agent-island': cover('agent-command-card'),
  'fitcheck-model': cover('fit-net-card'),
  'zurich-invite': cover('zurich-invite'),
  'after-effects-video': cover('after-effects-video-card'),
}

/** Garments lying on the desk. */
export const GARMENTS: Record<string, string> = {
  "jacket": "<svg viewBox=\"0 0 100 100\"><path d=\"M30 8 L42 4 Q50 12 58 4 L70 8 L94 26 L86 46 L76 40 L76 96 L24 96 L24 40 L14 46 L6 26 Z\" fill=\"#B86A47\"/><path d=\"M50 12 V96\" stroke=\"#7a3f26\" stroke-width=\"2\"/><path d=\"M42 4 L50 24 L58 4\" fill=\"none\" stroke=\"#7a3f26\" stroke-width=\"2\"/><rect x=\"30\" y=\"54\" width=\"12\" height=\"10\" rx=\"2\" fill=\"#a65c3c\"/><rect x=\"58\" y=\"54\" width=\"12\" height=\"10\" rx=\"2\" fill=\"#a65c3c\"/></svg>",
  "shoes": "<svg viewBox=\"0 0 100 60\"><path d=\"M6 22 Q8 8 22 8 L34 8 Q38 20 52 22 L80 28 Q96 32 96 44 L96 50 L6 50 Z\" fill=\"#f4efe6\"/><path d=\"M6 44 H96 V52 Q96 56 92 56 H10 Q6 56 6 52 Z\" fill=\"#B86A47\"/><path d=\"M30 14 L40 22 M36 12 L46 21\" stroke=\"#c9bfae\" stroke-width=\"2\"/></svg>",
}

export const HANGER = "<svg class=\"hook\" viewBox=\"0 0 60 70\" aria-hidden=\"true\"><path d=\"M30 34 V22 C30 14 40 14 40 8 C40 2 34 0 30 0 C26 0 22 3 22 7\" fill=\"none\" stroke=\"#c9c2b8\" stroke-width=\"3\" stroke-linecap=\"round\"/><path d=\"M30 34 L4 62 Q2 66 6 66 H54 Q58 66 56 62 Z\" fill=\"none\" stroke=\"#c9c2b8\" stroke-width=\"3\" stroke-linejoin=\"round\"/></svg>"
