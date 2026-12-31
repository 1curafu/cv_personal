/**
 * The hash of the address without the router's stutter: after a prefetched link with a hash
 * Next can write it twice (`/en#desk#desk`). Returns '' when there is none.
 */
export const pageHash = (hash: string): string => {
  const first = hash.split('#').filter(Boolean)[0]
  return first ? `#${first}` : ''
}

type State = Record<string, unknown> | null

let route: State = null

/**
 * Remembers the router's state of this page. A plain `#chapter` link makes a history entry
 * without it, and Back to such an entry changes the address but not the page.
 */
export function rememberRoute() {
  const s = history.state as State
  if (s?.__NA) route = s
}

/** Changes the address or adds to this history entry, always with the router's state in it. */
export function amendEntry(extra: Record<string, unknown>, hash = location.hash) {
  try {
    history.replaceState({ ...route, ...(history.state as State), ...extra }, '', location.pathname + location.search + hash)
  } catch {}
}

export const setHash = (hash: string) => amendEntry({}, hash)
