import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// [연결 1] Vite가 읽은 웹 앱 설정값으로 어느 Firebase 프로젝트인지 지정합니다.
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const setupError = Object.values(config).some(
  value => !value || value.includes('YOUR_'),
)

// [패턴: Singleton] Firebase 연결은 앱 전체에서 하나만 만들고 함께 씁니다.
export class FirebaseClient {
  static #instance = null
  static #creating = false

  static getInstance() {
    if (setupError) return null
    if (!FirebaseClient.#instance) {
      FirebaseClient.#creating = true
      try { FirebaseClient.#instance = new FirebaseClient() }
      finally { FirebaseClient.#creating = false }
    }
    return FirebaseClient.#instance
  }

  constructor() {
    if (!FirebaseClient.#creating) {
      throw new Error('new FirebaseClient() 대신 FirebaseClient.getInstance()를 사용하세요.')
    }
    this.app = initializeApp(config)
    this.auth = getAuth(this.app)
    this.db = getFirestore(this.app)
  }
}

// [연결 2] 기존 코드가 그대로 쓸 수 있도록 하나뿐인 인스턴스의 auth와 db를 내보냅니다.
const client = FirebaseClient.getInstance()
export const auth = client?.auth ?? null
export const db = client?.db ?? null
