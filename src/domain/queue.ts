interface Node<T> {
  value: T
  next: Node<T> | null
}

export class FifoQueue<T> {
  #front: Node<T> | null = null
  #back: Node<T> | null = null
  #size = 0

  constructor(items: readonly T[] = []) {
    for (const item of items) this.enqueue(item)
  }

  get size(): number {
    return this.#size
  }

  peek(): T | undefined {
    return this.#front?.value
  }

  enqueue(value: T): void {
    const node = { value, next: null }
    if (this.#back) this.#back.next = node
    else this.#front = node
    this.#back = node
    this.#size++
  }

  dequeue(): T | undefined {
    const front = this.#front
    if (!front) return undefined
    this.#front = front.next
    if (!this.#front) this.#back = null
    this.#size--
    return front.value
  }

  toArray(): T[] {
    const values: T[] = []
    for (let node = this.#front; node; node = node.next) values.push(node.value)
    return values
  }
}
