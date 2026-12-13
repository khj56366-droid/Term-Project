import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { validateMatch, validateSchedule, validateGoal, todayString } from '../src/domain/validation.js'

const TODAY = '2026-12-14'

describe('todayString', () => {
  test('날짜를 YYYY-MM-DD 모양으로 만든다', () => {
    assert.equal(todayString(new Date(2026, 0, 5)), '2026-01-05')
  })
})

describe('validateMatch: 경기 기록 검사', () => {
  const match = {
    type: 'eleven',
    date: '2026-12-01',
    opponent: 'FC 서울',
    ourScore: 2,
    theirScore: 1,
    scorers: [{ playerId: 'p1', goals: 2, assists: 1 }],
  }
  const check = changes => validateMatch({ ...match, ...changes }, TODAY)

  test('올바른 경기는 통과한다', () => {
    assert.equal(check({}), null)
  })

  test('오늘 경기는 기록할 수 있고, 미래 경기는 막는다', () => {
    assert.equal(check({ date: TODAY }), null)
    assert.match(check({ date: '2026-12-15' }), /아직 열리지 않은/)
  })

  test('상대 팀 이름은 1~20자여야 한다', () => {
    assert.match(check({ opponent: '' }), /상대 팀/)
    assert.match(check({ opponent: 'a'.repeat(21) }), /상대 팀/)
  })

  test('점수는 0~99 정수여야 한다', () => {
    assert.match(check({ ourScore: -1 }), /점수/)
    assert.match(check({ theirScore: 1.5 }), /점수/)
    assert.match(check({ ourScore: NaN }), /점수/)
  })

  test('알 수 없는 경기 유형은 막는다', () => {
    assert.match(check({ type: 'basketball' }), /경기 유형/)
  })

  test('풋살은 선수를 12명까지만 기록할 수 있다', () => {
    const scorers = Array.from({ length: 13 }, (_, i) => ({ playerId: `p${i}`, goals: 0, assists: 0 }))
    assert.match(check({ type: 'futsal', ourScore: 0, scorers }), /최대 12명/)
  })

  test('선수를 고르지 않거나 같은 선수를 두 번 넣으면 막는다', () => {
    assert.match(check({ scorers: [{ playerId: '', goals: 1, assists: 0 }] }), /선수를 선택/)
    const twice = [{ playerId: 'p1', goals: 1, assists: 0 }, { playerId: 'p1', goals: 1, assists: 0 }]
    assert.match(check({ scorers: twice }), /두 번/)
  })

  test('선수 골 합계와 어시스트 합계는 우리 팀 점수를 넘을 수 없다', () => {
    assert.match(check({ scorers: [{ playerId: 'p1', goals: 3, assists: 0 }] }), /골 합계\(3\)/)
    assert.match(check({ scorers: [{ playerId: 'p1', goals: 0, assists: 3 }] }), /어시스트 합계\(3\)/)
  })

  test('문제가 여러 개면 사슬에서 먼저 만난 문제를 알려준다', () => {
    assert.match(check({ date: '2027-01-01', opponent: '' }), /아직 열리지 않은/)
  })
})

describe('validateSchedule: 경기 일정 검사', () => {
  const schedule = { type: 'futsal', date: '2026-12-20', time: '19:30', opponent: '한빛 FC', place: '' }
  const check = changes => validateSchedule({ ...schedule, ...changes }, TODAY)

  test('올바른 일정은 통과하고, 시간과 장소는 비워도 된다', () => {
    assert.equal(check({}), null)
    assert.equal(check({ time: '', place: '' }), null)
  })

  test('오늘 일정은 등록할 수 있고, 지난 날짜는 막는다', () => {
    assert.equal(check({ date: TODAY }), null)
    assert.match(check({ date: '2026-12-13' }), /지난 날짜/)
  })

  test('잘못된 시간은 막는다', () => {
    assert.match(check({ time: '25:00' }), /시간/)
    assert.match(check({ time: '7:5' }), /시간/)
  })

  test('장소는 30자 이하여야 한다', () => {
    assert.match(check({ place: 'a'.repeat(31) }), /장소/)
  })

  test('알 수 없는 경기 유형은 막는다', () => {
    assert.match(check({ type: '' }), /경기 유형/)
  })
})

describe('validateGoal: 시즌 목표 검사', () => {
  const goal = { season: 2026, metric: 'wins', target: 10 }
  const check = (changes, goals = []) => validateGoal({ ...goal, ...changes }, goals)

  test('올바른 목표는 통과한다', () => {
    assert.equal(check({}), null)
  })

  test('시즌은 2000~2100 사이의 정수여야 한다', () => {
    assert.match(check({ season: 1999 }), /시즌/)
    assert.match(check({ season: '2026' }), /시즌/)
  })

  test('정해진 항목만 고를 수 있다', () => {
    assert.match(check({ metric: 'cards' }), /목표 항목/)
  })

  test('목표 숫자는 1~999 사이의 정수여야 한다', () => {
    assert.match(check({ target: 0 }), /목표 숫자/)
    assert.match(check({ target: 1000 }), /목표 숫자/)
    assert.match(check({ target: 2.5 }), /목표 숫자/)
  })

  test('같은 시즌에 같은 항목의 목표는 하나만 둘 수 있다', () => {
    assert.match(check({}, [{ season: 2026, metric: 'wins', target: 5 }]), /이미 있습니다/)
    assert.equal(check({}, [{ season: 2025, metric: 'wins', target: 5 }]), null)
    assert.equal(check({}, [{ season: 2026, metric: 'goals', target: 5 }]), null)
  })
})
