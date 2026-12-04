// 로그인 후 처음 보이는 화면입니다.
// 지금은 화면 틀만 있고, 숫자와 메뉴는 다음 단계에서 Firebase 데이터와 연결합니다.
const summary = [
  { label: '경기', value: 0 },
  { label: '골', value: 0 },
  { label: '어시스트', value: 0 },
  { label: '승률', value: '-' },
]

const menus = [
  { title: '팀 기록', description: '팀 경기 기록을 관리' },
  { title: '선수 기록', description: '골, 어시스트를 관리' },
  { title: '경기 일정', description: '경기 일정을 확인' },
  { title: '시즌 목표', description: '팀 목표를 세우고 달성률을 확인' },
]

export default function HomePanel({ user }) {
  const name = user.email ? user.email.split('@')[0] : '선수'

  return (
    <div className="home">
      <section className="panel">
        <div className="section-heading">
          <h2>{name}님의 시즌 요약</h2>
          <span>아직 기록한 경기가 없어요</span>
        </div>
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
          <div key={menu.title} className="menu-card">
            <div className="menu-head">
              <h3>{menu.title}</h3>
              <span className="badge">준비 중</span>
            </div>
            <p>{menu.description}</p>
          </div>
        ))}
      </section>
    </div>
  )
}
