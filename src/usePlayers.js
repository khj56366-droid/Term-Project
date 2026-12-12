import { useRef, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot,
  orderBy, query, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { errorMessage } from './errors'
import { playerAdapter } from './data/adapters'
import { getStore, useStore } from './data/store'
import { CollectionRepository, AdaptingRepository, FriendlyErrorRepository,
  ValidatingRepository } from './data/repository'

export const POSITIONS = [
  { id: 'GK', label: '골키퍼' },
  { id: 'DF', label: '수비수' },
  { id: 'MF', label: '미드필더' },
  { id: 'FW', label: '공격수' },
]

export function positionLabel(id) {
  return POSITIONS.find(item => item.id === id)?.label ?? id
}

function playersStore(uid) {
  return getStore(`users/${uid}/players`, (onData, onError) => {
    const playerQuery = query(collection(db, 'users', uid, 'players'), orderBy('createdAt', 'asc'))
    return onSnapshot(playerQuery, snapshot => onData(playerAdapter.fromSnapshot(snapshot)), onError)
  })
}

export function validatePlayer(player) {
  if (!player.name || player.name.length > 10) return '선수 이름은 공백 제외 1~10자로 입력'
  if (!POSITIONS.some(item => item.id === player.position)) return '포지션을 선택하세요.'
  return null
}

// [패턴: Decorator] 오류 문구 → 검사 → 모양 바꾸기 → 저장 순서로 감쌈
function playersRepository(uid) {
  const base = new CollectionRepository({
    add: data => addDoc(collection(db, 'users', uid, 'players'), data),
    remove: id => deleteDoc(doc(db, 'users', uid, 'players', id)),
  })
  return new FriendlyErrorRepository(
    new ValidatingRepository(
      new AdaptingRepository(base, playerAdapter, serverTimestamp),
      validatePlayer,
    ),
    errorMessage,
  )
}

export function usePlayers(uid) {
  const { items: players, loading, error } = useStore(playersStore(uid))
  const [busy, setBusy] = useState(false)
  const [actionMessage, setMessage] = useState('')
  const pending = useRef(false)
  const message = actionMessage || (error ? errorMessage(error) : '')

  // [DB 3] 중복 요청 방지, 오류 표시, 성공 여부 반환을 한번에 처리함.
  async function run(action) {
    if (pending.current) return false
    pending.current = true
    setBusy(true)
    setMessage('')
    try { await action(); return true }
    catch (error) { setMessage(error.userMessage ?? errorMessage(error)); return false }
    finally { pending.current = false; setBusy(false) }
  }

  function addPlayer(input) {
    const player = { name: input.name.trim(), position: input.position }
    return run(() => playersRepository(uid).add(player))
  }

  function removePlayer(player) {
    return run(() => playersRepository(uid).remove(player.id))
  }

  return { players, loading, busy, message, addPlayer, removePlayer }
}
