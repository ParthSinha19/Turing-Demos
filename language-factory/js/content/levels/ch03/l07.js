import { mountChapter3 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeShuffled(s);
export default { id:'ch03-l07', title:'Fault: The Shuffled Sentence', briefing:{story:'The Shuffled Sentence machine has lost its position switch. Without it, word order is hidden.',goal:'Reconnect the position signal.',why:'Without position information, self-attention alone does not know the original word order.',term:'Positional encoding is added to token embeddings.',mood:'think'}, hints:['Look at the order of the tokens and the position numbers.','Try the real wave output and compare what changes when a position is different.'], mount(ctx){mountChapter3(ctx,7);} };
