import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { eraAt, pageAt, WIN } from '@/components/story/story'
import { cancelRestoreScroll, restoreScroll, saveScroll, takeScroll } from '@/lib/keepScroll'

describe('story timing', () => {
  it('has four wipes in order', () => {
    expect(WIN).toHaveLength(4)
    WIN.forEach(([a, b], i) => {
      expect(a).toBeLessThan(b)
      if (i) expect(a).toBeGreaterThanOrEqual(WIN[i - 1][1])
    })
  })
  it('walks the eras from 2022 to now', () => {
    expect(eraAt(0)).toBe(0)
    expect(eraAt(1)).toBe(4)
    let last = 0
    for (let p = 0; p <= 1; p += 0.01) {
      const e = eraAt(p)
      expect(e).toBeGreaterThanOrEqual(last)
      last = e
    }
    expect(pageAt(0)).toBe(0)
    expect(pageAt(1)).toBe(4)
  })
})

describe('keep scroll across a language switch', () => {
  beforeEach(() => sessionStorage.clear())
  it('gives the place back once, on the page it was saved for', () => {
    Object.defineProperty(window, 'scrollY', { value: 1234, configurable: true })
    saveScroll(location.pathname)
    expect(takeScroll()).toBe(1234)
    expect(takeScroll()).toBeNull()
  })
  it('ignores a place saved for another page', () => {
    Object.defineProperty(window, 'scrollY', { value: 500, configurable: true })
    saveScroll('/somewhere-else')
    expect(takeScroll()).toBeNull()
  })
  it('stops holding scroll once cancelled or after navigating to another route', () => {
    const spy = jest.spyOn(window, 'scrollTo').mockImplementation(() => {})
    try {
      restoreScroll(4200)
      const callsBefore = spy.mock.calls.length
      cancelRestoreScroll()
      ScrollTrigger.refresh()
      expect(spy.mock.calls.length).toBe(callsBefore)

      restoreScroll(5300)
      const callsAfterSecond = spy.mock.calls.length
      const origPath = location.pathname
      history.pushState({}, '', '/en/simple')
      ScrollTrigger.refresh()
      expect(spy.mock.calls.length).toBe(callsAfterSecond)
      history.pushState({}, '', origPath)
    } finally {
      cancelRestoreScroll()
      spy.mockRestore()
    }
  })
})
