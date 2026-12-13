import { mountChapter10 } from './shared.js';
import { judgeStop } from './data.js';
export const judge = judgeStop;
export default {
  id: 'ch10-l06',
  title: "Know When to Stop",
  briefing: {
    story: "The decoder has reached the end of its answer. Check the end marker so the loop knows when to stop.",
    goal: "Stop generation at &lt;end&gt;.",
    why: "The end token marks the end of the generated sequence.",
    term: "end-of-sequence token",
    mood: 'think'
  },
  hints: ["Look at the final generated token; it should be &lt;end&gt;.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter10(ctx, 6); }
};
