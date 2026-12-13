import { mountChapter9 } from './shared.js';
import { judgeMasked } from './data.js';
export const judge = judgeMasked;
export default {
  id: 'ch09-l03',
  title: "Masked Attention",
  briefing: {
    story: "The shutters are in place. Run the attention machine and inspect the real weights.",
    goal: "Check that future-token weights are exactly zero.",
    why: "Masked self-attention normalises only over the current and previous output positions.",
    term: "decoder masked self-attention",
    mood: 'think'
  },
  hints: ["Each row adds to one, and every cell above the diagonal is zero.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter9(ctx, 3); }
};
