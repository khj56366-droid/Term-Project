import { useRef, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot,
  orderBy, query, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { errorMessage } from './errors'
import { matchAdapter } from './data/adapters'
import { validateMatch } from './domain/validation'
import { getStore, useStore } from './data/store'

// 화면 입력값(문자열)을 저장할 모양(숫자)로 바꿈
function buildMatch(input) {
  const toNumber = value => (value === '' ? NaN : Number(value))
  return {
    type: input.type,
    date: input.date,
    opponent: input.opponent.trim(),
    ourScore: toNumber(input.ourScore),
    theirScore: toNumber(input.theirScore),
    scorers: (input.scorers ?? []).map(item => ({
      playerId: item.playerId,
      goals: item.goals === '' ? 0 : Number(item.goals),
      assists: item.assists === '' ? 0 : Number(item.assists),
    })),
  }
}

// 로그인한 사용자의 경기 목록을 최근 날짜순으로 
function matchesStore(uid) {
  return getStore(`users/${uid}/matches`, (onData, onError) => {
    const matchQuery = query(collection(db, 'users', uid, 'matches'), orderBy('date', 'desc'))
    return onSnapshot(matchQuery, snapshot => onData(matchAdapter.fromSnapshot(snapshot)), onError)
  })
}

export function useMatches(uid) {
  const { items: matches, loading, error } = useStore(matchesStore(uid))
  const [busy, setBusy] = useState(false)
  const [actionMessage, setMessage] = useState('')
  const pending = useRef(false)
  const message = actionMessage || (error ? errorMessage(error) : '')

  async function run(action) {
    if (pending.current) return false
    pending.current = true
    setBusy(true)
    setMessage('')
    try { await action(); return true }
    catch (error) { setMessage(errorMessage(error)); return false }
    finally { pending.current = false; setBusy(false) }
  }

  function addMatch(input) {
    const match = buildMatch(input)
    const problem = validateMatch(match)
    if (problem) {
      setMessage(problem)
      return Promise.resolve(false)
    }
    return run(() => addDoc(collection(db, 'users', uid, 'matches'), {
      ...matchAdapter.toStore(match),
      createdAt: serverTimestamp(),
    }))
  }

  function removeMatch(match) {
    return run(() => deleteDoc(doc(db, 'users', uid, 'matches', match.id)))
  }

  return { matches, loading, busy, message, addMatch, removeMatch }
}
