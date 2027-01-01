import { useMemo, useState } from "react";
import {
  ActivityIntro,
  ActivityShell,
  CompletionBurst,
  FeedbackBanner,
} from "../../components/ActivityShell";
import { ANIMALS, type Animal } from "../../data/animals";
import { sample } from "../../utils/random";
import { useGameStore } from "../../state/useGameStore";

type ClueKey = "legs" | "covering" | "habitat" | "diet" | "movement" | "size" | "toes";

interface Clue {
  key: ClueKey;
  label: string;
  value: string;
  test: (a: Animal) => boolean;
}

export function cluesFor(target: Animal): Clue[] {
  const primaryHabitat = target.habitat[0] ?? "woodland";
  return [
    {
      key: "legs",
      label: target.legs === 0 ? "Has no legs" : `Has ${target.legs} legs`,
      value: String(target.legs),
      test: (a) => a.legs === target.legs,
    },
    {
      key: "covering",
      label: `Has ${target.covering.replace("-", " ")}`,
      value: target.covering,
      test: (a) => a.covering === target.covering,
    },
    {
      key: "habitat",
      label: `Lives in the ${primaryHabitat}`,
      value: primaryHabitat,
      test: (a) => a.habitat.includes(primaryHabitat),
    },
    {
      key: "diet",
      label: `Is ${target.diet === "omnivore" ? "an omnivore" : `a ${target.diet}`}`,
      value: target.diet,
      test: (a) => a.diet === target.diet,
    },
    {
      key: "movement",
      label: `Gets around by ${target.movement.join(" and ")}`,
      value: target.movement.join("+"),
      test: (a) => a.movement.join("+") === target.movement.join("+"),
    },
    {
      key: "size",
      label: `Is ${target.size} sized`,
      value: target.size,
      test: (a) => a.size === target.size,
    },
    // Some animals (zebra and giraffe) only differ by their tracks.
    ...(target.footprint
      ? [
          {
            key: "toes" as const,
            label: `Footprint shows ${target.footprint.toes} ${target.footprint.toes === 1 ? "toe" : "toes"}`,
            value: String(target.footprint.toes),
            test: (a: Animal) => a.footprint?.toes === target.footprint?.toes,
          },
        ]
      : []),
  ];
}

function buildChallenge() {
  const target = sample(ANIMALS, 1)[0]!;
  return { target, clues: cluesFor(target) };
}

export function MysteryAnimal() {
  const [challenge, setChallenge] = useState(buildChallenge);
  const [activeClues, setActiveClues] = useState<ClueKey[]>([]);
  const [guess, setGuess] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<"idle" | "correct" | "incorrect">("idle");
  const completeActivity = useGameStore((s) => s.completeActivity);

  const candidates = useMemo(() => {
    const active = challenge.clues.filter((c) => activeClues.includes(c.key));
    return ANIMALS.filter((a) => active.every((c) => c.test(a)));
  }, [activeClues, challenge]);

  const toggleClue = (key: ClueKey) => {
    setActiveClues((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
    setGuess(null);
    setFeedback("idle");
  };

  const makeGuess = (id: string) => {
    setGuess(id);
    const correct = id === challenge.target.id;
    setFeedback(correct ? "correct" : "incorrect");
    if (correct)
      completeActivity(
        "mystery-animal",
        "The Mystery Animal — narrowed down the clues to find the animal",
      );
  };

  const next = () => {
    setChallenge(buildChallenge());
    setActiveClues([]);
    setGuess(null);
    setFeedback("idle");
  };

  return (
    <ActivityShell title="The Mystery Animal" icon="🕵️" onNext={next}>
      <ActivityIntro>
        <strong>Objective:</strong> Activate clues one at a time to eliminate suspects from the full
        animal roster, then guess the one animal left standing.
      </ActivityIntro>
      <p className="wd-prompt-text">
        Oliver has spotted a mystery animal. Tap clues to filter your suspect list, then guess which
        animal it is!
      </p>
      <div className="wd-clue-row">
        {challenge.clues.map((c) => (
          <button
            key={c.key}
            className={`wd-clue-chip ${activeClues.includes(c.key) ? "active" : ""}`}
            onClick={() => toggleClue(c.key)}
          >
            🔎 {c.label}
          </button>
        ))}
      </div>
      <p className="text-sm font-bold text-ink-soft">
        Candidates remaining: <strong className="text-wood-dark">{candidates.length}</strong>
      </p>
      <div className="wd-animal-grid">
        {candidates.map((a) => (
          <button
            key={a.id}
            className={`wd-animal-chip ${guess === a.id ? "selected" : ""}`}
            style={{ borderLeftColor: a.color }}
            onClick={() => makeGuess(a.id)}
          >
            <div className="wd-chip-swatch" style={{ background: a.color }} />
            <span>{a.name}</span>
          </button>
        ))}
      </div>
      <FeedbackBanner
        state={feedback}
        correctMsg={`It was the ${challenge.target.name}!`}
        explain={
          feedback === "incorrect"
            ? "Try activating another clue to narrow the list further before guessing."
            : "By combining several clues, you narrowed a big list down to one animal — just like a real detective (or a computer)!"
        }
      />
      {feedback === "correct" && <CompletionBurst>Badge earned: Master Deducer!</CompletionBurst>}
    </ActivityShell>
  );
}
