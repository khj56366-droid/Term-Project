import { useEffect, useRef, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot,
  orderBy, query, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { errorMessage } from './errors'
import { matchAdapter } from './data/adapters'

const isCount = (value, max) => Number.isInteger(value) && value >= 0 && value <= max

function todayString() {
  const now = new Date()
  const pad = value => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

// 경기 입력 규칙을 검사. 문제가 있으면 안내 문구를, 없으면 null
export function validateMatch(match, today = todayString()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(match.date)) return '경기 날짜를 선택하세요.'
  if (match.date > today) return '아직 열리지 않은 경기는 기록할 수 없습니다.'
  if (!match.opponent || match.opponent.length > 20) return '상대 팀 이름은 1~20자로 입력하세요.'
  if (!isCount(match.ourScore, 99) || !isCount(match.theirScore, 99)) {
    return '점수는 0~99 사이의 정수로 입력하세요.'
  }

  const ids = match.scorers.map(item => item.playerId)
  if (ids.some(id => !id)) return '기록할 선수를 선택하세요.'
  if (new Set(ids).size !== ids.length) return '같은 선수를 두 번 기록할 수 없습니다.'
  if (match.scorers.some(item => !isCount(item.goals, 99) || !isCount(item.assists, 99))) {
    return '골과 어시스트는 0 이상의 정수로 입력하세요.'
  }

  const goals = match.scorers.reduce((sum, item) => sum + item.goals, 0)
  const assists = match.scorers.reduce((sum, item) => sum + item.assists, 0)
  if (goals > match.ourScore) return `선수들의 골 합계(${goals})가 우리 팀 점수(${match.ourScore})보다 많습니다.`
  if (assists > match.ourScore) return `어시스트 합계(${assists})가 우리 팀 점수(${match.ourScore})보다 많습니다.`
  return null
}

// 화면 입력값(문자열)을 저장할 모양(숫자)로 바꿈
function buildMatch(input) {
  const toNumber = value => (value === '' ? NaN : Number(value))
  return {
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
