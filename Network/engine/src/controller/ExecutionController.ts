export type ExecutionStatus = "idle" | "playing" | "paused" | "completed";

export interface SteppableExecution<T> {
  step(): T;
  reset(): void;
  isCompleted(): boolean;
}

export class ExecutionController<T> {
  private statusValue: ExecutionStatus = "idle";
  private speedMultiplier = 1;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private readonly listeners = new Set<(status: ExecutionStatus) => void>();

  constructor(
    private readonly execution: SteppableExecution<T>,
    private readonly baseIntervalMs = 500,
  ) {
    if (!Number.isFinite(baseIntervalMs) || baseIntervalMs <= 0) {
      throw new RangeError("baseIntervalMs must be a positive finite number.");
    }
  }

  public get status(): ExecutionStatus {
    return this.statusValue;
  }

  public subscribe(listener: (status: ExecutionStatus) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public play(): void {
    if (this.statusValue === "playing" || this.execution.isCompleted()) return;
    this.setStatus("playing");
    this.scheduleNext();
  }

  public pause(): void {
    this.clearTimer();
    if (this.statusValue === "playing") this.setStatus("paused");
  }

  public step(): T {
    this.clearTimer();
    const value = this.execution.step();
    this.setStatus(this.execution.isCompleted() ? "completed" : "paused");
    return value;
  }

  public reset(): void {
    this.clearTimer();
    this.execution.reset();
    this.setStatus("idle");
  }

  public replay(): void {
    this.reset();
    this.play();
  }

  public setSpeed(multiplier: number): void {
    if (!Number.isFinite(multiplier) || multiplier <= 0 || multiplier > 20) {
      throw new RangeError("Speed multiplier must be greater than 0 and no more than 20.");
    }
    this.speedMultiplier = multiplier;
    if (this.statusValue === "playing") {
      this.clearTimer();
      this.scheduleNext();
    }
  }

  public dispose(): void {
    this.clearTimer();
    this.listeners.clear();
  }

  private scheduleNext(): void {
    if (this.statusValue !== "playing") return;
    this.timer = setTimeout(() => {
      this.execution.step();
      if (this.execution.isCompleted()) {
        this.clearTimer();
        this.setStatus("completed");
      } else {
        this.scheduleNext();
      }
    }, this.baseIntervalMs / this.speedMultiplier);
  }

  private clearTimer(): void {
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
  }

  private setStatus(status: ExecutionStatus): void {
    this.statusValue = status;
    for (const listener of this.listeners) listener(status);
  }
}
