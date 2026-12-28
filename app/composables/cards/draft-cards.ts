import { nextTick, ref, type Ref } from 'vue'
import { toErrorMessage } from '../../utils/error-message'
import type { TermImage, Uuid } from '../db/types'
import { optimizeTermImage } from '../images/optimize-term-image'
import { findDuplicateCardIssues, type DuplicateCardIssue } from './duplicates'

export type DraftCard = {
  key: string
  id?: Uuid
  front: string
  back: string
  frontImage?: TermImage | null
  backImage?: TermImage | null
}

export type CardImageSide = 'frontImage' | 'backImage'

function detectImageMimeType(file: File): string | null {
  const declared = file.type.toLowerCase()
  if (declared === 'image/jpg') return 'image/jpeg'
  if (declared === 'image/png' || declared === 'image/jpeg' || declared === 'image/svg+xml') {
    return declared
  }

  const name = file.name.toLowerCase()
  if (name.endsWith('.png')) return 'image/png'
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg'
  if (name.endsWith('.svg')) return 'image/svg+xml'
  return null
}

export function createBlankDraftCard(): DraftCard {
  return { key: crypto.randomUUID(), front: '', back: '' }
}

export function useDraftCards(formError: Ref<string | null>) {
  const cards = ref<DraftCard[]>([createBlankDraftCard()])
  const duplicateReviewOpen = ref(false)
  const duplicateIssues = ref<DuplicateCardIssue[]>([])
  let duplicateReviewContinuation: (() => void) | null = null

  async function appendCardAndFocus(nextIndex: number) {
    const newCard = createBlankDraftCard()
    const nextCards = cards.value.slice()
    nextCards.splice(nextIndex, 0, newCard)
    cards.value = nextCards
    await nextTick()
    const input = document.getElementById(`term-${newCard.key}`)
    if (input instanceof HTMLInputElement) input.focus()
  }

  function removeCard(index: number) {
    cards.value = cards.value.filter((_, cardIndex) => cardIndex !== index)
    ensureOneDraftCard()
  }

  function ensureOneDraftCard() {
    if (!cards.value.length) cards.value = [createBlankDraftCard()]
  }

  function requestDuplicateReview(continuation?: () => void) {
    const issues = findDuplicateCardIssues(cards.value)
    if (!issues.length) return false
    duplicateIssues.value = issues
    duplicateReviewContinuation = continuation ?? null
    duplicateReviewOpen.value = true
    return true
  }

  function closeDuplicateReview() {
    duplicateReviewOpen.value = false
    duplicateReviewContinuation = null
  }

  function confirmDuplicateReview(decisions: Record<string, 'keep' | 'remove'>) {
    const removedIndexes = new Set(duplicateIssues.value
      .filter((issue) => decisions[issue.id] === 'remove')
      .map((issue) => issue.cardIndex))

    if (removedIndexes.size) {
      cards.value = cards.value.filter((_, index) => !removedIndexes.has(index))
      ensureOneDraftCard()
    }

    const continueReview = duplicateReviewContinuation
    closeDuplicateReview()
    duplicateIssues.value = []
    continueReview?.()
  }

  function openImagePicker(cardKey: string, side: CardImageSide) {
    formError.value = null
    const el = document.getElementById(`${side}-${cardKey}`)
    if (el instanceof HTMLInputElement) el.click()
  }

  async function onImagePicked(e: Event, cardKey: string, side: CardImageSide) {
    formError.value = null
    const input = e.target
    if (!(input instanceof HTMLInputElement)) return
    const file = input.files?.[0]
    input.value = ''
    if (!file) return

    const mimeType = detectImageMimeType(file)
    if (!mimeType) {
      formError.value = 'Choose a PNG, JPEG, or SVG image.'
      return
    }

    try {
      const optimized = await optimizeTermImage(file, mimeType)
      setCardImage(cardKey, side, {
        filename: file.name,
        mimeType: optimized.mimeType,
        dataUrl: optimized.dataUrl,
      })
    } catch (err) {
      formError.value = toErrorMessage(err, 'Failed to add image.')
    }
  }

  function removeImage(cardKey: string, side: CardImageSide) {
    formError.value = null
    setCardImage(cardKey, side, null)
  }

  function setCardImage(cardKey: string, side: CardImageSide, image: TermImage | null) {
    const index = cards.value.findIndex((card) => card.key === cardKey)
    const card = cards.value[index]
    if (card) cards.value[index] = { ...card, [side]: image }
  }

  return {
    cards,
    appendCardAndFocus,
    removeCard,
    duplicateReviewOpen,
    duplicateIssues,
    requestDuplicateReview,
    closeDuplicateReview,
    confirmDuplicateReview,
    openImagePicker,
    onImagePicked,
    removeImage,
  }
}
