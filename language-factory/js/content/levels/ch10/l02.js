import { mountChapter10 } from './shared.js';
import { judgeTrace } from './data.js';
export const judge = judgeTrace;
export default {
  id: 'ch10-l02',
  title: "Trace a Sentence",
  briefing: {
    story: "A source word enters the factory. Follow it into the encoder, then run the decoder using the memory it receives.",
    goal: "Trace “hello” through the complete machine.",
    why: "The encoder output is passed to the decoder as memory.",
    term: "Transformer data flow",
    mood: 'cheer'
  },
  hints: ["Run the encoder first, then decode with its memory.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter10(ctx, 2); }
};
