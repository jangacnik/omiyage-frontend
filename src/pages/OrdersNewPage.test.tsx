import { http, HttpResponse } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import { server } from '../test/server'
import { renderWithProviders } from '../test/renderWithProviders'
import { OrdersNewPage } from './OrdersNewPage'
import type { OrderDto } from '../types/api'

const BASE = 'http://localhost:8081'

function renderPage(initialEntries: string[]) {
  return renderWithProviders(
    <Routes>
      <Route path="/orders/new" element={<OrdersNewPage />} />
      <Route path="/orders/:id" element={<div>order detail page</div>} />
    </Routes>,
    initialEntries,
  )
}

function captureOrders() {
  const bodies: unknown[] = []
  server.use(
    http.post(`${BASE}/api/orders`, async ({ request }) => {
      bodies.push(await request.json())
      return HttpResponse.json({ id: 'new-order-id', status: 'REQUESTED' } as Partial<OrderDto>, { status: 201 })
    }),
  )
  return bodies
}

describe('OrdersNewPage', () => {
  beforeEach(() => sessionStorage.clear())

  it('sends a single item in one step', async () => {
    const user = userEvent.setup()
    const bodies = captureOrders()

    renderPage(['/orders/new'])

    await user.type(screen.getByLabelText('Title'), 'Ghibli museum ticket')
    await user.type(screen.getByLabelText(/^Max price/), '2000')
    await user.click(screen.getByRole('button', { name: 'Send request' }))

    await waitFor(() => expect(screen.getByText('order detail page')).toBeInTheDocument())
    // Max price is always EUR now - fixed by policy, no currency picker in this form anymore.
    expect(bodies).toMatchObject([{ items: [{ title: 'Ghibli museum ticket', condition: 'NEW', currency: 'EUR', maxPrice: 2000 }] }])
  })

  it('collects several items and sends them together', async () => {
    const user = userEvent.setup()
    const bodies = captureOrders()

    renderPage(['/orders/new'])

    await user.type(screen.getByLabelText('Title'), 'Ghibli museum ticket')
    await user.click(screen.getByRole('button', { name: 'Add another item' }))

    expect(await screen.findByText('In this request (1)')).toBeInTheDocument()
    expect(screen.getByLabelText('Title')).toHaveValue('')

    // The form clears itself with a native form.reset(), which user-event's value tracking misses.
    await user.clear(screen.getByLabelText('Title'))
    await user.type(screen.getByLabelText('Title'), 'Kit Kat matcha')
    await user.click(screen.getByText('Used'))
    await user.click(screen.getByRole('button', { name: 'Send request' }))

    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).toMatchObject({ items: [{ title: 'Ghibli museum ticket', condition: 'NEW' }, { title: 'Kit Kat matcha', condition: 'USED' }] })
  })

  it('sends the items already added when the form is left empty', async () => {
    const user = userEvent.setup()
    const bodies = captureOrders()

    renderPage(['/orders/new'])

    await user.type(screen.getByLabelText('Title'), 'Ghibli museum ticket')
    await user.click(screen.getByRole('button', { name: 'Add another item' }))
    await screen.findByText('In this request (1)')
    await user.click(screen.getByRole('button', { name: 'Send request' }))

    await waitFor(() => expect(bodies).toMatchObject([{ items: [{ title: 'Ghibli museum ticket' }] }]))
  })

  it('asks for an item name instead of sending an empty request', async () => {
    const user = userEvent.setup()
    const bodies = captureOrders()

    renderPage(['/orders/new'])
    await user.click(screen.getByRole('button', { name: 'Send request' }))

    expect(await screen.findByText("Tell us which item you'd like")).toBeInTheDocument()
    expect(bodies).toHaveLength(0)
  })

  it('keeps added items when the member leaves and comes back', async () => {
    const user = userEvent.setup()

    const first = renderPage(['/orders/new'])
    await user.type(screen.getByLabelText('Title'), 'Ghibli museum ticket')
    await user.click(screen.getByRole('button', { name: 'Add another item' }))
    await screen.findByText('In this request (1)')
    first.unmount()

    renderPage(['/orders/new'])

    expect(screen.getByText('In this request (1)')).toBeInTheDocument()
    expect(screen.getByText('Ghibli museum ticket')).toBeInTheDocument()
  })

  it('sends the entered request name', async () => {
    const user = userEvent.setup()
    const bodies = captureOrders()

    renderPage(['/orders/new'])

    await user.type(screen.getByLabelText(/^Request name/), "Grandma's gifts")
    await user.type(screen.getByLabelText('Title'), 'Ghibli museum ticket')
    await user.click(screen.getByRole('button', { name: 'Send request' }))

    await waitFor(() => expect(bodies).toMatchObject([{ nickname: "Grandma's gifts" }]))
  })

  it('omits the request name when left blank', async () => {
    const user = userEvent.setup()
    const bodies = captureOrders()

    renderPage(['/orders/new'])

    await user.type(screen.getByLabelText('Title'), 'Ghibli museum ticket')
    await user.click(screen.getByRole('button', { name: 'Send request' }))

    await waitFor(() => expect(bodies).toHaveLength(1))
    expect((bodies[0] as { nickname?: string }).nickname).toBeUndefined()
  })

  it('shows an error and keeps what was typed when sending fails', async () => {
    const user = userEvent.setup()
    server.use(http.post(`${BASE}/api/orders`, () => HttpResponse.json({ error: 'One of the items could not be requested.' }, { status: 500 })))

    renderPage(['/orders/new'])
    await user.type(screen.getByLabelText('Title'), 'Ghibli museum ticket')
    await user.click(screen.getByRole('button', { name: 'Send request' }))

    expect(await screen.findByText('One of the items could not be requested.')).toBeInTheDocument()
    expect(screen.getByLabelText('Title')).toHaveValue('Ghibli museum ticket')
  })
})
