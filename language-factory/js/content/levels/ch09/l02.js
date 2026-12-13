import { mountChapter9 } from './shared.js';
import { judgeMask } from './data.js';
export const judge = judgeMask;
export default {
  id: 'ch09-l02',
  title: "Close the Shutters",
  briefing: {
    story: "The future-facing windows are open. Close every shutter above the diagonal of the mask.",
    goal: "Block all future positions.",
    why: "The causal mask places negative infinity above the diagonal before softmax.",
    term: "causal mask",
    mood: 'happy'
  },
  hints: ["Close the three cells above the diagonal; keep the diagonal and earlier cells open.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter9(ctx, 2); }
};
