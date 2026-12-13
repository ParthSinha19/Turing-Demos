import { mountChapter3 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeOrder(s.order);
export default { id:'ch03-l01', title:'Dog Bites Man', briefing:{story:'Bolt found three words on the floor. Put them back in order so the factory reads the right sentence.',goal:'Arrange the tokens as Dog Bites Man.',why:'A bag of words does not tell a model which word came first. Order changes a sentence.',term:'Position tells the model where a token appears.',mood:'think'}, hints:['Look at the order of the tokens and the position numbers.','Try the real wave output and compare what changes when a position is different.'], mount(ctx){mountChapter3(ctx,1);} };
