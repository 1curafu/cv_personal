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
      { sha: 'aaaaaaaaaa', html_url: 'https://github.com/1curafu/x/commit/a', parents: [{}, {}], commit: { message: 'Merge pull request #9' } },
      { sha: 'bbbbbbbbbb', html_url: 'https://github.com/1curafu/x/commit/b', parents: [{}], commit: { message: 'fix: the lamp\n\nbody', author: { date: '2026-12-20T10:00:00Z' } } },
    ])
    expect(await (await GET()).json()).toMatchObject({ hash: 'bbbbbbb', msg: 'fix: the lamp', date: '2026-12-20T10:00:00Z' })
  })

  it('lists public work only, two commits from one repository at most', async () => {
    const c = (sha: string, name: string, isPrivate: boolean | undefined) => ({
      sha: sha.repeat(10), html_url: `https://github.com/1curafu/${name}/commit/${sha}`, parents: [{}],
      commit: { message: `work ${sha}` }, repository: { name, private: isPrivate },
    })
    github({ items: [c('a', 'one', false), c('b', 'secret', true), c('c', 'one', false), c('d', 'one', false), c('e', 'odd', undefined), c('f', 'two', false)] })
    const { list } = await (await GET()).json()
    expect(list.map((x: { msg: string }) => x.msg)).toEqual(['work a', 'work c', 'work f'])
  })

  it('ignores a commit that only claims to be his, in a repository of someone else', async () => {
    const c = (repo: string, msg: string) => ({
      sha: msg.repeat(10), html_url: `https://github.com/${repo}/commit/1`, parents: [{}],
      commit: { message: msg }, repository: { name: repo.split('/')[1], private: false },
    })
    github({ items: [c('attacker/spam', 'spam'), c('1curafu-evil/x', 'lookalike'), c('1curafu/mine', 'mine'), c('bwz-imst24a-projects/other', 'classmate'), c('bwz-imst24a-projects/trails-management-app-mykhailo', 'trails')] })
    const { list } = await (await GET()).json()
    expect(list.map((x: { msg: string }) => x.msg)).toEqual(['mine', 'trails'])
  })

  it('falls back to the deployed commit when GitHub is out of reach', async () => {
    github({}, false)
    process.env.VERCEL_GIT_COMMIT_SHA = 'cccccccccc'
    process.env.VERCEL_GIT_COMMIT_MESSAGE = 'feat: teasers\n\nbody'
    expect(await (await GET()).json()).toMatchObject({ hash: 'ccccccc', msg: 'feat: teasers' })
  })

  it('invents nothing when it knows no commit', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch
    expect(await (await GET()).json()).toEqual({ msg: null, list: [] })
    process.env.VERCEL_GIT_COMMIT_SHA = 'dddddddddd'
    process.env.VERCEL_GIT_COMMIT_MESSAGE = 'Merge pull request #10'
    expect(await (await GET()).json()).toEqual({ msg: null, list: [] })
  })
})
