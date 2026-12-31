import type {AgeBand} from '../game/store';
import {FEATURE_LABELS} from '../learning/creatures';
import type {Category,Prediction} from '../learning/types';

const lower=(k:string)=>(FEATURE_LABELS[k]??k).toLowerCase();

/** The features the decision tree looked at, in order. */
export const cluesUsed=(p:Prediction)=>(p.path??[]).filter(step=>step.includes(': ')).map(step=>lower(step.split(': ')[0]));

export function explainPrediction(p:Prediction,band:AgeBand,categories:Category[]):string{
  const family=categories.find(c=>c.id===p.label)?.name??'that family';
  if(p.neighbors){
    const names=p.neighbors.slice(0,3).map(n=>n.name).join(', ');
    if(band==='y34')return `This looks most like ${names}.`;
    if(band==='y56')return `I compared all eight features. The closest examples were ${names}.`;
    return `Nearest neighbour: ${p.neighbors.length} closest examples (${names}) voted, weighted by how many features differ.`;
  }
  if(p.missing){
    const unseen=`I had never seen an example with ${lower(p.missing.feature)} "${lower(p.missing.value)}"`;
    if(band==='y34')return `${unseen}, so I guessed.`;
    if(band==='y56')return `${unseen}, so I guessed the most common family: ${family}.`;
    return `${unseen}. The tree has no branch for it, so it fell back to the commonest label at that point: ${family}.`;
  }
  const clues=cluesUsed(p);
  if(!clues.length)return band==='y34'?`I have not found a clue yet, so I guessed ${family}.`:`I found no feature that splits my examples, so I chose the most common label: ${family}.`;
  const list=clues.join(', then ');
  if(band==='y34')return `I looked at the ${list}.`;
  if(band==='y56')return `I checked the ${list}. My examples with the same answer were mostly ${family}.`;
  return `Decision tree path: ${(p.path??[]).join(' → ')}. It split on the ${list} because that separated the training labels best.`;
}
