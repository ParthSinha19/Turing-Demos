import { mountChapter2 } from './shared.js';
import * as data from './data.js';
export const judge = (s)=>data.judgeVectorId(s.vector,s.id);
export default { id:'ch02-l04', title:'Build a Vector', briefing:{ story:'The rabbit needs a proper set of numbers and a page in the book. Build its vector, then stamp it.', goal:'Build the rabbit vector and give it token ID 6.', why:'The embedding table stores one vector at each token ID.', term:'An embedding table is a lookup table of vectors.', mood:'think' }, hints:['Look carefully at the word and the numbers it is connected to.','Try one change at a time, then check what the real vector calculation shows.'], mount(ctx){mountChapter2(ctx,4);} };
