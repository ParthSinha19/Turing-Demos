import { useState } from "react";
import {
  ActivityIntro,
  ActivityShell,
  CompletionBurst,
  FeedbackBanner,
  RoundPill,
} from "../../components/ActivityShell";
import { ANIMALS } from "../../data/animals";
import { sample } from "../../utils/random";
import { useGameStore } from "../../state/useGameStore";

const POOL = ANIMALS.filter((a) => !!a.footprint);
const MAX_ROUNDS = 5;

function buildChallenge(round: number) {
  const target = sample(POOL, 1)[0]!;
  // Later rounds favour decoys from the same habitat, so appearance and diet
  // clues alone no longer give the answer away immediately.
  const habitatMates = POOL.filter(
    (a) => a.id !== target.id && a.habitat.some((h) => target.habitat.includes(h)),
  );
  const decoyPool =
    round >= 3 && habitatMates.length >= 3 ? habitatMates : POOL.filter((a) => a.id !== target.id);
  const decoys = sample(decoyPool, 3);
  return { target, options: sample([target, ...decoys], 4) };
}

export function HiddenPattern() {
  const [round, setRound] = useState(1);
  const [challenge, setChallenge] = useState(() => buildChallenge(1));
  const [revealedClues, setRevealedClues] = useState<number>(1);
  const [feedback, setFeedback] = useState<"idle" | "correct" | "incorrect">("idle");
  const completeActivity = useGameStore((s) => s.completeActivity);
  const t = challenge.target;
  const fp = t.footprint!;

  const clues = [
    `Footprint: ${fp.toes} ${fp.toes === 1 ? "toe" : "toes"}, ${fp.shape} shape, about ${fp.sizeCm}cm long.`,
    `Habitat: lives in the ${t.habitat.join(" or ")}.`,
    `Appearance: ${t.covering.replace("-", " ")}, ${t.size} sized, moves by ${t.movement.join(" and ")}.`,
    `Diet: ${t.diet}.`,
  ];

  const choose = (id: string) => {
    if (feedback === "correct") return;
    const correct = id === t.id;
    setFeedback(correct ? "correct" : "incorrect");
    if (correct)
      completeActivity(
        "hidden-pattern",
        "Discover the Hidden Pattern — combined multiple evidence sources",
      );
    else setRevealedClues((n) => Math.min(n + 1, clues.length));
  };

  const next = () => {
    const newRound = Math.min(round + 1, MAX_ROUNDS);
    setRound(newRound);
    setChallenge(buildChallenge(newRound));
    setRevealedClues(1);
    setFeedback("idle");
  };

  return (
    <ActivityShell title="Discover the Hidden Pattern" icon="🧠" onNext={next}>
      <ActivityIntro>
        <strong>Objective:</strong> Reveal clues one at a time and combine footprint, habitat,
        appearance and diet evidence to narrow down the one animal they all point to.
      </ActivityIntro>
      <p className="wd-prompt-text">
        This is the toughest case yet — combine <strong>all</strong> the evidence in your notebook
        to identify the animal. <RoundPill round={round} total={MAX_ROUNDS} />
      </p>
      <ul className="wd-evidence-list">
        {clues.slice(0, revealedClues).map((c, i) => (
          <li key={i}>
            <strong>Clue {i + 1}:</strong> {c}
          </li>
        ))}
      </ul>
      {revealedClues < clues.length && (
        <button className="wd-btn wd-btn-brass" onClick={() => setRevealedClues((n) => n + 1)}>
          Reveal another clue ({revealedClues}/{clues.length})
        </button>
      )}
      <div className="wd-animal-grid">
        {challenge.options.map((a) => (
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
        correctMsg={`Case closed — it was the ${t.name}!`}
        explain={
          feedback === "incorrect"
            ? "One extra clue has been revealed — try combining it with what you already know."
            : "You combined footprint, habitat, appearance and diet evidence — exactly how real investigators (and computers!) reason with multiple features at once."
        }
      />
      {feedback === "correct" && <CompletionBurst>Badge earned: Evidence Analyst!</CompletionBurst>}
    </ActivityShell>
  );
}
