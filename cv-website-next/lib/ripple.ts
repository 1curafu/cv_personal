/** Heights never leave this range, however wildly a swatch is thrown about. */
export const MAX_H = 26

/**
 * One step of the damped wave on an `n` × `n` cloth grid: `h` is the height of each vertex,
 * `v` its speed. The edges are free (a missing neighbour counts as level with the vertex),
 * so they swing and settle like the middle does. Returns the mean speed: the swatch can
 * sleep once it is tiny.
 */
export function ripple(h: Float32Array, v: Float32Array, n: number): number {
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = y * n + x
      const c = h[k]
      const l = x > 0 ? h[k - 1] : c
      const r = x < n - 1 ? h[k + 1] : c
      const u = y > 0 ? h[k - n] : c
      const d = y < n - 1 ? h[k + n] : c
      v[k] += (l + r + u + d - 4 * c) * 0.18 - c * 0.02
    }
  let e = 0
  for (let k = 0; k < n * n; k++) {
    v[k] *= 0.955
    h[k] = Math.max(-MAX_H, Math.min(MAX_H, h[k] + v[k]))
    e += Math.abs(v[k])
  }
  return e / (n * n)
}
