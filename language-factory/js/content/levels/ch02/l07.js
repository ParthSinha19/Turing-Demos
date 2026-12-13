import { mountChapter2 } from './shared.js';
import * as data from './data.js';
export const judge = (s)=>data.judgeRepair(s.table);
export default { id:'ch02-l07', title:'Fault: Mixed-Up Meanings', briefing:{ story:'Someone mixed up two rows in the meaning table. The words now point to the wrong number lists.', goal:'Swap the mixed-up rows back.', why:'A lookup table must keep every word matched to its own vector.', term:'The embedding table maps token IDs to vectors.', mood:'think' }, hints:['Look carefully at the word and the numbers it is connected to.','Try one change at a time, then check what the real vector calculation shows.'], mount(ctx){mountChapter2(ctx,7);} };
