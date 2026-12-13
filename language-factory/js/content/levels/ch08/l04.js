import { mountChapter8 } from './shared.js';
import { judgeOne } from './data.js';
export const judge = judgeOne;
export default {
  id: 'ch08-l04',
  title: "Run One Layer",
  briefing: {
    story: "The encoder is assembled. Run a short sentence through one layer and inspect each real engine stage.",
    goal: "Run one complete encoder layer.",
    why: "The output of the final Add & Norm stage becomes the layer output.",
    term: "encoderLayer",
    mood: 'cheer'
  },
  hints: ["Run attention, Add & Norm, feed-forward and the final Add & Norm.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter8(ctx, 4); }
};
