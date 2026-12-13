import { mountChapter8 } from './shared.js';
import { judgeMissing } from './data.js';
export const judge = judgeMissing;
export default {
  id: 'ch08-l06',
  title: "Spot the Missing Part",
  briefing: {
    story: "A machine part has fallen off the encoder belt. Find the missing stage and put it back.",
    goal: "Restore the missing feed-forward part.",
    why: "Both attention and feed-forward are needed in each standard encoder layer.",
    term: "feed-forward sublayer",
    mood: 'oops'
  },
  hints: ["Look between the two Add & Norm stages.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter8(ctx, 6); }
};
