import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { validatePlayer, positionLabel } from '../src/domain/players.js'

const players = [
  { id: 'p1', name: '손흥민', position: 'FW' },
  { id: 'p2', name: 'Kim', position: 'DF' },
]

describe('validatePlayer: 선수 입력 검사', () => {
  test('올바른 새 선수는 통과한다', () => {
    assert.equal(validatePlayer({ name: '이강인', position: 'MF' }, players), null)
  })

  test('이름이 비었거나 10자를 넘으면 막는다', () => {
    assert.match(validatePlayer({ name: '', position: 'MF' }), /1~10자/)
    assert.match(validatePlayer({ name: '가'.repeat(11), position: 'MF' }), /1~10자/)
  })

  test('없는 포지션은 막는다', () => {
    assert.match(validatePlayer({ name: '이강인', position: 'ST' }), /포지션/)
  })

  test('같은 이름의 선수는 띄어쓰기·대소문자가 달라도 막는다', () => {
    assert.match(validatePlayer({ name: '손 흥민', position: 'FW' }, players), /이미 등록된/)
    assert.match(validatePlayer({ name: 'kim', position: 'GK' }, players), /이미 등록된/)
  })
})

describe('positionLabel', () => {
  test('포지션 코드를 한글로 바꾸고, 모르는 코드는 그대로 둔다', () => {
    assert.equal(positionLabel('GK'), '골키퍼')
    assert.equal(positionLabel('XX'), 'XX')
  })
})
