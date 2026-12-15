import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { CollectionRepository, AdaptingRepository, FriendlyErrorRepository,
  ValidatingRepository } from '../src/data/repository.js'
import { matchAdapter } from '../src/data/adapters.js'
import { validateMatch } from '../src/domain/validation.js'

const match = {
  type: 'eleven', date: '2026-03-01', opponent: '전주 FC', ourScore: 2, theirScore: 1,
  scorers: [{ playerId: 'kim', goals: 2, assists: 0 }],
}

function setup(base = {}) {
  const calls = []
  const repository = new FriendlyErrorRepository(
    new ValidatingRepository(
      new AdaptingRepository(new CollectionRepository({
        add: async data => { calls.push(['add', data]) },
        update: async (id, data) => { calls.push(['update', id, data]) },
        remove: async id => { calls.push(['remove', id]) },
        ...base,
      }), matchAdapter, () => 'now'),
      item => validateMatch(item, '2026-12-15'),
    ),
    () => '저장하지 못했습니다.',
  )
  return { repository, calls }
}

describe('저장소 장식자: 경기 등록과 수정', () => {
  test('등록할 때는 만든 시각을 함께 저장한다', async () => {
    const { repository, calls } = setup()
    await repository.add(match)
    assert.deepEqual(calls, [['add', { ...match, createdAt: 'now' }]])
  })

  test('수정할 때는 만든 시각을 건드리지 않고 저장할 필드만 보낸다', async () => {
    const { repository, calls } = setup()
    await repository.update('m1', { ...match, id: 'm1', ourScore: 3 })
    assert.deepEqual(calls, [['update', 'm1', { ...match, ourScore: 3 }]])
  })

  test('규칙에 맞지 않는 수정은 저장하지 않고 이유를 알린다', async () => {
    const { repository, calls } = setup()
    await assert.rejects(repository.update('m1', { ...match, ourScore: 1 }),
      error => /골 합계/.test(error.userMessage))
    assert.deepEqual(calls, [])
  })

  test('저장이 실패하면 안내 문구를 붙여 오류를 넘긴다', async () => {
    const { repository } = setup({ update: async () => { throw new Error('offline') } })
    await assert.rejects(repository.update('m1', match),
      error => error.userMessage === '저장하지 못했습니다.')
  })
})
