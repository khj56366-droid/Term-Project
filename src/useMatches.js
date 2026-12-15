import { useRef, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot,
  orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from './firebase'
import { errorMessage } from './errors'
import { matchAdapter } from './data/adapters'
import { validateMatch } from './domain/validation'
import { getStore, useStore } from './data/store'
import { CollectionRepository, AdaptingRepository, FriendlyErrorRepository,
  ValidatingRepository } from './data/repository'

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

// [패턴: Decorator] 오류 문구 → 검사 → 모양 바꾸기 → 저장 순서로 감쌈
function matchesRepository(uid) {
  const base = new CollectionRepository({
    add: data => addDoc(collection(db, 'users', uid, 'matches'), data),
    update: (id, data) => updateDoc(doc(db, 'users', uid, 'matches', id), data),
    remove: id => deleteDoc(doc(db, 'users', uid, 'matches', id)),
  })
  return new FriendlyErrorRepository(
    new ValidatingRepository(
      new AdaptingRepository(base, matchAdapter, serverTimestamp),
      match => validateMatch(match),
    ),
    errorMessage,
  )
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
    catch (error) { setMessage(error.userMessage ?? errorMessage(error)); return false }
    finally { pending.current = false; setBusy(false) }
  }

  function addMatch(input) {
    return run(() => matchesRepository(uid).add(buildMatch(input)))
  }

  function updateMatch(id, input) {
    return run(() => matchesRepository(uid).update(id, buildMatch(input)))
  }

  function removeMatch(match) {
    return run(() => matchesRepository(uid).remove(match.id))
  }

  return { matches, loading, busy, message, addMatch, updateMatch, removeMatch }
}
