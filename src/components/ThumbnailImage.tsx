import { mediaUrl } from '../lib/media'
import { ImageIcon } from './icons'
import { useImageStatus } from './useImageStatus'

/** A thumbnail box that always fills its allotted space: the image sits centered on a flat
 *  background, uncropped. `className` controls the box's size/shape (e.g. `h-20 w-20 rounded-lg`),
 *  same as a plain `<img>` would have been sized before. Pulses while the image loads and shows
 *  a placeholder icon when there is no image or it fails to load. */
export function ThumbnailImage({
  imageKey,
  alt = '',
  className = '',
}: {
  imageKey?: string | null
  alt?: string
  className?: string
}) {
  const src = imageKey ? mediaUrl(imageKey) : undefined
  const { status, imgProps } = useImageStatus(src)
  const loading = src && status === 'loading'
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-mist text-muted ${loading ? 'animate-pulse motion-reduce:animate-none' : ''} ${className}`}
    >
      {src && status !== 'error' ? (
        <img
          {...imgProps}
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          className={`h-full w-full object-contain ${loading ? 'invisible' : ''}`}
        />
      ) : (
        <span data-testid="thumbnail-placeholder">
          <ImageIcon size={20} />
        </span>
      )}
      {loading && <span data-testid="thumbnail-loading" className="sr-only">Loading image</span>}
    </div>
  )
}
