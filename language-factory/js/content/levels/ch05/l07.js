import { mountChapter5 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeAwake(s.disabled);
export default { id:'ch05-l07', title:'Fault: A Sleeping Head', briefing:{story:'One head has fallen asleep. Find the missing contribution and wake it up.',goal:'Enable both attention heads.',why:'A disabled head contributes zeros to the concatenated output.',term:'A disabled head is a head whose output has been switched off.',mood:'think'}, hints:['Compare what each head contributes rather than looking only at the final output.','Try running the real engine and inspect each head before joining them.'], mount(ctx){mountChapter5(ctx,7);} };
