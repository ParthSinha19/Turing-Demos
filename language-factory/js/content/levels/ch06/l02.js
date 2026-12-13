import { mountChapter6 } from './shared.js';
import { judgeHidden } from './data.js';
export const judge = judgeHidden;
export default {
  id: 'ch06-l02',
  title: "The Wide Workshop",
  briefing: {
    story: "The hidden layer is tucked inside the machine. Open the cover and look at the signals it creates for one token.",
    goal: "Reveal the real six-value hidden layer.",
    why: "The hidden layer is an intermediate set of features made from the input.",
    term: "hidden layer",
    mood: 'happy'
  },
  hints: ["Open the workshop to see the six computed signals.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter6(ctx, 2); }
};
