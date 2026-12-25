export type AppRouter = {
  back: () => void
  forward: () => void
  push: (to: string) => unknown
  replace: (to: string) => unknown
}

export type AppShortcutAction =
  | { type: 'back' }
  | { type: 'forward' }
  | { type: 'focus-search' }
  | { type: 'reload' }
  | { type: 'navigate'; to: string; replace?: boolean }

type ShortcutEvent = Pick<
  KeyboardEvent,
  'altKey' | 'code' | 'ctrlKey' | 'key' | 'metaKey' | 'shiftKey'
>

export function flashcardSetIdFromPath(path: string): string | null {
  const fullscreenMatch = path.match(/^\/set\/(.+)-(?:flashcards|learn|match|test|chat)\/?$/)
  if (fullscreenMatch?.[1]) return fullscreenMatch[1]

  const setMatch = path.match(/^\/set\/([^/]+)(?:\/(?:edit|results))?\/?$/)
  return setMatch?.[1] ?? null
}

function parentSetFromSubpage(path: string, published = false): string | null {
  const match = path.match(/^\/set\/([^/]+)\/(edit|results)\/?$/)
  if (!match) return null
  const collection = published && match[2] === 'edit' ? '/public-sets' : '/set'
  return collection + '/' + match[1]
}

export function fallbackBackTarget(path: string): string {
  const fullscreenMatch = path.match(/^\/(set|study-guide)\/(.+)-(?:flashcards|learn|match|test|chat)\/?$/)
  if (fullscreenMatch?.[1] && fullscreenMatch[2]) {
    return `/${fullscreenMatch[1]}/${fullscreenMatch[2]}`
  }

  return parentSetFromSubpage(path) ?? '/'
}

export function hasInAppBackEntry(historyState: unknown): boolean {
  if (!historyState || typeof historyState !== 'object') return false
  const back = (historyState as { back?: unknown }).back
  return typeof back === 'string' && back.startsWith('/')
}

export function navigateBack(
  router: AppRouter,
  path: string,
  historyState: unknown,
  { published = false }: { published?: boolean } = {},
) {
  if (/^\/set\/[^/]+-(?:flashcards|learn|match|test|chat)\/?$/.test(path)) {
    const previous = (historyState as { back?: unknown } | null)?.back
    if (typeof previous === 'string' && previous.split('?')[0] === fallbackBackTarget(path)) {
      router.back()
      return
    }
    void router.push(fallbackBackTarget(path))
    return
  }

  if (hasInAppBackEntry(historyState)) {
    router.back()
    return
  }

  const parentSet = parentSetFromSubpage(path, published)
  if (parentSet) {
    // Don't leave the directly opened subpage behind the parent in history.
    void router.replace(parentSet)
    return
  }

  void router.push(fallbackBackTarget(path))
}

export function shouldPreventFullscreenExit(event: ShortcutEvent): boolean {
  return event.key === 'Escape'
    && !event.altKey
    && !event.ctrlKey
    && !event.metaKey
    && !event.shiftKey
}

export function resolveAppShortcut(
  event: ShortcutEvent,
  path: string,
  isDesktop = false,
): AppShortcutAction | null {
  const setId = flashcardSetIdFromPath(path)

  if (event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && setId) {
    if (event.code === 'Digit1') {
      return { type: 'navigate', to: `/set/${setId}?mode=flashcards`, replace: true }
    }
    if (event.code === 'Digit2') {
      return { type: 'navigate', to: `/set/${setId}?mode=learn`, replace: true }
    }
    if (event.code === 'Digit3') {
      return { type: 'navigate', to: `/set/${setId}?mode=chat`, replace: true }
    }
    if (event.code === 'Digit4') {
      return { type: 'navigate', to: `/set/${setId}?mode=match`, replace: true }
    }
    if (event.code === 'Digit5') {
      return { type: 'navigate', to: `/study-guide/${setId}`, replace: true }
    }
  }

  const primary = event.metaKey || event.ctrlKey
  if (event.key === '/' && !primary && !event.altKey && !event.shiftKey) {
    return { type: 'focus-search' }
  }
  if (!primary) return null

  if (!event.altKey && !event.shiftKey && event.key.toLowerCase() === 'r') {
    return { type: 'reload' }
  }

  if (!event.altKey && !event.shiftKey && (event.key === '[' || event.key === 'ArrowLeft')) {
    return { type: 'back' }
  }

  if (!event.altKey && !event.shiftKey && (event.key === ']' || event.key === 'ArrowRight')) {
    return { type: 'forward' }
  }

  if (!event.altKey && !event.shiftKey && event.key === ',') {
    return { type: 'navigate', to: '/settings' }
  }

  if (isDesktop && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'l') {
    return { type: 'focus-search' }
  }

  if (!event.altKey && !event.shiftKey && event.key.toLowerCase() === 'e') {
    return setId ? { type: 'navigate', to: `/set/${setId}/edit` } : null
  }


  return null
}

export async function openStudyFromLibraryCard(
  event: MouseEvent,
  router: Pick<AppRouter, 'push'>,
  setPath: string,
  studyPath: string,
) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  await router.push(setPath)
  await router.push(studyPath)
}
