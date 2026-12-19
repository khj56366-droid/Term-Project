import { useRef, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot,
  orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from './firebase'
import { errorMessage } from './errors'
import { playerAdapter } from './data/adapters'
import { validatePlayer } from './domain/players'
import { getStore, useStore } from './data/store'
import { CollectionRepository, AdaptingRepository, FriendlyErrorRepository,
  ValidatingRepository } from './data/repository'

export { POSITIONS, positionLabel } from './domain/players'

function playersStore(uid) {
  return getStore(`users/${uid}/players`, (onData, onError) => {
    const playerQuery = query(collection(db, 'users', uid, 'players'), orderBy('createdAt', 'asc'))
    return onSnapshot(playerQuery, snapshot => onData(playerAdapter.fromSnapshot(snapshot)), onError)
  })
}

// [패턴: Decorator] 오류 문구 → 검사 → 모양 바꾸기 → 저장 순서로 감쌈
function playersRepository(uid, existing = []) {
  const base = new CollectionRepository({
    add: data => addDoc(collection(db, 'users', uid, 'players'), data),
    update: (id, data) => updateDoc(doc(db, 'users', uid, 'players', id), data),
    remove: id => deleteDoc(doc(db, 'users', uid, 'players', id)),
  })
  return new FriendlyErrorRepository(
    new ValidatingRepository(
      new AdaptingRepository(base, playerAdapter, serverTimestamp),
      player => validatePlayer(player, existing),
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
    return run(() => playersRepository(uid, players).add(player))
  }

  // 수정할 때는 자기 자신을 빼고 이름 중복을 검사함
  function updatePlayer(player, input) {
    const others = players.filter(item => item.id !== player.id)
    const next = { name: input.name.trim(), position: input.position }
    return run(() => playersRepository(uid, others).update(player.id, next))
  }

  function removePlayer(player) {
    return run(() => playersRepository(uid).remove(player.id))
  }

  return { players, loading, busy, message, addPlayer, updatePlayer, removePlayer }
}
