import type { ReactNode } from 'react'

/** Thumbnail-left, info-right layout for a "one item, full details" view (OrderItemCard). */
export function ItemCardShell({
  thumbnail,
  children,
  actions,
}: {
  thumbnail: ReactNode
  children: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      {thumbnail}
      <div className="min-w-0 flex-1">{children}</div>
      {actions && <div className="flex flex-wrap items-center gap-2 sm:w-auto sm:shrink-0">{actions}</div>}
    </div>
  )
}
