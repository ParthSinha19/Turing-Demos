import { mountChapter9 } from './shared.js';
import { judgeMemory } from './data.js';
export const judge = judgeMemory;
export default {
  id: 'ch09-l04',
  title: "Listen to the Encoder",
  briefing: {
    story: "The decoder has an output sequence, but it also needs to read the source sentence. Connect the encoder memory.",
    goal: "Run cross-attention with the encoder memory.",
    why: "Cross-attention lets decoder states query the encoder’s keys and values.",
    term: "encoder memory",
    mood: 'happy'
  },
  hints: ["The encoder memory should be present, and cross-attention should have two heads.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter9(ctx, 4); }
};
