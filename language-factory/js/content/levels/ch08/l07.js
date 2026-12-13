import { mountChapter8 } from './shared.js';
import { judgeOrder } from './data.js';
export const judge = judgeOrder;
export default {
  id: 'ch08-l07',
  title: "Fault: The Wrong Order",
  briefing: {
    story: "The encoder parts have been shuffled. Put them back in the correct order before the machine runs.",
    goal: "Repair the encoder sequence.",
    why: "Attention comes before its Add & Norm stage; feed-forward comes afterwards.",
    term: "encoder layer order",
    mood: 'oops'
  },
  hints: ["Use the blueprint: attention → Add & Norm → feed-forward → Add & Norm.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter8(ctx, 7); }
};
