import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { errorMessage } from '../src/errors.js'

describe('errorMessage: 오류 안내 문구', () => {
  test('알려진 오류 코드는 한글 안내로 바꾼다', () => {
    assert.match(errorMessage({ code: 'permission-denied' }), /권한/)
    assert.match(errorMessage({ code: 'auth/requires-recent-login' }), /다시 로그인/)
  })

  test('모르는 코드는 코드를 함께 보여준다', () => {
    assert.equal(errorMessage({ code: 'x/unknown' }), '요청을 처리하지 못했습니다. (x/unknown)')
  })

  test('code가 없거나 오류 객체가 없어도 깨지지 않는다', () => {
    assert.match(errorMessage(new Error('boom')), /\(unknown\)/)
    assert.match(errorMessage(undefined), /\(unknown\)/)
  })
})
