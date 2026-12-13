import { mountChapter3 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeWave(s.stamps);
export default { id:'ch03-l03', title:'Wave Stamps', briefing:{story:'The Positioning Department makes a wave stamp for every place in a sentence. Watch the real sine and cosine values.',goal:'Stamp three different token positions.',why:'A wave pattern gives each position a distinct code the model can add to meaning.',term:'Sinusoidal positional encoding uses sine and cosine waves.',mood:'think'}, hints:['Look at the order of the tokens and the position numbers.','Try the real wave output and compare what changes when a position is different.'], mount(ctx){mountChapter3(ctx,3);} };
