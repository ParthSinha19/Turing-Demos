import { mountChapter2 } from './shared.js';
import * as data from './data.js';
export const judge = (s)=>data.judgeLookup(s.word,s.known);
export default { id:'ch02-l06', title:'Try Your Own Words', briefing:{ story:'A new word arrives from outside the factory. Check the vocabulary book to see whether it has a vector.', goal:'Look up an unseen word and find its unknown-token link.', why:'A model cannot look up a vector for a word it has never seen in its vocabulary.', term:'The unknown token is written as <unk>.', mood:'think' }, hints:['Look carefully at the word and the numbers it is connected to.','Try one change at a time, then check what the real vector calculation shows.'], mount(ctx){mountChapter2(ctx,6);} };
