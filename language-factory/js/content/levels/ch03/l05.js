import { mountChapter3 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeAdd(s.position,s.sum);
export default { id:'ch03-l05', title:'Add Position to Meaning', briefing:{story:'A token has meaning already. Now add its position signal so the factory knows where it belongs.',goal:'Add the position vector to the meaning vector.',why:'The original Transformer adds position information to token embeddings.',term:'The input representation is an embedding plus a position signal.',mood:'think'}, hints:['Look at the order of the tokens and the position numbers.','Try the real wave output and compare what changes when a position is different.'], mount(ctx){mountChapter3(ctx,5);} };
