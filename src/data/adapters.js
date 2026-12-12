// [패턴: Adapter]
// Firestore 문서(필드가 빠질 수 있고, 시간은 Timestamp 객체)를
// 화면과 계산 코드가 기대하는 모양(항상 같은 필드, 숫자·문자열)으로 바꿉니다.
// 저장할 때는 반대로 앱 데이터를 Firestore에 넣을 필드만 골라 바꿉니다.

import { MatchType } from '../domain/matchTypes.js'

const toMillis = value => (value && typeof value.toMillis === 'function' ? value.toMillis() : 0)
const toCount = value => (Number.isInteger(value) && value >= 0 ? value : 0)
const toText = value => (typeof value === 'string' ? value : '')

class FirestoreAdapter {
  // Firestore 문서 → 앱 데이터
  toDomain() {
    throw new Error('toDomain()을 구현하세요.')
  }

  // 앱 데이터 → Firestore에 저장할 필드
  toStore() {
    throw new Error('toStore()를 구현하세요.')
  }

  fromSnapshot(snapshot) {
    return snapshot.docs.map(item => this.toDomain(item.id, item.data()))
  }
}

export class PlayerAdapter extends FirestoreAdapter {
  toDomain(id, data) {
    return {
      id,
      name: toText(data.name),
      position: toText(data.position) || 'FW',
      createdAt: toMillis(data.createdAt),
    }
  }

  toStore(player) {
    return { name: player.name, position: player.position }
  }
}

export class MatchAdapter extends FirestoreAdapter {
  toDomain(id, data) {
    return {
      id,
      type: toText(data.type) || MatchType.DEFAULT,
      date: toText(data.date),
      opponent: toText(data.opponent),
      ourScore: toCount(data.ourScore),
      theirScore: toCount(data.theirScore),
      scorers: Array.isArray(data.scorers)
        ? data.scorers.map(item => ({
          playerId: toText(item?.playerId),
          goals: toCount(item?.goals),
          assists: toCount(item?.assists),
        }))
        : [],
      createdAt: toMillis(data.createdAt),
    }
  }

  toStore(match) {
    return {
      type: match.type || MatchType.DEFAULT,
      date: match.date,
      opponent: match.opponent,
      ourScore: match.ourScore,
      theirScore: match.theirScore,
      scorers: match.scorers.map(({ playerId, goals, assists }) => ({ playerId, goals, assists })),
    }
  }
}

export class ScheduleAdapter extends FirestoreAdapter {
  toDomain(id, data) {
    return {
      id,
      type: toText(data.type) || MatchType.DEFAULT,
      date: toText(data.date),
      time: toText(data.time),
      opponent: toText(data.opponent),
      place: toText(data.place),
      createdAt: toMillis(data.createdAt),
    }
  }

  toStore(schedule) {
    return {
      type: schedule.type || MatchType.DEFAULT,
      date: schedule.date,
      time: schedule.time ?? '',
      opponent: schedule.opponent,
      place: schedule.place ?? '',
    }
  }
}

export class GoalAdapter extends FirestoreAdapter {
  toDomain(id, data) {
    return {
      id,
      season: toCount(data.season),
      metric: toText(data.metric) || 'wins',
      target: toCount(data.target),
      createdAt: toMillis(data.createdAt),
    }
  }

  toStore(goal) {
    return { season: goal.season, metric: goal.metric, target: goal.target }
  }
}

export const playerAdapter = new PlayerAdapter()
export const matchAdapter = new MatchAdapter()
export const scheduleAdapter = new ScheduleAdapter()
export const goalAdapter = new GoalAdapter()
