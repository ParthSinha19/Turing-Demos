import { mountChapter4 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeLinks(s.links);
export default { id:'ch04-l02', title:'Draw the Connections', briefing:{story:'The connection board has no wires. Draw links between tokens that belong together.',goal:'Connect it to cat, and drank to milk.',why:'An attention pattern shows which other tokens a token reads from.',term:'An attention link is a connection between tokens.',mood:'think'}, hints:['Follow the token that needs information.','Inspect the real query, key, value and attention output to see why the connection changes.'], mount(ctx){mountChapter4(ctx,2);} };
