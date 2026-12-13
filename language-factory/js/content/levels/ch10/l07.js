import { mountChapter10 } from './shared.js';
import { judgeCable } from './data.js';
export const judge = judgeCable;
export default {
  id: 'ch10-l07',
  title: "Fault: The Cut Cable",
  briefing: {
    story: "The cable carrying encoder memory has been cut. Repair it so both decoder layers can read the source.",
    goal: "Reconnect the encoder-to-decoder cable.",
    why: "Cross-attention is the path that carries source information from encoder memory into the decoder.",
    term: "encoder-decoder connection",
    mood: 'oops'
  },
  hints: ["Reconnect the cable and check that cross-attention is active.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter10(ctx, 7); }
};
