import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { goalProgress, daysUntil, dDayLabel } from '../src/domain/progress.js'

const matches = [
  { date: '2026-03-01', ourScore: 3, theirScore: 1, scorers: [{ playerId: 'kim', goals: 2, assists: 1 }] },
  { date: '2026-04-05', ourScore: 0, theirScore: 2, scorers: [] },
  { date: '2025-10-01', ourScore: 5, theirScore: 0, scorers: [{ playerId: 'kim', goals: 5, assists: 0 }] },
]

describe('goalProgress: 시즌 목표 달성률', () => {
  test('그 시즌 경기만 세어 현재 값과 달성률을 계산한다', () => {
    assert.deepEqual(goalProgress({ season: 2026, metric: 'wins', target: 4 }, matches),
      { current: 1, percent: 25, done: false })
  })

  test('목표에 닿으면 달성으로 표시한다', () => {
    assert.deepEqual(goalProgress({ season: 2026, metric: 'played', target: 2 }, matches),
      { current: 2, percent: 100, done: true })
  })

  test('목표를 넘어도 달성률은 100%까지만 보여준다', () => {
    assert.deepEqual(goalProgress({ season: 2025, metric: 'goals', target: 2 }, matches),
      { current: 5, percent: 100, done: true })
  })

  test('경기가 없는 시즌은 0%다', () => {
    assert.deepEqual(goalProgress({ season: 2027, metric: 'goals', target: 10 }, matches),
      { current: 0, percent: 0, done: false })
  })

  test('목표 숫자가 0인 깨진 목표는 달성으로 표시하지 않는다', () => {
    assert.deepEqual(goalProgress({ season: 2027, metric: 'wins', target: 0 }, matches),
      { current: 0, percent: 0, done: false })
  })

  test('달성률은 반올림한다', () => {
    assert.equal(goalProgress({ season: 2026, metric: 'played', target: 3 }, matches).percent, 67)
  })
})

describe('daysUntil, dDayLabel: 경기 일정 D-day', () => {
  const TODAY = '2026-12-15'

  test('남은 날짜를 센다', () => {
    assert.equal(daysUntil('2026-12-20', TODAY), 5)
    assert.equal(daysUntil(TODAY, TODAY), 0)
    assert.equal(daysUntil('2026-12-13', TODAY), -2)
  })

  test('달과 해가 바뀌어도 정확히 센다', () => {
    assert.equal(daysUntil('2027-01-01', TODAY), 17)
    assert.equal(daysUntil('2028-03-01', '2028-02-28'), 2)
  })

  test('D-day 표시를 만든다', () => {
    assert.equal(dDayLabel(5), 'D-5')
    assert.equal(dDayLabel(0), 'D-day')
    assert.equal(dDayLabel(-2), 'D+2')
  })
})
