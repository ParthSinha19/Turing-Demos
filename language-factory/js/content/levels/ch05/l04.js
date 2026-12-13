import { mountChapter5 } from './shared.js';
import * as data from './data.js';
export const judge=data.judgeConcat;
export default { id:'ch05-l04', title:'Join the Findings', briefing:{story:'The two heads have made separate findings. Join their outputs side by side.',goal:'Concatenate both head outputs.',why:'The Transformer concatenates head outputs before applying the output projection.',term:'Concatenation joins the head output vectors.',mood:'think'}, hints:['Compare what each head contributes rather than looking only at the final output.','Try running the real engine and inspect each head before joining them.'], mount(ctx){mountChapter5(ctx,4);} };
