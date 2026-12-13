import { mountChapter7 } from './shared.js';
import { judgeVanishing } from './data.js';
export const judge = judgeVanishing;
export default {
  id: 'ch07-l07',
  title: "Fault: The Vanishing Message",
  briefing: {
    story: "The original message has lost its shortcut. Repair the path so information can travel around each sublayer.",
    goal: "Restore the residual connection.",
    why: "Residual paths help preserve information across many layers.",
    term: "vanishing signal",
    mood: 'oops'
  },
  hints: ["Reconnect the input path; the final signal should no longer be smaller.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter7(ctx, 7); }
};
