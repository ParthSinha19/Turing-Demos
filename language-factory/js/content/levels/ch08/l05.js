import { mountChapter8 } from './shared.js';
import { judgeStack } from './data.js';
export const judge = judgeStack;
export default {
  id: 'ch08-l05',
  title: "Stack Two Layers",
  briefing: {
    story: "One encoder layer has made a new representation. Place a second layer on top and deliver its output as memory.",
    goal: "Run two encoder layers in sequence.",
    why: "Stacking layers lets later layers process the representations made by earlier layers.",
    term: "encoder stack",
    mood: 'wow'
  },
  hints: ["The second layer must receive the first layer’s output.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter8(ctx, 5); }
};
