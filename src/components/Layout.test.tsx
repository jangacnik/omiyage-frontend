import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import { renderWithProviders } from '../test/renderWithProviders'
import { useAuthStore } from '../store/authStore'
import { makeFakeToken } from '../test/fakeJwt'
import { Layout } from './Layout'

const futureExp = Math.floor(Date.now() / 1000) + 3600

function renderLayout(path = '/orders') {
  return renderWithProviders(
    <Routes>
      <Route element={<Layout />}>
        <Route path="/orders" element={<div>orders page</div>} />
        <Route path="/orders/new" element={<div>new request page</div>} />
        <Route path="/profile" element={<div>profile page</div>} />
      </Route>
    </Routes>,
    [path],
  )
}

describe('Layout account menu', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('omiyage.onboarding.dismissed', '1')
    const token = makeFakeToken({ sub: 'u1', nickname: 'bob', role: 'USER', exp: futureExp })
    useAuthStore.getState().login(token)
  })

  it('keeps Profile and Log out collapsed under the nickname until opened', () => {
    renderLayout()

    const summary = screen.getByText('bob')
    const details = summary.closest('details') as HTMLDetailsElement
    expect(details.open).toBe(false)
  })

  it('opens Profile and Log out from a dropdown under the nickname', async () => {
    const user = userEvent.setup()
    renderLayout()

    await user.click(screen.getByText('bob'))

    expect(screen.getByRole('link', { name: 'Profile' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument()
  })

  it('logs out and navigates to Profile from the dropdown, closing it after', async () => {
    const user = userEvent.setup()
    renderLayout()

    const summary = screen.getByText('bob')
    const details = summary.closest('details') as HTMLDetailsElement

    await user.click(summary)
    await user.click(screen.getByRole('link', { name: 'Profile' }))

    expect(await screen.findByText('profile page')).toBeInTheDocument()
    expect(details.open).toBe(false)
  })

  it('closes the dropdown after logging out', async () => {
    const user = userEvent.setup()
    renderLayout()

    const summary = screen.getByText('bob')
    const details = summary.closest('details') as HTMLDetailsElement

    await user.click(summary)
    await user.click(screen.getByRole('button', { name: 'Log out' }))

    expect(details.open).toBe(false)
  })
})

describe('Layout navigation', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('omiyage.onboarding.dismissed', '1')
  })

  it('highlights only New request on the new request page', () => {
    useAuthStore.getState().login(makeFakeToken({ sub: 'u1', nickname: 'bob', role: 'USER', exp: futureExp }))
    renderLayout('/orders/new')

    expect(screen.getAllByRole('link', { name: 'New request' })[0]).toHaveClass('nav-link-active')
    expect(screen.getAllByRole('link', { name: 'My requests' })[0]).not.toHaveClass('nav-link-active')
  })

  it('links customers to a new request and lets them skip to content', () => {
    useAuthStore.getState().login(makeFakeToken({ sub: 'u1', nickname: 'bob', role: 'USER', exp: futureExp }))
    renderLayout()

    expect(screen.getAllByRole('link', { name: 'New request' })[0]).toHaveAttribute('href', '/orders/new')
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main')
  })

  it('shows Profile and Log out inline in the mobile menu', async () => {
    const user = userEvent.setup()
    useAuthStore.getState().login(makeFakeToken({ sub: 'u1', nickname: 'bob', role: 'USER', exp: futureExp }))
    renderLayout()

    await user.click(screen.getByRole('button', { name: 'Open menu' }))

    expect(screen.getAllByRole('link', { name: 'Profile' })).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Log out' })).toHaveLength(2)
  })
})
