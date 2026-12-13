import { mountChapter6 } from './shared.js';
import { judgePositionwise } from './data.js';
export const judge = judgePositionwise;
export default {
  id: 'ch06-l05',
  title: "Same Machine, Every Token",
  briefing: {
    story: "Three tokens arrive on the belt. Each one visits the same workshop, using the same two sets of weights.",
    goal: "Run all token rows through the shared machine.",
    why: "The feed-forward network acts at each position with shared weights; tokens do not mix here.",
    term: "position-wise feed-forward network",
    mood: 'think'
  },
  hints: ["Check that each output row corresponds to one input token.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter6(ctx, 5); }
};
