import { describe, expect, it } from "vitest";
import { currentStep, isLesson, TUTORIAL_STEPS } from "../data/tutorial";
import { ACTIVITY_ORDER } from "../data/activityMeta";
import { useTutorialStore } from "../state/useTutorialStore";

describe("Oliver's tutorial", () => {
  it("covers the first four cases in play order", () => {
    expect(TUTORIAL_STEPS.map((s) => s.id).filter(isLesson)).toEqual(ACTIVITY_ORDER.slice(0, 4));
  });

  it("moves on as steps are ticked off and can be replayed", () => {
    const store = useTutorialStore.getState();
    store.mark("move");
    store.mark("move");
    expect(currentStep(useTutorialStore.getState().done)?.id).toBe("look");
    store.dismiss();
    store.restart();
    expect(useTutorialStore.getState()).toMatchObject({ done: [], dismissed: false, replay: true });
  });
});
