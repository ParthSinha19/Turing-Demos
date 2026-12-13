import { mountChapter10 } from './shared.js';
import { judgeDepartments } from './data.js';
export const judge = judgeDepartments;
export default {
  id: 'ch10-l01',
  title: "Two Departments, One Factory",
  briefing: {
    story: "The factory has two departments with different jobs. The encoder reads the source; the decoder writes the output.",
    goal: "Connect the encoder and decoder through memory.",
    why: "The original Transformer has an encoder that builds memory and a decoder that uses it to generate output.",
    term: "encoder-decoder Transformer",
    mood: 'think'
  },
  hints: ["The encoder reads the source sentence; the decoder writes output tokens.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter10(ctx, 1); }
};
