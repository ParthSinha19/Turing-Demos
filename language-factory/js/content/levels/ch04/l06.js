import { mountChapter4 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeBlend(s.weights,s.output);
export default { id:'ch04-l06', title:'Blend the Values', briefing:{story:'Attention does not just pick a token. It blends the information carried by value vectors.',goal:'Give cat the largest weight and blend the values.',why:'The weighted sum of values is the output of attention.',term:'Attention output is the weighted sum of values.',mood:'think'}, hints:['Follow the token that needs information.','Inspect the real query, key, value and attention output to see why the connection changes.'], mount(ctx){mountChapter4(ctx,6);} };
