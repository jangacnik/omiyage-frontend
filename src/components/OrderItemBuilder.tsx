import { useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import type { UseMutationResult } from '@tanstack/react-query'
import type { CreateOrderItemInput } from '../api/orders'
import { CONDITION_LABELS } from '../lib/orderItemLabels'
import { useAddItemPanelState, type DraftItem } from '../lib/orderItemDrafts'
import { FormSection } from './FormSection'
import { Field } from './Field'
import { ImageDropInput } from './ImageDropInput'
import { PreorderBadge } from './PreorderBadge'
import { QuantityStepper } from './QuantityStepper'
import { ThumbnailImage } from './ThumbnailImage'
import { IconButton } from './IconButton'
import { TrashIcon } from './icons'
import { errorMessage } from '../lib/apiClient'
import { formatMoney } from '../lib/currency'
import type { OrderDto } from '../types/api'

const customItemSchema = z
  .object({
    title: z.string().min(1, 'Enter a title for the item'),
    description: z.string().optional(),
    link: z.string().optional(),
    condition: z.enum(['NEW', 'USED']),
    maxPrice: z.string().optional(),
    quantity: z.string().optional(),
    isPreorder: z.boolean().optional(),
    expectedReleaseDate: z.string().optional(),
  })
  .refine((data) => !data.isPreorder || !!data.expectedReleaseDate, {
    message: 'Enter the expected release date for a preorder',
    path: ['expectedReleaseDate'],
  })

type CustomItemForm = z.infer<typeof customItemSchema>

export function CustomItemForm({
  onAdd,
  defaultValues,
  submitLabel = 'Add item',
}: {
  /** May reject (e.g. RequestCustomItemPage's onAdd submits straight to the backend) - onSubmit
   *  below only resets the form once this actually resolves, so a failed submission leaves the
   *  member's edits in place to retry instead of silently reverting to defaultValues. */
  onAdd: (item: DraftItem) => void | Promise<unknown>
  /** Prefill from a catalog listing - e.g. "Request with different price or condition" starts
   *  from that item's own title/description/link/price instead of a blank form. */
  defaultValues?: Partial<CustomItemForm> & { imageKey?: string }
  submitLabel?: string
}) {
  const [imageKey, setImageKey] = useState<string | undefined>(defaultValues?.imageKey)
  const [uploading, setUploading] = useState(false)
  // A double tap can fire a second submit before the first one's re-render disables the button.
  const submitting = useRef(false)
  // Bumped on every successful add to force ImageDropInput to remount - a caller that keeps this
  // form open across multiple adds (AddItemForm, AdminAddItemForm) never unmounts it itself, and
  // ImageDropInput only seeds its preview once from a mount-time prop, so without a fresh key the
  // just-added photo's preview would silently linger for the next item.
  const [photoResetKey, setPhotoResetKey] = useState(0)
  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CustomItemForm>({
    resolver: zodResolver(customItemSchema),
    defaultValues: { condition: 'NEW', quantity: '1', ...defaultValues },
  })
  const isPreorder = useWatch({ control, name: 'isPreorder' })
  const quantity = Number(useWatch({ control, name: 'quantity' })) || 1

  async function onSubmit(data: CustomItemForm) {
    if (submitting.current) return
    submitting.current = true
    try {
      await onAdd({
        input: {
          title: data.title,
          description: data.description,
          link: data.link || undefined,
          condition: data.condition,
          // Max price is always EUR - fixed by policy, not a per-item choice.
          currency: 'EUR',
          maxPrice: data.maxPrice ? Number(data.maxPrice) : undefined,
          quantity: data.quantity ? Number(data.quantity) : 1,
          imageKey,
          isPreorder: data.isPreorder,
          expectedReleaseDate: data.isPreorder ? data.expectedReleaseDate : undefined,
        },
        displayTitle: data.title,
        imageKey,
        isPreorder: data.isPreorder,
        expectedReleaseDate: data.isPreorder ? data.expectedReleaseDate : null,
      })
    } catch {
      // A caller whose onAdd submits straight to the backend (RequestCustomItemPage) surfaces its
      // own error via its mutation's isError - don't clear what the member typed so they can retry.
      return
    } finally {
      submitting.current = false
    }
    reset()
    setImageKey(undefined)
    setPhotoResetKey((k) => k + 1)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card flex flex-col gap-3">
      <FormSection title="Basics">
        <Field label="Title" error={errors.title?.message}>
          <input className="field-input" {...register('title')} />
        </Field>
        <Field label="Link to store page" hint="Optional">
          <input type="url" className="field-input" {...register('link')} />
        </Field>
        <ImageDropInput
          key={photoResetKey}
          label="Photo"
          initialImageKey={defaultValues?.imageKey}
          onUploaded={setImageKey}
          onUploadingChange={setUploading}
        />
      </FormSection>
      <FormSection title="Pricing">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Field label="Max price" hint="Optional - in EUR" className="sm:flex-1">
            <input type="number" step="0.01" inputMode="decimal" className="field-input" {...register('maxPrice')} />
          </Field>
          <Field label="Qty" className="sm:w-32">
            <QuantityStepper quantity={quantity} onChange={(q) => setValue('quantity', String(q))} label="Quantity" />
          </Field>
        </div>
      </FormSection>
      <FormSection title="Details">
        <Field label="Condition" className="sm:w-40">
          <select {...register('condition')} className="field-input">
            <option value="NEW">New</option>
            <option value="USED">Used</option>
          </select>
        </Field>
        <label className="flex min-h-11 items-center gap-2 text-sm text-ink/80">
          <input type="checkbox" {...register('isPreorder')} />
          This is a preorder
        </label>
        {isPreorder && (
          <Field label="Expected release date" error={errors.expectedReleaseDate?.message}>
            <input type="date" className="field-input sm:w-48" {...register('expectedReleaseDate')} />
          </Field>
        )}
        <Field label="Description" hint="Optional">
          <textarea className="field-input" {...register('description')} />
        </Field>
      </FormSection>
      <button type="submit" className="btn-primary self-start" disabled={uploading || isSubmitting}>
        {submitLabel}
      </button>
    </form>
  )
}

/** Item builder for a new order: the items added so far, then the form for the next one. Shared by
 *  the member's new-request page and the admin's create-order-for-user form. */
export function OrderItemBuilder({
  items,
  onAdd,
  onRemove,
  onUpdateQuantity,
}: {
  items: DraftItem[]
  onAdd: (item: DraftItem) => void
  onRemove: (index: number) => void
  onUpdateQuantity: (index: number, quantity: number) => void
}) {
  return (
    <div className="flex flex-col gap-4">
      {items.length > 0 && (
        <ul className="flex flex-col gap-2">
          {items.map((item, index) => (
            <li key={index} className="card flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:justify-between">
              <span className="flex items-center gap-3">
                <ThumbnailImage imageKey={item.imageKey} className="h-10 w-10 shrink-0 rounded-lg" />
                <span className="flex flex-col">
                  <span className="text-sm text-ink/80">{item.displayTitle}</span>
                  <span className="text-xs text-muted">
                    {item.input.condition && `${CONDITION_LABELS[item.input.condition]} · `}
                    {item.input.maxPrice != null ? `max ${formatMoney(item.input.maxPrice, 'EUR')}` : 'no max price set'}
                  </span>
                </span>
                {item.isPreorder && <PreorderBadge expectedReleaseDate={item.expectedReleaseDate ?? null} />}
              </span>
              <span className="flex items-center gap-2 self-end sm:self-auto">
                <QuantityStepper
                  quantity={item.input.quantity ?? 1}
                  onChange={(quantity) => onUpdateQuantity(index, quantity)}
                  label={`Quantity for ${item.displayTitle}`}
                />
                <IconButton variant="danger" label="Remove" onClick={() => onRemove(index)} icon={<TrashIcon size={14} />} />
              </span>
            </li>
          ))}
        </ul>
      )}

      <CustomItemForm onAdd={onAdd} />
    </div>
  )
}

/** "Add item to an existing order" panel - used identically by the member-facing order detail page
 *  and the admin equivalent, which only differ in which mutation hook they call. */
export function AddItemPanel({
  orderId,
  useAddMutation,
}: {
  orderId: string
  useAddMutation: () => UseMutationResult<OrderDto, Error, CreateOrderItemInput & { orderId: string }>
}) {
  const panel = useAddItemPanelState()
  const addItem = useAddMutation()

  if (!panel.open) {
    return (
      <button type="button" className="btn-secondary self-start" onClick={() => panel.setOpen(true)}>
        Add item
      </button>
    )
  }

  function add(draft: DraftItem) {
    panel.setJustAdded(false)
    addItem.mutate(
      { orderId, ...draft.input },
      // Stay open on success - adding several items shouldn't mean reopening this panel once per item.
      { onSuccess: panel.markAdded },
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <CustomItemForm onAdd={add} />

      {panel.justAdded && !addItem.isPending && <p className="text-sm font-medium text-forest">Item added.</p>}

      <button type="button" className="btn-secondary self-start px-3 py-1.5 text-sm" onClick={panel.close}>
        Done
      </button>
      {addItem.isError && <p className="error-text">{errorMessage(addItem.error, 'Could not add item.')}</p>}
    </div>
  )
}
