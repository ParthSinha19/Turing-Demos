import { mountChapter4 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeReference(s.word);
export default { id:'ch04-l01', title:'Look Who It Means', briefing:{story:'A sentence has a tiny mystery: what does the word it refer to? Help the factory connect it to the right noun.',goal:'Find what “it” means in the sentence.',why:'Attention lets each token gather information from other tokens in the sentence.',term:'Self-attention lets tokens look at other tokens.',mood:'think'}, hints:['Follow the token that needs information.','Inspect the real query, key, value and attention output to see why the connection changes.'], mount(ctx){mountChapter4(ctx,1);} };
