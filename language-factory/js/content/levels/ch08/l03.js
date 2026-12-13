import { mountChapter8 } from './shared.js';
import { judgeLinks } from './data.js';
export const judge = judgeLinks;
export default {
  id: 'ch08-l03',
  title: "Connect the Belts",
  briefing: {
    story: "The parts are in place, but some belts are missing. Connect each sublayer and its residual path to the right station.",
    goal: "Wire both Add & Norm stages correctly.",
    why: "Each Add & Norm stage receives the sublayer output and the matching residual input.",
    term: "residual wiring",
    mood: 'think'
  },
  hints: ["The first pair joins at Add & Norm 1; the second pair joins at Add & Norm 2.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter8(ctx, 3); }
};
