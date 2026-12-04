interface QueueItem<T> {
  value: T;
  priority: number;
  order: number;
}

export class PriorityQueue<T> {
  private items: QueueItem<T>[] = [];
  private insertionOrder = 0;

  public get size(): number {
    return this.items.length;
  }

  public push(value: T, priority: number): void {
    if (!Number.isFinite(priority)) throw new RangeError("Priority must be a finite number.");
    const item = { value, priority, order: this.insertionOrder++ };
    this.items.push(item);
    this.bubbleUp(this.items.length - 1);
  }

  public pop(): T | undefined {
    if (this.items.length === 0) return undefined;
    const root = this.items[0];
    const last = this.items.pop();
    if (this.items.length > 0 && last) {
      this.items[0] = last;
      this.bubbleDown(0);
    }
    return root?.value;
  }

  public values(): T[] {
    return [...this.items]
      .sort((a, b) => a.priority - b.priority || a.order - b.order)
      .map((item) => item.value);
  }

  private less(a: QueueItem<T>, b: QueueItem<T>): boolean {
    return a.priority < b.priority || (a.priority === b.priority && a.order < b.order);
  }

  private bubbleUp(index: number): void {
    let current = index;
    while (current > 0) {
      const parent = Math.floor((current - 1) / 2);
      const currentItem = this.items[current];
      const parentItem = this.items[parent];
      if (!currentItem || !parentItem || !this.less(currentItem, parentItem)) break;
      this.items[current] = parentItem;
      this.items[parent] = currentItem;
      current = parent;
    }
  }

  private bubbleDown(index: number): void {
    let current = index;
    while (true) {
      const left = current * 2 + 1;
      const right = left + 1;
      let smallest = current;
      const smallestItem = this.items[smallest];
      const leftItem = this.items[left];
      const rightItem = this.items[right];
      if (leftItem && smallestItem && this.less(leftItem, smallestItem)) smallest = left;
      const newSmallest = this.items[smallest];
      if (rightItem && newSmallest && this.less(rightItem, newSmallest)) smallest = right;
      if (smallest === current) break;
      const currentItem = this.items[current];
      const swapItem = this.items[smallest];
      if (!currentItem || !swapItem) break;
      this.items[current] = swapItem;
      this.items[smallest] = currentItem;
      current = smallest;
    }
  }
}
