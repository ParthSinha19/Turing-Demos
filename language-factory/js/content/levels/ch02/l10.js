import { mountChapter2 } from './shared.js';
import * as data from './data.js';
export const judge = (s)=>data.judgeMastery(s.table,s.id,s.near);
export default { id:'ch02-l10', title:'Mastery: The Meaning Inspection', briefing:{ story:'Bolt has one final meaning inspection. Use the ID book, find a neighbour and repair the damaged rows.', goal:'Find ID 5, its nearest neighbour, and fix the table.', why:'The embedding table is the bridge between token IDs and meaning vectors.', term:'An embedding lookup returns the vector stored at a token ID.', mood:'think' }, hints:['Look carefully at the word and the numbers it is connected to.','Try one change at a time, then check what the real vector calculation shows.'], mount(ctx){mountChapter2(ctx,10);} };
