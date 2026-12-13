import { mountChapter4 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgePattern(s.weights);
export default { id:'ch04-l09', title:'Design an Attention Pattern', briefing:{story:'Design the attention pattern for the word it. Make the noun connection strongest while keeping a second useful clue.',goal:'Set a valid pattern with cat strongest and thirsty also connected.',why:'The model learns attention patterns from data, but we can inspect and design tiny examples.',term:'An attention pattern is a row of attention weights.',mood:'think'}, hints:['Follow the token that needs information.','Inspect the real query, key, value and attention output to see why the connection changes.'], mount(ctx){mountChapter4(ctx,9);} };
