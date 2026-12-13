import { mountChapter7 } from './shared.js';
import { judgeNorm } from './data.js';
export const judge = judgeNorm;
export default {
  id: 'ch07-l04',
  title: "Tidy the Numbers",
  briefing: {
    story: "The values have different scales. Run Layer Norm to centre the row and give it a steady spread.",
    goal: "Normalise the row and inspect its mean and variance.",
    why: "Layer normalisation standardises the features within each token representation.",
    term: "layer normalisation",
    mood: 'happy'
  },
  hints: ["After normalisation, the mean should be near zero and variance near one.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter7(ctx, 4); }
};
