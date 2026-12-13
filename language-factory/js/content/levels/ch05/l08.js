import { mountChapter5 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeDistinctHeads(s.headA,s.headB);
export default { id:'ch05-l08', title:'Fault: Heads That Copy', briefing:{story:'Two heads are copying the same pattern. They are wasting their chance to learn different things.',goal:'Keep the two heads’ outputs different.',why:'Multiple heads are useful when they can capture different relationships.',term:'Duplicate heads learn the same attention pattern.',mood:'think'}, hints:['Compare what each head contributes rather than looking only at the final output.','Try running the real engine and inspect each head before joining them.'], mount(ctx){mountChapter5(ctx,8);} };
