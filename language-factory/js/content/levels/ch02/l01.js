import { mountChapter2 } from './shared.js';
import * as data from './data.js';
export const judge = data.judgeMap;
export default { id:'ch02-l01', title:'Meaning Has a Place', briefing:{ story:'Welcome to the Meaning Workshop! Words arrive as tokens, but the factory needs numbers to work with. Help Bolt place words that belong together.', goal:'Put animal words near other animals, and things near other things.', why:'Vectors turn words into numbers so a model can compare their meanings.', term:'An embedding is a list of numbers that represents a token.', mood:'think' }, hints:['Look carefully at the word and the numbers it is connected to.','Try one change at a time, then check what the real vector calculation shows.'], mount(ctx){mountChapter2(ctx,1);} };
