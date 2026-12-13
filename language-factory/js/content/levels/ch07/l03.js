import { mountChapter7 } from './shared.js';
import { judgeAdd } from './data.js';
export const judge = judgeAdd;
export default {
  id: 'ch07-l03',
  title: "Add It Back",
  briefing: {
    story: "Two belts arrive at the same station: the original values and the new values. Join them one value at a time.",
    goal: "Add both rows element by element.",
    why: "The residual step is an element-wise sum: x + sublayer(x).",
    term: "residual addition",
    mood: 'think'
  },
  hints: ["Both input belts must be selected before you add them.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter7(ctx, 3); }
};
