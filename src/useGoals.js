import { useRef, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot,
  orderBy, query, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { errorMessage } from './errors'
import { goalAdapter } from './data/adapters'
import { GOAL_METRICS, validateGoal } from './domain/validation'
import { getStore, useStore } from './data/store'
import { CollectionRepository, AdaptingRepository, FriendlyErrorRepository,
  ValidatingRepository } from './data/repository'
import { useMatches } from './useMatches'
import { teamSummary } from './stats'

export function goalProgress(goal, matches) {
  const seasonMatches = matches.filter(match => match.date.startsWith(`${goal.season}-`))
  const current = teamSummary(seasonMatches)[goal.metric] ?? 0
  const percent = goal.target ? Math.min(100, Math.round((current / goal.target) * 100)) : 0
  return { current, percent, done: current >= goal.target }
}

const metricOrder = metric => GOAL_METRICS.findIndex(item => item.id === metric)
const bySeasonThenMetric = (a, b) => b.season - a.season || metricOrder(a.metric) - metricOrder(b.metric)

// [패턴: Observer]
function goalsStore(uid) {
  return getStore(`users/${uid}/goals`, (onData, onError) => {
    const goalQuery = query(collection(db, 'users', uid, 'goals'), orderBy('season', 'desc'))
    return onSnapshot(goalQuery, snapshot => onData(goalAdapter.fromSnapshot(snapshot)), onError)
  })
}

// [패턴: Decorator]
function goalsRepository(uid, existing) {
  const base = new CollectionRepository({
    add: data => addDoc(collection(db, 'users', uid, 'goals'), data),
    remove: id => deleteDoc(doc(db, 'users', uid, 'goals', id)),
  })
  return new FriendlyErrorRepository(
    new ValidatingRepository(
      new AdaptingRepository(base, goalAdapter, serverTimestamp),
      goal => validateGoal(goal, existing),
    ),
    errorMessage,
  )
}

export function useGoals(uid) {
  const { items, loading: goalsLoading, error } = useStore(goalsStore(uid))
  const { matches, loading: matchesLoading } = useMatches(uid)
  const [busy, setBusy] = useState(false)
  const [actionMessage, setMessage] = useState('')
  const pending = useRef(false)
  const message = actionMessage || (error ? errorMessage(error) : '')
  const loading = goalsLoading || matchesLoading

  const goals = [...items].sort(bySeasonThenMetric)
    .map(goal => ({ ...goal, ...goalProgress(goal, matches) }))

  async function run(action) {
    if (pending.current) return false
    pending.current = true
    setBusy(true)
    setMessage('')
    try { await action(); return true }
    catch (error) { setMessage(error.userMessage ?? errorMessage(error)); return false }
    finally { pending.current = false; setBusy(false) }
  }

  function addGoal(input) {
    const toNumber = value => (value === '' ? NaN : Number(value))
    return run(() => goalsRepository(uid, items).add({
      season: toNumber(input.season),
      metric: input.metric,
      target: toNumber(input.target),
    }))
  }

  function removeGoal(goal) {
    return run(() => goalsRepository(uid, items).remove(goal.id))
  }

  return { goals, loading, busy, message, addGoal, removeGoal }
}
