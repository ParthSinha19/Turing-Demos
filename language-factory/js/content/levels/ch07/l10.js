import { mountChapter7 } from './shared.js';
import { judgeMastery } from './data.js';
export const judge = judgeMastery;
export default {
  id: 'ch07-l10',
  title: "Mastery: The Stability Inspection",
  briefing: {
    story: "The stability station is ready for a final inspection. Confirm both stabilisers are present across the stack.",
    goal: "Complete the six-layer stability check.",
    why: "Residual paths preserve information; Layer Norm controls feature scale.",
    term: "Add & Norm",
    mood: 'wow'
  },
  hints: ["Both the residual connection and Layer Norm must be connected.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter7(ctx, 10); }
};
