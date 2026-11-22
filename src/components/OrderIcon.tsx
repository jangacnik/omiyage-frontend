import { BASE_URL } from '../lib/apiClient'
import { useImageStatus } from './useImageStatus'

/** Square icon for an order: the first item's image, or an empty placeholder box when it has none.
 *  Pulses while the image loads. */
export function OrderIcon({ iconUrl }: { iconUrl?: string | null }) {
  const src = iconUrl ? `${BASE_URL}${iconUrl}` : undefined
  const { status, imgProps } = useImageStatus(src)
  const loading = src && status === 'loading'
  return (
    <div
      className={`h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-mist ${loading ? 'animate-pulse motion-reduce:animate-none' : ''}`}
      data-testid="order-icon"
    >
      {src && status !== 'error' && (
        <img
          {...imgProps}
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          className={`h-full w-full object-contain ${loading ? 'invisible' : ''}`}
        />
      )}
    </div>
  )
}
