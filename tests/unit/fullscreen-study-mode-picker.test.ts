import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

function source(path: string) {
  return readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8')
}

describe('fullscreen study mode picker', () => {
  it('is shared by every fullscreen study route with the correct active mode', () => {
    const routes = [
      ['flashcards', '../../app/pages/set/[id]-flashcards.vue'],
      ['learn', '../../app/pages/set/[id]-learn.vue'],
      ['match', '../../app/pages/set/[id]-match.vue'],
      ['chat', '../../app/pages/set/[id]-chat.vue'],
    ] as const

    for (const [mode, path] of routes) {
      expect(source(path)).toContain(`fullscreen-mode="${mode}"`)
    }
    expect(source('../../app/components/study/SetViewer.vue')).toContain('<FullscreenStudyModePicker :mode="fullscreenMode"')
    expect(source('../../app/pages/set/[id]-test.vue')).toContain('<FullscreenStudyModePicker mode="test"')
  })

  it('renders responsive choices and preserves the current query', () => {
    const picker = source('../../app/components/study/FullscreenStudyModePicker.vue')

    expect(picker.replaceAll('"', "'")).toContain("'flashcards' | 'learn' | 'match' | 'test' | 'chat'")
    expect(picker).toContain("query: { ...route.query }")
    expect(picker).toContain(':aria-controls="open ? menuId : undefined"')
    expect(picker).toContain('class="desktop-modes"')
    expect(picker).toContain('{{ currentLabel }}')
  })

  it('routes Test mode switches through the existing quit confirmation', () => {
    const testPage = source('../../app/pages/set/[id]-test.vue')

    expect(testPage).toContain('@select="requestStudyMode"')
    expect(testPage).toContain('pendingTestExit.value = "mode"')
    expect(testPage).toContain('await router.push(pendingStudyModePath.value)')
  })
})
