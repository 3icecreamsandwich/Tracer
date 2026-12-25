/** Shared accent colors for study mode artwork and selected controls. */
export function studyModeColor(mode: string): string {
  if (mode === 'practice' || mode === 'learn') return '#ed6266'
  if (mode === 'cards' || mode === 'flashcards' || mode === 'guide' || mode === 'study-guide') return '#e8b64d'
  return '#e78a24'
}
