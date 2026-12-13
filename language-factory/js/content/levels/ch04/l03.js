import { mountChapter4 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeRoles(s.roles);
export default { id:'ch04-l03', title:'Question, Label, Content', briefing:{story:'Every attention token has three jobs. Match the question, label and content to their roles.',goal:'Match query, key and value to their library jobs.',why:'Queries, keys and values are made from token representations using learned projections.',term:'Q means query, K means key, and V means value.',mood:'think'}, hints:['Follow the token that needs information.','Inspect the real query, key, value and attention output to see why the connection changes.'], mount(ctx){mountChapter4(ctx,3);} };
