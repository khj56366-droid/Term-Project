import { useEffect, useState } from 'react'
import { signOut } from 'firebase/auth'
import { auth, setupError } from './firebase'
import { errorMessage } from './errors'
import { useAuth } from './useAuth'
import AuthPanel from './components/AuthPanel.jsx'
import HomePanel from './components/HomePanel.jsx'
import PlayersPanel from './components/PlayersPanel.jsx'
import MatchesPanel from './components/MatchesPanel.jsx'
import SchedulePanel from './components/SchedulePanel.jsx'
import GoalsPanel from './components/GoalsPanel.jsx'
import PasswordPanel from './components/PasswordPanel.jsx'
import ProfileMenu from './components/ProfileMenu.jsx'
import MenuIcon from './components/MenuIcon.jsx'

const pages = [
  { id: 'home', icon: '🏠', label: '홈' },
  { id: 'team', icon: '⚽', label: '팀 기록' },
  { id: 'players', icon: '👤', label: '선수' },
  { id: 'schedule', icon: '📅', label: '일정' },
  { id: 'goals', icon: '🎯', label: '목표' },
]

function pageFromHash() {
  const id = window.location.hash.slice(1)
  return id === 'password' || pages.some(item => item.id === id) ? id : 'home'
}

function firstTheme() {
  const saved = localStorage.getItem('theme')
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export default function App() {
  const { user, ready, message } = useAuth()
  const [leaving, setLeaving] = useState(false)
  const [sessionError, setSessionError] = useState('')
  const [page, setCurrentPage] = useState(pageFromHash)
  const [theme, setTheme] = useState(firstTheme)

  // 1. 뒤로가기, 앞으로가기
  useEffect(() => {
    const onBackForward = () => setCurrentPage(pageFromHash())
    window.addEventListener('popstate', onBackForward)
    return () => window.removeEventListener('popstate', onBackForward)
  }, [])

  // 2. 화면 이동을 브라우저 기록에 남기기
  function setPage(id) {
    if (id === page) return
    const { pathname, search } = window.location
    window.history.pushState(null, '', id === 'home' ? pathname + search : `#${id}`)
    setCurrentPage(id)
    window.scrollTo(0, 0)
  }

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])

  async function logout() {
    if (leaving) return
    setLeaving(true)
    setSessionError('')
    try {
      await signOut(auth)
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
      setCurrentPage('home')
    }
    catch (error) { setSessionError(errorMessage(error)) }
    finally { setLeaving(false) }
  }

  const goHome = () => setPage('home')
  const isDark = theme === 'dark'

  function currentPanel() {
    if (page === 'players') return <PlayersPanel key={user.uid} uid={user.uid} onBack={goHome} />
    if (page === 'team') return <MatchesPanel key={user.uid} uid={user.uid} onBack={goHome} />
    if (page === 'schedule') return <SchedulePanel key={user.uid} uid={user.uid} onBack={goHome} />
    if (page === 'goals') return <GoalsPanel key={user.uid} uid={user.uid} onBack={goHome} />
    if (page === 'password') return <PasswordPanel key={user.uid} user={user} />
    return <HomePanel key={user.uid} user={user} onOpen={setPage} />
  }

  return (
    <>
      <header className="topbar">
        <button className="logo" onClick={goHome} aria-label="홈으로">
          <span className="logo-mark" aria-hidden="true">⚽</span>FOOTBALL LOG
        </button>
        <div className="topbar-actions">
          <button className="icon-button" onClick={() => setTheme(isDark ? 'light' : 'dark')}
            aria-label={isDark ? '라이트 모드로 바꾸기' : '다크 모드로 바꾸기'}>{isDark ? '☀️' : '🌙'}</button>
          {user && (
            <ProfileMenu email={user.email} leaving={leaving}
              onPassword={() => setPage('password')} onLogout={logout} />
          )}
        </div>
      </header>

      <div className="layout">
        {user && (
          <nav className="rail" aria-label="메뉴">
            {pages.map(item => (
              <button key={item.id} className="rail-item" onClick={() => setPage(item.id)}
                aria-current={page === item.id ? 'page' : undefined}>
                <span aria-hidden="true"><MenuIcon id={item.id} emoji={item.icon} /></span><span>{item.label}</span>
              </button>
            ))}
          </nav>
        )}

        <main className="content">
          {setupError ? (
            <section className="panel">
              <h2>Firebase 연결 준비</h2>
              <p>.env.example을 .env.local로 복사한 뒤, Firebase 웹 앱의 설정값 4개를 입력하세요.</p>
              <p>파일을 저장하고 개발 서버를 다시 시작하면 로그인 화면이 나타납니다.</p>
            </section>
          ) : !ready ? (
            <p role="status" className="empty">로그인 상태를 확인중…</p>
          ) : (
            <>
              {(message || sessionError) && <p role="alert" className="error">{message || sessionError}</p>}
              {user ? currentPanel() : (
                <>
                  <section className="intro">
                    <p className="eyebrow">기록 남기기</p>
                    <h1>축구 기록장</h1>
                    <p>경기 결과와 선수의 스텟을 기록하고, 시즌 목표를 확인해보자!</p>
                  </section>
                  <AuthPanel />
                </>
              )}
            </>
          )}
          <footer>초급프로젝트 Term Project · 로그인한 사용자는 자신의 기록만 볼 수 있습니다.</footer>
        </main>
      </div>
    </>
  )
}
