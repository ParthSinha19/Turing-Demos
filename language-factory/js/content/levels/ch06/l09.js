import { mountChapter6 } from './shared.js';
import { judgeDesign } from './data.js';
export const judge = judgeDesign;
export default {
  id: 'ch06-l09',
  title: "Design a Processor",
  briefing: {
    story: "Build a processor with four input values, a hidden layer and four output values. Choose a width and leave enough hidden units active.",
    goal: "Meet the processor specification and run it.",
    why: "A feed-forward layer maps dModel to dff and back to dModel.",
    term: "feed-forward layer design",
    mood: 'cheer'
  },
  hints: ["Keep the input and output at four; use a supported hidden width.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter6(ctx, 9); }
};
