import { mountChapter10 } from './shared.js';
import { judgeStart } from './data.js';
export const judge = judgeStart;
export default {
  id: 'ch10-l04',
  title: "The First Output Token",
  briefing: {
    story: "The decoder needs a starting marker before it can generate. Place the special start token first.",
    goal: "Start decoding with &lt;start&gt;.",
    why: "The special beginning token gives the decoder its first input position.",
    term: "beginning-of-sequence token",
    mood: 'happy'
  },
  hints: ["Choose &lt;start&gt;, not a source word or a predicted output word.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter10(ctx, 4); }
};
