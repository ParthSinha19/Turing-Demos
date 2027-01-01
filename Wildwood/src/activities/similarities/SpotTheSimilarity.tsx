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
import { usePickPlace } from "../../hooks/usePickPlace";

const MAX_ROUNDS = 5;

type Rule = { key: string; label: string; test: (a: Animal) => boolean };

const RULES: Rule[] = [
  { key: "fur", label: "have fur", test: (a) => a.covering === "fur" },
  { key: "feathers", label: "have feathers", test: (a) => a.covering === "feathers" },
  { key: "four-legs", label: "have four legs", test: (a) => a.legs === 4 },
  { key: "two-legs", label: "have two legs", test: (a) => a.legs === 2 },
  { key: "swim", label: "can swim", test: (a) => a.movement.includes("swimming") },
  { key: "fly", label: "can fly", test: (a) => a.movement.includes("flying") },
  { key: "herbivore", label: "eat only plants (herbivores)", test: (a) => a.diet === "herbivore" },
  { key: "carnivore", label: "eat meat (carnivores)", test: (a) => a.diet === "carnivore" },
];

function buildChallenge() {
  const rule = sample(RULES, 1)[0]!;
  const matching = ANIMALS.filter(rule.test);
  const notMatching = ANIMALS.filter((a) => !rule.test(a));
  const group = shuffle([...sample(matching, Math.min(4, matching.length))]);
  const options = shuffle([
    ...group.map((a) => ({ animal: a, inGroup: true })),
    ...sample(notMatching, Math.min(4, notMatching.length)).map((a) => ({
      animal: a,
      inGroup: false,
    })),
  ]);
  return { rule, group, options };
}

