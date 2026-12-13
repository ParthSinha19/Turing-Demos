import { mountChapter9 } from './shared.js';
import { judgeToken } from './data.js';
export const judge = judgeToken;
export default {
  id: 'ch09-l06',
  title: "Generate One Token",
  briefing: {
    story: "The decoder starts with &lt;start&gt;. Run one step and choose the token with the highest probability.",
    goal: "Generate the next token from the real decoder output.",
    why: "Greedy decoding selects the token with the largest probability at the current step.",
    term: "greedy decoding",
    mood: 'cheer'
  },
  hints: ["Inspect the final probability row and choose its largest value.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter9(ctx, 6); }
};
