import { useEffect, useRef, useState } from 'react'

export default function ProfileMenu({ email, leaving, onPassword, onLogout }) {
  const [open, setOpen] = useState(false)
  const box = useRef(null)

  // 바깥을 누르거나 Esc를 누르면 닫기
  useEffect(() => {
    if (!open) return
    const onPointer = event => { if (!box.current?.contains(event.target)) setOpen(false) }
    const onKey = event => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  function choose(action) {
    setOpen(false)
    action()
  }

  return (
    <div className="profile" ref={box}>
      <button className="avatar" aria-label="내 계정 메뉴" aria-expanded={open}
        onClick={() => setOpen(previous => !previous)}>{(email || '?')[0].toUpperCase()}</button>
      {open && (
        <div className="profile-menu">
          <p className="profile-email">{email}</p>
          <button onClick={() => choose(onPassword)}>비밀번호 변경</button>
          <button disabled={leaving} onClick={() => choose(onLogout)}>로그아웃</button>
        </div>
      )}
    </div>
  )
}
