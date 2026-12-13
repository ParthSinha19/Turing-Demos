import { mountChapter8 } from './shared.js';
import { judgeSlots } from './data.js';
export const judge = judgeSlots;
export default {
  id: 'ch08-l02',
  title: "Place the Parts",
  briefing: {
    story: "The machine parts are waiting beside the tower. Place each one into the next empty slot.",
    goal: "Fill all four encoder slots.",
    why: "The order of the parts determines how information moves through the encoder layer.",
    term: "encoder assembly",
    mood: 'happy'
  },
  hints: ["Attention is first; the feed-forward part sits between the two Add & Norm stages.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter8(ctx, 2); }
};
