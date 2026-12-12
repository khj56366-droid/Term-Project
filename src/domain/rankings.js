// [패턴: Strategy]
// 선수 순위를 매기는 기준(골, 어시스트, 공격포인트)을 각각의 전략 클래스로 나눕니다.
// PlayerRanker는 어떤 기준인지 모른 채 전략에게 점수만 물어보고 정렬합니다.
// 화면에서 기준을 고르면 전략만 바꿔 끼웁니다.

export class RankingStrategy {
  constructor(id, label) {
    this.id = id
    this.label = label
  }

  score() {
    throw new Error('score()를 구현하세요.')
  }

  tieBreak(a, b) {
    return b.goals - a.goals || b.assists - a.assists
  }
}

export class GoalsRanking extends RankingStrategy {
  constructor() {
    super('goals', '골')
  }

  score(stat) {
    return stat.goals
  }
}

export class AssistsRanking extends RankingStrategy {
  constructor() {
    super('assists', '어시스트')
  }

  score(stat) {
    return stat.assists
  }

  tieBreak(a, b) {
    return b.goals - a.goals
  }
}

export class PointsRanking extends RankingStrategy {
  constructor() {
    super('points', '공격포인트')
  }

  score(stat) {
    return stat.goals + stat.assists
  }
}

export const RANKINGS = [new GoalsRanking(), new AssistsRanking(), new PointsRanking()]

export function findRanking(id) {
  return RANKINGS.find(item => item.id === id) ?? RANKINGS[0]
}

export class PlayerRanker {
  constructor(strategy = RANKINGS[0]) {
    this.strategy = strategy
  }

  setStrategy(strategy) {
    this.strategy = strategy
  }

  rank(players, stats) {
    const byId = new Map(stats.map(item => [item.playerId, item]))
    return players
      .map(player => {
        const stat = byId.get(player.id) ?? { matches: 0, goals: 0, assists: 0 }
        const row = { ...player, matches: stat.matches, goals: stat.goals, assists: stat.assists }
        return { ...row, score: this.strategy.score(row) }
      })
      .sort((a, b) => b.score - a.score || this.strategy.tieBreak(a, b))
  }
}
