import { mountChapter8 } from './shared.js';
import { judgeDesign } from './data.js';
export const judge = judgeDesign;
export default {
  id: 'ch08-l09',
  title: "Design an Encoder",
  briefing: {
    story: "Build an encoder that meets the specification and produces a memory matrix for the decoder.",
    goal: "Meet the encoder design specification.",
    why: "The encoder’s final output is a sequence of vectors called encoder memory.",
    term: "encoder memory",
    mood: 'cheer'
  },
  hints: ["You need two heads, feed-forward, residual paths and Layer Norm.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter8(ctx, 9); }
};
