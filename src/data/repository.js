// [패턴: Decorator]

export class CollectionRepository {
  constructor({ add, update, remove }) {
    this.addItem = add
    this.updateItem = update
    this.removeItem = remove
  }

  add(item) {
    return this.addItem(item)
  }

  update(id, item) {
    if (!this.updateItem) throw new Error('이 기록은 수정할 수 없습니다.')
    return this.updateItem(id, item)
  }

  remove(id) {
    return this.removeItem(id)
  }
}

export class RepositoryDecorator {
  constructor(inner) {
    this.inner = inner
  }

  add(item) {
    return this.inner.add(item)
  }

  update(id, item) {
    return this.inner.update(id, item)
  }

  remove(id) {
    return this.inner.remove(id)
  }
}

export class ValidationError extends Error {
  constructor(message) {
    super(message)
    this.name = 'ValidationError'
    this.userMessage = message
  }
}

export class ValidatingRepository extends RepositoryDecorator {
  constructor(inner, validate) {
    super(inner)
    this.validate = validate
  }

  async add(item) {
    this.#check(item)
    return this.inner.add(item)
  }

  async update(id, item) {
    this.#check(item)
    return this.inner.update(id, item)
  }

  #check(item) {
    const problem = this.validate(item)
    if (problem) throw new ValidationError(problem)
  }
}

export class AdaptingRepository extends RepositoryDecorator {
  constructor(inner, adapter, stamp) {
    super(inner)
    this.adapter = adapter
    this.stamp = stamp
  }

  add(item) {
    return this.inner.add({ ...this.adapter.toStore(item), createdAt: this.stamp() })
  }

  update(id, item) {
    return this.inner.update(id, this.adapter.toStore(item))
  }
}

export class FriendlyErrorRepository extends RepositoryDecorator {
  constructor(inner, translate) {
    super(inner)
    this.translate = translate
  }

  async add(item) {
    try { return await this.inner.add(item) }
    catch (error) { throw this.#friendly(error) }
  }

  async update(id, item) {
    try { return await this.inner.update(id, item) }
    catch (error) { throw this.#friendly(error) }
  }

  async remove(id) {
    try { return await this.inner.remove(id) }
    catch (error) { throw this.#friendly(error) }
  }

  #friendly(error) {
    if (!error.userMessage) error.userMessage = this.translate(error)
    return error
  }
}
