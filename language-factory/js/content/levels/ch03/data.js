import { positionalEncoding, MiniTransformer, Tokenizer } from '../../../engine/transformer.js';
import { cosine, add } from '../../../engine/tensor.js';
export const TOKENS=['Dog','Bites','Man','Today'];
export const PE=(n=4,d=4,offset=0)=>positionalEncoding(n,d,offset);
export const distinctPositions=(n,d)=>{const rows=PE(n,d).map(r=>r.map(x=>x.toFixed(5)).join(','));return new Set(rows).size===n;};
export const judgeOrder=(a)=>Array.isArray(a)&&a.join(' ')==='Dog Bites Man';
export const judgePositions=(a)=>Array.isArray(a)&&a.length===4&&a.every((v,i)=>Number(v)===i);
export const judgeWave=(a)=>Array.isArray(a)&&a.length===3&&a.every(v=>Array.isArray(v)&&v.length===4&&v.every(Number.isFinite))&&a[0][0]===0&&a[0][1]===1&&new Set(a.map(v=>v.map(x=>x.toFixed(5)).join(','))).size===3;
export const judgeSignal=(d)=>Number(d)>=4&&distinctPositions(12,Number(d));
export const baseVector=[.4,.2,.8,.1];
export const addPosition=(pos=1)=>add([baseVector],PE(4,4)[pos].map(x=>[x])).map(r=>r); // not used; explicit below
export const expectedSum=(pos=1)=>baseVector.map((v,i)=>v+PE(4,4)[pos][i]);
export const judgeAdd=(pos,sum)=>Number(pos)===1&&Array.isArray(sum)&&sum.every((v,i)=>Math.abs(v-expectedSum(1)[i])<1e-8);
export const nearScore=(a,b)=>cosine(PE(8,8)[a],PE(8,8)[b]);
export const judgeNearFar=(near,far)=>Array.isArray(near)&&Array.isArray(far)&&nearScore(...near)>nearScore(...far)&&near.join(',')==='0,1'&&far.join(',')==='0,5';
const demoTokenizer=new Tokenizer(['cat','drank','milk']);
const demoTable=[[0,0,0,0],[.1,.1,.1,.1],[.2,.2,.2,.2],[.3,.3,.3,.3],[1,.25,.4,.9],[.5,.8,.3,.4],[0,1,.2,.1]];
export function shuffledInputExperiment(){
  const model=new MiniTransformer({tokenizer:demoTokenizer,dModel:4,heads:2,dff:6,encLayers:1,decLayers:0,seed:3,embeddingTable:demoTable});
  const original=demoTokenizer.encode('cat drank milk');
  const shuffled=demoTokenizer.encode('milk drank cat');
  const mean=m=>m[0].map((_,j)=>m.reduce((sum,row)=>sum+row[j],0)/m.length);
  const distance=(a,b)=>Math.sqrt(a.reduce((sum,v,i)=>sum+(v-b[i])**2,0));
  const noA=mean(model.encode(original,{usePosition:false}).memory);
  const noB=mean(model.encode(shuffled,{usePosition:false}).memory);
  const yesA=mean(model.encode(original,{usePosition:true}).memory);
  const yesB=mean(model.encode(shuffled,{usePosition:true}).memory);
  return {sameWithoutPosition:distance(noA,noB)<1e-8,differentWithPosition:distance(yesA,yesB)>1e-4,noPositionDistance:distance(noA,noB),withPositionDistance:distance(yesA,yesB)};
}
export const judgeShuffled=(s)=>s?.usePosition===true&&s?.sameWithoutPosition===true&&s?.differentWithPosition===true;
export const judgeMissing=(a)=>Array.isArray(a)&&a.length===4&&a.every((v,i)=>Number(v)===i);
export const judgeDesign=(d)=>judgeSignal(d);
export const judgeMastery=(s)=>s?.usePosition===true&&s?.orderFixed===true&&Number(s?.dimensions)>=4;
