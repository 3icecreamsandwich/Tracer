import { describe, expect, it } from 'vitest'
import {
  generateLearnQuestions,
  generateLearnQuestionsWithFallback
} from '../../src/composables/learn/generator'
import type { Term } from '../../src/composables/db/types'

function makeTerms(count: number): Term[] {
  const out: Term[] = []
  for (let i = 0; i < count; i += 1) {
    out.push({
      id: `t-${i + 1}`,
      front: `Term ${i + 1}`,
      back: `Definition ${i + 1}`
    })
  }
  return out
}

describe('generateLearnQuestions', () => {
  it('returns stable bounds and is deterministic for the same seed', () => {
    const terms = makeTerms(10)
    const a = generateLearnQuestions(terms, { seed: 123, maxQuestions: 40 })
    const b = generateLearnQuestions(terms, { seed: 123, maxQuestions: 40 })

    expect(a.length).toBeGreaterThan(0)
    expect(a.length).toBeLessThanOrEqual(40)
    expect(a).toEqual(b)
  })

  it('multiple choice questions have 4 unique options with a valid answerIndex', () => {
    const terms = makeTerms(12)
    const q = generateLearnQuestions(terms, { seed: 7, maxQuestions: 200 })
    const mc = q.filter((x) => x.kind === 'multiple_choice')
    expect(mc.length).toBeGreaterThan(0)

    for (const item of mc) {
      const options = item.options
      expect(options).toHaveLength(4)
      expect(new Set(options).size).toBe(4)
      expect(item.answerIndex).toBeGreaterThanOrEqual(0)
      expect(item.answerIndex).toBeLessThan(4)
    }
  })

  const sharedTermDeck: Term[] = [
    { id: 'a', front: 'Bank', back: 'Financial institution' },
    { id: 'b', front: '  Bank  ', back: 'Land beside a river' },
    { id: 'c', front: 'Cloud', back: 'Visible water droplets' },
    { id: 'd', front: 'Glacier', back: 'Slow-moving ice' },
    { id: 'e', front: 'Dune', back: 'A hill of sand' }
  ]

  it('never marks another valid definition of the same term false', () => {
    const questions = generateLearnQuestions(sharedTermDeck, {
      seed: 79784,
      questionTypes: ['true_false'],
      shuffle: false
    })
    expect(questions).toHaveLength(sharedTermDeck.length)
    for (const question of questions) {
      if (question.kind === 'true_false' && question.prompt.startsWith('Bank: ')) {
        const valid = ['Bank: Financial institution', 'Bank: Land beside a river']
        expect(question.answer).toBe(valid.includes(question.prompt))
      }
    }
  })

  it('offers only one valid definition in multiple-choice questions for a shared term', () => {
    const questions = generateLearnQuestions(sharedTermDeck, {
      seed: 9973,
      questionTypes: ['multiple_choice'],
      shuffle: false
    })
    const bankQuestions = questions.filter(question => question.prompt === 'Bank')
    expect(bankQuestions).toHaveLength(2)
    for (const question of bankQuestions) {
      expect(question.kind).toBe('multiple_choice')
      if (question.kind !== 'multiple_choice') continue
      expect(question.options).toHaveLength(4)
      expect(question.options.filter(option =>
        ['Financial institution', 'Land beside a river'].includes(option)
      )).toEqual([question.options[question.answerIndex]])
    }
  })

  it('uses the existing fallback when each term has fewer than three wrong choices', () => {
    const terms = sharedTermDeck.slice(0, 4).map((term, index) =>
      index < 2 ? term : { ...term, front: 'Water' }
    )
    const questions = generateLearnQuestionsWithFallback(terms, {
      seed: 17,
      questionTypes: ['multiple_choice'],
      shuffle: false
    })
    expect(questions).toHaveLength(4)
    expect(questions.every(question => question.kind !== 'multiple_choice')).toBe(true)
  })

  it('supports selecting written questions only', () => {
    const q = generateLearnQuestions(makeTerms(6), {
      seed: 9,
      maxQuestions: 4,
      questionTypes: ['written'],
      shuffle: false
    })

    expect(q).toHaveLength(4)
    expect(q.every((item) => item.kind === 'written')).toBe(true)
    expect(q[0]).toMatchObject({ answer: 'Definition 1', termId: 't-1' })
  })

  it('uses each term at most once when several question types are enabled', () => {
    const q = generateLearnQuestions(makeTerms(12), {
      seed: 12,
      maxQuestions: 30,
      questionTypes: ['multiple_choice', 'true_false', 'written']
    })

    expect(q).toHaveLength(12)
    expect(new Set(q.map((item) => item.termId)).size).toBe(q.length)
  })

  it('falls back to the standard deterministic mix when a selected type cannot be generated', () => {
    const terms = makeTerms(2)
    const q = generateLearnQuestionsWithFallback(terms, {
      seed: 17,
      maxQuestions: 2,
      questionTypes: ['multiple_choice'],
      shuffle: false
    })

    expect(q).toHaveLength(2)
    expect(q.every((item) => item.kind !== 'multiple_choice')).toBe(true)
  })

  it('generates normal questions for legacy terms without ids', () => {
    const terms = makeTerms(4).map(({ id: _id, ...term }) => term) as Term[]
    const q = generateLearnQuestionsWithFallback(terms, {
      seed: 23,
      maxQuestions: 4,
      questionTypes: ['multiple_choice'],
      shuffle: false
    })

    expect(q).toHaveLength(4)
    expect(q.map((item) => item.termId)).toEqual([
      'term-1',
      'term-2',
      'term-3',
      'term-4'
    ])
  })
})
