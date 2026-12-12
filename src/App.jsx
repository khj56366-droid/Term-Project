import { useState } from 'react'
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

export default function App() {
  const { user, ready, message } = useAuth()
  const [leaving, setLeaving] = useState(false)
  const [sessionError, setSessionError] = useState('')// 음 화면 기록?
  const [page, setPage] = useState('home') 

  async function logout() {
    if (leaving) return
    setLeaving(true)
    setSessionError('')
    try { await signOut(auth); setPage('home') } // 로그아웃하면 처음 로그인화면으로 돌아가기
    catch (error) { setSessionError(errorMessage(error)) }
    finally { setLeaving(false) }
  }

  return (
    <main className="shell">
      <header className="masthead">
        <span>⚽ FOOTBALL LOG</span><span>React + Firebase</span>
      </header>
      <section className="intro">
        <p className="eyebrow">기록 남기기</p>
        <h1>축구 기록장</h1>
        <p>경기 결과와 선수의 스텟을 기록하고, 시즌 목표를 확인해보자!</p>
      </section>
      {setupError ? (
        <section className="panel">
          <h2>Firebase 연결 준비</h2>
          <p>.env.example을 .env.local로 복사한 뒤, Firebase 웹 앱의 설정값 4개를 입력하세요.</p>
          <p>파일을 저장하고 개발 서버를 다시 시작하면 로그인 화면이 나타납니다.</p>
        </section>
      ) : !ready ? (
        <p role="status">로그인 상태를 확인중…</p>
      ) : (
        <>
          {user && <div className="account">
            <span>{user.email}</span>
            <button className="quiet" disabled={leaving} onClick={logout}>로그아웃</button>
          </div>}
          {(message || sessionError) && <p role="alert" className="error">{message || sessionError}</p>}
          {!user ? <AuthPanel />
            : page === 'players'
              ? <PlayersPanel key={user.uid} uid={user.uid} onBack={() => setPage('home')} />
            : page === 'team'
              ? <MatchesPanel key={user.uid} uid={user.uid} onBack={() => setPage('home')} />
            : page === 'schedule'
              ? <SchedulePanel key={user.uid} uid={user.uid} onBack={() => setPage('home')} />
            : page === 'goals'
              ? <GoalsPanel key={user.uid} uid={user.uid} onBack={() => setPage('home')} />
              : <HomePanel key={user.uid} user={user} onOpen={setPage} />}
        </>
      )}
      <footer>초급프로젝트 Term Project · 로그인한 사용자는 자신의 기록만 볼 수 있습니다.</footer>
    </main>
  )
}
