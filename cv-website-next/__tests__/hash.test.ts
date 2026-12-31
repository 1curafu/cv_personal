import { pageHash } from '@/lib/hash'

describe('pageHash', () => {
  it('reads a hash the router wrote twice as one', () => {
    expect(pageHash('#desk')).toBe('#desk')
    expect(pageHash('#desk#desk')).toBe('#desk')
    expect(pageHash('')).toBe('')
    expect(pageHash('#')).toBe('')
  })
})
