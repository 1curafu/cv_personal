/** Chapter anchors in reading order; the last one is the back cover. */
export const CHAPTERS = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'back'] as const
/** Page numbers printed in the contents. */
export const PAGES = ['04', '12', '16', '22', '28', '32']

/** Lanes, short hashes and branches of the archive graph, one per timeline entry. */
export const COMMITS = [
  { lane: 0, hash: '3e1a9c0', br: 'main' },
  { lane: 1, hash: '7b44f2d', br: 'school/ims', fork: true },
  { lane: 0, hash: 'a90c1e7', br: 'main' },
  { lane: 0, hash: 'c2d8b61', br: 'main' },
  { lane: 2, hash: '5f0e3aa', br: 'internship/collana', fork: true, merge: true },
  { lane: 3, hash: 'HEAD', br: 'feature/fitcheck', fork: true, head: true },
]

