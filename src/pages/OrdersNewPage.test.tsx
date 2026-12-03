import { http, HttpResponse } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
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

describe('OrdersNewPage', () => {
  it('adds a custom item via the form and submits the order', async () => {
    const user = userEvent.setup()
    let capturedBody: unknown = null
    server.use(
      http.post(`${BASE}/api/orders`, async ({ request }) => {
        capturedBody = await request.json()
        return HttpResponse.json({ id: 'new-order-id', status: 'REQUESTED' } as Partial<OrderDto>, { status: 201 })
      }),
    )

    renderPage(['/orders/new'])

    await user.type(screen.getByLabelText('Title'), 'Ghibli museum ticket')
    await user.type(screen.getByLabelText('Max price'), '2000')
    await user.click(screen.getByText('Add item'))

    expect(await screen.findByText(/Ghibli museum ticket/)).toBeInTheDocument()

    await user.click(screen.getByText('Submit request'))

    await waitFor(() => expect(screen.getByText('order detail page')).toBeInTheDocument())
    // Max price is always EUR now - fixed by policy, no currency picker in this form anymore.
    expect(capturedBody).toMatchObject({
      items: [{ title: 'Ghibli museum ticket', condition: 'NEW', currency: 'EUR', maxPrice: 2000 }],
    })
  })

  it('clears the item form for the next item after adding one', async () => {
    const user = userEvent.setup()

    renderPage(['/orders/new'])

    await user.type(screen.getByLabelText('Title'), 'Ghibli museum ticket')
    await user.click(screen.getByText('Add item'))

    expect(await screen.findByText(/Ghibli museum ticket/)).toBeInTheDocument()
    expect(screen.getByLabelText('Title')).toHaveValue('')
  })

  it('sends the entered nickname when submitting', async () => {
    const user = userEvent.setup()
    let capturedBody: unknown = null
    server.use(
      http.post(`${BASE}/api/orders`, async ({ request }) => {
        capturedBody = await request.json()
        return HttpResponse.json({ id: 'new-order-id', status: 'REQUESTED' } as Partial<OrderDto>, { status: 201 })
      }),
    )

    renderPage(['/orders/new'])

    await user.type(screen.getByLabelText('Order name'), "Grandma's gifts")
    await user.type(screen.getByLabelText('Title'), 'Ghibli museum ticket')
    await user.click(screen.getByText('Add item'))
    await user.click(screen.getByText('Submit request'))

    await waitFor(() => expect(capturedBody).toMatchObject({ nickname: "Grandma's gifts" }))
  })

  it('omits nickname when left blank', async () => {
    const user = userEvent.setup()
    let capturedBody: unknown = null
    server.use(
      http.post(`${BASE}/api/orders`, async ({ request }) => {
        capturedBody = await request.json()
        return HttpResponse.json({ id: 'new-order-id', status: 'REQUESTED' } as Partial<OrderDto>, { status: 201 })
      }),
    )

    renderPage(['/orders/new'])

    await user.type(screen.getByLabelText('Title'), 'Ghibli museum ticket')
    await user.click(screen.getByText('Add item'))
    await user.click(screen.getByText('Submit request'))

    await waitFor(() => expect(capturedBody).toMatchObject({ items: [{ title: 'Ghibli museum ticket' }] }))
    expect((capturedBody as { nickname?: string }).nickname).toBeUndefined()
  })

  it('shows an error and stays on the page when submitting fails', async () => {
    const user = userEvent.setup()
    server.use(http.post(`${BASE}/api/orders`, () => HttpResponse.json({ error: 'One of the items could not be requested.' }, { status: 500 })))

    renderPage(['/orders/new'])
    await user.type(screen.getByLabelText('Title'), 'Ghibli museum ticket')
    await user.click(screen.getByText('Add item'))
    await user.click(screen.getByText('Submit request'))

    expect(await screen.findByText('One of the items could not be requested.')).toBeInTheDocument()
    expect(screen.getByLabelText('Order name')).toBeInTheDocument()
  })

})
