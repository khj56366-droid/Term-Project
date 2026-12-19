// 선수 포지션과 입력 검사
// Firebase를 쓰지 않는 순수 함수라서 node --test로 바로 확인할 수 있습니다.

export const POSITIONS = [
  { id: 'GK', label: '골키퍼' },
  { id: 'DF', label: '수비수' },
  { id: 'MF', label: '미드필더' },
  { id: 'FW', label: '공격수' },
]

export function positionLabel(id) {
  return POSITIONS.find(item => item.id === id)?.label ?? id
}

// 대소문자와 띄어쓰기 차이는 같은 이름으로 봅니다. ("손흥민" = "손 흥민", "Kim" = "kim")
const sameName = (a, b) => a.replace(/\s+/g, '').toLowerCase() === b.replace(/\s+/g, '').toLowerCase()

// players: 이미 등록된 다른 선수 목록 (수정할 때는 자기 자신을 빼고 넘깁니다)
export function validatePlayer(player, players = []) {
  if (!player.name || player.name.length > 10) return '선수 이름은 공백 제외 1~10자로 입력'
  if (!POSITIONS.some(item => item.id === player.position)) return '포지션을 선택하세요.'
  if (players.some(item => sameName(item.name, player.name))) return `이미 등록된 선수입니다: ${player.name}`
  return null
}
