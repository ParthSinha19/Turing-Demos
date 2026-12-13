import { mountChapter9 } from './shared.js';
import { judgeDeaf } from './data.js';
export const judge = judgeDeaf;
export default {
  id: 'ch09-l08',
  title: "Fault: Deaf Decoder",
  briefing: {
    story: "The encoder cable is unplugged. The decoder cannot read the source sentence until cross-attention is restored.",
    goal: "Reconnect encoder memory.",
    why: "Without memory, the decoder layer has no cross-attention sublayer to read the source.",
    term: "cross-attention fault",
    mood: 'oops'
  },
  hints: ["Reconnect memory and check that the decoder output changes when memory changes.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter9(ctx, 8); }
};
