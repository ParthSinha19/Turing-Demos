import { mountChapter2 } from './shared.js';
import * as data from './data.js';
export const judge = (s)=>data.judgeDistinct(s.table);
export default { id:'ch02-l08', title:'Fault: Identical Twins', briefing:{ story:'Every row has become identical. The machine cannot tell one word from another.', goal:'Give the cat and car different meaning signals.', why:'If all vectors are the same, the model has no way to distinguish words.', term:'A collapsed embedding table has identical rows.', mood:'think' }, hints:['Look carefully at the word and the numbers it is connected to.','Try one change at a time, then check what the real vector calculation shows.'], mount(ctx){mountChapter2(ctx,8);} };
