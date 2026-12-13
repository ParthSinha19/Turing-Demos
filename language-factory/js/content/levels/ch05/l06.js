import { mountChapter5 } from './shared.js';
import * as data from './data.js';
export const judge=data.judgeHeadCount;
export default { id:'ch05-l06', title:'Head Count Experiment', briefing:{story:'Try a different number of heads while keeping the total width the same.',goal:'Run 1, 2 or 4 heads with a total width of 4.',why:'The model width is split between the selected number of heads.',term:'Each head has key and value width dk = dModel / heads.',mood:'think'}, hints:['Compare what each head contributes rather than looking only at the final output.','Try running the real engine and inspect each head before joining them.'], mount(ctx){mountChapter5(ctx,6);} };
