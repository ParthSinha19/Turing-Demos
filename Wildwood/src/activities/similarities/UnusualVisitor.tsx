import { useState } from "react";
import {
  ActivityIntro,
  ActivityShell,
  CompletionBurst,
  FeedbackBanner,
} from "../../components/ActivityShell";
import { ANIMALS, type Animal } from "../../data/animals";
import { sample } from "../../utils/random";
import { useGameStore } from "../../state/useGameStore";
import { usePickPlace } from "../../hooks/usePickPlace";

const FEATURE_CHECKS: { key: string; label: string; test: (a: Animal) => boolean }[] = [
  { key: "fur", label: "Fur", test: (a) => a.covering === "fur" },
  { key: "feathers", label: "Feathers", test: (a) => a.covering === "feathers" },
  { key: "flies", label: "Can fly", test: (a) => a.movement.includes("flying") },
  { key: "swims", label: "Can swim", test: (a) => a.movement.includes("swimming") },
  { key: "fourlegs", label: "Four legs", test: (a) => a.legs === 4 },
  { key: "carnivore", label: "Eats meat", test: (a) => a.diet === "carnivore" },
];

function buildChallenge() {
  const visitor = sample(
    ANIMALS.filter((a) => a.animalGroup === "amphibian" || a.id === "penguin" || a.id === "seal"),
    1,
  )[0]!;
  const known = sample(
    ANIMALS.filter((a) => a.id !== visitor.id && a.animalGroup === "mammal"),
    1,
  )[0]!;
  return { visitor, known };
}

export function UnusualVisitor() {
  const [challenge, setChallenge] = useState(buildChallenge);
  const [checked, setChecked] = useState<Record<string, "shared" | "different" | null>>({});
  const [feedback, setFeedback] = useState<"idle" | "correct" | "incorrect">("idle");
  const completeActivity = useGameStore((s) => s.completeActivity);
  const { holding, hoverZone, pick, clear, dragProps, dropProps, place } = usePickPlace();

  const setAnswer = (key: string, answer: "shared" | "different") => {
    setChecked((prev) => ({ ...prev, [key]: answer }));
    setFeedback("idle");
    clear();
  };

  const takeBack = (key: string) => {
    if (feedback === "correct") return;
    setChecked((prev) => ({ ...prev, [key]: null }));
    setFeedback("idle");
  };

  const check = () => {
    const allCorrect = FEATURE_CHECKS.every((f) => {
      const shared = f.test(challenge.visitor) === f.test(challenge.known);
      const userAnswer = checked[f.key];
      return userAnswer === (shared ? "shared" : "different");
    });
    setFeedback(allCorrect ? "correct" : "incorrect");
    if (allCorrect)
      completeActivity(
        "unusual-visitor",
        "The Unusual Visitor — compared an unusual animal to a known one",
      );
  };

  const next = () => {
    setChallenge(buildChallenge());
    setChecked({});
    setFeedback("idle");
    clear();
  };

  const allAnswered = FEATURE_CHECKS.every((f) => checked[f.key]);
  const unsorted = FEATURE_CHECKS.filter((f) => !checked[f.key]);
  const sharedDrop = dropProps("shared", (id) => setAnswer(id, "shared"));
  const differentDrop = dropProps("different", (id) => setAnswer(id, "different"));

  return (
    <ActivityShell title="The Unusual Visitor" icon="🦋" onNext={next}>
      <ActivityIntro>
        <strong>Objective:</strong> Compare each feature chip and drag it into the right column —
        does the visitor <em>share</em> that feature with the familiar animal, or is it{" "}
        <em>different</em>?
      </ActivityIntro>
      <p className="wd-prompt-text">
        A <strong>{challenge.visitor.name}</strong> has wandered in! Compare it to a familiar{" "}
        <strong>{challenge.known.name}</strong>.
      </p>

      <div className="wd-dnd-row">
        {unsorted.map((f) => {
          const knownYes = f.test(challenge.known);
          const visitorYes = f.test(challenge.visitor);
          return (
            <button
              key={f.key}
              className={`wd-dnd-chip ${holding === f.key ? "holding" : ""}`}
              onClick={() => pick(f.key)}
              {...dragProps(f.key)}
            >
              <span>{f.label}</span>
              <span style={{ opacity: 0.7, fontSize: 11 }}>
                {challenge.known.name} {knownYes ? "✅" : "❌"} · {challenge.visitor.name}{" "}
                {visitorYes ? "✅" : "❌"}
              </span>
            </button>
          );
        })}
        {unsorted.length === 0 && (
          <p className="wd-dnd-hint" style={{ margin: 0 }}>
            Every feature has been sorted — check your comparison below!
          </p>
        )}
      </div>

      <div className="wd-dnd-zones">
        <div
          className={`wd-dnd-zone ${hoverZone === "shared" ? "hover" : ""}`}
          onClick={() => place((id) => setAnswer(id, "shared"))}
          role="button"
          tabIndex={0}
          aria-label="Put the chosen feature in Same"
          onKeyDown={(e) => {
            if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " "))
              place((id) => setAnswer(id, "shared"));
          }}
          {...sharedDrop}
        >
          <span className="wd-dnd-zone-label">🤝 Same as {challenge.known.name}</span>
          <div className="wd-dnd-zone-items">
            {FEATURE_CHECKS.filter((f) => checked[f.key] === "shared").map((f) => (
              <button
                type="button"
                key={f.key}
                className="wd-animal-chip"
                aria-label={`Take back ${f.label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  takeBack(f.key);
                }}
              >
                <span>{f.label}</span>
              </button>
            ))}
          </div>
        </div>
        <div
          className={`wd-dnd-zone ${hoverZone === "different" ? "hover" : ""}`}
          onClick={() => place((id) => setAnswer(id, "different"))}
          role="button"
          tabIndex={0}
          aria-label="Put the chosen feature in Different"
          onKeyDown={(e) => {
            if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " "))
              place((id) => setAnswer(id, "different"));
          }}
          {...differentDrop}
        >
          <span className="wd-dnd-zone-label">🔀 Different</span>
          <div className="wd-dnd-zone-items">
            {FEATURE_CHECKS.filter((f) => checked[f.key] === "different").map((f) => (
              <button
                type="button"
                key={f.key}
                className="wd-animal-chip"
                aria-label={`Take back ${f.label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  takeBack(f.key);
                }}
              >
                <span>{f.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="wd-dnd-hint">
        {holding
          ? "Now tap or drop it into a column above."
          : "Drag each feature chip, or tap one then tap a column. Tap a sorted chip to take it back."}
      </p>

      {allAnswered && feedback !== "correct" && (
        <button className="wd-btn" onClick={check}>
          Check comparison
        </button>
      )}
      <FeedbackBanner
        state={feedback}
        correctMsg="Great comparison work!"
        explain={
          feedback === "incorrect"
            ? "Look again at each chip's ✅/❌ pair — they only match if both animals show the same icon."
            : `Animals like the ${challenge.visitor.name} show that not every animal fits neatly into one simple group — it shares some features with ${challenge.known.name} and differs in others.`
        }
      />
      {feedback === "correct" && (
        <CompletionBurst>Badge earned: Visitor Inspector!</CompletionBurst>
      )}
    </ActivityShell>
  );
}
