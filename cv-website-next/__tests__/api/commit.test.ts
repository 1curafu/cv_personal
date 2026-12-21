/** @jest-environment node */
import { GET } from '@/app/api/commit/route'

const env = process.env
const github = (body: unknown, ok = true) => {
  global.fetch = jest.fn().mockResolvedValue({ ok, json: async () => body }) as unknown as typeof fetch
}

beforeEach(() => {
  process.env = { ...env }
  delete process.env.VERCEL_GIT_COMMIT_SHA
  delete process.env.VERCEL_GIT_COMMIT_MESSAGE
})
afterAll(() => {
  process.env = env
})

describe('GET /api/commit', () => {
  it('shows the last real commit, not the merge that carried it', async () => {
    github([
      { sha: 'aaaaaaaaaa', parents: [{}, {}], commit: { message: 'Merge pull request #9' } },
      { sha: 'bbbbbbbbbb', parents: [{}], commit: { message: 'fix: the lamp\n\nbody', author: { date: '2026-12-20T10:00:00Z' } } },
    ])
    expect(await (await GET()).json()).toMatchObject({ hash: 'bbbbbbb', msg: 'fix: the lamp', date: '2026-12-20T10:00:00Z' })
  })

  it('falls back to the deployed commit when GitHub is out of reach', async () => {
    github({}, false)
    process.env.VERCEL_GIT_COMMIT_SHA = 'cccccccccc'
    process.env.VERCEL_GIT_COMMIT_MESSAGE = 'feat: teasers\n\nbody'
    expect(await (await GET()).json()).toMatchObject({ hash: 'ccccccc', msg: 'feat: teasers' })
  })

  it('invents nothing when it knows no commit', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch
    expect(await (await GET()).json()).toEqual({ msg: null })
    process.env.VERCEL_GIT_COMMIT_SHA = 'dddddddddd'
    process.env.VERCEL_GIT_COMMIT_MESSAGE = 'Merge pull request #10'
    expect(await (await GET()).json()).toEqual({ msg: null })
  })
})
