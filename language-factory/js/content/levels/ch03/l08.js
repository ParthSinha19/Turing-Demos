import { mountChapter3 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeMissing(s.stamps);
export default { id:'ch03-l08', title:'Fault: Missing Stamps', briefing:{story:'Two position stamps have fallen off the belt. Put the correct numbers back.',goal:'Restore the missing position numbers.',why:'Each token in the input sequence needs a position signal.',term:'A position ID marks where a token appears.',mood:'think'}, hints:['Look at the order of the tokens and the position numbers.','Try the real wave output and compare what changes when a position is different.'], mount(ctx){mountChapter3(ctx,8);} };
