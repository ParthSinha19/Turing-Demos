import { mountChapter5 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeProjection(s.output,s.concat);
export default { id:'ch05-l05', title:'Mix with the Output Machine', briefing:{story:'The joined findings now enter the output machine. Its matrix mixes the information.',goal:'Run the output projection matrix Wo.',why:'The output projection lets information from different heads mix.',term:'Wo is the output projection matrix.',mood:'think'}, hints:['Compare what each head contributes rather than looking only at the final output.','Try running the real engine and inspect each head before joining them.'], mount(ctx){mountChapter5(ctx,5);} };
