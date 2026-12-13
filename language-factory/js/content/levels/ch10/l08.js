import { mountChapter10 } from './shared.js';
import { judgeRoles } from './data.js';
export const judge = judgeRoles;
export default {
  id: 'ch10-l08',
  title: "Fault: The Mixed-Up Departments",
  briefing: {
    story: "The department labels have been swapped. Restore the encoder as source reader and decoder as output writer.",
    goal: "Repair the department roles.",
    why: "The encoder and decoder have different responsibilities in the original Transformer.",
    term: "encoder and decoder roles",
    mood: 'think'
  },
  hints: ["The encoder reads; the decoder writes.", 'Try one small change, then check the machine output again.'],
  mount(ctx) { return mountChapter10(ctx, 8); }
};
