// [패턴: Factory Method]
// 경기 유형(11인제, 풋살, 7인제)마다 인원과 경기 시간, 기록할 수 있는 선수 수가 다릅니다.
// 화면과 검사 코드는 MatchType.create(id)만 부르고, 어떤 클래스를 만들지는 팩토리가 정합니다.

export class MatchType {
  constructor({ id, label, players, minutes, maxScorers }) {
    this.id = id
    this.label = label
    this.players = players
    this.minutes = minutes
    this.maxScorers = maxScorers
  }

  get description() {
    return `${this.players}명 · ${this.minutes}분`
  }

  checkScorers(scorers) {
    if (scorers.length > this.maxScorers) {
      return `${this.label}은 선수를 최대 ${this.maxScorers}명까지 기록할 수 있습니다.`
    }
    return null
  }

  static create(id = MatchType.DEFAULT) {
    const make = creators[id]
    if (!make) throw new Error(`알 수 없는 경기 유형입니다: ${id}`)
    return make()
  }

  static DEFAULT = 'eleven'
}

export class ElevenAside extends MatchType {
  constructor() {
    super({ id: 'eleven', label: '11인제', players: 11, minutes: 90, maxScorers: 18 })
  }
}

export class Futsal extends MatchType {
  constructor() {
    super({ id: 'futsal', label: '풋살', players: 5, minutes: 40, maxScorers: 12 })
  }
}

export class SevenAside extends MatchType {
  constructor() {
    super({ id: 'seven', label: '7인제', players: 7, minutes: 60, maxScorers: 12 })
  }
}

const creators = {
  eleven: () => new ElevenAside(),
  futsal: () => new Futsal(),
  seven: () => new SevenAside(),
}

export const MATCH_TYPES = Object.keys(creators).map(id => MatchType.create(id))