export function SpotTheSimilarity() {
  const [round, setRound] = useState(1);
  const [challenge, setChallenge] = useState(buildChallenge);
  const [placements, setPlacements] = useState<Record<string, "match" | "nomatch">>({});
  const [feedback, setFeedback] = useState<"idle" | "correct" | "incorrect">("idle");
  const [hint, setHint] = useState(0);
  const completeActivity = useGameStore((s) => s.completeActivity);
  const { holding, hoverZone, pick, clear, dragProps, dropProps, place } = usePickPlace();

  const placeAnimal = (zone: "match" | "nomatch", id: string) => {
    if (feedback === "correct") return;
    setPlacements((prev) => ({ ...prev, [id]: zone }));
    setFeedback("idle");
    clear();
  };

  const takeBack = (id: string) => {
    if (feedback === "correct") return;
    setPlacements((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => k !== id)));
    setFeedback("idle");
  };

  const allPlaced = challenge.options.every((o) => placements[o.animal.id]);

  const check = () => {
    const correctIds = new Set(challenge.options.filter((o) => o.inGroup).map((o) => o.animal.id));
    const isCorrect = challenge.options.every(
      (o) => (placements[o.animal.id] === "match") === correctIds.has(o.animal.id),
    );
    setFeedback(isCorrect ? "correct" : "incorrect");
    if (isCorrect)
      completeActivity("spot-similarity", "Spot the Similarity — found the shared feature");
    else setHint((h) => h + 1);
  };

  const next = () => {
    setRound((r) => Math.min(r + 1, MAX_ROUNDS));
    setChallenge(buildChallenge());
    setPlacements({});
    setFeedback("idle");
    setHint(0);
    clear();
  };

  const unplaced = challenge.options.filter((o) => !placements[o.animal.id]);
  const matchDrop = dropProps("match", (id) => placeAnimal("match", id));
  const nomatchDrop = dropProps("nomatch", (id) => placeAnimal("nomatch", id));

  return (
    <ActivityShell title="Spot the Similarity" icon="🧩" onNext={next}>
      <ActivityIntro>
        <strong>Objective:</strong> Oliver thinks some of these animals share a feature. Sort every
        animal into the den that matches the rule, or the basket if it doesn't.
      </ActivityIntro>
      <p className="wd-prompt-text">
        The rule is: animals that <strong>{challenge.rule.label}</strong>.{" "}
        <RoundPill round={round} total={MAX_ROUNDS} />
      </p>

      <div className="wd-dnd-row">
        {unplaced.map(({ animal }) => (
          <button
            key={animal.id}
            className={`wd-dnd-chip ${holding === animal.id ? "holding" : ""}`}
            style={{ borderLeftColor: animal.color }}
            onClick={() => pick(animal.id)}
            {...dragProps(animal.id)}
          >
            <span className="wd-chip-swatch" style={{ background: animal.color }} />
            <span>{animal.name}</span>
          </button>
        ))}
        {unplaced.length === 0 && (
          <p className="wd-dnd-hint" style={{ margin: 0 }}>
            Every animal has been sorted — check your work below!
          </p>
        )}
      </div>

      <div className="wd-dnd-zones">
        <div
          className={`wd-dnd-zone ${hoverZone === "match" ? "hover" : ""}`}
          onClick={() => place((id) => placeAnimal("match", id))}
          role="button"
          tabIndex={0}
          aria-label="Put the chosen animal in the den"
          onKeyDown={(e) => {
            if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " "))
              place((id) => placeAnimal("match", id));
          }}
          {...matchDrop}
        >
          <span className="wd-dnd-zone-label">🏡 Matches the rule</span>
          <div className="wd-dnd-zone-items">
            {challenge.options
              .filter((o) => placements[o.animal.id] === "match")
              .map(({ animal }) => (
                <button
                  type="button"
                  key={animal.id}
                  className="wd-animal-chip"
                  style={{ borderLeftColor: animal.color }}
                  aria-label={`Take back ${animal.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    takeBack(animal.id);
                  }}
                >
                  <span className="wd-chip-swatch" style={{ background: animal.color }} />
                  <span>{animal.name}</span>
                </button>
              ))}
          </div>
        </div>
        <div
          className={`wd-dnd-zone ${hoverZone === "nomatch" ? "hover" : ""}`}
          onClick={() => place((id) => placeAnimal("nomatch", id))}
          role="button"
          tabIndex={0}
          aria-label="Put the chosen animal in the basket"
          onKeyDown={(e) => {
            if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " "))
              place((id) => placeAnimal("nomatch", id));
          }}
          {...nomatchDrop}
        >
          <span className="wd-dnd-zone-label">🧺 Doesn&apos;t match</span>
          <div className="wd-dnd-zone-items">
            {challenge.options
              .filter((o) => placements[o.animal.id] === "nomatch")
              .map(({ animal }) => (
                <button
                  type="button"
                  key={animal.id}
                  className="wd-animal-chip"
                  style={{ borderLeftColor: animal.color }}
                  aria-label={`Take back ${animal.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    takeBack(animal.id);
                  }}
                >
                  <span className="wd-chip-swatch" style={{ background: animal.color }} />
                  <span>{animal.name}</span>
                </button>
              ))}
          </div>
        </div>
      </div>
      <p className="wd-dnd-hint">
        {holding
          ? "Now tap or drop it into a den or basket above."
          : "Drag each animal into a den or basket, or tap one then tap the zone. Tap a sorted animal to take it back."}
      </p>

      <FeedbackBanner
        state={feedback}
        correctMsg="You spotted the pattern!"
        explain={
          feedback === "incorrect"
            ? hint === 1
              ? `Hint: focus only on which animals ${challenge.rule.label} — ignore everything else about them.`
              : `Look again at each animal's features. The rule is: animals that ${challenge.rule.label}.`
            : `Every animal in the den ${challenge.rule.label} — that's the shared pattern.`
        }
      />
      {feedback === "correct" && <CompletionBurst>Badge earned: Pattern Spotter!</CompletionBurst>}
      {feedback !== "correct" && (
        <button className="wd-btn" onClick={check} disabled={!allPlaced}>
          Check my sorting
        </button>
      )}
    </ActivityShell>
  );
}
