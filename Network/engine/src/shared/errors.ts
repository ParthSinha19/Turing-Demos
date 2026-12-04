export class EngineError extends Error {
  public readonly code: string;
  public readonly details?: Record<string, unknown>;

  constructor(code: string, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = "EngineError";
    this.code = code;
    if (details !== undefined) this.details = details;
  }
}

export class GraphValidationError extends EngineError {
  constructor(code: string, message: string, details?: Record<string, unknown>) {
    super(code, message, details);
    this.name = "GraphValidationError";
  }
}

export class GeometryError extends EngineError {
  constructor(code: string, message: string, details?: Record<string, unknown>) {
    super(code, message, details);
    this.name = "GeometryError";
  }
}

export class ConfigurationError extends EngineError {
  constructor(code: string, message: string, details?: Record<string, unknown>) {
    super(code, message, details);
    this.name = "ConfigurationError";
  }
}

export class SimulationError extends EngineError {
  constructor(code: string, message: string, details?: Record<string, unknown>) {
    super(code, message, details);
    this.name = "SimulationError";
  }
}

export function publishEngineError(
  error: unknown,
  eventBus: import("./events.js").EngineEventBus,
  source: "engine" | "curriculum" | "frontend" | "integration" = "engine",
  recoverable = false,
): void {
  const known = error instanceof EngineError ? error : undefined;
  const message = error instanceof Error ? error.message : String(error);
  const payload: {
    code: string;
    message: string;
    source: "engine" | "curriculum" | "frontend" | "integration";
    details?: Record<string, unknown>;
    recoverable: boolean;
  } = {
    code: known?.code ?? "UNEXPECTED_ERROR",
    message,
    source,
    recoverable,
  };
  if (known?.details !== undefined) payload.details = known.details;
  eventBus.publish("ERROR_OCCURRED", payload);
}
