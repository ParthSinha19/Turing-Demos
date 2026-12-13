import { mountChapter9 } from './shared.js';
import { judgeCrossWires } from './data.js';
export const judge = judgeCrossWires;
export default {
  id: 'ch09-l05',
  title: "Cross-Attention Wires",
  briefing: {
    story: "Three attention jobs are shown on the control board. Connect the cross-attention query, keys and values to their correct sources.",
    goal: "Wire decoder queries to encoder memory.",
    why: "Cross-attention uses decoder states for queries and encoder memory for keys and values.",
    term: "cross-attention",
    mood: 'think'
  },
  hints: ["Queries come from decoder states; keys and values come from encoder memory.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter9(ctx, 5); }
};
