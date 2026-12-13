import { mountChapter6 } from './shared.js';
import { judgeStages } from './data.js';
export const judge = judgeStages;
export default {
  id: 'ch06-l04',
  title: "Run One Token",
  briefing: {
    story: "One token enters the machine. Follow its values through the first mix, the ReLU switch and the final mix.",
    goal: "Step through all three real feed-forward stages.",
    why: "The two learned linear layers are separated by a non-linear ReLU step.",
    term: "feed-forward computation",
    mood: 'cheer'
  },
  hints: ["Run the stages in order: linear mix, ReLU, output mix.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter6(ctx, 4); }
};
