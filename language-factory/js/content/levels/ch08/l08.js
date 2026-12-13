import { mountChapter8 } from './shared.js';
import { judgeBroken } from './data.js';
export const judge = judgeBroken;
export default {
  id: 'ch08-l08',
  title: "Fault: The Broken Link",
  briefing: {
    story: "A residual belt is connected to the wrong point. Send each original representation around its own sublayer.",
    goal: "Repair both residual links.",
    why: "The first residual path carries the layer input; the second carries the output of the first Add & Norm stage.",
    term: "residual path",
    mood: 'think'
  },
  hints: ["The first shortcut starts at X; the second starts after Add & Norm 1.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter8(ctx, 8); }
};
