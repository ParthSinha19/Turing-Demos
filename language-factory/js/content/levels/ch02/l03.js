import { mountChapter2 } from './shared.js';
import * as data from './data.js';
export const judge = (s)=>data.judgeVector(s.vector);
export default { id:'ch02-l03', title:'Dials of Meaning', briefing:{ story:'The dog has four meaning dials. Each dial adds a different clue. Set them to match the target.', goal:'Tune all four dials to the dog target.', why:'A vector is made from several values, not a single label.', term:'Each value is one dimension of an embedding.', mood:'think' }, hints:['Look carefully at the word and the numbers it is connected to.','Try one change at a time, then check what the real vector calculation shows.'], mount(ctx){mountChapter2(ctx,3);} };
