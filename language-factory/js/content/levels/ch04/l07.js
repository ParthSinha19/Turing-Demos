import { mountChapter4 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeRepairUniform(s.query,s.keys);
export default { id:'ch04-l07', title:'Fault: Everyone Ignored', briefing:{story:'The faulty room ignores every token equally. Repair the key so the useful token stands out.',goal:'Restore a distinct key for cat.',why:'If all scores are equal, softmax produces uniform attention weights.',term:'Uniform attention gives every token the same weight.',mood:'think'}, hints:['Follow the token that needs information.','Inspect the real query, key, value and attention output to see why the connection changes.'], mount(ctx){mountChapter4(ctx,7);} };
