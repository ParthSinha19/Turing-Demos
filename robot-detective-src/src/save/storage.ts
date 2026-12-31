import {isLevel,LEVEL_IDS,unlocked,type LevelId,type MissionId} from '../missions';
import {FEATURE_KEYS,type Creature} from '../learning/types';
import {initialState,type GameState,type Workbench} from '../game/store';

export const STORAGE_KEY='robot-detective-v2';
const OLD_KEY='robot-detective-v1';

const isObject=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const isCreature=(v:unknown):v is Creature=>isObject(v)&&typeof v.id==='string'&&typeof v.name==='string'&&isObject(v.features)
  &&FEATURE_KEYS.every(k=>typeof (v.features as Record<string,unknown>)[k]==='string');
const isExample=(v:unknown)=>isObject(v)&&typeof v.id==='string'&&typeof v.label==='string'&&isCreature(v.creature);
const isCategory=(v:unknown)=>isObject(v)&&typeof v.id==='string'&&typeof v.name==='string'&&typeof v.colour==='string';
const isEntry=(v:unknown)=>isObject(v)&&typeof v.id==='string'&&typeof v.at==='string'&&typeof v.text==='string';
const isText=(v:unknown)=>typeof v==='string';
const isCount=(v:unknown)=>Number.isInteger(v)&&(v as number)>=0;
const list=<T,>(v:unknown,ok:(x:unknown)=>boolean):T[]=>Array.isArray(v)?v.filter(ok) as T[]:[];
const oneOf=<T,>(v:unknown,allowed:readonly unknown[],fallback:T):T=>allowed.includes(v)?v as T:fallback;
const MISSIONS=['academy','lookalikes','laboratory','caves','islands','final'];

function bench(v:unknown,fresh:Workbench):Workbench{
  if(!isObject(v))return fresh;
  const m=v.model,t=v.fairTest;
  const model=isObject(m)&&isCount(m.version)&&isCount(m.datasetVersion)&&['tree','knn'].includes(m.algorithm as string)&&isText(m.trainedAt)
    &&Array.isArray(m.examples)&&m.examples.every(isExample)&&Array.isArray(m.categories)&&m.categories.every(isCategory);
  const tested=isObject(t)&&isCount(t.correct)&&isCount(t.total)&&isObject(t.matrix)
    &&Array.isArray(t.predictions)&&t.predictions.every(p=>isObject(p)&&isCreature(p.creature)&&isText(p.actual)&&isText(p.predicted));
  return {categories:list(v.categories,isCategory),examples:list(v.examples,isExample),
    datasetVersion:isCount(v.datasetVersion)?v.datasetVersion as number:fresh.datasetVersion,
    algorithm:oneOf(v.algorithm,['tree','knn'],fresh.algorithm),
    ignore:list(v.ignore,isText),
    history:list(v.history,h=>isObject(h)&&isCount(h.examples)&&isCount(h.correct)),
    model:model?m as unknown as Workbench['model']:null,fairTest:tested?t as unknown as Workbench['fairTest']:null};
}

function parse(raw:string|null):unknown{
  try{return raw?JSON.parse(raw):null;}catch{return null;}
}
function read(key:string):unknown{
  try{return parse(localStorage.getItem(key));}catch{return null;}
}
function restore():GameState{
  const fresh=initialState(),saved=read(STORAGE_KEY);
  if(isObject(saved)&&saved.schema===2&&isObject(saved.benches)){
    const {stats,lastEvent,benches}=saved,completed=list<MissionId>(saved.completed,v=>MISSIONS.includes(v as string));
    // The case families come from the game, not from the save.
    const level=(id:LevelId)=>({...bench(benches[id],fresh.benches[id]),categories:fresh.benches[id].categories});
    const scores=(v:unknown)=>Object.fromEntries(isObject(v)?LEVEL_IDS.filter(id=>isCount(v[id])).map(id=>[id,v[id]]):[]) as GameState['best'];
    return {
      schema:2,
      ageBand:oneOf(saved.ageBand,['y34','y56','y78'],fresh.ageBand),
      quality:oneOf(saved.quality,['auto','low','medium','high'],fresh.quality),
      reducedMotion:typeof saved.reducedMotion==='boolean'?saved.reducedMotion:fresh.reducedMotion,
      collected:list(saved.collected,isText),
      custom:list(saved.custom,isCreature),
      benches:{...Object.fromEntries(LEVEL_IDS.map(id=>[id,level(id)])) as GameState['benches'],sandbox:bench(benches.sandbox,fresh.benches.sandbox)},
      level:isLevel(saved.level)&&unlocked(completed,saved.level)?saved.level:fresh.level,
      best:scores(saved.best),sortBest:scores(saved.sortBest),
      completed,
      notes:list(saved.notes,isEntry),
      journal:list(saved.journal,isEntry),
      achievements:list(saved.achievements,isText),
      stats:isObject(stats)&&isCount(stats.predictions)&&isCount(stats.failedTests)&&isCount(stats.relabels)?stats as GameState['stats']:fresh.stats,
      tutorials:Object.fromEntries(isObject(saved.tutorials)?Object.entries(saved.tutorials).filter(([id,t])=>isLevel(id)&&isObject(t)&&isCount(t.step)&&typeof t.done==='boolean'):[]),
      explored:list(saved.explored,isLevel),
      lastEvent:isObject(lastEvent)&&isCount(lastEvent.seq)&&isText(lastEvent.type)?lastEvent as GameState['lastEvent']:null,
    };
  }
  const old=read(OLD_KEY);
  if(isObject(old)&&Array.isArray(old.customCreatures)){
    const custom=old.customCreatures.filter(isCreature);
    return {...fresh,custom,collected:custom.map(c=>c.id)};
  }
  return fresh;
}
function canWrite():boolean{
  try{localStorage.setItem(`${STORAGE_KEY}-probe`,'1');localStorage.removeItem(`${STORAGE_KEY}-probe`);return true;}catch{return false;}
}
export const loadGame=():{state:GameState;canSave:boolean}=>({state:restore(),canSave:canWrite()});
export function saveGame(s:GameState):boolean{
  try{localStorage.setItem(STORAGE_KEY,JSON.stringify(s));return true;}catch{return false;}
}
