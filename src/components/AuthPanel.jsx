import { useRef, useState } from 'react'
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth'
import { auth } from '../firebase'
import { errorMessage } from '../errors'

export default function AuthPanel() {
  // [입력] value는 상태를 표시하고 onChange는 입력한 값으로 상태를 바꿉니다.
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSignup, setIsSignup] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [notice, setNotice] = useState('')
  const pending = useRef(false)

  async function submit(event) {
    event.preventDefault() // 폼 제출 때문에 브라우저가 새로고침되지 않게 합니다.
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setMessage('')
    setNotice('')
    try {
      // [로그인] 가입과 로그인의 요청 함수를 고릅니다. 화면 전환은 useAuth가 알립니다.
      const action = isSignup
        ? createUserWithEmailAndPassword
        : signInWithEmailAndPassword
      await action(auth, email.trim(), password)
      setPassword('')
    } catch (error) {
      setMessage(errorMessage(error))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  async function resetPassword() {
    if (pending.current) return
    setMessage('')
    setNotice('')
    if (!email.trim()) return setMessage('위에 이메일을 먼저 입력하세요.')
    pending.current = true
    setBusy(true)
    const sent = '가입된 이메일이라면 비밀번호 재설정 메일이 도착합니다. 스팸함도 확인하세요.'
    try {
      await sendPasswordResetEmail(auth, email.trim())
      setNotice(sent)
    } catch (error) {
      // 가입 여부를 드러내지 않도록 같은 문구를 보여줌
      if (error.code === 'auth/user-not-found') setNotice(sent)
      else setMessage(errorMessage(error))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function changeMode() {
    setIsSignup(previous => !previous)
    setMessage('')
    setNotice('')
    setPassword('')
  }

  return (
    <section className="panel auth-panel">
      <div className="section-heading"><h2>{isSignup ? '회원가입' : '로그인'}</h2><span>이메일 계정</span></div>
      <form onSubmit={submit}>
        <label htmlFor="email">이메일</label>
        <input id="email" value={email} onChange={event => setEmail(event.target.value)}
          type="email" autoComplete="username" required disabled={busy} />
        <label htmlFor="password">비밀번호</label>
        <input id="password" value={password} onChange={event => setPassword(event.target.value)}
          type="password" required disabled={busy} minLength={isSignup ? 7 : 6}
          autoComplete={isSignup ? 'new-password' : 'current-password'} />
        <p className="hint">{isSignup ? '7자 이상으로 입력하세요.' : '가입한 이메일과 비밀번호로 로그인하세요.'}</p>
        {message && <p className="error" role="alert">{message}</p>}
        {notice && <p className="notice" role="status">{notice}</p>}
        <button className="primary wide" disabled={busy}>{busy ? '처리 중…' : isSignup ? '계정 만들기' : '로그인'}</button>
      </form>
      <div className="auth-links">
        <button className="quiet mode" disabled={busy} onClick={changeMode}>
          {isSignup ? '계정이 있나요? 로그인' : '처음인가요? 회원가입'}
        </button>
        {!isSignup && (
          <button className="quiet mode" disabled={busy} onClick={resetPassword}>비밀번호를 잊으셨나요?</button>
        )}
      </div>
    </section>
  )
}
