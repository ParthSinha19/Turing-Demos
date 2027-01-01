import { useEffect, useRef } from "react";
import { currentStep, isLesson, TUTORIAL_STEPS } from "../data/tutorial";
import { useGameStore } from "../state/useGameStore";
import { useTutorialStore } from "../state/useTutorialStore";
import { useWorldUi } from "../state/useWorldUi";

/** Oliver's optional walk-through of the basics and the first four cases. */
export function Tutorial() {
  const { done, dismissed, replay, mark, dismiss } = useTutorialStore();
  const completed = useGameStore((s) => s.completedActivities);
  const metAnimal = useGameStore((s) => s.discoveredAnimals.length > 0);
  const openCase = useGameStore((s) => (s.scene.kind === "activity" ? s.scene.activity : null));
  const noteOpen = useWorldUi((s) => s.noteAnimal !== null);
  const lastCase = useRef<string | null>(null);

  useEffect(() => {
    if (noteOpen || (metAnimal && !replay)) mark("animal");
  }, [noteOpen, metAnimal, replay, mark, done]);

  // A first run ticks cases off when solved; a replay when they've been visited.
  useEffect(() => {
    if (!replay) completed.filter(isLesson).forEach(mark);
  }, [completed, replay, mark, done]);
  useEffect(() => {
    const left = lastCase.current;
    if (replay && !openCase && left && isLesson(left)) mark(left);
    lastCase.current = openCase;
  }, [openCase, replay, mark]);

  if (dismissed || openCase) return null;
  const step = currentStep(done);
  const count = TUTORIAL_STEPS.filter((s) => done.includes(s.id)).length;

  return (
    <aside className="wd-tutorial" aria-label="Oliver's tutorial">
      <div className="wd-tutorial-head">
        <strong>
          {step ? `🦉 Oliver's tutorial · ${count + 1}/${TUTORIAL_STEPS.length}` : "🦉 Well done!"}
        </strong>
        <button type="button" onClick={dismiss}>
          {step ? "Skip" : "Done"}
        </button>
      </div>
      {step ? (
        <p aria-live="polite">
          <b>{step.title}.</b> {step.how}
        </p>
      ) : (
        <p>You know the ropes. Five more cases are waiting, and then the scanner.</p>
      )}
      <div className="wd-tutorial-dots" aria-hidden="true">
        {TUTORIAL_STEPS.map((s) => (
          <span key={s.id} className={done.includes(s.id) ? "done" : ""} />
        ))}
      </div>
    </aside>
  );
}
