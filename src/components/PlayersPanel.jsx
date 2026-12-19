import { useMemo, useState } from 'react'
import { POSITIONS, positionLabel, usePlayers } from '../usePlayers'
import { useMatches } from '../useMatches'
import { playerStats } from '../stats'
import { PlayerRanker, RANKINGS, findRanking } from '../domain/rankings'

export default function PlayersPanel({ uid, onBack }) {
  const { players, loading, busy, message, addPlayer, updatePlayer, removePlayer } = usePlayers(uid)
  const [name, setName] = useState('')
  const [position, setPosition] = useState('FW')
  const { matches } = useMatches(uid)
  const [rankingId, setRankingId] = useState(RANKINGS[0].id)
  const [editing, setEditing] = useState({ id: null, name: '', position: 'FW' })
  const ranking = findRanking(rankingId)

  const ranked = useMemo(
    () => new PlayerRanker(ranking).rank(players, playerStats(matches)),
    [players, matches, ranking],
  )

  async function add(event) {
    event.preventDefault()
    if (await addPlayer({ name, position })) setName('') 
      // 저장 실패 시 입력유지
  }

  function startEdit(player) {
    setEditing({ id: player.id, name: player.name, position: player.position })
  }

  function cancelEdit() {
    setEditing({ id: null, name: '', position: 'FW' })
  }

  async function saveEdit(event, player) {
    event.preventDefault()
    if (await updatePlayer(player, editing)) cancelEdit() // 저장 실패 시 입력 유지
  }

  const changeEdit = (field, value) => setEditing(previous => ({ ...previous, [field]: value }))

  // 기록이 남은 선수를 지우면 경기 기록에 '삭제된 선수'로 보이므로 미리 알려줌
  async function remove(player) {
    const warning = player.matches
      ? `\n${player.name} 선수는 ${player.matches}경기에 기록(${player.goals}골 ${player.assists}도움)이 있어요.`
        + '\n삭제하면 경기 기록에는 \'삭제된 선수\'로 표시됩니다.'
      : ''
    if (window.confirm(`${player.name} 선수를 삭제할까요?${warning}`)) await removePlayer(player)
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
      {players.length > 0 && (
        <div className="chips sort-chips" role="group" aria-label="정렬 기준">
          {RANKINGS.map(item => (
            <button key={item.id} type="button" aria-pressed={item.id === rankingId}
              className={item.id === rankingId ? 'chip active' : 'chip'}
              onClick={() => setRankingId(item.id)}>{item.label} 순</button>
          ))}
        </div>
      )}
      <ul className="todo-list">
        {ranked.map((player, index) => (
          <li key={player.id}>
            {editing.id === player.id ? (
              <form className="edit-form" onSubmit={event => saveEdit(event, player)}>
                <label className="sr-only" htmlFor={`edit-name-${player.id}`}>새 선수 이름</label>
                <input id={`edit-name-${player.id}`} value={editing.name} maxLength={10} required disabled={busy}
                  autoFocus onChange={event => changeEdit('name', event.target.value)} />
                <label className="sr-only" htmlFor={`edit-position-${player.id}`}>새 포지션</label>
                <select id={`edit-position-${player.id}`} value={editing.position} disabled={busy}
                  onChange={event => changeEdit('position', event.target.value)}>
                  {POSITIONS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
                <button className="primary" disabled={busy || !editing.name.trim()}>{busy ? '저장 중…' : '저장'}</button>
                <button type="button" className="quiet" disabled={busy} onClick={cancelEdit}>취소</button>
              </form>
            ) : (
              <>
                <span className="todo-title">
                  <strong>{index + 1}</strong>
                  <span className="badge">{positionLabel(player.position)}</span>
                  <span>
                    {player.name}
                    <span className="hint"> · {player.matches}경기 {player.goals}골 {player.assists}도움</span>
                  </span>
                </span>
                <button className="quiet" disabled={busy} onClick={() => startEdit(player)}
                  aria-label={`${player.name} 수정`}>수정</button>
                <button className="quiet danger" disabled={busy} onClick={() => remove(player)}
                  aria-label={`${player.name} 삭제`}>삭제</button>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
