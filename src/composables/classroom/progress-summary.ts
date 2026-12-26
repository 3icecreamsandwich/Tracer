import type { ClassroomAttemptMode } from '../classrooms'

export type ClassroomProgressRow = {
  studentId: string
  displayName: string
  assignmentId: string
  assignmentTitle: string
  attemptId: string | null
  mode: ClassroomAttemptMode | null
  scoreEarned: number | null
  scorePossible: number | null
  accuracyPercent: number | null
  submittedAt: string | null
  durationSeconds: number | null
  attemptCount: number
  bestAccuracyPercent: number | null
}

export type ClassProgressSummary = {
  meanAccuracy: number | null
  spread: number | null
  lowestAccuracy: number | null
  completedCount: number
  expectedCount: number
}

export type StudentProgressSummary = {
  averageAccuracy: number | null
  bestAccuracy: number | null
  spread: number | null
  completedAssignments: number
  totalAssignments: number
  mostRecent: ClassroomProgressRow | null
}

function sortedScores(rows: ClassroomProgressRow[]): number[] {
  return rows
    .map((row) => row.accuracyPercent)
    .filter((score): score is number => score !== null && Number.isFinite(score))
    .sort((left, right) => left - right)
}

export function summarizeClassProgress(rows: ClassroomProgressRow[]): ClassProgressSummary {
  const scores = sortedScores(rows)
  if (!scores.length) {
    return { meanAccuracy: null, spread: null, lowestAccuracy: null, completedCount: 0, expectedCount: rows.length }
  }
  return {
    meanAccuracy: scores.reduce((sum, value) => sum + value, 0) / scores.length,
    spread: scores[scores.length - 1]! - scores[0]!,
    lowestAccuracy: scores[0]!,
    completedCount: scores.length,
    expectedCount: rows.length,
  }
}

export function summarizeStudentProgress(rows: ClassroomProgressRow[]): StudentProgressSummary {
  const scores = sortedScores(rows)
  const bestScores = rows.map(row => row.bestAccuracyPercent ?? row.accuracyPercent)
    .filter((score): score is number => score !== null && Number.isFinite(score))
  const completedRows = rows.filter((row) => row.accuracyPercent !== null)
  const mostRecent = completedRows.reduce<ClassroomProgressRow | null>((latest, row) => {
    if (!row.submittedAt) return latest
    return !latest?.submittedAt || row.submittedAt > latest.submittedAt ? row : latest
  }, null)
  return {
    averageAccuracy: scores.length ? scores.reduce((sum, value) => sum + value, 0) / scores.length : null,
    bestAccuracy: bestScores.length ? Math.max(...bestScores) : null,
    spread: scores.length ? Math.max(...scores) - Math.min(...scores) : null,
    completedAssignments: completedRows.length,
    totalAssignments: rows.length,
    mostRecent,
  }
}
