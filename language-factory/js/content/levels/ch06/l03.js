import { mountChapter6 } from './shared.js';
import { judgeRelu } from './data.js';
export const judge = judgeRelu;
export default {
  id: 'ch06-l03',
  title: "The Switch That Blocks",
  briefing: {
    story: "Some signals are below zero. The ReLU switch blocks those signals and lets positive ones pass.",
    goal: "Use the slider and test what happens on either side of zero.",
    why: "ReLU keeps positive values and changes negative values to zero.",
    term: "Rectified Linear Unit (ReLU)",
    mood: 'think'
  },
  hints: ["Move the slider below zero, then above zero, and compare the output.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter6(ctx, 3); }
};
