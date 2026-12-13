import { mountChapter8 } from './shared.js';
import { judgeMastery } from './data.js';
export const judge = judgeMastery;
export default {
  id: 'ch08-l10',
  title: "Mastery: The Encoder Inspection",
  briefing: {
    story: "The encoder tower is ready. Run its final check and send the finished memory along the memory belt.",
    goal: "Produce and deliver encoder memory.",
    why: "The decoder reads the encoder’s final sequence of representations as memory.",
    term: "encoder memory",
    mood: 'wow'
  },
  hints: ["Complete the checks, then switch on the memory belt.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter8(ctx, 10); }
};
