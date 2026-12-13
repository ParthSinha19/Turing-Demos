import { mountChapter3 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeMastery(s);
export default { id:'ch03-l10', title:'Mastery: The Order Inspection', briefing:{story:'The last inspection checks three things: sentence order, position signals and enough dimensions.',goal:'Repair all three position faults.',why:'A Transformer input needs both token meaning and token order information.',term:'Position-aware input combines embeddings with positional encodings.',mood:'think'}, hints:['Look at the order of the tokens and the position numbers.','Try the real wave output and compare what changes when a position is different.'], mount(ctx){mountChapter3(ctx,10);} };
