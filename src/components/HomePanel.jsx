import { useState } from 'react'
import { useMatches } from '../useMatches'
import { usePlayers } from '../usePlayers'
import { useSchedules, daysUntil, dDayLabel } from '../useSchedules'
import { useGoals } from '../useGoals'
import { teamSummary, recentForm } from '../stats'
import { MATCH_TYPES } from '../domain/matchTypes'
import MenuIcon from './MenuIcon.jsx'

export default function HomePanel({ user, onOpen }) {
  const name = user.email ? user.email.split('@')[0] : '선수'
  const { matches, loading, message } = useMatches(user.uid)
  const { players } = usePlayers(user.uid)
  const { upcoming } = useSchedules(user.uid)
  const { goals } = useGoals(user.uid)
  const [filter, setFilter] = useState('all')
  const shown = filter === 'all' ? matches : matches.filter(match => match.type === filter)
  const team = teamSummary(shown)
  const form = recentForm(shown)
  const latest = shown[0]
  const next = upcoming[0]
  const doneGoals = goals.filter(goal => goal.done).length

  const resultLabel = { W: '승', D: '무', L: '패' }
  const filters = [{ id: 'all', label: '전체' }, ...MATCH_TYPES.map(type => ({ id: type.id, label: type.label }))]

  const cards = [
    {
      id: 'team', icon: '⚽', title: '팀 기록', badge: `경기 ${team.played}`,
      meta: latest ? `최근 ${latest.date} vs ${latest.opponent} · ${latest.ourScore}:${latest.theirScore}` : '경기 결과를 기록해 보세요',
    },
    {
      id: 'players', icon: '👤', title: '선수 기록', badge: `${players.length}명`,
      meta: players.length ? `골, 어시스트 순위 · 선수 ${players.length}명` : '선수를 등록해 보세요',
    },
    {
      id: 'schedule', icon: '📅', title: '경기 일정', badge: next ? dDayLabel(daysUntil(next.date)) : '일정 없음',
      meta: next ? `다음 경기 ${next.date} vs ${next.opponent}` : '다음 경기 일정을 등록해 보세요',
    },
    {
      id: 'goals', icon: '🎯', title: '시즌 목표', badge: `달성 ${doneGoals}/${goals.length}`,
      meta: goals.length ? `목표 ${goals.length}개 중 ${doneGoals}개 달성` : '이번 시즌 목표를 세워 보세요',
    },
  ]

  return (
    <div className="home">
      <div className="chips" role="group" aria-label="경기 유형 필터">
        {filters.map(item => (
          <button key={item.id} className={filter === item.id ? 'chip active' : 'chip'}
            aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>{item.label}</button>
        ))}
      </div>

      <div className="home-heading">
        <div className="season-title">
          <h2>{name}님의 시즌</h2>
          <div className="season-box" aria-label="시즌 성적">
            <span><strong>{team.played}</strong>경기</span>
            <span><strong>{team.wins}</strong>승</span>
            <span><strong>{team.draws}</strong>무</span>
            <span><strong>{team.losses}</strong>패</span>
          </div>
          <div className="season-box" aria-label="팀 득점">
            <span><strong>{team.goals}</strong>득점</span>
            <span><strong>{team.conceded}</strong>실점</span>
            <span>득실 <strong>{team.goalDiff > 0 ? `+${team.goalDiff}` : team.goalDiff}</strong></span>
            <span><strong>{team.assists}</strong>도움</span>
          </div>
          <div className="season-box" aria-label="승률">
            <span>승률 <strong>{team.winRate === null ? '-' : `${team.winRate}%`}</strong></span>
          </div>
          {form.length > 0 && (
            <div className="season-box form-box" aria-label={`최근 ${form.length}경기 ${form.map(r => resultLabel[r]).join(' ')}`}>
              <span>최근</span>
              {form.map((r, i) => <span key={i} className={`form-dot form-${r}`} aria-hidden="true">{resultLabel[r]}</span>)}
            </div>
          )}
        </div>
        <span className="hint">
          {loading ? '기록을 불러오는 중…'
            : team.played ? `${filter === 'all' ? '전체' : filters.find(item => item.id === filter).label} 경기 기록으로 계산했어요`
              : filter === 'all' ? '아직 기록한 경기가 없어요' : '이 유형으로 기록한 경기가 없어요'}
        </span>
      </div>
      {message && <p className="error" role="alert">{message}</p>}

      <section className="video-grid">
        {cards.map(card => (
          <button key={card.id} className="video-card" onClick={() => onOpen?.(card.id)}>
            <span className={`thumb thumb-${card.id}`} aria-hidden="true">
              <MenuIcon id={card.id} emoji={card.icon} large />
              <span className="thumb-badge">{card.badge}</span>
            </span>
            <span className="video-meta">
              <span className="avatar" aria-hidden="true"><MenuIcon id={card.id} emoji={card.icon} /></span>
              <span>
                <span className="card-title">{card.title}</span>
                <span className="card-sub">{card.meta}</span>
              </span>
            </span>
          </button>
        ))}
      </section>

      <section>
        <h2 className="shelf-title"><span aria-hidden="true">📅</span><span>다가오는 일정</span></h2>
        <div className="shelf">
          {upcoming.slice(0, 6).map(schedule => (
            <button key={schedule.id} className="short-card" onClick={() => onOpen?.('schedule')}>
              <strong>{dDayLabel(daysUntil(schedule.date))}</strong>
              <span>
                <span className="card-title">vs {schedule.opponent}</span>
                <span className="card-sub">{schedule.date}{schedule.time && ` ${schedule.time}`}</span>
                {schedule.place && <span className="card-sub">{schedule.place}</span>}
              </span>
            </button>
          ))}
          {!upcoming.length && (
            <button className="short-card" onClick={() => onOpen?.('schedule')}>
              <strong>+</strong>
              <span>
                <span className="card-title">일정 추가</span>
                <span className="card-sub">다음 경기를 등록하면 여기에 D-day가 보여요</span>
              </span>
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
