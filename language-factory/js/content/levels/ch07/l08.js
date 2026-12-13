import { mountChapter7 } from './shared.js';
import { judgeRunaway } from './data.js';
export const judge = judgeRunaway;
export default {
  id: 'ch07-l08',
  title: "Fault: The Runaway Numbers",
  briefing: {
    story: "The numbers are growing too large as the layers stack up. Turn on Layer Norm to steady their scale.",
    goal: "Repair the runaway values.",
    why: "Layer Norm keeps each token representation on a controlled scale.",
    term: "runaway activations",
    mood: 'oops'
  },
  hints: ["The variance should return close to one after normalisation.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter7(ctx, 8); }
};
