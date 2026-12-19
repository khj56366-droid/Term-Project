import { useRef, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot,
  orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from './firebase'
import { errorMessage } from './errors'
import { scheduleAdapter } from './data/adapters'
import { todayString, validateSchedule } from './domain/validation'
import { getStore, useStore } from './data/store'
import { CollectionRepository, AdaptingRepository, FriendlyErrorRepository,
  ValidatingRepository } from './data/repository'

export { daysUntil, dDayLabel } from './domain/progress'

const byDateTime = (a, b) => (a.date + a.time).localeCompare(b.date + b.time)

// 화면 입력값을 저장할 모양으로 정리
function buildSchedule(input) {
  return {
    type: input.type,
    date: input.date,
    time: input.time,
    opponent: input.opponent.trim(),
    place: input.place.trim(),
  }
}

// [패턴: Observer]
function schedulesStore(uid) {
  return getStore(`users/${uid}/schedules`, (onData, onError) => {
    const scheduleQuery = query(collection(db, 'users', uid, 'schedules'), orderBy('date', 'asc'))
    return onSnapshot(scheduleQuery, snapshot => onData(scheduleAdapter.fromSnapshot(snapshot)), onError)
  })
}

// [패턴: Decorator]
function schedulesRepository(uid) {
  const base = new CollectionRepository({
    add: data => addDoc(collection(db, 'users', uid, 'schedules'), data),
    update: (id, data) => updateDoc(doc(db, 'users', uid, 'schedules', id), data),
    remove: id => deleteDoc(doc(db, 'users', uid, 'schedules', id)),
  })
  return new FriendlyErrorRepository(
    new ValidatingRepository(
      new AdaptingRepository(base, scheduleAdapter, serverTimestamp),
      schedule => validateSchedule(schedule),
    ),
    errorMessage,
  )
}

export function useSchedules(uid) {
  const { items, loading, error } = useStore(schedulesStore(uid))
  const [busy, setBusy] = useState(false)
  const [actionMessage, setMessage] = useState('')
  const pending = useRef(false)
  const message = actionMessage || (error ? errorMessage(error) : '')

  const today = todayString()
  const schedules = [...items].sort(byDateTime)
  const upcoming = schedules.filter(item => item.date >= today)
  const past = schedules.filter(item => item.date < today).reverse()

  async function run(action) {
    if (pending.current) return false
    pending.current = true
    setBusy(true)
    setMessage('')
    try { await action(); return true }
    catch (error) { setMessage(error.userMessage ?? errorMessage(error)); return false }
    finally { pending.current = false; setBusy(false) }
  }

  function addSchedule(input) {
    return run(() => schedulesRepository(uid).add(buildSchedule(input)))
  }

  // 날짜를 옮기는 일정도 오늘 이후로만 바꿀 수 있음 (validateSchedule 그대로 사용)
  function updateSchedule(id, input) {
    return run(() => schedulesRepository(uid).update(id, buildSchedule(input)))
  }

  function removeSchedule(schedule) {
    return run(() => schedulesRepository(uid).remove(schedule.id))
  }

  return { schedules, upcoming, past, loading, busy, message, addSchedule, updateSchedule, removeSchedule }
}
