import { mountChapter2 } from './shared.js';
import * as data from './data.js';
export const judge = (s)=>data.judgeCompare(s.a,s.b);
export default { id:'ch02-l05', title:'Compare Two Words', briefing:{ story:'Two words can be close even when their spelling is different. Compare their meaning scores.', goal:'Find the closest pair in the word set.', why:'Cosine similarity gives a score for how close two vectors are.', term:'A similarity score compares two vectors.', mood:'think' }, hints:['Look carefully at the word and the numbers it is connected to.','Try one change at a time, then check what the real vector calculation shows.'], mount(ctx){mountChapter2(ctx,5);} };
