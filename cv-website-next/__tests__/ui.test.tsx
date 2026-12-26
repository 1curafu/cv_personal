import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LangMenu from '@/components/ui/LangMenu'
import Rich, { plain } from '@/components/ui/Rich'
import ThreadLink from '@/components/ui/ThreadLink'
import FactsLine from '@/components/ui/FactsLine'

const push = jest.fn()
jest.mock('next/navigation', () => ({
  usePathname: () => '/en/work/parity',
  useRouter: () => ({ push }),
}))

describe('Rich', () => {
  it('turns <em> into an element and leaves other markup as text', () => {
    const { container } = render(<Rich text={'Outfits from <em>your</em> <b>clothes</b>'} />)
    expect(container.querySelector('em')?.textContent).toBe('your')
    expect(container.querySelector('b')).toBeNull()
    expect(container.textContent).toBe('Outfits from your <b>clothes</b>')
  })
  it('gives plain text for labels', () => {
    expect(plain('Let\'s <em>talk.</em>')).toBe("Let's talk.")
  })
})

describe('ThreadLink', () => {
  it('opens outside links in a new tab with the ↗ arrow', () => {
    render(<ThreadLink href="https://fitcheck.space/">Open Fitcheck</ThreadLink>)
    const a = screen.getByRole('link', { name: /Open Fitcheck/ })
    expect(a).toHaveAttribute('target', '_blank')
    expect(a).toHaveAttribute('rel', 'noopener noreferrer')
    expect(a).toHaveTextContent('↗')
  })
  it('marks a way back with ←, inside the tab', () => {
    render(
      <ThreadLink href="/en" dir="back">
        Back
      </ThreadLink>,
    )
    const a = screen.getByRole('link', { name: /Back/ })
    expect(a).toHaveAttribute('data-dir', 'back')
    expect(a).not.toHaveAttribute('target')
    expect(a).toHaveTextContent('←')
  })
  it('keeps inside links in the tab with →', () => {
    render(<ThreadLink href="/de/cv">CV</ThreadLink>)
    const a = screen.getByRole('link', { name: /CV/ })
    expect(a).not.toHaveAttribute('target')
    expect(a).toHaveTextContent('→')
  })
  it('is a real button without href', () => {
    const onClick = jest.fn()
    render(<ThreadLink onClick={onClick}>Ask</ThreadLink>)
    fireEvent.click(screen.getByRole('button', { name: /Ask/ }))
    expect(onClick).toHaveBeenCalled()
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button')
  })
})

it('FactsLine renders a plain list', () => {
  render(<FactsLine items={['Web + iOS', 'Android soon']} />)
  expect(screen.getAllByRole('listitem')).toHaveLength(2)
})

describe('LangMenu', () => {
  beforeEach(() => push.mockClear())

  it('opens with the current language checked and focused', async () => {
    const user = userEvent.setup()
    render(<LangMenu current="en" label="Language" />)
    const btn = screen.getByRole('button', { name: 'EN — Language: English' })
    await user.click(btn)
    expect(btn).toHaveAttribute('aria-expanded', 'true')
    const en = screen.getByRole('menuitemradio', { name: /English/ })
    expect(en).toHaveAttribute('aria-checked', 'true')
    await new Promise(r => setTimeout(r, 50))
    expect(en).toHaveFocus()
  })

  it('moves with arrows, wraps, and picks with Enter keeping the path', async () => {
    const user = userEvent.setup()
    render(<LangMenu current="en" label="Language" />)
    await user.click(screen.getByRole('button', { name: /Language/ }))
    await new Promise(r => setTimeout(r, 50))
    await user.keyboard('{ArrowUp}')
    expect(screen.getByRole('menuitemradio', { name: /Українська/ })).toHaveFocus()
    await user.keyboard('{Home}{ArrowDown}{ArrowDown}')
    expect(screen.getByRole('menuitemradio', { name: /Русский/ })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(push).toHaveBeenCalledWith('/ru/work/parity', { scroll: false })
    expect(document.cookie).toContain('atelier-lang=ru')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('closes on Escape and gives focus back to the button', async () => {
    const user = userEvent.setup()
    render(<LangMenu current="de" label="Sprache" />)
    const btn = screen.getByRole('button', { name: /Sprache/ })
    await user.click(btn)
    await new Promise(r => setTimeout(r, 50))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(btn).toHaveFocus()
    expect(push).not.toHaveBeenCalled()
  })

  it('closes on a press outside', async () => {
    const user = userEvent.setup()
    render(
      <div>
        <LangMenu current="en" label="Language" />
        <p>outside</p>
      </div>,
    )
    await user.click(screen.getByRole('button', { name: /Language/ }))
    expect(screen.getByRole('menu')).toBeInTheDocument()
    await user.click(screen.getByText('outside'))
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
