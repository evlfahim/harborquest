import { describe, it, expect } from 'vitest'
import { generatePuzzle, checkAnswer, createPuzzleGame } from './puzzles'

describe('generatePuzzle', () => {
  it('is deterministic for same seed/turn', () => {
    expect(generatePuzzle(42, 0)).toEqual(generatePuzzle(42, 0))
  })
  it('varies across seeds', () => {
    const a = generatePuzzle(1, 0)
    const b = generatePuzzle(2, 0)
    expect(a.prompt + a.answer).not.toBe(b.prompt + b.answer)
  })
  it('answer is among choices', () => {
    for (let t = 0; t < 10; t++) {
      const p = generatePuzzle(7, t)
      expect(p.choices).toContain(p.answer)
    }
  })
  it('generates each puzzle type', () => {
    const types = new Set(['docking', 'cargo', 'tide'].map((t) => generatePuzzle(5, 0, t as never).type))
    expect(types.size).toBe(3)
  })
})

describe('checkAnswer', () => {
  it('accepts correct answer', () => {
    const p = generatePuzzle(1, 0, 'docking')
    expect(checkAnswer(p, p.answer)).toBe(true)
  })
  it('rejects wrong answer', () => {
    const p = generatePuzzle(1, 0, 'docking')
    expect(checkAnswer(p, p.answer + 100)).toBe(false)
  })
})

describe('createPuzzleGame', () => {
  it('solve path: correct answer pays out and advances', () => {
    const g = createPuzzleGame(99)
    const p = g.getState().current!
    const r = g.step({ type: 'answer', answer: p.answer })
    expect(r.ok).toBe(true)
    expect(r.correct).toBe(true)
    expect(r.payout).toBeGreaterThan(0)
    expect(g.getState().balance).toBe(r.payout)
    expect(g.getState().solved).toBe(1)
    expect(g.getState().turn).toBe(1)
  })
  it('fail path: wrong answer pays nothing', () => {
    const g = createPuzzleGame(99)
    const p = g.getState().current!
    const wrong = p.choices.find((c) => c !== p.answer)!
    const r = g.step({ type: 'answer', answer: wrong })
    expect(r.ok).toBe(true)
    expect(r.correct).toBe(false)
    expect(r.payout).toBe(0)
    expect(g.getState().failed).toBe(1)
    expect(g.getState().balance).toBe(0)
  })
  it('rejects unknown action', () => {
    const g = createPuzzleGame(1)
    const r = g.step({ type: 'nope' as never, answer: 0 })
    expect(r.ok).toBe(false)
  })
  it('history records each attempt', () => {
    const g = createPuzzleGame(3)
    const p = g.getState().current!
    g.step({ type: 'answer', answer: p.answer })
    expect(g.getState().history).toHaveLength(1)
    expect(g.getState().history[0].correct).toBe(true)
  })
})
