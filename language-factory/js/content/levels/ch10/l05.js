import { mountChapter10 } from './shared.js';
import { judgeLoop } from './data.js';
export const judge = judgeLoop;
export default {
  id: 'ch10-l05',
  title: "Keep Generating",
  briefing: {
    story: "The decoder makes one choice, adds it to the output and runs again. Watch the autoregressive loop.",
    goal: "Run the generation loop one token at a time.",
    why: "Autoregressive generation feeds each newly selected token into the next decoding step.",
    term: "autoregressive generation",
    mood: 'wow'
  },
  hints: ["The second step’s input should include the first generated token.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter10(ctx, 5); }
};
