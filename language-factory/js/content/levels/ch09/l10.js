import { mountChapter9 } from './shared.js';
import { judgeMastery } from './data.js';
export const judge = judgeMastery;
export default {
  id: 'ch09-l10',
  title: "Mastery: The Decoder Inspection",
  briefing: {
    story: "Run the decoder’s final check. It must avoid peeking, read memory and stop at the end marker.",
    goal: "Complete the decoder inspection.",
    why: "The decoder produces tokens autoregressively until it generates the end token.",
    term: "decoder",
    mood: 'wow'
  },
  hints: ["Check both attention paths, then run the designed “hello” to “ahoy” task.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter9(ctx, 10); }
};
