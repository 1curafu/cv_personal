/**
 * Motion constants, the same values as the CSS variables in app/globals.css
 * (--d1, --d2, --d3, --eo, --eio). GSAP code (phases 4 to 6) reads them from here.
 */
export const D1 = 0.22
export const D2 = 0.5
export const D3 = 1
/** cubic-bezier(.16,1,.3,1): GSAP `expo.out` is close enough to share one feel. */
export const EASE_OUT = 'expo.out'
/** cubic-bezier(.65,0,.35,1) */
export const EASE_IN_OUT = 'power3.inOut'
