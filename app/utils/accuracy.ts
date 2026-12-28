// Use the same rounded percentage as the displayed score.
export function accuracyTone(percent: number | null) {
  if (percent === null) return undefined
  const score = Math.round(percent)
  return score >= 80 ? 'positive' : score >= 60 ? 'neutral' : 'negative'
}

export function accuracyClass(percent: number | null) {
  const tone = accuracyTone(percent)
  return tone && `metric-${tone}`
}
