// 경기 목록으로 통계를 계산합니다. Firebase를 쓰지 않는 순수 함수라 테스트하기 쉽습니다.

export function matchResult(match) {
  if (match.ourScore > match.theirScore) return 'W'
  if (match.ourScore < match.theirScore) return 'L'
  return 'D'
}

export function teamSummary(matches) {
  const summary = { played: matches.length, wins: 0, draws: 0, losses: 0, goals: 0, assists: 0 }
  for (const match of matches) {
    const result = matchResult(match)
    if (result === 'W') summary.wins += 1
    else if (result === 'D') summary.draws += 1
    else summary.losses += 1
    for (const scorer of match.scorers ?? []) {
      summary.goals += scorer.goals
      summary.assists += scorer.assists
    }
  }
  summary.winRate = summary.played ? Math.round((summary.wins / summary.played) * 100) : null
  return summary
}
