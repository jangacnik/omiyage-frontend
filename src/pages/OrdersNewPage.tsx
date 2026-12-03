import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCreateOrder } from '../api/orders'
import { errorMessage } from '../lib/apiClient'
import { ButtonSpinner } from '../components/Spinner'
import { CustomItemForm, DraftItemList } from '../components/OrderItemBuilder'
import type { DraftItem } from '../lib/orderItemDrafts'
import { useRequestDraft } from '../lib/requestDraft'
import { Field } from '../components/Field'

const ITEM_FORM_ID = 'new-request-item'
const SEND = 'send'
const ADD_ANOTHER = 'add'

export function OrdersNewPage() {
  const { draft, setDraft, clear } = useRequestDraft()
  const [busy, setBusy] = useState(false)
  const createOrder = useCreateOrder()
  const navigate = useNavigate()
  const { items, nickname } = draft

  // Rejects on failure so the item form keeps what was typed; the error renders below.
  async function send(extra?: DraftItem) {
    const all = extra ? [...items, extra] : items
    const order = await createOrder.mutateAsync({ items: all.map((item) => item.input), nickname: nickname.trim() || undefined })
    clear()
    navigate(`/orders/${order.id}`, { state: { justSent: true } })
  }

  function handleItem(item: DraftItem, intent?: string) {
    if (intent === SEND) return send(item)
    setDraft((current) => ({ ...current, items: [...current.items, item] }))
  }

  // Send with the item form left empty just sends what was already added.
  function handleBlankSubmit(intent?: string) {
    if (intent !== SEND || items.length === 0) return false
    send().catch(() => undefined)
    return true
  }

  function updateItems(update: (current: DraftItem[]) => DraftItem[]) {
    setDraft((current) => ({ ...current, items: update(current.items) }))
  }

  const sending = createOrder.isPending

  return (
    <div className="mx-auto w-full max-w-2xl">
      <h1 className="page-title">New request</h1>
      <p className="mb-4 mt-1 text-sm text-muted">Tell us what you'd like from Japan. One request can hold as many items as you want.</p>

      {items.length > 0 && (
        <section aria-labelledby="request-items" className="mb-4">
          <h2 id="request-items" className="mb-2 text-sm font-semibold text-ink">
            In this request ({items.length})
          </h2>
          <DraftItemList
            items={items}
            onRemove={(index) => updateItems((current) => current.filter((_, i) => i !== index))}
            onUpdateQuantity={(index, quantity) =>
              updateItems((current) => current.map((item, i) => (i === index ? { ...item, input: { ...item.input, quantity } } : item)))
            }
          />
        </section>
      )}

      <h2 className="mb-2 text-sm font-semibold text-ink">{items.length === 0 ? 'What would you like?' : 'Add another item'}</h2>
      <CustomItemForm
        id={ITEM_FORM_ID}
        showSubmit={false}
        onAdd={handleItem}
        onBlankSubmit={handleBlankSubmit}
        onBusyChange={setBusy}
      />

      <Field label="Request name" optional hint="Helps you tell your requests apart, e.g. “Birthday gifts”." className="mt-4">
        <input
          className="field-input"
          value={nickname}
          onChange={(e) => setDraft((current) => ({ ...current, nickname: e.target.value }))}
          autoComplete="off"
        />
      </Field>

      {/* Stays in reach at the bottom of the screen on phones while scrolling the form. */}
      <div className="sticky bottom-0 z-10 -mx-4 mt-4 border-t border-mist bg-paper/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
        <div className="flex gap-2">
          <button type="submit" form={ITEM_FORM_ID} value={ADD_ANOTHER} className="btn-secondary flex-1 sm:flex-none" disabled={busy || sending}>
            Add another item
          </button>
          <button type="submit" form={ITEM_FORM_ID} value={SEND} className="btn-primary flex-1 sm:ml-auto sm:flex-none" disabled={busy || sending}>
            {sending ? (
              <>
                <ButtonSpinner /> Sending
              </>
            ) : (
              'Send request'
            )}
          </button>
        </div>
        {createOrder.isError && (
          <p role="alert" className="error-text mt-2">
            {errorMessage(createOrder.error, 'Could not send your request. Please try again.')}
          </p>
        )}
      </div>
    </div>
  )
}
