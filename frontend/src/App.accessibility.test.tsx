import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from './App'

function compactViewport() {
  vi.mocked(window.matchMedia).mockImplementation((query: string) => ({
    matches: query === '(max-width: 760px)',
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))
}

describe('Accessible workspace shell', () => {
  it('moves focus to main from the skip link', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('link', { name: 'Skip to content' }))
    expect(screen.getByRole('main')).toHaveFocus()
  })

  it('isolates the mobile drawer and restores focus on Escape', async () => {
    compactViewport()
    const user = userEvent.setup()
    render(<App />)
    const toggle = screen.getByRole('button', { name: 'Toggle navigation' })
    const nav = document.getElementById('workspace-navigation')!
    expect(nav).toHaveAttribute('inert')
    await user.click(toggle)
    const dialog = screen.getByRole('dialog', { name: 'Workspace navigation' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).not.toHaveAttribute('inert')
    expect(document.querySelector('.unified-body')).toHaveAttribute('inert')
    const close = within(dialog).getByRole('button', { name: 'Close navigation menu' })
    const last = within(dialog).getByRole('button', { name: 'Learning evidence' })
    expect(close).toHaveFocus()
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(last).toHaveFocus()
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(close).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(toggle).toHaveFocus()
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(nav).toHaveAttribute('inert')
    expect(document.querySelector('.unified-body')).not.toHaveAttribute('inert')
  })

  it('focuses the destination after mobile navigation', async () => {
    compactViewport()
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Toggle navigation' }))
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'My subjects' }),
    )
    expect(screen.getByRole('heading', { name: 'My subjects' })).toBeVisible()
    expect(screen.getByRole('main')).toHaveFocus()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.querySelector('.unified-body')).not.toHaveAttribute('inert')
  })
})
