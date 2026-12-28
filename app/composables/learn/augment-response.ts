import type { Uuid } from "../db/types"
import type { LearnQuestion } from "./generator"

export function parseLearnAugmentJson(raw: string): LearnQuestion[] {
  if (typeof raw !== "string") return []
  const text = raw.trim()
  if (!text) return []
  let data: any
  try {
    data = JSON.parse(text)
  } catch {
    return []
  }
  const list = Array.isArray(data?.questions) ? data.questions : []
  const out: LearnQuestion[] = []
  for (let i = 0; i < list.length; i += 1) {
    const q = list[i]
    if (!q || typeof q !== "object") continue
    if (q.kind === "true_false") {
      const term = typeof q.term === "string" ? q.term.trim() : ""
      const def = typeof q.definition === "string" ? q.definition.trim() : ""
      const ans = typeof q.answer === "boolean" ? q.answer : null
      if (!term || !def || ans === null) continue
      out.push({
        id: `ai:tf:${i}:${term}`,
        kind: "true_false",
        prompt: `${term}: ${def}`,
        answer: ans,
        termId: "ai" as Uuid,
      })
      continue
    }
    if (q.kind === "multiple_choice") {
      const term = typeof q.term === "string" ? q.term.trim() : ""
      const choices = Array.isArray(q.choices)
        ? q.choices
            .filter((c: any) => typeof c === "string")
            .map((c: string) => c.trim())
        : []
      const answerIndex = Number.isFinite(q.answerIndex)
        ? Math.floor(q.answerIndex)
        : -1
      const unique = new Set(choices)
      if (!term || choices.length !== 4) continue
      if (unique.size !== 4) continue
      if (answerIndex < 0 || answerIndex >= 4) continue

      out.push({
        id: `ai:mc:${i}:${term}`,
        kind: "multiple_choice",
        prompt: term,
        options: choices,
        answerIndex,
        termId: "ai" as Uuid,
      })
    }
  }
  return out
}
