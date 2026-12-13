import { mountChapter9 } from './shared.js';
import { judgeDesign } from './data.js';
export const judge = judgeDesign;
export default {
  id: 'ch09-l09',
  title: "Design a Decoder",
  briefing: {
    story: "Build a decoder with masked self-attention and cross-attention. Keep the two attention jobs clearly separate.",
    goal: "Meet the decoder specification.",
    why: "The decoder has masked self-attention over output-so-far and cross-attention into encoder memory.",
    term: "decoder layer",
    mood: 'cheer'
  },
  hints: ["Switch on the causal mask and connect cross-attention to encoder memory.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter9(ctx, 9); }
};
