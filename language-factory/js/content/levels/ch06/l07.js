import { mountChapter6 } from './shared.js';
import { judgeAlive } from './data.js';
export const judge = judgeAlive;
export default {
  id: 'ch06-l07',
  title: "Fault: The Stuck Switch",
  briefing: {
    story: "Every ReLU gate is stuck shut. No hidden signal can pass, so the output has lost its useful features.",
    goal: "Repair the dead hidden layer.",
    why: "If every pre-activation is negative, ReLU returns zeros for every hidden unit.",
    term: "dead ReLU",
    mood: 'oops'
  },
  hints: ["Look at the values before the gate. Make some of them positive.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter6(ctx, 7); }
};
