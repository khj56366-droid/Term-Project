import { useState } from 'react'
import { POSITIONS, positionLabel, usePlayers } from '../usePlayers'

export default function PlayersPanel({ uid, onBack }) {
  const { players, loading, busy, message, addPlayer, removePlayer } = usePlayers(uid)
  const [name, setName] = useState('')
  const [position, setPosition] = useState('ST')

  async function add(event) {
    event.preventDefault()
    if (await addPlayer({ name, position })) setName('') 
      // 저장 실패 시 입력유지
  }

  async function remove(player) {
    if (window.confirm(`${player.name} 정말 선수를 삭제하시겠습니까?`)) await removePlayer(player)
  }

  return (
    <section className="panel">
      <button className="quiet back" onClick={onBack}>← 메인</button>
      <div className="section-heading"><h2>선수 기록</h2><span>등록한 선수 {players.length}명</span></div>
      <form className="add-form" onSubmit={add}>
        <label className="sr-only" htmlFor="player-name">선수 이름</label>
        <input id="player-name" value={name} onChange={event => setName(event.target.value)}
          placeholder="선수 이름" maxLength={10} required disabled={busy} />
        <label className="sr-only" htmlFor="player-position">포지션</label>
        <select id="player-position" value={position} disabled={busy}
          onChange={event => setPosition(event.target.value)}>
          {POSITIONS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
        <button className="primary" disabled={busy || !name.trim()}>추가</button>
      </form>
      {message && <p className="error" role="alert">{message}</p>}
      {loading ? <p role="status" className="empty">선수 목록을 불러오는 중…</p>
        : !players.length && <p className="empty">첫 선수를 추가!</p>}
      <ul className="todo-list">
        {players.map(player => (
          <li key={player.id}>
            <span className="todo-title">
              <span className="badge">{positionLabel(player.position)}</span>
              <span>{player.name}</span>
            </span>
            <button className="quiet danger" disabled={busy} onClick={() => remove(player)}
              aria-label={`${player.name} 삭제`}>삭제</button>
          </li>
        ))}
      </ul>
    </section>
  )
}
