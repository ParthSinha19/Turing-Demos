import { mountChapter3 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeNearFar(s.near,s.far);
export default { id:'ch03-l06', title:'Far and Near', briefing:{story:'Near places and far places receive different wave patterns. Compare their real similarity scores.',goal:'Show that positions 0 and 1 are more similar than 0 and 5.',why:'Sinusoidal signals let the model reason about relative positions.',term:'Cosine similarity compares two position signals.',mood:'think'}, hints:['Look at the order of the tokens and the position numbers.','Try the real wave output and compare what changes when a position is different.'], mount(ctx){mountChapter3(ctx,6);} };
