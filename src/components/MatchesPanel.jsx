import { useState } from 'react'
import { useMatches } from '../useMatches'
import { usePlayers } from '../usePlayers'
import { useSchedules, daysUntil, dDayLabel } from '../useSchedules'
import { MATCH_TYPES, MatchType } from '../domain/matchTypes'

function today() {
  const now = new Date()
  const pad = value => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

const emptyForm = () => ({ type: MatchType.DEFAULT, date: today(), opponent: '', ourScore: '', theirScore: '', scorers: [] })

function resultOf(match) {
  if (match.ourScore > match.theirScore) return '승'
  if (match.ourScore < match.theirScore) return '패'
  return '무'
}

export default function MatchesPanel({ uid, onBack }) {
  const { matches, loading, busy, message, addMatch, updateMatch, removeMatch } = useMatches(uid)
  const { players } = usePlayers(uid)
  const { upcoming, past } = useSchedules(uid)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)

  const matchType = MatchType.create(form.type)
  const scorersFull = form.scorers.length >= matchType.maxScorers

  const playerName = id => players.find(player => player.id === id)?.name ?? '삭제된 선수'

  const recorded = schedule => matches.some(match => match.date === schedule.date && match.opponent === schedule.opponent)
  const planned = upcoming.filter(schedule => schedule.date > today())
  const waiting = [...upcoming.filter(schedule => schedule.date === today()), ...past]
    .filter(schedule => !recorded(schedule))
  const scheduleText = schedule => `${schedule.date}${schedule.time ? ` ${schedule.time}` : ''} vs ${schedule.opponent}`

  function fromSchedule(schedule) {
    const base = editingId ? emptyForm() : form
    setEditingId(null)
    setForm({ ...base, type: schedule.type, date: schedule.date, opponent: schedule.opponent })
    document.getElementById('our-score')?.focus()
  }

  function startEdit(match) {
    setEditingId(match.id)
    setForm({
      type: match.type,
      date: match.date,
      opponent: match.opponent,
      ourScore: String(match.ourScore),
      theirScore: String(match.theirScore),
      scorers: match.scorers.map(item => ({
        playerId: item.playerId, goals: String(item.goals), assists: String(item.assists),
      })),
    })
    document.getElementById('our-score')?.focus()
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm())
  }

  function change(field, value) {
    setForm(previous => ({ ...previous, [field]: value }))
  }

  function addScorer() {
    change('scorers', [...form.scorers, { playerId: '', goals: '1', assists: '' }])
  }

  function changeScorer(index, field, value) {
    change('scorers', form.scorers.map((item, i) => (i === index ? { ...item, [field]: value } : item)))
  }

  function removeScorer(index) {
    change('scorers', form.scorers.filter((_, i) => i !== index))
  }

  async function submit(event) {
    event.preventDefault()
    const saved = editingId ? await updateMatch(editingId, form) : await addMatch(form)
    if (saved) resetForm() // 저장 실패 시 입력 유지
  }

  async function remove(match) {
    if (!window.confirm(`${match.date} vs ${match.opponent} 경기를 삭제할까요?`)) return
    if (await removeMatch(match) && match.id === editingId) resetForm()
  }

  return (
    <section className="panel">
      <button className="quiet back" onClick={onBack}>← 메인</button>
      <div className="section-heading"><h2>팀 기록</h2><span>기록한 경기 {matches.length}개</span></div>

      <form onSubmit={submit}>
        {editingId && <p className="notice" role="status">✏️ 경기 기록을 수정하고 있어요.</p>}
        <div className="add-form">
          <label className="sr-only" htmlFor="match-type">경기 유형</label>
          <select id="match-type" value={form.type} disabled={busy}
            onChange={event => change('type', event.target.value)}>
            {MATCH_TYPES.map(type => (
              <option key={type.id} value={type.id}>{type.label}</option>
            ))}
          </select>
        </div>
        <div className="add-form">
          <label className="sr-only" htmlFor="match-date">경기 날짜</label>
          <input id="match-date" type="date" value={form.date} max={today()} required disabled={busy}
            onChange={event => change('date', event.target.value)} />
          <label className="sr-only" htmlFor="match-opponent">상대 팀</label>
          <input id="match-opponent" value={form.opponent} placeholder="상대 팀" maxLength={20} required disabled={busy}
            onChange={event => change('opponent', event.target.value)} />
        </div>
        <div className="add-form">
          <label className="sr-only" htmlFor="our-score">우리 점수</label>
          <input id="our-score" type="number" min="0" max="99" value={form.ourScore} placeholder="우리 점수" required disabled={busy}
            onChange={event => change('ourScore', event.target.value)} />
          <label className="sr-only" htmlFor="their-score">상대 점수</label>
          <input id="their-score" type="number" min="0" max="99" value={form.theirScore} placeholder="상대 점수" required disabled={busy}
            onChange={event => change('theirScore', event.target.value)} />
        </div>

        {form.scorers.map((item, index) => (
          <div className="add-form" key={index}>
            <select aria-label="득점 선수" value={item.playerId} disabled={busy}
              onChange={event => changeScorer(index, 'playerId', event.target.value)}>
              <option value="">선수 선택</option>
              {item.playerId && !players.some(player => player.id === item.playerId)
                && <option value={item.playerId}>삭제된 선수</option>}
              {players.map(player => <option key={player.id} value={player.id}>{player.name}</option>)}
            </select>
            <input type="number" min="0" max="99" aria-label="골" placeholder="골" value={item.goals} disabled={busy}
              onChange={event => changeScorer(index, 'goals', event.target.value)} />
            <input type="number" min="0" max="99" aria-label="어시스트" placeholder="도움" value={item.assists} disabled={busy}
              onChange={event => changeScorer(index, 'assists', event.target.value)} />
            <button type="button" className="quiet danger" disabled={busy} onClick={() => removeScorer(index)}>빼기</button>
          </div>
        ))}

        <button type="button" className="quiet" disabled={busy || !players.length || scorersFull} onClick={addScorer}>+ 득점 선수 추가</button>
        {scorersFull && <p className="hint">{matchType.label}은 선수를 최대 {matchType.maxScorers}명까지 기록할 수 있어요.</p>}
        {!players.length && <p className="hint">득점 선수를 기록하려면 먼저 선수 기록에서 선수를 등록하세요.</p>}
        <button className="primary wide" disabled={busy}>{busy ? '저장 중…' : editingId ? '수정 저장' : '경기 저장'}</button>
        {editingId && <button type="button" className="quiet wide" disabled={busy} onClick={resetForm}>수정 취소</button>}
      </form>

      {message && <p className="error" role="alert">{message}</p>}
      {loading ? <p role="status" className="empty">경기 목록을 불러오는 중…</p>
        : !matches.length && !planned.length && !waiting.length && <p className="empty">첫 경기를 기록해 보세요!</p>}

      {planned.length > 0 && (
        <>
          <h3 className="list-title">📅 예정된 경기</h3>
          <ul className="todo-list">
            {planned.map(schedule => (
              <li key={schedule.id} className="locked">
                <span className="todo-title">
                  <span className="badge accent">{dDayLabel(daysUntil(schedule.date))}</span>
                  <span>
                    <span className="hint">{MatchType.create(schedule.type).label} · </span>
                    {scheduleText(schedule)}
                    {schedule.place && <span className="hint"> · {schedule.place}</span>}
                  </span>
                </span>
                <span className="hint">경기 후 기록</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {waiting.length > 0 && (
        <>
          <h3 className="list-title">⏱ 결과 입력 대기</h3>
          <ul className="todo-list">
            {waiting.map(schedule => (
              <li key={schedule.id}>
                <span className="todo-title">
                  <span className="badge accent">{dDayLabel(daysUntil(schedule.date))}</span>
                  <span>
                    <span className="hint">{MatchType.create(schedule.type).label} · </span>
                    {scheduleText(schedule)}
                  </span>
                </span>
                <button className="primary" disabled={busy} onClick={() => fromSchedule(schedule)}
                  aria-label={`${schedule.date} ${schedule.opponent} 경기 결과 입력`}>결과 입력</button>
              </li>
            ))}
          </ul>
        </>
      )}

      {matches.length > 0 && <h3 className="list-title">경기 기록</h3>}
      <ul className="todo-list">
        {matches.map(match => (
          <li key={match.id}>
            <span className="todo-title">
              <span className="badge">{resultOf(match)}</span>
              <span>
                <span className="hint">{MatchType.create(match.type).label} · </span>
                {match.date} vs {match.opponent} <strong>{match.ourScore} : {match.theirScore}</strong>
                {match.scorers.length > 0 && (
                  <span className="hint"> · {match.scorers.map(item =>
                    `${playerName(item.playerId)} ${item.goals}골${item.assists ? ` ${item.assists}도움` : ''}`).join(', ')}</span>
                )}
              </span>
            </span>
            <button className="quiet" disabled={busy} onClick={() => startEdit(match)}
              aria-label={`${match.date} ${match.opponent} 경기 수정`}>수정</button>
            <button className="quiet danger" disabled={busy} onClick={() => remove(match)}
              aria-label={`${match.date} ${match.opponent} 경기 삭제`}>삭제</button>
          </li>
        ))}
      </ul>
    </section>
  )
}
