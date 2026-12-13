import { mountChapter6 } from './shared.js';
import { judgeDimensions } from './data.js';
export const judge = judgeDimensions;
export default {
  id: 'ch06-l08',
  title: "Fault: Wrong Shape",
  briefing: {
    story: "The two weight tables do not line up. Find the matching dimensions so the output can be calculated.",
    goal: "Connect W1 and W2 with compatible shapes.",
    why: "The columns of W1 must match the rows of W2 for matrix multiplication.",
    term: "dimension compatibility",
    mood: 'think'
  },
  hints: ["The inner dimensions must match: 4 × 6 joins 6 × 4.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter6(ctx, 8); }
};
