import { useState } from 'react'
import { useGoals } from '../useGoals'
import { GOAL_METRICS } from '../domain/validation'

const thisYear = () => String(new Date().getFullYear())
const emptyForm = () => ({ season: thisYear(), metric: GOAL_METRICS[0].id, target: '' })
const metricLabel = id => GOAL_METRICS.find(metric => metric.id === id)?.label ?? id

export default function GoalsPanel({ uid, onBack }) {
  const { goals, loading, busy, message, addGoal, updateGoal, removeGoal } = useGoals(uid)
  const [form, setForm] = useState(emptyForm)
  const [editing, setEditing] = useState({ id: null, target: '' })
  const doneCount = goals.filter(goal => goal.done).length

  function change(field, value) {
    setForm(previous => ({ ...previous, [field]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    if (await addGoal(form)) setForm(emptyForm()) // 저장 실패 시 입력 유지
  }

  function startEdit(goal) {
    setEditing({ id: goal.id, target: String(goal.target) })
  }

  function cancelEdit() {
    setEditing({ id: null, target: '' })
  }

  async function saveEdit(event, goal) {
    event.preventDefault()
    if (await updateGoal(goal, editing.target)) cancelEdit() // 저장 실패 시 입력 유지
  }

  async function remove(goal) {
    if (window.confirm(`${goal.season} 시즌 ${metricLabel(goal.metric)} 목표를 삭제할까요?`)) await removeGoal(goal)
  }

  return (
    <section className="panel">
      <button className="quiet back" onClick={onBack}>← 메인</button>
      <div className="section-heading"><h2>시즌 목표</h2><span>달성 {doneCount} / {goals.length}개</span></div>

      <form onSubmit={submit}>
        <div className="add-form">
          <label className="sr-only" htmlFor="goal-season">시즌</label>
          <input id="goal-season" type="number" min="2000" max="2100" value={form.season} placeholder="시즌" required disabled={busy}
            onChange={event => change('season', event.target.value)} />
          <label className="sr-only" htmlFor="goal-metric">목표 항목</label>
          <select id="goal-metric" value={form.metric} disabled={busy}
            onChange={event => change('metric', event.target.value)}>
            {GOAL_METRICS.map(metric => (
              <option key={metric.id} value={metric.id}>{metric.label}</option>
            ))}
          </select>
          <label className="sr-only" htmlFor="goal-target">목표 숫자</label>
          <input id="goal-target" type="number" min="1" max="999" value={form.target} placeholder="목표 숫자" required disabled={busy}
            onChange={event => change('target', event.target.value)} />
        </div>
        <button className="primary wide" disabled={busy}>{busy ? '저장 중…' : '목표 저장'}</button>
      </form>

      {message && <p className="error" role="alert">{message}</p>}
      {loading ? <p role="status" className="empty">목표를 불러오는 중…</p>
        : !goals.length && <p className="empty">이번 시즌 목표를 세워 보세요!</p>}

      <ul className="todo-list">
        {goals.map(goal => (
          <li key={goal.id}>
            {editing.id === goal.id ? (
              <form className="edit-form" onSubmit={event => saveEdit(event, goal)}>
                <span className="todo-title">{goal.season} 시즌 · {metricLabel(goal.metric)}</span>
                <label className="sr-only" htmlFor={`edit-target-${goal.id}`}>새 목표 숫자</label>
                <input id={`edit-target-${goal.id}`} type="number" min="1" max="999" value={editing.target} required disabled={busy}
                  autoFocus onChange={event => setEditing(previous => ({ ...previous, target: event.target.value }))} />
                <button className="primary" disabled={busy}>{busy ? '저장 중…' : '저장'}</button>
                <button type="button" className="quiet" disabled={busy} onClick={cancelEdit}>취소</button>
              </form>
            ) : (
              <>
                <span className="todo-title">
                  <span className="badge">{goal.done ? '달성' : `${goal.percent}%`}</span>
                  <span>
                    <span className="hint">{goal.season} 시즌 · </span>
                    {metricLabel(goal.metric)} <strong>{goal.current} / {goal.target}</strong>
                    <br />
                    <progress value={goal.percent} max="100" aria-label={`${metricLabel(goal.metric)} 달성률 ${goal.percent}%`} />
                  </span>
                </span>
                <button className="quiet" disabled={busy} onClick={() => startEdit(goal)}
                  aria-label={`${goal.season} 시즌 ${metricLabel(goal.metric)} 목표 수정`}>수정</button>
                <button className="quiet danger" disabled={busy} onClick={() => remove(goal)}
                  aria-label={`${goal.season} 시즌 ${metricLabel(goal.metric)} 목표 삭제`}>삭제</button>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
