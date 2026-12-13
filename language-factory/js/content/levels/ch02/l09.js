import { mountChapter2 } from './shared.js';
import * as data from './data.js';
export const judge = (s)=>data.judgeDesign(s.table);
export default { id:'ch02-l09', title:'Design a Meaning Map', briefing:{ story:'Designers must check that the meaning map has the right neighbours. Inspect the real vector scores.', goal:'Confirm the three neighbour pairs and keep cat far from car.', why:'A good representation keeps related items close and unrelated items apart.', term:'A designed embedding space organises vectors by meaning.', mood:'think' }, hints:['Look carefully at the word and the numbers it is connected to.','Try one change at a time, then check what the real vector calculation shows.'], mount(ctx){mountChapter2(ctx,9);} };
