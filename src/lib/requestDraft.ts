import { useEffect, useState } from 'react'
import type { DraftItem } from './orderItemDrafts'

const STORAGE_KEY = 'omiyage.requestDraft'

interface RequestDraft {
  items: DraftItem[]
  nickname: string
}

const EMPTY: RequestDraft = { items: [], nickname: '' }

function load(): RequestDraft {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY)
    return stored ? { ...EMPTY, ...JSON.parse(stored) } : EMPTY
  } catch {
    return EMPTY
  }
}

/** The not-yet-sent request, kept for the browser tab's session so following a nav link (or a
 *  reload) doesn't throw away the items already added. */
export function useRequestDraft() {
  const [draft, setDraft] = useState<RequestDraft>(load)

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft))
    } catch {
      // Storage unavailable - the draft just doesn't survive leaving the page.
    }
  }, [draft])

  function clear() {
    setDraft(EMPTY)
    try {
      sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      // Storage unavailable - nothing to clear.
    }
  }

  return { draft, setDraft, clear }
}
