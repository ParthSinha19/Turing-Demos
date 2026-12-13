import { mountChapter5 } from './shared.js';
import * as data from './data.js';
export const judge=data.judgeRoles;
export default { id:'ch05-l09', title:'Design a Head Team', briefing:{story:'Design the head team so both subject and object relations are covered.',goal:'Give subject and object jobs to different heads.',why:'A useful head team captures complementary information.',term:'A head team is the set of parallel attention heads.',mood:'think'}, hints:['Compare what each head contributes rather than looking only at the final output.','Try running the real engine and inspect each head before joining them.'], mount(ctx){mountChapter5(ctx,9);} };
