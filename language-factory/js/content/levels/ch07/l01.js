import { mountChapter7 } from './shared.js';
import { judgeLost } from './data.js';
export const judge = judgeLost;
export default {
  id: 'ch07-l01',
  title: "Lost in the Machines",
  briefing: {
    story: "A message travels through several machines. Each one keeps only a fraction, and the message begins to fade.",
    goal: "Run six layers and watch the signal shrink.",
    why: "Without a residual path, a sublayer can replace the incoming representation instead of preserving it.",
    term: "residual connection",
    mood: 'think'
  },
  hints: ["Compare the first and last magnitudes in the six-layer trace.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter7(ctx, 1); }
};
