import { mountChapter2 } from './shared.js';
import * as data from './data.js';
export const judge = (s)=>data.judgeNeighbourPair(s.a,s.b);
export default { id:'ch02-l02', title:'Word Neighbours', briefing:{ story:'Some words are neighbours because their meanings are alike. Let us find the closest neighbour for cat.', goal:'Find the word most like cat.', why:'Similar vectors point in similar directions. The cosine score measures that closeness.', term:'Cosine similarity measures how alike two vectors point.', mood:'think' }, hints:['Look carefully at the word and the numbers it is connected to.','Try one change at a time, then check what the real vector calculation shows.'], mount(ctx){mountChapter2(ctx,2);} };
