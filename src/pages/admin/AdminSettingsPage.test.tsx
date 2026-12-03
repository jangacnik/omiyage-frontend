import { http, HttpResponse } from 'msw'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Route, Routes, Navigate } from 'react-router-dom'
import { server } from '../../test/server'
import { renderWithProviders } from '../../test/renderWithProviders'
import { AdminSettingsPage } from './AdminSettingsPage'
import { AdminExchangeRatePage } from './AdminExchangeRatePage'
import { AdminShippingRatesPage } from './AdminShippingRatesPage'

const BASE = 'http://localhost:8081'

function renderPage(initialPath = '/admin/settings') {
  return renderWithProviders(
    <Routes>
      <Route path="/admin/settings" element={<AdminSettingsPage />}>
        <Route index element={<Navigate to="/admin/settings/shipping-rates" replace />} />
        <Route path="shipping-rates" element={<AdminShippingRatesPage />} />
        <Route path="exchange-rate" element={<AdminExchangeRatePage />} />
      </Route>
    </Routes>,
    [initialPath],
  )
}

describe('AdminSettingsPage', () => {
  it('shows the shipping rates tab by default and lets an admin switch to the exchange rate', async () => {
    const user = userEvent.setup()
    server.use(
      http.get(`${BASE}/api/admin/shipping-rates`, () => HttpResponse.json([])),
      http.get(`${BASE}/api/admin/exchange-rate`, () => HttpResponse.json({ jpyPerEur: 160 })),
      http.get(`${BASE}/api/admin/exchange-rate/shipping`, () => HttpResponse.json({ shippingJpyPerEur: 150 })),
    )

    renderPage()

    expect(await screen.findByText('No shipping rates configured yet.')).toBeInTheDocument()

    await user.click(screen.getByText('Exchange rate'))

    expect(await screen.findByLabelText('JPY per EUR')).toBeInTheDocument()
  })

  it('deep-links directly to the shipping rates tab', async () => {
    server.use(http.get(`${BASE}/api/admin/shipping-rates`, () => HttpResponse.json([])))

    renderPage('/admin/settings/shipping-rates')

    expect(await screen.findByText('No shipping rates configured yet.')).toBeInTheDocument()
  })
})
