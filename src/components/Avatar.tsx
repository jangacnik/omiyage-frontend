import { mediaUrl } from '../lib/media'
import { useImageStatus } from './useImageStatus'

const SIZE_CLASSES = { sm: 'h-6 w-6 text-xs', md: 'h-9 w-9 text-sm', lg: 'h-16 w-16 text-xl' } as const

/** Small circular avatar shown next to a nickname - falls back to the nickname's first letter
 *  on a flat mist background when no avatar image has been set or it fails to load; pulses
 *  while the image loads. */
export function Avatar({
  imageKey,
  nickname,
  size = 'sm',
}: {
  imageKey?: string | null
  nickname: string
  size?: keyof typeof SIZE_CLASSES
}) {
  const sizeClass = SIZE_CLASSES[size]
  const src = imageKey ? mediaUrl(imageKey) : undefined
  const { status, imgProps } = useImageStatus(src)

  if (!src || status === 'error') {
    return (
      <span
        className={`flex shrink-0 items-center justify-center rounded-full bg-mist font-medium text-muted ${sizeClass}`}
        aria-hidden="true"
      >
        {nickname.charAt(0).toUpperCase()}
      </span>
    )
  }

  const loading = status === 'loading'
  return (
    <span className={`block shrink-0 overflow-hidden rounded-full bg-mist ${loading ? 'animate-pulse motion-reduce:animate-none' : ''} ${sizeClass}`}>
      <img
        {...imgProps}
        src={src}
        alt={`${nickname}'s avatar`}
        className={`h-full w-full object-cover ${loading ? 'invisible' : ''}`}
      />
    </span>
  )
}
