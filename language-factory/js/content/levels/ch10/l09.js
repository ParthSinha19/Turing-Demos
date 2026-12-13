import { mountChapter10 } from './shared.js';
import { judgeDesign } from './data.js';
export const judge = judgeDesign;
export default {
  id: 'ch10-l09',
  title: "Design the Whole Machine",
  briefing: {
    story: "Bring both departments together. The design needs encoder memory, two decoder layers and a working stop marker.",
    goal: "Meet the complete Transformer specification.",
    why: "The encoder-decoder Transformer combines source encoding with autoregressive output generation.",
    term: "encoder-decoder architecture",
    mood: 'cheer'
  },
  hints: ["Build both departments and connect the memory belt.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter10(ctx, 9); }
};
