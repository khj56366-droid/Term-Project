// 로그인 후 처음 보이는 화면입니다. 시즌 요약은 저장된 경기 기록으로 계산합니다.
import { useMatches } from '../useMatches'
import { teamSummary } from '../stats'

// ready: true인 메뉴만 누를 수 있습니다. 나머지는 다음 단계에서 연결합니다.
const menus = [
  { id: 'team', title: '팀 기록', description: '팀 경기 기록을 관리', ready: true },
  { id: 'players', title: '선수 기록', description: '골, 어시스트를 관리', ready: true },
  { id: 'schedule', title: '경기 일정', description: '경기 일정을 확인', ready: false },
  { id: 'goals', title: '시즌 목표', description: '팀 목표를 세우고 달성률을 확인', ready: false },
]

export default function HomePanel({ user, onOpen }) {
  const name = user.email ? user.email.split('@')[0] : '선수'
  const { matches, loading, message } = useMatches(user.uid)
  const team = teamSummary(matches)
  const summary = [
    { label: '경기', value: team.played },
    { label: '골', value: team.goals },
    { label: '어시스트', value: team.assists },
    { label: '승률', value: team.winRate === null ? '-' : `${team.winRate}%` },
  ]

  return (
    <div className="home">
      <section className="panel">
        <div className="section-heading">
          <h2>{name}님의 시즌 요약</h2>
          <span>
            {loading ? '기록을 불러오는 중…'
              : team.played ? `${team.wins}승 ${team.draws}무 ${team.losses}패`
                : '아직 기록한 경기가 없어요'}
          </span>
        </div>
        {message && <p className="error" role="alert">{message}</p>}
        <div className="stat-grid">
          {summary.map(item => (
            <div key={item.label} className="stat-card">
              <span className="stat-label">{item.label}</span>
              <strong>{item.value}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="menu-grid">
        {menus.map(menu => (
          <button key={menu.id} className="menu-card" disabled={!menu.ready}
            onClick={() => onOpen?.(menu.id)}>
            <div className="menu-head">
              <h3>{menu.title}</h3>
              {!menu.ready && <span className="badge">준비 중</span>}
            </div>
            <p>{menu.description}</p>
          </button>
        ))}
      </section>
    </div>
  )
}
