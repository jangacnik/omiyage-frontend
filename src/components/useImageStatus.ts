import { useCallback, useState } from 'react'

export type ImageStatus = 'loading' | 'loaded' | 'error'

/** Load state of one `<img>` source; resets when `src` changes. Spread `imgProps` on the image.
 *  The ref catches images already in the browser cache, which can finish before React's onLoad. */
export function useImageStatus(src: string | undefined) {
  const [result, setResult] = useState<{ src: string; status: ImageStatus } | null>(null)
  const status: ImageStatus = result && result.src === src ? result.status : 'loading'

  const markLoaded = useCallback(() => src && setResult({ src, status: 'loaded' }), [src])
  const markFailed = useCallback(() => src && setResult({ src, status: 'error' }), [src])
  const ref = useCallback(
    (img: HTMLImageElement | null) => {
      if (img?.complete && img.naturalWidth > 0) markLoaded()
    },
    [markLoaded],
  )

  return { status, imgProps: { ref, onLoad: markLoaded, onError: markFailed } }
}
