import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { useDraftCards } from '../../src/composables/cards/draft-cards'

afterEach(() => vi.unstubAllGlobals())

function makeDraft() {
  const draft = useDraftCards(ref(null))
  const original = ['Alpha', 'Beta', 'Gamma'].map(front => ({
    key: front, front, back: front + ' definition',
  }))
  draft.cards.value = original
  const focus = vi.fn()
  class TestInput { focus = focus }
  const findTerm = vi.fn(() => new TestInput())
  vi.stubGlobal('HTMLInputElement', TestInput)
  vi.stubGlobal('document', { getElementById: findTerm })
  return { draft, original, focus, findTerm }
}

describe('draft card insertion', () => {
  it('inserts and focuses the new card rather than the next existing card', async () => {
    const { draft, original, focus, findTerm } = makeDraft()
    await draft.appendCardAndFocus(1)

    const newCard = draft.cards.value[1]!
    expect(draft.cards.value).toEqual([original[0], newCard, original[1], original[2]])
    expect(newCard).toMatchObject({ front: '', back: '' })
    expect(findTerm).toHaveBeenCalledWith('term-' + newCard.key)
    expect(focus).toHaveBeenCalledOnce()
  })

  it('adds and focuses a blank card at the end when requested', async () => {
    const { draft, original, focus, findTerm } = makeDraft()
    await draft.appendCardAndFocus(draft.cards.value.length)

    const newCard = draft.cards.value.at(-1)!
    expect(draft.cards.value).toEqual([...original, newCard])
    expect(newCard).toMatchObject({ front: '', back: '' })
    expect(findTerm).toHaveBeenCalledWith('term-' + newCard.key)
    expect(focus).toHaveBeenCalledOnce()
  })
})
