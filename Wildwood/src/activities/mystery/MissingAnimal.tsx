import { useState } from "react";
import {
  ActivityIntro,
  ActivityShell,
  CompletionBurst,
  FeedbackBanner,
  RoundPill,
} from "../../components/ActivityShell";
import { ANIMALS, type Animal } from "../../data/animals";
import { sample, shuffle } from "../../utils/random";
import { useGameStore } from "../../state/useGameStore";

const MAX_ROUNDS = 5;

type Rule = { key: string; label: string; not: string; test: (a: Animal) => boolean };
const RULES: Rule[] = [
  {
    key: "feathers-vs-fur",
    label: "all have feathers",
    not: "doesn't have feathers",
    test: (a) => a.covering === "feathers",
  },
  {
    key: "herb-vs-carn",
    label: "are all herbivores",
    not: "isn't a herbivore",
    test: (a) => a.diet === "herbivore",
  },
  {
    key: "water-vs-land",
    label: "can all swim",
    not: "can't swim",
    test: (a) => a.movement.includes("swimming"),
  },
  {
    key: "legs",
    label: "all have four legs",
    not: "doesn't have four legs",
    test: (a) => a.legs === 4,
  },
];

function buildChallenge(round: number) {
  const rule = sample(RULES, 1)[0]!;
  const matching = ANIMALS.filter(rule.test);
  const notMatching = ANIMALS.filter((a) => !rule.test(a));
  // Later rounds add one more matching animal, so there's more to compare
  // before the odd one out becomes obvious.
  const groupSize = round >= 3 ? 4 : 3;
  const group = sample(matching, Math.min(groupSize, matching.length));
  const oddOne = sample(notMatching, 1)[0]!;
  const display = shuffle([...group, oddOne]);
  return { rule, display, oddOne };
}

export function MissingAnimal() {
  const [round, setRound] = useState(1);
  const [challenge, setChallenge] = useState(() => buildChallenge(1));
  const [feedback, setFeedback] = useState<"idle" | "correct" | "incorrect">("idle");
  const [revealed, setRevealed] = useState(false);
  const completeActivity = useGameStore((s) => s.completeActivity);

  const choose = (id: string) => {
    if (feedback === "correct") return;
    const correct = id === challenge.oddOne.id;
    setFeedback(correct ? "correct" : "incorrect");
    if (correct)
      completeActivity(
        "missing-animal",
        "The Missing Animal — spotted the animal that does not match",
      );
    else setRevealed(true);
  };

  const next = () => {
    const newRound = Math.min(round + 1, MAX_ROUNDS);
    setRound(newRound);
    setChallenge(buildChallenge(newRound));
    setFeedback("idle");
    setRevealed(false);
  };

  const explainText =
    feedback === "incorrect"
      ? revealed
        ? `Check each animal against the rule: "${challenge.rule.label}". All but one of them fit.`
        : "Compare each animal one at a time against the rule above."
      : "";

  return (
    <ActivityShell title="The Missing Animal" icon="❓" onNext={next}>
      <ActivityIntro>
        <strong>Objective:</strong> Test every animal against the stated rule and click the one that
        breaks it.
      </ActivityIntro>
      <p className="wd-prompt-text">
        These animals <strong>{challenge.rule.label}</strong> — except one! Which animal
        doesn&apos;t belong? <RoundPill round={round} total={MAX_ROUNDS} />
      </p>
      <div className="wd-animal-grid">
        {challenge.display.map((a) => (
          <button
            key={a.id}
            className="wd-animal-chip"
            style={{ borderLeftColor: a.color }}
            onClick={() => choose(a.id)}
          >
            <div className="wd-chip-swatch" style={{ background: a.color }} />
            <span>{a.name}</span>
          </button>
        ))}
      </div>
      <FeedbackBanner
        state={feedback}
        correctMsg={`Right — ${challenge.oddOne.name} ${challenge.rule.not}.`}
        {...(explainText ? { explain: explainText } : {})}
      />
      {feedback === "correct" && (
        <CompletionBurst>Badge earned: Odd-One-Out Expert!</CompletionBurst>
      )}
    </ActivityShell>
  );
}
