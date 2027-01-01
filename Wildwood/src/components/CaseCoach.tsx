import { useState } from "react";
import { isLesson, LESSONS } from "../data/tutorial";
import { useGameStore } from "../state/useGameStore";
import { useTutorialStore } from "../state/useTutorialStore";

/** "What do I do?" help inside a case. Starts open for a player taking the tutorial. */
export function CaseCoach() {
  const id = useGameStore((s) => (s.scene.kind === "activity" ? s.scene.activity : ""));
  const [open, setOpen] = useState(() => {
    const t = useTutorialStore.getState();
    return !t.dismissed && isLesson(id) && !t.done.includes(id);
  });
  if (!isLesson(id)) return null;
  const lesson = LESSONS[id];

  return (
    <div className="wd-coach">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        🦉 {open ? "Hide Oliver's help" : "What do I do?"}
      </button>
      {open && (
        <div>
          <p>
            <b>You're practising:</b> {lesson.idea}
          </p>
          <ol>
            {lesson.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
