import { mountChapter9 } from './shared.js';
import { judgePeeking } from './data.js';
export const judge = judgePeeking;
export default {
  id: 'ch09-l07',
  title: "Fault: Peeking Ahead",
  briefing: {
    story: "A fault has removed the causal mask. Test how a future token can change an earlier output state, then restore the mask.",
    goal: "Stop future tokens from leaking backwards.",
    why: "Without a causal mask, a decoder position can attend to tokens that come later.",
    term: "causality fault",
    mood: 'oops'
  },
  hints: ["Compare the earlier states with the mask on and off.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter9(ctx, 7); }
};
