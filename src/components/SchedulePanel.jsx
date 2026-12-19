import { useState } from 'react'
import { useSchedules, daysUntil, dDayLabel } from '../useSchedules'
import { todayString } from '../domain/validation'
import { MATCH_TYPES, MatchType } from '../domain/matchTypes'

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))

const emptyForm = () => ({ type: MatchType.DEFAULT, date: todayString(), time: '', opponent: '', place: '' })

function ScheduleItem({ schedule, busy, onEdit, onRemove }) {
  return (
    <li>
      <span className="todo-title">
        <span className="badge">{dDayLabel(daysUntil(schedule.date))}</span>
        <span>
          {schedule.date}{schedule.time && ` ${schedule.time}`} vs {schedule.opponent}
          <span className="hint">
            {schedule.place && ` · ${schedule.place}`} · {MatchType.create(schedule.type).label}
          </span>
        </span>
      </span>
      {onEdit && (
        <button className="quiet" disabled={busy} onClick={() => onEdit(schedule)}
          aria-label={`${schedule.date} ${schedule.opponent} 일정 수정`}>수정</button>
      )}
      <button className="quiet danger" disabled={busy} onClick={() => onRemove(schedule)}
        aria-label={`${schedule.date} ${schedule.opponent} 일정 삭제`}>삭제</button>
    </li>
  )
}

export default function SchedulePanel({ uid, onBack }) {
  const { schedules, upcoming, past, loading, busy, message, addSchedule, updateSchedule, removeSchedule } = useSchedules(uid)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)

  const [hour = '', minute = ''] = form.time ? form.time.split(':') : []

  function change(field, value) {
    setForm(previous => ({ ...previous, [field]: value }))
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm())
  }

  // 위쪽 입력 폼을 그대로 수정 폼으로 사용
  function startEdit(schedule) {
    setEditingId(schedule.id)
    setForm({ type: schedule.type, date: schedule.date, time: schedule.time,
      opponent: schedule.opponent, place: schedule.place })
    window.scrollTo(0, 0)
    document.getElementById('schedule-opponent')?.focus()
  }

  async function submit(event) {
    event.preventDefault()
    const saved = editingId ? await updateSchedule(editingId, form) : await addSchedule(form)
    if (saved) resetForm() // 저장 실패 시 입력 유지
  }

  async function remove(schedule) {
    if (!window.confirm(`${schedule.date} vs ${schedule.opponent} 일정을 삭제할까요?`)) return
    if (await removeSchedule(schedule) && schedule.id === editingId) resetForm()
  }

  return (
    <section className="panel">
      <button className="quiet back" onClick={onBack}>← 메인</button>
      <div className="section-heading"><h2>경기 일정</h2><span>다가오는 일정 {upcoming.length}개</span></div>

      <form onSubmit={submit}>
        {editingId && <p className="notice" role="status">✏️ 경기 일정을 수정하고 있어요.</p>}
        <div className="add-form">
          <label className="sr-only" htmlFor="schedule-type">경기 유형</label>
          <select id="schedule-type" value={form.type} disabled={busy}
            onChange={event => change('type', event.target.value)}>
            {MATCH_TYPES.map(type => (
              <option key={type.id} value={type.id}>{type.label}</option>
            ))}
          </select>
        </div>
        <div className="add-form">
          <label className="sr-only" htmlFor="schedule-date">경기 날짜</label>
          <input id="schedule-date" type="date" value={form.date} min={todayString()} required disabled={busy}
            onChange={event => change('date', event.target.value)} />
          <label className="sr-only" htmlFor="schedule-hour">경기 시각(시)</label>
          <select id="schedule-hour" value={hour} disabled={busy}
            onChange={event => change('time', event.target.value ? `${event.target.value}:${minute || '00'}` : '')}>
            <option value="">시간 미정</option>
            {HOURS.map(item => <option key={item} value={item}>{item}시</option>)}
          </select>
          <label className="sr-only" htmlFor="schedule-minute">경기 시각(분)</label>
          <select id="schedule-minute" value={minute} disabled={busy || !hour}
            onChange={event => change('time', `${hour}:${event.target.value}`)}>
            {!hour && <option value="">분</option>}
            {MINUTES.map(item => <option key={item} value={item}>{item}분</option>)}
          </select>
        </div>
        <div className="add-form">
          <label className="sr-only" htmlFor="schedule-opponent">상대 팀</label>
          <input id="schedule-opponent" value={form.opponent} placeholder="상대 팀" maxLength={20} required disabled={busy}
            onChange={event => change('opponent', event.target.value)} />
          <label className="sr-only" htmlFor="schedule-place">장소</label>
          <input id="schedule-place" value={form.place} placeholder="장소 (선택)" maxLength={30} disabled={busy}
            onChange={event => change('place', event.target.value)} />
        </div>
        <button className="primary wide" disabled={busy}>{busy ? '저장 중…' : editingId ? '수정 저장' : '일정 저장'}</button>
        {editingId && <button type="button" className="quiet wide" disabled={busy} onClick={resetForm}>수정 취소</button>}
      </form>

      {message && <p className="error" role="alert">{message}</p>}
      {loading ? <p role="status" className="empty">일정을 불러오는 중…</p>
        : !schedules.length && <p className="empty">다음 경기 일정을 등록해 보세요!</p>}

      {upcoming.length > 0 && (
        <>
          <div className="section-heading"><h3>다가오는 일정</h3></div>
          <ul className="todo-list">
            {upcoming.map(schedule => (
              <ScheduleItem key={schedule.id} schedule={schedule} busy={busy} onEdit={startEdit} onRemove={remove} />
            ))}
          </ul>
        </>
      )}

      {past.length > 0 && (
        <>
          <div className="section-heading"><h3 className="hint">지난 일정</h3></div>
          <ul className="todo-list hint">
            {past.map(schedule => (
              <ScheduleItem key={schedule.id} schedule={schedule} busy={busy} onRemove={remove} />
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
