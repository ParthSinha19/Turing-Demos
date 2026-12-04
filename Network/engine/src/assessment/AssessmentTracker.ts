import { EngineEventBus, createRuntimeId } from "../shared/events.js";
import type { AssessmentResult, ID, SkillEvidence } from "../shared/types.js";

export interface AssessmentDiagnostics {
  incorrectDecisions: number;
  repeatedMistakes: Record<string, number>;
  algorithmSelections: string[];
  pathEfficiency: number[];
  sequenceAccuracy: number[];
  debuggingOutcomes: boolean[];
}

export class AssessmentTracker {
  private attempts = 0;
  private hintsUsed = 0;
  private completed = false;
  private independentlyCompleted = false;
  private incorrectDecisions = 0;
  private repeatedMistakes: Record<string, number> = {};
  private algorithmSelections: string[] = [];
  private pathEfficiency: number[] = [];
  private sequenceAccuracy: number[] = [];
  private debuggingOutcomes: boolean[] = [];
  private evidence: SkillEvidence[] = [];
  private readonly startedAt: number;
  private completionTimeMs: number | undefined;

  constructor(
    public readonly sessionId: ID,
    public readonly levelId: ID,
    private readonly eventBus: EngineEventBus = new EngineEventBus(sessionId),
    private readonly clock: () => number = () => Date.now(),
  ) {
    this.startedAt = this.clock();
  }

  public recordAttempt(): void {
    this.attempts += 1;
    this.emit();
  }

  public recordDecision(decisionId: ID, correct: boolean): void {
    if (!correct) {
      this.incorrectDecisions += 1;
      this.repeatedMistakes[decisionId] = (this.repeatedMistakes[decisionId] ?? 0) + 1;
    }
    this.emit();
  }

  public recordHintUsed(): void {
    this.hintsUsed += 1;
    this.emit();
  }

  public recordAlgorithmSelection(algorithm: string): void {
    this.algorithmSelections.push(algorithm);
    this.emit();
  }

  public recordPathEfficiency(actualCost: number, optimalCost: number): number {
    if (!Number.isFinite(actualCost) || !Number.isFinite(optimalCost) || actualCost < 0 || optimalCost < 0) {
      throw new RangeError("Path costs must be finite and non-negative.");
    }
    const efficiency = actualCost === 0 ? (optimalCost === 0 ? 1 : 0) : Math.min(1, optimalCost / actualCost);
    this.pathEfficiency.push(efficiency);
    this.addEvidence({
      skillId: "route-efficiency",
      evidenceType: "ratio",
      value: efficiency,
      description: "Optimal route cost divided by the learner's route cost, capped at 1.",
    });
    this.emit();
    return efficiency;
  }

  public recordSequenceAccuracy(correctSteps: number, totalSteps: number): number {
    if (!Number.isFinite(correctSteps) || !Number.isFinite(totalSteps) || totalSteps <= 0 || correctSteps < 0 || correctSteps > totalSteps) {
      throw new RangeError("Sequence accuracy requires 0 <= correctSteps <= totalSteps and totalSteps > 0.");
    }
    const accuracy = correctSteps / totalSteps;
    this.sequenceAccuracy.push(accuracy);
    this.addEvidence({ skillId: "sequencing", evidenceType: "ratio", value: accuracy });
    this.emit();
    return accuracy;
  }

  public recordDebuggingOutcome(successful: boolean): void {
    this.debuggingOutcomes.push(successful);
    this.addEvidence({ skillId: "debugging", evidenceType: "boolean", value: successful });
    this.emit();
  }

  public recordEvidence(evidence: SkillEvidence): void {
    this.addEvidence(evidence);
    this.emit();
  }

  public setCompleted(independentlyCompleted: boolean): void {
    this.completed = true;
    this.independentlyCompleted = independentlyCompleted;
    this.completionTimeMs = Math.max(0, this.clock() - this.startedAt);
    this.emit();
  }

  public getResult(): AssessmentResult {
    const result: AssessmentResult = {
      sessionId: this.sessionId,
      levelId: this.levelId,
      completed: this.completed,
      skillEvidence: this.evidence.map((item) => ({ ...item })),
      attempts: this.attempts,
      hintsUsed: this.hintsUsed,
      independentlyCompleted: this.independentlyCompleted,
    };
    if (this.completionTimeMs !== undefined) result.completionTimeMs = this.completionTimeMs;
    return result;
  }

  public getDiagnostics(): AssessmentDiagnostics {
    return {
      incorrectDecisions: this.incorrectDecisions,
      repeatedMistakes: { ...this.repeatedMistakes },
      algorithmSelections: [...this.algorithmSelections],
      pathEfficiency: [...this.pathEfficiency],
      sequenceAccuracy: [...this.sequenceAccuracy],
      debuggingOutcomes: [...this.debuggingOutcomes],
    };
  }

  private addEvidence(evidence: SkillEvidence): void {
    this.evidence.push({ ...evidence });
  }

  private emit(): void {
    this.eventBus.publish("ASSESSMENT_UPDATED", { result: this.getResult() });
  }
}

export function createAssessmentTracker(levelId: ID, eventBus?: EngineEventBus): AssessmentTracker {
  const sessionId = createRuntimeId("session");
  return new AssessmentTracker(sessionId, levelId, eventBus ?? new EngineEventBus(sessionId));
}
