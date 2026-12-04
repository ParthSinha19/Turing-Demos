import { GeometryError } from "../shared/errors.js";
import { EngineEventBus } from "../shared/events.js";
import type { Vector2 } from "../shared/types.js";

export interface Circle {
  centre: Vector2;
  radius: number;
}

export interface CircleIntersectionResult {
  kind: "none" | "tangent" | "two";
  points: Vector2[];
}

export interface DistanceMeasurement {
  anchor: Vector2;
  distance: number;
}

export interface BearingMeasurement {
  anchor: Vector2;
  bearingRadians: number;
}

export interface PositionEstimate {
  position: Vector2;
  residualError: number;
  residuals: number[];
  method: "trilateration" | "triangulation";
}

function assertFiniteVector(point: Vector2, label: string): void {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new GeometryError("INVALID_COORDINATE", `${label} must contain finite x and y coordinates.`, { point });
  }
}

export function euclideanDistance(a: Vector2, b: Vector2): number {
  assertFiniteVector(a, "Point A");
  assertFiniteVector(b, "Point B");
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function circleIntersections(first: Circle, second: Circle, epsilon = 1e-9): CircleIntersectionResult {
  assertFiniteVector(first.centre, "First circle centre");
  assertFiniteVector(second.centre, "Second circle centre");
  if (!Number.isFinite(first.radius) || !Number.isFinite(second.radius) || first.radius < 0 || second.radius < 0) {
    throw new GeometryError("INVALID_RADIUS", "Circle radii must be finite and non-negative.");
  }

  const dx = second.centre.x - first.centre.x;
  const dy = second.centre.y - first.centre.y;
  const distance = Math.hypot(dx, dy);
  const r1 = first.radius;
  const r2 = second.radius;

  if (distance < epsilon) {
    return { kind: "none", points: [] };
  }
  if (distance > r1 + r2 + epsilon || distance < Math.abs(r1 - r2) - epsilon) {
    return { kind: "none", points: [] };
  }

  const along = (r1 * r1 - r2 * r2 + distance * distance) / (2 * distance);
  const heightSquared = r1 * r1 - along * along;
  const height = Math.sqrt(Math.max(0, heightSquared));
  const baseX = first.centre.x + (along * dx) / distance;
  const baseY = first.centre.y + (along * dy) / distance;
  const offsetX = (-dy * height) / distance;
  const offsetY = (dx * height) / distance;
  const firstPoint = { x: baseX + offsetX, y: baseY + offsetY };

  if (height <= epsilon) return { kind: "tangent", points: [firstPoint] };
  const secondPoint = { x: baseX - offsetX, y: baseY - offsetY };
  return { kind: "two", points: [firstPoint, secondPoint] };
}

export function trilaterate(measurements: DistanceMeasurement[]): PositionEstimate {
  if (measurements.length < 3) {
    throw new GeometryError("INSUFFICIENT_MEASUREMENTS", "Trilateration requires at least three distance measurements.", {
      count: measurements.length,
    });
  }
  for (const [index, measurement] of measurements.entries()) {
    assertFiniteVector(measurement.anchor, `Anchor ${index + 1}`);
    if (!Number.isFinite(measurement.distance) || measurement.distance < 0) {
      throw new GeometryError("INVALID_DISTANCE", `Distance measurement ${index + 1} must be finite and non-negative.`, {
        index,
        distance: measurement.distance,
      });
    }
  }

  const reference = measurements[0];
  if (!reference) throw new GeometryError("INSUFFICIENT_MEASUREMENTS", "No reference anchor was provided.");

  let sumXX = 0;
  let sumXY = 0;
  let sumYY = 0;
  let sumXB = 0;
  let sumYB = 0;

  for (let index = 1; index < measurements.length; index += 1) {
    const measurement = measurements[index];
    if (!measurement) continue;
    const ax = 2 * (measurement.anchor.x - reference.anchor.x);
    const ay = 2 * (measurement.anchor.y - reference.anchor.y);
    const b =
      reference.distance * reference.distance -
      measurement.distance * measurement.distance +
      measurement.anchor.x * measurement.anchor.x +
      measurement.anchor.y * measurement.anchor.y -
      reference.anchor.x * reference.anchor.x -
      reference.anchor.y * reference.anchor.y;
    sumXX += ax * ax;
    sumXY += ax * ay;
    sumYY += ay * ay;
    sumXB += ax * b;
    sumYB += ay * b;
  }

  const determinant = sumXX * sumYY - sumXY * sumXY;
  const scale = Math.max(1, Math.abs(sumXX * sumYY), Math.abs(sumXY * sumXY));
  if (Math.abs(determinant) <= 1e-12 * scale) {
    throw new GeometryError(
      "DEGENERATE_ANCHORS",
      "The anchor positions do not provide enough geometric spread to estimate a unique 2D position.",
    );
  }

  const position = {
    x: (sumXB * sumYY - sumYB * sumXY) / determinant,
    y: (sumYB * sumXX - sumXB * sumXY) / determinant,
  };
  const residuals = measurements.map((measurement) => euclideanDistance(position, measurement.anchor) - measurement.distance);
  const residualError = Math.sqrt(residuals.reduce((sum, residual) => sum + residual * residual, 0) / residuals.length);
  return { position, residualError, residuals, method: "trilateration" };
}

export function triangulateFromBearings(measurements: BearingMeasurement[]): PositionEstimate {
  if (measurements.length < 2) {
    throw new GeometryError("INSUFFICIENT_BEARINGS", "Triangulation requires at least two bearing measurements.", {
      count: measurements.length,
    });
  }

  let a00 = 0;
  let a01 = 0;
  let a11 = 0;
  let b0 = 0;
  let b1 = 0;

  for (const [index, measurement] of measurements.entries()) {
    assertFiniteVector(measurement.anchor, `Bearing anchor ${index + 1}`);
    if (!Number.isFinite(measurement.bearingRadians)) {
      throw new GeometryError("INVALID_BEARING", `Bearing ${index + 1} must be finite.`, { index });
    }
    const dx = Math.cos(measurement.bearingRadians);
    const dy = Math.sin(measurement.bearingRadians);
    // Projection onto the normal of the bearing line.
    const p00 = dy * dy;
    const p01 = -dx * dy;
    const p11 = dx * dx;
    a00 += p00;
    a01 += p01;
    a11 += p11;
    b0 += p00 * measurement.anchor.x + p01 * measurement.anchor.y;
    b1 += p01 * measurement.anchor.x + p11 * measurement.anchor.y;
  }

  const determinant = a00 * a11 - a01 * a01;
  if (Math.abs(determinant) <= 1e-10) {
    throw new GeometryError("PARALLEL_BEARINGS", "The bearing lines are parallel or too close to parallel to triangulate a stable point.");
  }

  const position = {
    x: (b0 * a11 - b1 * a01) / determinant,
    y: (b1 * a00 - b0 * a01) / determinant,
  };
  const residuals = measurements.map((measurement) => {
    const dx = Math.cos(measurement.bearingRadians);
    const dy = Math.sin(measurement.bearingRadians);
    const relativeX = position.x - measurement.anchor.x;
    const relativeY = position.y - measurement.anchor.y;
    return Math.abs(relativeX * dy - relativeY * dx);
  });
  const residualError = Math.sqrt(residuals.reduce((sum, residual) => sum + residual * residual, 0) / residuals.length);
  return { position, residualError, residuals, method: "triangulation" };
}

export class GeometryService {
  constructor(private readonly eventBus?: EngineEventBus) {}

  public estimateByDistances(measurements: DistanceMeasurement[]): PositionEstimate {
    const estimate = trilaterate(measurements);
    this.eventBus?.publish("POSITION_ESTIMATED", {
      position: estimate.position,
      residualError: estimate.residualError,
    });
    return estimate;
  }

  public estimateByBearings(measurements: BearingMeasurement[]): PositionEstimate {
    const estimate = triangulateFromBearings(measurements);
    this.eventBus?.publish("POSITION_ESTIMATED", {
      position: estimate.position,
      residualError: estimate.residualError,
    });
    return estimate;
  }
}
