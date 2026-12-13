// Designed, explainable embeddings for Chapter 2.
import { cosine } from '../../../engine/tensor.js';
export const DIMENSIONS = ['Animal', 'Size', 'Speed', 'Friendly'];
export const WORDS = ['cat', 'dog', 'rabbit', 'horse', 'car', 'bicycle', 'table', 'chair'];
export const EMBEDDINGS = {
  cat:[1,.25,.4,.9], dog:[1,.45,.65,1], rabbit:[1,.12,.95,.75], horse:[1,.9,.9,.6],
  car:[0,1,.95,.05], bicycle:[0,.55,.72,.1], table:[0,.75,0,.2], chair:[0,.5,0,.45]
};
export const similarity = (a,b,table=EMBEDDINGS) => cosine(table[a],table[b]);
export const vectorFor = (word,table=EMBEDDINGS) => table[word] ? table[word].slice() : null;
export function neighbours(word,table=EMBEDDINGS,n=3){return Object.keys(table).filter(w=>w!==word).map(w=>({word:w,score:similarity(word,w,table)})).sort((a,b)=>b.score-a.score).slice(0,n);}
export function embeddingTable(words=WORDS,table=EMBEDDINGS){const z=[0,0,0,0];return [z,z,z,z,...words.map(w=>(table[w]||z).slice())];}
export function makeSwappedTable(){const t=Object.fromEntries(WORDS.map(w=>[w,vectorFor(w)]));[t.cat,t.car]=[t.car,t.cat];return t;}
export function collapsedTable(){return Object.fromEntries(WORDS.map(w=>[w,[.5,.5,.5,.5]]));}
export function judgeMap(p){return p?.cat==='animals'&&p?.dog==='animals'&&p?.car==='things'&&p?.table==='things';}
export function judgeVector(v,target=EMBEDDINGS.dog,t=.08){return Array.isArray(v)&&v.length===4&&v.every((x,i)=>Math.abs(x-target[i])<=t);}
export function judgeNeighbourPair(a,b){return !!EMBEDDINGS[a]&&!!EMBEDDINGS[b]&&similarity(a,b)>.95;}
export function judgeVectorId(v,id,target=EMBEDDINGS.rabbit){return judgeVector(v,target)&&Number(id)===6;}
export function judgeCompare(a,b){return [a,b].sort().join('|')==='cat|dog'&&similarity(a,b)>.95;}
export function judgeLookup(word,known){return typeof word==='string'&&word.trim().toLowerCase()==='moonmelon'&&known===false;}
export function judgeRepair(table){return table?.cat?.[0]===1&&table?.car?.[0]===0&&similarity('cat','dog',table)>.95;}
export function judgeDistinct(table){return !!table&&new Set(Object.values(table).map(v=>v.join(','))).size>1&&similarity('cat','dog',table)>.85&&similarity('cat','car',table)<.5;}
export function judgeDesign(table){return similarity('cat','dog',table)>.90&&similarity('car','bicycle',table)>.90&&similarity('rabbit','horse',table)>.80&&similarity('cat','car',table)<.40;}
export function judgeMastery(table,id,near){return judgeRepair(table)&&Number(id)===5&&near==='cat'&&neighbours('dog',table,1)[0]?.word==='cat';}
