import { mountChapter9 } from './shared.js';
import { judgeOrder } from './data.js';
export const judge = judgeOrder;
export default {
  id: 'ch09-l01',
  title: "Writing Without Peeking",
  briefing: {
    story: "The decoder writes from left to right. It must not use a word that has not been written yet.",
    goal: "Start the output with the special start marker.",
    why: "The decoder uses a causal mask so a position cannot read future output positions.",
    term: "autoregressive decoding",
    mood: 'think'
  },
  hints: ["The first output token is &lt;start&gt;; later tokens are added one at a time.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter9(ctx, 1); }
};
