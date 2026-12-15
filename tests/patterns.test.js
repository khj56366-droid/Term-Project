import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { matchAdapter, playerAdapter } from '../src/data/adapters.js'
import { ObservableStore } from '../src/data/store.js'
import { Futsal, MatchType, Soccer } from '../src/domain/matchTypes.js'
import { PlayerRanker, findRanking } from '../src/domain/rankings.js'

describe('Adapter: Firestore 문서 변환', () => {
  test('빠진 필드와 시간 객체를 앱이 쓰는 모양으로 채운다', () => {
    const data = { date: '2026-03-01', opponent: '전주 FC', ourScore: 2, createdAt: { toMillis: () => 1000 } }
    assert.deepEqual(matchAdapter.toDomain('m1', data), {
      id: 'm1', type: 'eleven', date: '2026-03-01', opponent: '전주 FC',
      ourScore: 2, theirScore: 0, scorers: [], createdAt: 1000,
    })
  })

  test('저장할 때는 정해진 필드만 남긴다', () => {
    const player = { id: 'p1', name: '김선수', position: 'FW', goals: 3 }
    assert.deepEqual(playerAdapter.toStore(player), { name: '김선수', position: 'FW' })
  })
})

describe('Factory Method: 경기 유형 생성', () => {
  test('id에 맞는 클래스를 만들고 선수 제한이 다르다', () => {
    const soccer = MatchType.create('eleven')
    const futsal = MatchType.create('futsal')
    const scorers = Array(13).fill({})
    assert.ok(soccer instanceof Soccer)
    assert.ok(futsal instanceof Futsal)
    assert.equal(soccer.checkScorers(scorers), null)
    assert.match(futsal.checkScorers(scorers), /최대 12명/)
  })

  test('모르는 유형은 만들지 않고 오류를 낸다', () => {
    assert.throws(() => MatchType.create('basketball'), /알 수 없는 경기 유형/)
  })
})

describe('Strategy: 선수 순위 기준', () => {
  const players = [{ id: 'kim' }, { id: 'lee' }, { id: 'park' }]
  const stats = [
    { playerId: 'kim', matches: 3, goals: 3, assists: 0 },
    { playerId: 'lee', matches: 3, goals: 2, assists: 4 },
  ]
  const order = id => new PlayerRanker(findRanking(id)).rank(players, stats).map(item => item.id)

  test('전략만 바꾸면 같은 기록의 순위가 달라진다', () => {
    assert.deepEqual(order('goals'), ['kim', 'lee', 'park'])
    assert.deepEqual(order('assists'), ['lee', 'kim', 'park'])
    assert.deepEqual(order('points'), ['lee', 'kim', 'park'])
  })
})

describe('Observer: 데이터 저장소 구독', () => {
  function setup() {
    const log = { opened: 0, closed: 0, send: null }
    const store = new ObservableStore(onData => {
      log.opened += 1
      log.send = onData
      return () => { log.closed += 1 }
    })
    return { store, log }
  }

  test('화면이 둘이어도 연결은 하나만 열고 모두에게 알린다', () => {
    const { store, log } = setup()
    const seen = []
    store.subscribe(state => seen.push(['home', state.items.length]))
    store.subscribe(state => seen.push(['team', state.items.length]))
    log.send([{ id: 'm1' }])
    assert.equal(log.opened, 1)
    assert.deepEqual(seen, [['home', 1], ['team', 1]])
  })

  test('마지막 화면이 떠날 때만 연결을 닫는다', () => {
    const { store, log } = setup()
    const leaveHome = store.subscribe(() => {})
    const leaveTeam = store.subscribe(() => {})
    leaveHome()
    assert.equal(log.closed, 0)
    leaveTeam()
    assert.equal(log.closed, 1)
  })
})
