import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { matchResult, teamSummary, playerStats, visitMatches, StatsVisitor, recentForm } from '../src/stats.js'

const matches = [
  { date: '2026-11-01', ourScore: 3, theirScore: 1, scorers: [
    { playerId: 'kim', goals: 2, assists: 0 },
    { playerId: 'lee', goals: 1, assists: 2 },
  ] },
  { date: '2026-11-08', ourScore: 1, theirScore: 1, scorers: [
    { playerId: 'kim', goals: 1, assists: 0 },
  ] },
  { date: '2026-11-15', ourScore: 0, theirScore: 2, scorers: [] },
]

describe('matchResult', () => {
  test('점수로 승, 무, 패를 정한다', () => {
    assert.equal(matchResult({ ourScore: 2, theirScore: 0 }), 'W')
    assert.equal(matchResult({ ourScore: 1, theirScore: 1 }), 'D')
    assert.equal(matchResult({ ourScore: 0, theirScore: 3 }), 'L')
  })
})

describe('teamSummary: 팀 통계 방문자', () => {
  test('경기 수, 승무패, 골, 도움, 승률을 계산한다', () => {
    assert.deepEqual(teamSummary(matches), {
      played: 3, wins: 1, draws: 1, losses: 1, goals: 4, conceded: 4, goalDiff: 0, assists: 2, winRate: 33,
    })
  })

  test('경기가 없으면 모두 0이고 승률은 null이다', () => {
    assert.deepEqual(teamSummary([]), {
      played: 0, wins: 0, draws: 0, losses: 0, goals: 0, conceded: 0, goalDiff: 0, assists: 0, winRate: null,
    })
  })

  test('득점 선수 목록이 없는 옛 기록도 경기 수와 팀 득점에 들어간다', () => {
    const summary = teamSummary([{ date: '2026-10-01', ourScore: 1, theirScore: 0 }])
    assert.equal(summary.played, 1)
    assert.equal(summary.goals, 1)
  })

  test('득점 선수를 일부만 적어도 팀 득점은 우리 팀 점수와 같다', () => {
    const summary = teamSummary([{ date: '2026-10-08', ourScore: 3, theirScore: 2, scorers: [
      { playerId: 'kim', goals: 1, assists: 0 },
    ] }])
    assert.equal(summary.goals, 3)
  })

  test('실점과 골득실을 계산한다', () => {
    const summary = teamSummary([
      { date: '2026-10-01', ourScore: 2, theirScore: 0 },
      { date: '2026-10-08', ourScore: 1, theirScore: 4 },
    ])
    assert.equal(summary.conceded, 4)
    assert.equal(summary.goalDiff, -1)
  })
})

describe('playerStats: 선수 통계 방문자', () => {
  test('선수마다 출전 경기, 골, 도움, 공격 포인트를 더한다', () => {
    const byId = Object.fromEntries(playerStats(matches).map(item => [item.playerId, item]))
    assert.deepEqual(byId.kim, { playerId: 'kim', matches: 2, goals: 3, assists: 0, points: 3 })
    assert.deepEqual(byId.lee, { playerId: 'lee', matches: 1, goals: 1, assists: 2, points: 3 })
    assert.equal(Object.keys(byId).length, 2)
  })
})

describe('visitMatches: 새 방문자 추가', () => {
  test('기록 클래스를 고치지 않고 새 통계(무실점 경기 수)를 만들 수 있다', () => {
    class CleanSheetVisitor extends StatsVisitor {
      count = 0
      visitMatch(match) { if (match.theirScore === 0) this.count += 1 }
      result() { return this.count }
    }
    const extra = [...matches, { date: '2026-11-22', ourScore: 2, theirScore: 0, scorers: [] }]
    assert.equal(visitMatches(extra, new CleanSheetVisitor()), 1)
  })

  test('result()를 구현하지 않은 방문자는 오류를 낸다', () => {
    assert.throws(() => visitMatches(matches, new StatsVisitor()), /result\(\)/)
  })
})

describe('recentForm: 최근 경기 흐름', () => {
  test('최근 경기부터 결과를 돌려준다 (입력 순서와 상관없이)', () => {
    const shuffled = [matches[1], matches[2], matches[0]]
    assert.deepEqual(recentForm(shuffled), ['L', 'D', 'W'])
  })

  test('개수를 넘는 경기는 자르고, 경기가 없으면 빈 배열이다', () => {
    assert.deepEqual(recentForm(matches, 2), ['L', 'D'])
    assert.deepEqual(recentForm([]), [])
  })
})
