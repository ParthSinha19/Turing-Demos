import { mountChapter10 } from './shared.js';
import { judgeDelivery } from './data.js';
export const judge = judgeDelivery;
export default {
  id: 'ch10-l03',
  title: "Encoder Memory Delivery",
  briefing: {
    story: "The decoder has two layers. Both must receive the same encoder memory through their cross-attention stages.",
    goal: "Check memory delivery to both decoder layers.",
    why: "Each decoder layer has a cross-attention sublayer that can read encoder memory.",
    term: "cross-attention memory",
    mood: 'think'
  },
  hints: ["Inspect both decoder layers and check each cross-attention link.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter10(ctx, 3); }
};
