import { polyArea, splitRect } from '@/components/desk/scissors'

describe('splitRect', () => {
  it('splits a rectangle cleanly in two halves', () => {
    const res = splitRect(300, 390, [-20, 195], [320, 195])
    expect(res).not.toBeNull()
    const [A, B] = res!
    expect(polyArea(A)).toBeCloseTo(300 * 195)
    expect(polyArea(B)).toBeCloseTo(300 * 195)
  })

  it('handles diagonal cuts', () => {
    const res = splitRect(300, 390, [-10, -10], [310, 400])
    expect(res).not.toBeNull()
    const [A, B] = res!
    expect(polyArea(A) + polyArea(B)).toBeCloseTo(300 * 390)
  })

  it('rejects a miss, a tiny corner nick, or a stroke that stays inside', () => {
    expect(splitRect(300, 390, [-50, -50], [350, -50])).toBeNull()
    expect(splitRect(300, 390, [-10, 5], [310, 5])).toBeNull()
    expect(splitRect(300, 390, [50, 50], [250, 300])).toBeNull()
  })
})
