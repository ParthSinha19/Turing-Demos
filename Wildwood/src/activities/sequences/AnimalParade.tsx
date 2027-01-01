import { useState } from "react";
import {
  ActivityIntro,
  ActivityShell,
  CompletionBurst,
  FeedbackBanner,
  RoundPill,
} from "../../components/ActivityShell";
import { ANIMALS } from "../../data/animals";
import { sample, shuffle } from "../../utils/random";
import { useGameStore } from "../../state/useGameStore";
import { usePickPlace } from "../../hooks/usePickPlace";

export function buildChallenge(level: number) {
  if (level <= 1) {
    const [a, b] = sample(ANIMALS, 2);
    const first = a!;
    const second = b!;
    const pattern = [first, second, first, second, first];
    return {
      pattern,
      answer: second,
      level,
      options: shuffle(
        sample(
          ANIMALS.filter((x) => x.id !== second.id),
          3,
        ).concat(second),
      ),
    };
  }
  if (level === 2) {
    const [a, b, c] = sample(ANIMALS, 3);
    const first = a!;
    const second = b!;
    const third = c!;
    const pattern = [first, second, third, first, second];
    return {
      pattern,
      answer: third,
      level,
      options: shuffle(
        sample(
          ANIMALS.filter((x) => x.id !== third.id),
          3,
        ).concat(third),
      ),
    };
  }
  if (level === 3) {
    const smalls = ANIMALS.filter((a) => a.size === "small");
    const larges = ANIMALS.filter((a) => a.size === "large");
    const s1 = sample(smalls, 1)[0]!;
    const l1 = sample(larges, 1)[0]!;
    const s2 = sample(
      smalls.filter((a) => a.id !== s1.id),
      1,
    )[0]!;
    const pattern = [s1, l1, s2, l1];
    const answer = sample(
      smalls.filter((a) => a.id !== s1.id && a.id !== s2.id),
      1,
    )[0]!;
    return {
      pattern,
      answer,
      level,
      options: shuffle(
        sample(
          ANIMALS.filter((x) => x.size !== "small"),
          3,
        ).concat(answer),
      ),
      ruleHint: "Look at the SIZE of each animal — small, large, small, large…",
    };
  }
  const herbFur = ANIMALS.filter((a) => a.diet === "herbivore" && a.covering === "fur");
  const carnFeather = ANIMALS.filter((a) => a.diet === "carnivore" && a.covering === "feathers");
  const a1 = sample(herbFur, 1)[0]!;
  const b1 = sample(carnFeather, 1)[0]!;
  const a2 =
    sample(
      herbFur.filter((x) => x.id !== a1.id),
      1,
    )[0] ?? a1;
  const pattern = [a1, b1, a2, b1];
  const answer =
    sample(
      herbFur.filter((x) => x.id !== a1.id && x.id !== a2.id),
      1,
    )[0] ?? a1;
  return {
    pattern,
    answer,
    level,
    options: shuffle(
      sample(
        ANIMALS.filter((x) => !(x.diet === answer.diet && x.covering === answer.covering)),
        3,
      ).concat(answer),
    ),
    ruleHint: "Two things are changing together: diet AND body covering. Find what repeats.",
  };
}

/** Dark lettering on pale animals (polar bear, arctic fox), pale lettering on the rest. */
function readableOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r! + 0.587 * g! + 0.114 * b! > 150 ? { color: "#2b1d12", textShadow: "none" } : {};
}

export function AnimalParade() {
  const [level, setLevel] = useState(1);
  const [challenge, setChallenge] = useState(() => buildChallenge(1));
  const [feedback, setFeedback] = useState<"idle" | "correct" | "incorrect">("idle");
  const [attempts, setAttempts] = useState(0);
  const completeActivity = useGameStore((s) => s.completeActivity);
  const { holding, hoverZone, pick, clear, dragProps, dropProps, place } = usePickPlace();

  const answer = (animalId: string) => {
    if (feedback === "correct") return;
    const correct = animalId === challenge.answer.id;
    setFeedback(correct ? "correct" : "incorrect");
    if (correct) {
      completeActivity(
        "animal-parade",
        "The Animal Parade — predicted the next animal in the sequence",
      );
    } else {
      setAttempts((a) => a + 1);
    }
  };

  const next = () => {
    const newLevel = feedback === "correct" ? Math.min(level + 1, 4) : level;
    setLevel(newLevel);
    setChallenge(buildChallenge(newLevel));
    setFeedback("idle");
    setAttempts(0);
    clear();
  };

  const explainText =
    feedback === "incorrect"
      ? attempts >= 2
        ? (challenge.ruleHint ?? "Look at which animal repeats and in what order.")
        : "Try comparing each animal in the row — what repeats?"
      : "";

  const slotDrop = dropProps("slot", answer);
  const slotFilled = feedback === "correct";

  return (
    <ActivityShell title="The Animal Parade" icon="🦓" onNext={next}>
      <ActivityIntro>
        <strong>Objective:</strong> Work out which animal keeps the marching pattern going, then
        drag it (or tap it, then tap the blank space) into the empty spot in line.
      </ActivityIntro>
      <p className="wd-prompt-text">
        Watch the parade march by! What animal comes next?{" "}
        <RoundPill round={challenge.level} total={4} />
      </p>
      <div className="wd-parade-row">
        {challenge.pattern.map((a, i) => (
          <div
            key={i}
            className="wd-parade-item"
            style={{ background: a.color, ...readableOn(a.color) }}
          >
            {a.name}
          </div>
        ))}
        <div
          className={`wd-parade-item wd-parade-blank wd-dnd-slot ${hoverZone === "slot" ? "hover" : ""} ${
            slotFilled ? "filled" : ""
          }`}
          role="button"
          tabIndex={0}
          aria-label="Place the animal that completes the parade here"
          onClick={() => place(answer)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") place(answer);
          }}
          {...slotDrop}
        >
          {slotFilled ? challenge.answer.name : "?"}
        </div>
      </div>
      <div className="wd-dnd-row">
        {challenge.options.map((a) => (
          <button
            key={a.id}
            className={`wd-dnd-chip ${holding === a.id ? "holding" : ""} ${slotFilled ? "placed" : ""}`}
            style={{ borderLeftColor: a.color }}
            onClick={() => (slotFilled ? undefined : pick(a.id))}
            disabled={slotFilled}
            {...dragProps(a.id)}
          >
            <span className="wd-chip-swatch" style={{ background: a.color }} />
            <span>{a.name}</span>
          </button>
        ))}
      </div>
      <p className="wd-dnd-hint">
        {holding
          ? "Now tap or drop it on the blank parade spot."
          : "Drag an animal onto the blank spot, or tap one to pick it up."}
      </p>
      <FeedbackBanner
        state={feedback}
        correctMsg={`Yes — ${challenge.answer.name} continues the pattern!`}
        {...(explainText ? { explain: explainText } : {})}
      />
      {feedback === "correct" && <CompletionBurst>Nicely spotted, detective!</CompletionBurst>}
    </ActivityShell>
  );
}
