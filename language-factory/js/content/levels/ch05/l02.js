import { mountChapter5 } from './shared.js';
import * as data from './data.js';
export const judge=data.judgeRoles;
export default { id:'ch05-l02', title:'What Does Each Head See?', briefing:{story:'Each head needs a different job. Give one the subject clue and the other the object clue.',goal:'Assign different relation jobs to the two heads.',why:'Different heads can focus on different relationships in the same sentence.',term:'An attention head is one attention operation with its own projections.',mood:'think'}, hints:['Compare what each head contributes rather than looking only at the final output.','Try running the real engine and inspect each head before joining them.'], mount(ctx){mountChapter5(ctx,2);} };
