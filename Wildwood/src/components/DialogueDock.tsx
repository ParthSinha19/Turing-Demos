import { useMemo, useState } from "react";
import { ACTIVITY_META, ACTIVITY_ORDER } from "../data/activityMeta";
import { getAnimal, type Animal } from "../data/animals";
import { useGameStore } from "../state/useGameStore";
import { useTutorialStore } from "../state/useTutorialStore";
import { useWorldUi } from "../state/useWorldUi";

type Topic = "mystery" | "tips" | "about" | null;

/** Picks Oliver's greeting based on how far through the investigation the player is. */
function useOliverGreeting() {
  const completed = useGameStore((s) => s.completedActivities);
  const scannerTrained = useGameStore((s) => s.scannerTrained);

  return useMemo(() => {
    const done = new Set(completed);
    const restored = done.has("restore-mission");
    const nextUp = ACTIVITY_ORDER.find((id) => !done.has(id));

    if (restored) {
      return "You did it — the Wildlife Scanner is purring away again! The whole sanctuary owes you one, detective.";
    }
    if (scannerTrained && !done.has("restore-mission")) {
      return "The scanner's trained up nicely — head back and let's put it to work restoring the sanctuary's records!";
    }
    if (completed.length === 0) {
      return "Welcome, detective! Our scanner's gone wonky — explore the sanctuary, meet the animals, and let's investigate some patterns together.";
    }
    if (ACTIVITY_ORDER.slice(0, 7).every((id) => done.has(id))) {
      return "You've cracked every pattern puzzle in the sanctuary! Time to put that scanner through its paces.";
    }
    if (nextUp) {
      return `Great progress, detective — ${completed.length} case${completed.length === 1 ? "" : "s"} solved! Why not try ${ACTIVITY_META[nextUp].title} next?`;
    }
    return "Keep exploring, detective — there's always another clue in the woods.";
  }, [completed, scannerTrained]);
}

function useOliverTip() {
  const completed = useGameStore((s) => s.completedActivities);
  return useMemo(() => {
    const done = new Set(completed);
    const nextUp = ACTIVITY_ORDER.find((id) => !done.has(id));
    if (!nextUp)
      return "You've tried everything — go give a few animals a visit, they love a chat!";
    const meta = ACTIVITY_META[nextUp];
    return `Look for the ${meta.icon} marker to find ${meta.title} — it's the next unsolved case waiting for you.`;
  }, [completed]);
}

/** Builds a detective-flavoured clue sentence from the animal's own data fields. */
function buildClue(animal: Animal): string {
  const parts = [
    `I'm covered in ${animal.covering.replace("-", " ")}`,
    `I'm ${animal.diet === "omnivore" ? "an" : "a"} ${animal.diet}`,
    `I get around by ${animal.movement[0]}`,
  ];
  if (animal.footprint) {
    const { toes, sizeCm } = animal.footprint;
    parts.push(
      `my footprint has ${toes} ${toes === 1 ? "toe" : "toes"} and is about ${sizeCm}cm long — handy evidence for Forest Footprints`,
    );
  }
  return `Psst, detective — here's a clue: ${parts.join(", ")}. Jot that down, it might crack a case!`;
}

function OliverCard() {
  const [topic, setTopic] = useState<Topic>(null);
  const greeting = useOliverGreeting();
  const tip = useOliverTip();
  const restartTutorial = useTutorialStore((s) => s.restart);
  const topicLine: Record<Exclude<Topic, null>, string> = {
    mystery:
      "Here's the case: the Wildlife Scanner used to recognise every animal in the sanctuary by sight. Now it's guessing wrong constantly. I think it forgot how to spot patterns — footprints, features, families — so we're re-teaching it, one investigation at a time.",
    tips: tip,
    about:
      "Me? I'm just an old owl with sharp eyes and a love of a good mystery. I've watched over this sanctuary for years — ask any fox or otter, they'll vouch for me. Mostly.",
  };
  const chips: [Exclude<Topic, null>, string][] = [
    ["mystery", "What's the mystery?"],
    ["tips", "Any tips?"],
    ["about", "Tell me about yourself"],
  ];

  return (
    <div className="wd-speech-card wd-dock" aria-live="polite">
      <strong>Oliver the Detective Owl</strong>
      <p>{topic ? topicLine[topic] : greeting}</p>
      <div className="wd-dialogue-options">
        {chips.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`wd-dialogue-chip ${topic === id ? "active" : ""}`}
            onClick={() => setTopic(id)}
          >
            {label}
          </button>
        ))}
        <button type="button" className="wd-dialogue-chip" onClick={restartTutorial}>
          Show me how to play
        </button>
      </div>
    </div>
  );
}

function AnimalCard({ animal, onClose }: { animal: Animal; onClose: () => void }) {
  const [note, setNote] = useState<"fact" | "clue">("fact");
  return (
    <div className="wd-speech-card wd-dock" aria-live="polite">
      <strong>{animal.name}</strong>
      <p>{note === "fact" ? animal.funFact : buildClue(animal)}</p>
      <div className="wd-dialogue-options">
        {(["fact", "clue"] as const).map((id) => (
          <button
            key={id}
            type="button"
            className={`wd-dialogue-chip ${note === id ? "active" : ""}`}
            onClick={() => setNote(id)}
          >
            {id === "fact" ? "Fun fact" : "Give me a clue"}
          </button>
        ))}
        <button type="button" className="wd-dialogue-chip" onClick={onClose}>
          Close note
        </button>
      </div>
    </div>
  );
}

/** The one place world conversations appear, so they can never stack on each other. */
export function DialogueDock() {
  const noteAnimal = useWorldUi((s) => s.noteAnimal);
  const nearOliver = useWorldUi((s) => s.nearOliver);
  const openNote = useWorldUi((s) => s.openNote);
  const exploring = useGameStore((s) => s.scene.kind === "sanctuary");

  if (!exploring) return null;
  if (noteAnimal)
    return (
      <AnimalCard key={noteAnimal} animal={getAnimal(noteAnimal)} onClose={() => openNote(null)} />
    );
  return nearOliver ? <OliverCard /> : null;
}
