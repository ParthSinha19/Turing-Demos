import { mountChapter7 } from './shared.js';
import { judgeShortcut } from './data.js';
export const judge = judgeShortcut;
export default {
  id: 'ch07-l02',
  title: "The Shortcut Belt",
  briefing: {
    story: "The original message needs a safe route around the machine. Connect the shortcut so it can be added back.",
    goal: "Restore the residual path.",
    why: "A residual connection adds the original input to the sublayer output.",
    term: "residual connection",
    mood: 'cheer'
  },
  hints: ["The shortcut starts at the input and joins the sublayer output.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter7(ctx, 2); }
};
