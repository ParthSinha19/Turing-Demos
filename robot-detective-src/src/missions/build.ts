import {FEATURE_OPTIONS} from '../learning/creatures';
import {FEATURE_KEYS,type Category,type Creature,type CreatureFeatures,type FeatureKey} from '../learning/types';
import type {Mission} from './types';

type Look=Partial<CreatureFeatures>;
export type Kind='pool'|'test'|'far';
const at=(list:string[],i:number)=>list[i%list.length];
const POOL=(i:number):CreatureFeatures=>{const O=FEATURE_OPTIONS;return {colour:at(O.colour,i),eyes:at(O.eyes,i),antennae:at(O.antennae,i+1),
  horns:at(O.horns,i+2),tail:at(O.tail,i),pattern:at(O.pattern,i+2),body:at(O.body,i+Math.floor(i/3)),limbs:at(O.limbs,i+Math.floor(i/2))};};
const TEST=(i:number):CreatureFeatures=>{const O=FEATURE_OPTIONS;return {colour:at(O.colour,2*i+1),eyes:at(O.eyes,i+1),antennae:at(O.antennae,i),
  horns:at(O.horns,i),tail:at(O.tail,i+2),pattern:at(O.pattern,i+1),body:at(O.body,i+2),limbs:at(O.limbs,i+2)};};
// Two identified creatures per family that share nothing but the clue.
const GUIDES:CreatureFeatures[]=[
  {colour:'sky',eyes:'one',antennae:'none',horns:'none',tail:'stubby',pattern:'plain',body:'oval',limbs:'six'},
  {colour:'coral',eyes:'three',antennae:'two',horns:'curved',tail:'none',pattern:'stars',body:'square',limbs:'two'},
];

/** A rule where one feature decides the family. */
export const oneClue=(clue:FeatureKey,values:string[])=>({
  clue:[clue],index:(f:CreatureFeatures)=>values.indexOf(f[clue]),shape:(family:number):Look=>({[clue]:values[family]}),
});

export interface Recipe {
  prefix:string; families:Category[];
  clue:FeatureKey[]; index:(f:CreatureFeatures)=>number; shape:Mission['shape'];
  poolNames:string[]; testNames:string[]; guideNames:string[]; farNames?:string[];
  /** Features held the same or tied to a family, to set this level's trap. */
  vary?:(variant:number,family:number,kind:Kind)=>Look;
}
type Base=Pick<Mission,'id'|'number'|'title'|'available'|'blurb'|'outcome'|'passMark'|'algorithm'>;

export function buildMission(base:Base,r:Recipe):Mission{
  const n=r.families.length;
  // Every family gets the same mix of other features, so only the clue reliably carries information.
  const make=(suffix:string,names:string[],look:(i:number)=>CreatureFeatures,kind?:Kind):Creature[]=>{
    const per=names.length/n;
    return names.map((name,k)=>{
      const variant=k%per,family=Math.floor(k/per);
      return {id:`${r.prefix}${suffix}-${k+1}`,name,features:{...look(variant),...(kind&&r.vary?.(variant,family,kind)),...r.shape(family,variant)}};
    });
  };
  // Interleave families so discovery order does not give the answer away.
  const mix=(list:Creature[])=>{const per=list.length/n;return list.map((_,k)=>list[(k%n)*per+Math.floor(k/n)]);};
  return {...base,families:r.families,clue:r.clue,shape:r.shape,
    familyOf:f=>r.families[r.index(f)]?.id,
    pool:mix(make('',r.poolNames,POOL,'pool')),
    testSet:mix(make('-test',r.testNames,TEST,'test')),
    guides:make('-guide',r.guideNames,i=>GUIDES[i]),
    ...(r.farNames&&{expedition:mix(make('-far',r.farNames,i=>POOL(i+3),'far'))})};
}

/** A random creature that certainly belongs to one of the level's families. */
export function randomAlien(mission:Mission,random:()=>number=Math.random):Creature{
  const pick=(count:number)=>Math.min(count-1,Math.floor(random()*count));
  const look=Object.fromEntries(FEATURE_KEYS.map(k=>[k,FEATURE_OPTIONS[k][pick(FEATURE_OPTIONS[k].length)]])) as CreatureFeatures;
  return {id:'alien',name:'Random alien',features:{...look,...mission.shape(pick(mission.families.length),pick(2))}};
}
