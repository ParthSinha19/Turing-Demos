import { mountChapter4 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeMastery(s);
export default { id:'ch04-l10', title:'Mastery: The Attention Inspection', briefing:{story:'The final inspection shows the real Q, K, V and attention weights. Predict the strongest link and repair the output.',goal:'Read the attention row and choose the strongest token.',why:'Attention weights explain which tokens contribute most to each output.',term:'Attention weights are calculated from scaled query-key scores.',mood:'think'}, hints:['Follow the token that needs information.','Inspect the real query, key, value and attention output to see why the connection changes.'], mount(ctx){mountChapter4(ctx,10);} };
