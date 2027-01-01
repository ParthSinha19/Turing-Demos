import { useState } from "react";
import { ArrowLeft, ArrowRight, Trophy } from "lucide-react";
import { ActivityIntro, ActivityShell, CompletionBurst } from "../../components/ActivityShell";
import { useGameStore } from "../../state/useGameStore";
import { useTrainingStore } from "../../ai/training/useTrainingStore";

const STEPS = [
  {
    title: "Investigate characteristics",
    text: "Oliver reminds you: every animal in the sanctuary has measurable characteristics — covering, legs, diet, movement, habitat. That's exactly what the scanner needs to learn from.",
  },
  {
    title: "Identify patterns",
    text: "Mammals tend to share fur and four legs; birds share feathers and flight. Patterns like these are what let a computer tell groups apart.",
  },
  {
    title: "Compare examples",
    text: "But some animals don't fit neatly — a penguin has feathers but can't fly, a bat has fur but can fly. Comparing examples carefully matters.",
  },
  {
    title: "Prepare labelled training data",
    text: "Every example needs a correct label before the scanner can learn from it. At the Wildlife Scanner, open the Training Data tab and check the labels look right.",
  },
  {
    title: "Train the scanner",
    text: "The scanner is 'trained' simply by having good labelled examples to compare against — in the scanner's Test tab, run a scan to see it in action.",
  },
  {
    title: "Test on unfamiliar animals",
    text: "Try scanning the tricky presets (Bat, Platypus) — notice how the scanner can get confused by animals that mix features.",
  },
  {
    title: "Correct mistakes",
    text: "When the scanner gets something wrong, add the corrected example to training data — that's how it improves.",
  },
  {
    title: "Complete the investigation",
    text: "Nicely done, detective! You've seen how a real (if simple) classifier learns from data, makes predictions, and can be improved with more examples.",
  },
];

export function RestoreMission() {
  const [step, setStep] = useState(0);
  const [justFinished, setJustFinished] = useState(false);
  const examples = useTrainingStore((s) => s.examples);
  const scannerTrained = useGameStore((s) => s.scannerTrained);
  const completeActivity = useGameStore((s) => s.completeActivity);
  const awardBadge = useGameStore((s) => s.awardBadge);
  const unlockDecoration = useGameStore((s) => s.unlockDecoration);
  const badges = useGameStore((s) => s.badges);

  const currentStep = STEPS[step]!;
  const atLastStep = step === STEPS.length - 1;
  const canFinish = atLastStep && scannerTrained && examples.length > 0;
  const alreadyDone = badges.includes("Wildlife Detective");

  const finish = () => {
    completeActivity(
      "restore-mission",
      "Restored Wildwood's Wildlife Scanner — completed the final investigation",
    );
    awardBadge("Wildlife Detective");
    unlockDecoration("Golden Scanner Trophy");
    setJustFinished(true);
  };

  return (
    <ActivityShell title="Restore Wildwood's Wildlife Scanner" icon="🏆">
      <ActivityIntro>
        <strong>Objective:</strong> Follow Oliver&apos;s final checklist, confirm the scanner has
        been trained and tested, then restore it to finish the sanctuary&apos;s investigation.
      </ActivityIntro>
      {/* Expedition step progress pips */}
      <div className="mb-4 flex items-center gap-1.5">
        {STEPS.map((s, i) => (
          <div
            key={s.title}
            className={`h-2.5 flex-1 rounded-full transition-colors ${
              i <= step ? "bg-forest" : "bg-border"
            }`}
          />
        ))}
      </div>

      <div className="wd-evidence-card flex-col items-start gap-2">
        <div className="wd-brass-badge" style={{ padding: "4px 12px", fontSize: 12.5 }}>
          Step {step + 1} of {STEPS.length}
        </div>
        <h3 className="wd-font-display m-0 text-xl font-bold text-wood-dark">
          {currentStep.title}
        </h3>
        <p className="m-0 text-base leading-relaxed text-ink">{currentStep.text}</p>
      </div>

      {atLastStep && !scannerTrained && (
        <div className="wd-feedback incorrect">
          <strong>📡 One quick step left!</strong>
          <p>
            You&apos;ll need to visit Oliver&apos;s Wildlife Scanner and run at least one scan
            before finishing this mission — go test it, then come back!
          </p>
        </div>
      )}

      <div className="wd-panel-footer">
        <button
          className="wd-btn wd-btn-wood"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>
        {!atLastStep && (
          <button
            className="wd-btn wd-btn-brass"
            onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
          >
            <span>Next</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
        {atLastStep && !alreadyDone && (
          <button className="wd-btn" onClick={finish} disabled={!canFinish}>
            <Trophy className="h-4 w-4" />
            <span>Complete the Investigation</span>
          </button>
        )}
      </div>

      {alreadyDone && (
        <div className="wd-feedback correct">
          <strong>
            {justFinished
              ? "🎉 The scanner hums back to life — mystery solved!"
              : "🎉 You already restored the scanner and earned the Wildlife Detective badge!"}
          </strong>
        </div>
      )}
      {justFinished && (
        <CompletionBurst>
          Badge earned: Wildlife Detective! Golden Scanner Trophy unlocked!
        </CompletionBurst>
      )}
    </ActivityShell>
  );
}
