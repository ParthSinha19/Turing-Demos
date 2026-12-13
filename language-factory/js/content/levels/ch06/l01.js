import { mountChapter6 } from './shared.js';
import { judgeShape } from './data.js';
export const judge = judgeShape;
export default {
  id: 'ch06-l01',
  title: "Squeeze and Stretch",
  briefing: {
    story: "A token arrives with four numbers. The workshop stretches it into six hidden signals, then returns to four.",
    goal: "Check the input, hidden and output sizes.",
    why: "A wider hidden layer gives the network room to make useful features.",
    term: "feed-forward network",
    mood: 'think'
  },
  hints: ["Use the shape of W1 first, then check the shape of W2.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter6(ctx, 1); }
};
