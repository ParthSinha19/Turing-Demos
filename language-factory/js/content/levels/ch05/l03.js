import { mountChapter5 } from './shared.js';
import * as data from './data.js';
export const judge=data.judgeRun;
export default { id:'ch05-l03', title:'Run the Heads', briefing:{story:'The heads are ready. Run the real engine and inspect each head’s attention map.',goal:'Run both heads and check their attention weights.',why:'Each head computes its own query, key, value, weights and output.',term:'Multi-head attention computes several attention heads.',mood:'think'}, hints:['Compare what each head contributes rather than looking only at the final output.','Try running the real engine and inspect each head before joining them.'], mount(ctx){mountChapter5(ctx,3);} };
