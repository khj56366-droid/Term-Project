// [패턴: Chain of Responsibility]
// 경기 입력 규칙을 작은 검사기(Rule)로 나누고 사슬처럼 잇습니다.
// 각 검사기는 자기 규칙만 확인하고, 문제가 없으면 다음 검사기에게 넘깁니다.
// 처음 발견한 문제의 안내 문구를 돌려주고, 끝까지 통과하면 null을 돌려줍니다.

import { MatchType } from './matchTypes.js'

const isCount = (value, max) => Number.isInteger(value) && value >= 0 && value <= max

export function todayString(now = new Date()) {
  const pad = value => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export class Rule {
  next = null

  setNext(rule) {
    this.next = rule
    return rule
  }

  check(match, context) {
    const problem = this.test(match, context)
    if (problem) return problem
    return this.next ? this.next.check(match, context) : null
  }

  test() {
    return null
  }
}

export class DateRule extends Rule {
  test(match, { today }) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(match.date)) return '경기 날짜를 선택하세요.'
    if (match.date > today) return '아직 열리지 않은 경기는 기록할 수 없습니다.'
    return null
  }
}

export class OpponentRule extends Rule {
  test(match) {
    if (!match.opponent || match.opponent.length > 20) return '상대 팀 이름은 1~20자로 입력하세요.'
    return null
  }
}

export class ScoreRule extends Rule {
  test(match) {
    if (!isCount(match.ourScore, 99) || !isCount(match.theirScore, 99)) {
      return '점수는 0~99 사이의 정수로 입력하세요.'
    }
    return null
  }
}

export class MatchTypeRule extends Rule {
  test(match) {
    let type
    try { type = MatchType.create(match.type) }
    catch { return '경기 유형을 선택하세요.' }
    return type.checkScorers(match.scorers)
  }
}

export class ScorerPlayerRule extends Rule {
  test(match) {
    const ids = match.scorers.map(item => item.playerId)
    if (ids.some(id => !id)) return '기록할 선수를 선택하세요.'
    if (new Set(ids).size !== ids.length) return '같은 선수를 두 번 기록할 수 없습니다.'
    return null
  }
}

export class ScorerNumberRule extends Rule {
  test(match) {
    if (match.scorers.some(item => !isCount(item.goals, 99) || !isCount(item.assists, 99))) {
      return '골과 어시스트는 0 이상의 정수로 입력하세요.'
    }
    return null
  }
}

export class TotalRule extends Rule {
  test(match) {
    const goals = match.scorers.reduce((sum, item) => sum + item.goals, 0)
    const assists = match.scorers.reduce((sum, item) => sum + item.assists, 0)
    if (goals > match.ourScore) {
      return `선수들의 골 합계(${goals})가 우리 팀 점수(${match.ourScore})보다 많습니다.`
    }
    if (assists > match.ourScore) {
      return `어시스트 합계(${assists})가 우리 팀 점수(${match.ourScore})보다 많습니다.`
    }
    return null
  }
}

export function createMatchRules() {
  const first = new DateRule()
  first
    .setNext(new OpponentRule())
    .setNext(new ScoreRule())
    .setNext(new MatchTypeRule())
    .setNext(new ScorerPlayerRule())
    .setNext(new ScorerNumberRule())
    .setNext(new TotalRule())
  return first
}

export function validateMatch(match, today = todayString()) {
  return createMatchRules().check(match, { today })
}

export class UpcomingDateRule extends Rule {
  test(schedule, { today }) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(schedule.date)) return '경기 날짜를 선택하세요.'
    if (schedule.date < today) return '지난 날짜에는 일정을 등록할 수 없습니다.'
    return null
  }
}

export class TimeRule extends Rule {
  test(schedule) {
    if (schedule.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(schedule.time)) return '시간을 다시 선택하세요.'
    return null
  }
}

export class PlaceRule extends Rule {
  test(schedule) {
    if (schedule.place.length > 30) return '장소는 30자 이하로 입력하세요.'
    return null
  }
}

export class ScheduleTypeRule extends Rule {
  test(schedule) {
    try { MatchType.create(schedule.type) }
    catch { return '경기 유형을 선택하세요.' }
    return null
  }
}

export function createScheduleRules() {
  const first = new UpcomingDateRule()
  first
    .setNext(new TimeRule())
    .setNext(new OpponentRule())
    .setNext(new PlaceRule())
    .setNext(new ScheduleTypeRule())
  return first
}

export function validateSchedule(schedule, today = todayString()) {
  return createScheduleRules().check(schedule, { today })
}

export const GOAL_METRICS = [
  { id: 'played', label: '경기 수' },
  { id: 'wins', label: '승리' },
  { id: 'goals', label: '골' },
  { id: 'assists', label: '도움' },
]

export class SeasonRule extends Rule {
  test(goal) {
    if (!Number.isInteger(goal.season) || goal.season < 2000 || goal.season > 2100) {
      return '시즌은 2000~2100 사이의 연도로 입력하세요.'
    }
    return null
  }
}

export class MetricRule extends Rule {
  test(goal) {
    if (!GOAL_METRICS.some(metric => metric.id === goal.metric)) return '목표 항목을 선택하세요.'
    return null
  }
}

export class TargetRule extends Rule {
  test(goal) {
    if (!Number.isInteger(goal.target) || goal.target < 1 || goal.target > 999) {
      return '목표 숫자는 1~999 사이의 정수로 입력하세요.'
    }
    return null
  }
}

export class DuplicateGoalRule extends Rule {
  test(goal, { goals }) {
    if (goals.some(item => item.season === goal.season && item.metric === goal.metric)) {
      return '이 시즌에 같은 항목의 목표가 이미 있습니다.'
    }
    return null
  }
}

export function createGoalRules() {
  const first = new SeasonRule()
  first
    .setNext(new MetricRule())
    .setNext(new TargetRule())
    .setNext(new DuplicateGoalRule())
  return first
}

export function validateGoal(goal, goals = []) {
  return createGoalRules().check(goal, { goals })
}
