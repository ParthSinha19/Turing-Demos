import { mountChapter4 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeScore(s.query,s.key,s.scaled);
export default { id:'ch04-l04', title:'Score the Match', briefing:{story:'The query and key meet in the score machine. Calculate their match, then scale it.',goal:'Find the dot product and divide by the square root of key size.',why:'Scaled scores are the input to softmax.',term:'A dot product measures how well a query matches a key.',mood:'think'}, hints:['Follow the token that needs information.','Inspect the real query, key, value and attention output to see why the connection changes.'], mount(ctx){mountChapter4(ctx,4);} };
