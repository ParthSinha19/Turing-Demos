import { mountChapter4 } from './shared.js';
import * as data from './data.js';
export const judge=(s)=>data.judgeWeights(s.weights);
export default { id:'ch04-l05', title:'Squash to Weights', briefing:{story:'Scores become attention weights. Adjust the temperature and watch the distribution change.',goal:'Create weights that add to one and focus on cat.',why:'Softmax turns scores into values that add up to one.',term:'Softmax converts scores into attention weights.',mood:'think'}, hints:['Follow the token that needs information.','Inspect the real query, key, value and attention output to see why the connection changes.'], mount(ctx){mountChapter4(ctx,5);} };
