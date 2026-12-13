import { mountChapter3 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgePositions(s.positions);
export default { id:'ch03-l02', title:'Number the Tokens', briefing:{story:'Every token needs a place number. Stamp each one in the order it appears.',goal:'Give the four tokens positions 0, 1, 2 and 3.',why:'The model needs a signal for the order of tokens.',term:'A position index is a token’s place in a sequence.',mood:'think'}, hints:['Look at the order of the tokens and the position numbers.','Try the real wave output and compare what changes when a position is different.'], mount(ctx){mountChapter3(ctx,2);} };
