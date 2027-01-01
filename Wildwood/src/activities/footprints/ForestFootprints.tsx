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
import { usePickPlace } from "../../hooks/usePickPlace";

const CANDIDATES = ANIMALS.filter((a) => !!a.footprint);
const MAX_ROUNDS = 5;
const FOOTPRINT_ID = "footprint-evidence";

function buildChallenge(round: number) {
  const target = sample(CANDIDATES, 1)[0]!;
  // Later rounds mix in decoys that share the target's shape, so size/toe
  // count alone no longer give it away — a gentle difficulty ramp.
  const harderPool = CANDIDATES.filter(
    (a) => a.id !== target.id && a.footprint!.shape === target.footprint!.shape,
  );
  const decoyPool =
    round >= 3 && harderPool.length >= 3
      ? harderPool
      : CANDIDATES.filter((a) => a.id !== target.id);
  const decoys = sample(decoyPool, 3);
  return { target, options: sample([target, ...decoys], 4) };
}

export function ForestFootprints() {
  const [round, setRound] = useState(1);
  const [challenge, setChallenge] = useState(() => buildChallenge(1));
  const [feedback, setFeedback] = useState<"idle" | "correct" | "incorrect">("idle");
  const completeActivity = useGameStore((s) => s.completeActivity);
  const { holding, hoverZone, pick, clear, dragProps, dropProps, place } = usePickPlace();
  const fp = challenge.target.footprint!;

  const choose = (id: string) => {
    if (feedback === "correct") return;
    const correct = id === challenge.target.id;
    setFeedback(correct ? "correct" : "incorrect");
    if (correct)
      completeActivity(
        "forest-footprints",
        "Forest Footprints — matched evidence to the right animal",
      );
  };

  const next = () => {
    const newRound = Math.min(round + 1, MAX_ROUNDS);
    setRound(newRound);
    setChallenge(buildChallenge(newRound));
    setFeedback("idle");
    clear();
  };

  const printPx = Math.max(44, Math.min(112, fp.sizeCm * 4));
  const solved = feedback === "correct";

  return (
    <ActivityShell title="Forest Footprints" icon="🐾" onNext={next}>
      <ActivityIntro>
        <strong>Objective:</strong> Study the footprint cast, then drag it onto the animal you think
        left it (or tap the print, then tap an animal).
      </ActivityIntro>
      <p className="wd-prompt-text">
        Oliver found a track in the soil! <RoundPill round={round} total={MAX_ROUNDS} />
      </p>
      <div className="wd-evidence-card">
        <button
          className={`wd-footprint-cast wd-footprint-draggable ${holding === FOOTPRINT_ID ? "holding" : ""} ${solved ? "placed" : ""}`}
          onClick={() => (solved ? undefined : pick(FOOTPRINT_ID))}
          disabled={solved}
          {...dragProps(FOOTPRINT_ID)}
          aria-label="Footprint evidence — drag onto the matching animal"
        >
          <div
            className="wd-footprint-visual"
            style={{ width: `${printPx}px`, height: `${printPx}px` }}
          >
            {Array.from({ length: fp.toes }).map((_, i) => (
              <span key={i} className="wd-toe" />
            ))}
          </div>
          <span style={{ fontSize: 11, fontWeight: 700, marginTop: 6 }}>Drag this print →</span>
        </button>
        <ul className="m-0 space-y-1.5 pl-4 text-sm leading-relaxed">
          <li>
            <strong>Shape:</strong> {fp.shape}
          </li>
          <li>
            <strong>Toes:</strong> {fp.toes}
          </li>
          <li>
            <strong>Print length:</strong> ~{fp.sizeCm} cm
          </li>
          <li>
            <strong>Stride spacing:</strong> ~{fp.strideSpacingCm} cm between prints
          </li>
        </ul>
      </div>
      <div className="wd-dnd-row">
        {challenge.options.map((a) => {
          // Zones answer with their own animal: the dragged item is always the print.
          const zoneDrop = dropProps(a.id, () => choose(a.id));
          return (
            <div
              key={a.id}
              className={`wd-dnd-slot ${hoverZone === a.id ? "hover" : ""} ${solved && a.id === challenge.target.id ? "filled" : ""}`}
              style={{
                flexDirection: "column",
                gap: 2,
                minWidth: 92,
                borderLeftColor: a.color,
                borderLeftWidth: 4,
              }}
              role="button"
              tabIndex={0}
              aria-label={`Place the footprint on the ${a.name}`}
              onClick={() => place(() => choose(a.id))}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") place(() => choose(a.id));
              }}
              {...zoneDrop}
            >
              <span className="wd-chip-swatch" style={{ background: a.color }} />
              <span style={{ fontSize: 13, fontWeight: 700 }}>{a.name}</span>
            </div>
          );
        })}
      </div>
      <p className="wd-dnd-hint">
        {holding
          ? "Now tap or drop the print on the animal you suspect."
          : "Drag the footprint onto an animal, or tap it to pick it up first."}
      </p>
      <FeedbackBanner
        state={feedback}
        correctMsg={`Correct — those footprints belong to the ${challenge.target.name}!`}
        explain={
          feedback === "incorrect"
            ? `Look at the toe count (${fp.toes}) and the shape (${fp.shape}) — they narrow it down a lot.`
            : "Computers can use measurable features like these — size, shape, toe count — to recognise patterns too."
        }
      />
      {solved && <CompletionBurst>Badge earned: Footprint Tracker!</CompletionBurst>}
    </ActivityShell>
  );
}
