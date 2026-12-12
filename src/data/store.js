// [패턴: Observer]
// 저장소(Subject)가 데이터를 하나만 가지고, 구독한 화면(Observer)들에게 바뀔 때마다 알립니다.
// 같은 데이터를 여러 화면이 봐도 Firestore 구독은 저장소당 하나만 열립니다.
// 첫 화면이 구독하면 연결을 열고, 마지막 화면이 떠나면 연결을 닫습니다.

import { useSyncExternalStore } from 'react'

const initialState = { items: [], loading: true, error: null }

export class ObservableStore {
  #listeners = new Set()
  #stopSource = null
  #state = initialState

  constructor(source) {
    this.source = source
  }

  getState = () => this.#state

  subscribe = listener => {
    this.#listeners.add(listener)
    if (this.#listeners.size === 1) this.#start()
    return () => {
      this.#listeners.delete(listener)
      if (this.#listeners.size === 0) this.#stop()
    }
  }

  get listenerCount() {
    return this.#listeners.size
  }

  #start() {
    this.#stopSource = this.source(
      items => this.#notify({ items, loading: false, error: null }),
      error => this.#notify({ ...this.#state, loading: false, error }),
    )
  }

  #stop() {
    this.#stopSource?.()
    this.#stopSource = null
    this.#state = initialState
  }

  #notify(next) {
    this.#state = next
    this.#listeners.forEach(listener => listener(next))
  }
}

const stores = new Map()

export function getStore(key, source) {
  if (!stores.has(key)) stores.set(key, new ObservableStore(source))
  return stores.get(key)
}

export function useStore(store) {
  return useSyncExternalStore(store.subscribe, store.getState)
}
