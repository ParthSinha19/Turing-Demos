import { mountChapter7 } from './shared.js';
import { judgeStableStack } from './data.js';
export const judge = judgeStableStack;
export default {
  id: 'ch07-l06',
  title: "Stack Without Stabilising",
  briefing: {
    story: "Six layers are stacked together. Turn the stabilising parts on and off to see what happens to the values.",
    goal: "Experiment with residuals and Layer Norm across six layers.",
    why: "Deep stacks can become unstable when information paths and value scales are not controlled.",
    term: "stacked stabilisation",
    mood: 'wow'
  },
  hints: ["Try the six-layer stack with both stabilising parts switched on.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter7(ctx, 6); }
};
