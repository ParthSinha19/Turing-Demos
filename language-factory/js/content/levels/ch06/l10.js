import { mountChapter6 } from './shared.js';
import { judgeMastery } from './data.js';
export const judge = judgeMastery;
export default {
  id: 'ch06-l10',
  title: "Mastery: The Processing Inspection",
  briefing: {
    story: "The workshop is ready for its final check. Confirm its shape, shared weights and ReLU switch before sending tokens through.",
    goal: "Complete the processing inspection.",
    why: "The feed-forward network processes each token independently with the same weights.",
    term: "position-wise feed-forward network",
    mood: 'wow'
  },
  hints: ["Check the 4 → 6 → 4 shape, the shared weights and the ReLU gate.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter6(ctx, 10); }
};
