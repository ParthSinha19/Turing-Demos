import { mountChapter6 } from './shared.js';
import { judgeWidth } from './data.js';
export const judge = judgeWidth;
export default {
  id: 'ch06-l06',
  title: "Experiment: Width",
  briefing: {
    story: "The workshop can be narrow or wide. Change its hidden width while keeping the input and output sizes fixed.",
    goal: "Compare hidden widths of four, six and eight.",
    why: "The hidden dimension can change without changing the model dimension.",
    term: "hidden dimension (dff)",
    mood: 'wow'
  },
  hints: ["Keep four values at the entrance and exit; change only the hidden layer.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter6(ctx, 6); }
};
