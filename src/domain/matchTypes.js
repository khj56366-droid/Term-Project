// [패턴: Factory Method]
// 경기 유형(축구, 풋살)마다 기록할 수 있는 선수 수가 다릅니다.
// 화면과 검사 코드는 MatchType.create(id)만 부르고, 어떤 클래스를 만들지는 팩토리가 정합니다.

export class MatchType {
  constructor({ id, label, maxScorers }) {
    this.id = id
    this.label = label
    this.maxScorers = maxScorers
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

export class Soccer extends MatchType {
  constructor() {
    super({ id: 'eleven', label: '축구', maxScorers: 18 })
  }
}

export class Futsal extends MatchType {
  constructor() {
    super({ id: 'futsal', label: '풋살', maxScorers: 12 })
  }
}

const creators = {
  eleven: () => new Soccer(),
  futsal: () => new Futsal(),
}

export const MATCH_TYPES = Object.keys(creators).map(id => MatchType.create(id))
