import { mountChapter5 } from './shared.js';
import * as data from './data.js';
export const judge=data.judgeMastery;
export default { id:'ch05-l10', title:'Mastery: The Head Inspection', briefing:{story:'The final check runs both heads, joins the outputs and sends them through Wo.',goal:'Complete the full multi-head inspection.',why:'The output of multi-head attention is a projected combination of all head outputs.',term:'Multi-head attention combines parallel heads through Wo.',mood:'think'}, hints:['Compare what each head contributes rather than looking only at the final output.','Try running the real engine and inspect each head before joining them.'], mount(ctx){mountChapter5(ctx,10);} };
