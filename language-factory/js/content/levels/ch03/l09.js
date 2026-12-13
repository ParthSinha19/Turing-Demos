import { mountChapter3 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeDesign(s.dimensions);
export default { id:'ch03-l09', title:'Design a Position Code', briefing:{story:'Design a compact position code for twelve tokens. Test whether every place gets a different wave pattern.',goal:'Choose enough dimensions for twelve unique position signals.',why:'The code must give the model enough information to distinguish positions.',term:'Positional encoding maps each position to a vector.',mood:'think'}, hints:['Look at the order of the tokens and the position numbers.','Try the real wave output and compare what changes when a position is different.'], mount(ctx){mountChapter3(ctx,9);} };
