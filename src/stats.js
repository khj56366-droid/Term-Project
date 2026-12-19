// [패턴: Visitor]
// 경기 기록은 "경기 → 득점 기록" 구조입니다. 구조를 도는 방법(accept)은 기록 쪽에 두고,
// 무엇을 계산할지는 방문자(Visitor)에게 맡깁니다.
// 새 통계가 필요하면 기록 클래스는 그대로 두고 방문자 클래스만 하나 추가합니다.

export function matchResult(match) {
  if (match.ourScore > match.theirScore) return 'W'
  if (match.ourScore < match.theirScore) return 'L'
  return 'D'
}

export class ScorerRecord {
  constructor(scorer, match) {
    this.scorer = scorer
    this.match = match
  }

  accept(visitor) {
    visitor.visitScorer(this.scorer, this.match)
  }
}

export class MatchRecord {
  constructor(match) {
    this.match = match
    this.scorers = (match.scorers ?? []).map(scorer => new ScorerRecord(scorer, match))
  }

  accept(visitor) {
    visitor.visitMatch(this.match)
    this.scorers.forEach(record => record.accept(visitor))
  }
}

export class StatsVisitor {
  visitMatch() {}
  visitScorer() {}
  result() {
    throw new Error('result()를 구현하세요.')
  }
}

export class TeamSummaryVisitor extends StatsVisitor {
  summary = { played: 0, wins: 0, draws: 0, losses: 0, goals: 0, conceded: 0, assists: 0 }

  visitMatch(match) {
    const result = matchResult(match)
    this.summary.played += 1
    // 팀 득점은 우리 팀 점수로 셉니다. 득점 선수를 다 적지 않았거나 자책골이 있어도 맞게 나옵니다.
    this.summary.goals += match.ourScore
    this.summary.conceded += match.theirScore
    if (result === 'W') this.summary.wins += 1
    else if (result === 'D') this.summary.draws += 1
    else this.summary.losses += 1
  }

  visitScorer(scorer) {
    this.summary.assists += scorer.assists
  }

  result() {
    const { played, wins, goals, conceded } = this.summary
    return {
      ...this.summary,
      goalDiff: goals - conceded,
      winRate: played ? Math.round((wins / played) * 100) : null,
    }
  }
}

export class PlayerStatsVisitor extends StatsVisitor {
  stats = new Map()

  visitScorer(scorer) {
    const current = this.stats.get(scorer.playerId) ?? { playerId: scorer.playerId, matches: 0, goals: 0, assists: 0 }
    current.matches += 1
    current.goals += scorer.goals
    current.assists += scorer.assists
    this.stats.set(scorer.playerId, current)
  }

  result() {
    return [...this.stats.values()].map(item => ({ ...item, points: item.goals + item.assists }))
  }
}

export function visitMatches(matches, visitor) {
  matches.forEach(match => new MatchRecord(match).accept(visitor))
  return visitor.result()
}

export function teamSummary(matches) {
  return visitMatches(matches, new TeamSummaryVisitor())
}

export function playerStats(matches) {
  return visitMatches(matches, new PlayerStatsVisitor())
}

// 최근 경기 흐름: 날짜가 늦은 경기부터 count개의 결과('W'/'D'/'L')를 돌려줍니다.
export function recentForm(matches, count = 5) {
  return [...matches]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, count)
    .map(matchResult)
}
