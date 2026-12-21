/** One frame at 60 Hz, in milliseconds: the unit all the little simulations were tuned in. */
export const FRAME = 1000 / 60

/**
 * Runs a simulation at a steady 60 steps a second whatever the display does, so cloth,
 * thread and hangers move at the same speed on a 60 Hz and a 120 Hz screen. Call it once a
 * frame with the current time; it says how many steps are due (0 on every other frame at
 * 120 Hz, never more than `max`, so a sleeping tab does not come back in a rush).
 */
export function fixedStep(max = 4): (now: number) => number {
  let last = -1
  let acc = 0
  return now => {
    if (last < 0) {
      last = now
      return 1
    }
    acc += Math.max(0, now - last)
    last = now
    // a hair of slack: 60 Hz frames arrive a little early or late
    const n = Math.floor(acc / FRAME + 0.05)
    if (n > max) {
      acc = 0
      return max
    }
    acc -= n * FRAME
    return n
  }
}
