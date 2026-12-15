import { useRef, useState } from 'react'
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth'
import { errorMessage } from '../errors'

const emptyForm = { current: '', next: '', confirm: '' }

export default function PasswordPanel({ user }) {
  const [form, setForm] = useState(emptyForm)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [done, setDone] = useState(false)
  const pending = useRef(false)

  function change(field, value) {
    setForm(previous => ({ ...previous, [field]: value }))
    setDone(false)
  }

  async function submit(event) {
    event.preventDefault()
    if (pending.current) return
    setMessage('')
    setDone(false)
    if (form.next !== form.confirm) return setMessage('새 비밀번호가 서로 다릅니다.')
    if (form.next === form.current) return setMessage('지금과 다른 비밀번호를 입력하세요.')

    pending.current = true
    setBusy(true)
    try {
      // 1. 현재 비밀번호 확인
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, form.current))
      // 2. 새 비밀번호 저장
      await updatePassword(user, form.next)
      setForm(emptyForm)
      setDone(true)
    } catch (error) {
      const wrong = ['auth/invalid-credential', 'auth/wrong-password'].includes(error.code)
      setMessage(wrong ? '현재 비밀번호가 맞지 않습니다.' : errorMessage(error))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return (
    <section className="panel auth-panel">
      <div className="section-heading"><h2>비밀번호 변경</h2></div>
      <form onSubmit={submit}>
        <input hidden type="email" value={user.email ?? ''} autoComplete="username" readOnly />
        <label htmlFor="current-password">현재 비밀번호</label>
        <input id="current-password" type="password" value={form.current} required disabled={busy}
          autoComplete="current-password" onChange={event => change('current', event.target.value)} />
        <label htmlFor="new-password">새 비밀번호 (7자 이상)</label>
        <input id="new-password" type="password" value={form.next} minLength={7} required disabled={busy}
          autoComplete="new-password" onChange={event => change('next', event.target.value)} />
        <label htmlFor="confirm-password">새 비밀번호 확인</label>
        <input id="confirm-password" type="password" value={form.confirm} minLength={7} required disabled={busy}
          autoComplete="new-password" onChange={event => change('confirm', event.target.value)} />
        {message && <p className="error" role="alert">{message}</p>}
        {done && <p className="notice" role="status">비밀번호를 바꿨어요.</p>}
        <button className="primary wide" disabled={busy}>{busy ? '변경 중…' : '비밀번호 변경'}</button>
      </form>
    </section>
  )
}
