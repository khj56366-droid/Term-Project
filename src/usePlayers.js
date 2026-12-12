import { useRef, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot,
  orderBy, query, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { errorMessage } from './errors'
import { playerAdapter } from './data/adapters'
import { getStore, useStore } from './data/store'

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
    catch (error) { setMessage(errorMessage(error)); return false }
    finally { pending.current = false; setBusy(false) }
  }

  function addPlayer(input) {
    const name = input.name.trim()
    if (!name || name.length > 10) {
      setMessage('선수 이름은 공백 제외 1~10자로 입력')
      return Promise.resolve(false)
    }
    if (!POSITIONS.some(item => item.id === input.position)) {
      setMessage('포지션을 선택하세요.')
      return Promise.resolve(false)
    }
    return run(() => addDoc(collection(db, 'users', uid, 'players'), {
      ...playerAdapter.toStore({ name, position: input.position }),
      createdAt: serverTimestamp(),
    }))
  }

  function removePlayer(player) {
    return run(() => deleteDoc(doc(db, 'users', uid, 'players', player.id)))
  }

  return { players, loading, busy, message, addPlayer, removePlayer }
}
