import { mountChapter7 } from './shared.js';
import { judgeOrder } from './data.js';
export const judge = judgeOrder;
export default {
  id: 'ch07-l05',
  title: "Both Together",
  briefing: {
    story: "The shortcut and the tidy-up work as a pair. Put them in the right order to make one stable block.",
    goal: "Add first, then normalise.",
    why: "The Transformer block applies Layer Norm to the sum of the input and sublayer output.",
    term: "Add & Norm",
    mood: 'think'
  },
  hints: ["The shortcut sum must happen before Layer Norm.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter7(ctx, 5); }
};
