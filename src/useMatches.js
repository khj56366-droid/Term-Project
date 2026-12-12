import { useEffect, useRef, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot,
  orderBy, query, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { errorMessage } from './errors'
import { matchAdapter } from './data/adapters'
import { validateMatch } from './domain/validation'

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

export function useMatches(uid) {
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const pending = useRef(false)

  // 로그인한 사용자의 경기 목록(users/{uid}/matches)을 최근 날짜순서대로
  useEffect(() => {
    setMatches([])
    setLoading(true)
    setMessage('')
    const matchQuery = query(collection(db, 'users', uid, 'matches'), orderBy('date', 'desc'))
    const unsubscribe = onSnapshot(matchQuery, snapshot => {
      setMatches(matchAdapter.fromSnapshot(snapshot))
      setLoading(false)
    }, error => {
      setMessage(errorMessage(error))
      setLoading(false)
    })
    return unsubscribe
  }, [uid])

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
