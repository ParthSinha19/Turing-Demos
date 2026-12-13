import { mountChapter8 } from './shared.js';
import { judgeBlueprint } from './data.js';
export const judge = judgeBlueprint;
export default {
  id: 'ch08-l01',
  title: "The Encoder Blueprint",
  briefing: {
    story: "The encoder has four main parts. See how attention, Add & Norm and the feed-forward workshop fit together.",
    goal: "Put the encoder parts in the right order.",
    why: "An encoder layer applies self-attention, then a feed-forward network, with Add & Norm around each sublayer.",
    term: "encoder layer",
    mood: 'think'
  },
  hints: ["Start with encoder self-attention, then Add & Norm, feed-forward, and Add & Norm.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter8(ctx, 1); }
};
