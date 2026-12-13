import { mountChapter7 } from './shared.js';
import { judgeDesign } from './data.js';
export const judge = judgeDesign;
export default {
  id: 'ch07-l09',
  title: "Design a Stable Block",
  briefing: {
    story: "Choose a layer count and connect both stabilising parts. Your block should keep the message and keep its numbers tidy.",
    goal: "Design and test a stable block.",
    why: "Residual connections and Layer Norm have different jobs and work together.",
    term: "stable Transformer block",
    mood: 'cheer'
  },
  hints: ["Switch on both the residual path and Layer Norm.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter7(ctx, 9); }
};
