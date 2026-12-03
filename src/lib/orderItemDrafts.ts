import { useState } from 'react'
import type { CreateOrderItemInput } from '../api/orders'
import type { UpdateOrderItemInput } from '../api/adminOrders'
import type { OrderItemDto } from '../types/api'

/** The admin-only status/price/weight PATCH (OrderService.updateItem on the backend) fully
 *  replaces those fields - QuickStatusSelect, BulkEditBar, and
 *  AdminOrderItemEditDialog all touch a subset of {status, actualPrice, soldPrice, weight} and
 *  must carry the rest forward from the item's current values or that PATCH silently wipes them. */
export function preservedItemFields(item: OrderItemDto): Omit<UpdateOrderItemInput, 'status'> {
  return {
    actualPrice: item.actualPrice ?? undefined,
    soldPrice: item.soldPrice ?? undefined,
    weight: item.weight ?? undefined,
  }
}

/** Shared open/justAdded state machine for an "add item to an existing order" panel -
 *  used identically by the member-facing AddItemForm (order detail page) and the admin equivalent,
 *  which otherwise wire up their own mutations and only differ in that. */
export function useAddItemPanelState() {
  const [open, setOpen] = useState(false)
  const [justAdded, setJustAdded] = useState(false)

  function markAdded() {
    setJustAdded(true)
  }

  function close() {
    setOpen(false)
    setJustAdded(false)
  }

  return { open, setOpen, justAdded, setJustAdded, markAdded, close }
}

export interface DraftItem {
  input: CreateOrderItemInput
  displayTitle: string
  imageKey?: string
  isPreorder?: boolean
  expectedReleaseDate?: string | null
}
