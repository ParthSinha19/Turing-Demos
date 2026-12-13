import { mountChapter4 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeScaling(s.factor);
export default { id:'ch04-l08', title:'Fault: Attention Overload', briefing:{story:'Attention scores grew too large when the scaling step broke. Put the square-root divider back.',goal:'Restore the scale factor for two key dimensions.',why:'Dividing by the square root of key size helps keep scores in a useful range.',term:'Scaled dot-product attention divides by √dk.',mood:'think'}, hints:['Follow the token that needs information.','Inspect the real query, key, value and attention output to see why the connection changes.'], mount(ctx){mountChapter4(ctx,8);} };
