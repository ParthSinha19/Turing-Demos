import { mountChapter3 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeSignal(s.dimensions);
export default { id:'ch03-l04', title:'Build a Position Signal', briefing:{story:'The signal machine needs enough dimensions to tell twelve places apart. Choose its size.',goal:'Find a dimension size that distinguishes all twelve positions.',why:'Different dimensions use different wave speeds, giving position patterns more detail.',term:'The dimension count controls the size of a positional vector.',mood:'think'}, hints:['Look at the order of the tokens and the position numbers.','Try the real wave output and compare what changes when a position is different.'], mount(ctx){mountChapter3(ctx,4);} };
