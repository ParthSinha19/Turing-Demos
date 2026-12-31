import {trainClassifier} from '../learning/classifiers';
import {evaluate} from '../learning/evaluation';
import {newId} from '../learning/creatures';
import type {Algorithm,Category,Creature,EvaluationResult,Example,FeatureKey,ModelSnapshot,Prediction} from '../learning/types';
import {isLevel,LEVEL_IDS,LEVELS,muddledRecords,unlocked,witnessRecords,type LevelId,type MissionId} from '../missions';

export type AgeBand='y34'|'y56'|'y78';
export type Quality='auto'|'low'|'medium'|'high';
export type Scope=LevelId|'sandbox';
export type SavedModel=Omit<ModelSnapshot,'predict'>;
export interface Workbench { categories:Category[]; examples:Example[]; datasetVersion:number; algorithm:Algorithm; ignore:FeatureKey[]; model:SavedModel|null; fairTest:EvaluationResult|null;
  /** Recent fair tests, oldest first, so attempts can be compared. */
  history:{examples:number;correct:number}[]; }
export interface Note { id:string; at:string; text:string; }
export interface JournalEntry { id:string; at:string; text:string; }
type EventBody=
  |{type:'collected'}|{type:'labelled';scope:Scope;correct:boolean|null}|{type:'trained';scope:Scope;familiesSeen:number}
  |{type:'predicted';scope:Scope;correct:boolean|null;seenInTraining:boolean}|{type:'tested';score:number;total:number}
  |{type:'blocked';scope:Scope;reason:'untrained'|'stale'|'empty'}|{type:'passed'}|{type:'solved'}|{type:'wrong-conclusion'}|{type:'explored'};
export type GameEvent={seq:number}&EventBody;
export interface GameState {
  schema:2; ageBand:AgeBand|null; quality:Quality; reducedMotion:boolean;
  collected:string[]; custom:Creature[]; benches:Record<Scope,Workbench>;
  level:LevelId; best:Partial<Record<LevelId,number>>; sortBest:Partial<Record<LevelId,number>>;
  completed:MissionId[]; notes:Note[]; journal:JournalEntry[]; achievements:string[];
  stats:{predictions:number;failedTests:number;relabels:number};
  tutorials:Partial<Record<LevelId,{step:number;done:boolean}>>; explored:LevelId[]; lastEvent:GameEvent|null;
}
export type Action=
  |{type:'setAgeBand';band:AgeBand}|{type:'setQuality';quality:Quality}|{type:'setReducedMotion';value:boolean}
  |{type:'collect';creatureId:string}|{type:'addCreature';creature:Creature}
  |{type:'label';scope:Scope;creatureId:string;categoryId:string}|{type:'unlabel';scope:Scope;creatureId:string}
  |{type:'addCategory';name:string;colour:string}|{type:'removeCategory';id:string}
  |{type:'setAlgorithm';scope:Scope;algorithm:Algorithm}|{type:'train';scope:Scope}
  |{type:'predict';scope:Scope;creatureId:string}|{type:'runFairTest';scope:Scope}
  |{type:'addNote';text:string}|{type:'setLevel';level:LevelId}|{type:'sortScore';level:LevelId;score:number}|{type:'setTutorial';level:LevelId;step:number;done:boolean}
  |{type:'toggleFeature';scope:Scope;feature:FeatureKey}|{type:'explore'}|{type:'conclude';features:FeatureKey[]}|{type:'removeCreature';creatureId:string}|{type:'reset'};

const bench=(categories:Category[]):Workbench=>({categories,examples:[],datasetVersion:1,algorithm:'tree',ignore:[],model:null,fairTest:null,history:[]});
export const initialState=():GameState=>({
  schema:2,ageBand:null,quality:'auto',reducedMotion:false,collected:[],custom:[],
  benches:{...Object.fromEntries(LEVEL_IDS.map(id=>[id,bench(LEVELS[id].families)])) as Record<LevelId,Workbench>,
    laboratory:{...bench(LEVELS.laboratory.families),examples:muddledRecords()},
    caves:{...bench(LEVELS.caves.families),examples:witnessRecords()},sandbox:bench([])},
  level:'academy',best:{},sortBest:{},
  completed:[],notes:[],journal:[],achievements:[],stats:{predictions:0,failedTests:0,relabels:0},
  tutorials:{},explored:[],lastEvent:null,
});

export const findCreature=(s:GameState,id:string):Creature|undefined=>[...LEVEL_IDS.flatMap(id=>[...LEVELS[id].pool,...LEVELS[id].expedition??[]]),...s.custom].find(c=>c.id===id);
export const truthFor=(scope:Scope,c:Creature):string|null=>isLevel(scope)?LEVELS[scope].familyOf(c.features):null;
export const isStale=(b:Workbench)=>!!b.model&&(b.model.datasetVersion!==b.datasetVersion||b.model.algorithm!==b.algorithm);
export const totalPoints=(s:GameState)=>LEVEL_IDS.reduce((sum,id)=>sum+10*(s.best[id]??0)+(s.sortBest[id]??0),0);
export function modelOf(b:Workbench):ModelSnapshot|null{
  const m=b.model;
  if(!m)return null;
  try{return {...m,predict:trainClassifier(m.algorithm,m.examples,m.categories,m.ignore)};}catch{return null;}
}
export function predictFor(s:GameState,scope:Scope,c:Creature):Prediction|null{
  const b=s.benches[scope];
  return isStale(b)?null:modelOf(b)?.predict(c.features)??null;
}

const emit=(s:GameState,body:EventBody):GameState=>({...s,lastEvent:{...body,seq:(s.lastEvent?.seq??0)+1}});
const earn=(s:GameState,id:string):GameState=>s.achievements.includes(id)?s:{...s,achievements:[...s.achievements,id]};
const log=(s:GameState,text:string):GameState=>({...s,journal:[{id:newId('entry'),at:new Date().toISOString(),text},...s.journal].slice(0,30)});
const withBench=(s:GameState,scope:Scope,change:Partial<Workbench>):GameState=>({...s,benches:{...s.benches,[scope]:{...s.benches[scope],...change}}});
const edit=(s:GameState,scope:Scope,change:Partial<Workbench>)=>withBench(s,scope,{...change,datasetVersion:s.benches[scope].datasetVersion+1,fairTest:null});

export function gameReducer(s:GameState,a:Action):GameState{
  switch(a.type){
    case 'setAgeBand':return {...s,ageBand:a.band};
    case 'setQuality':return {...s,quality:a.quality};
    case 'setReducedMotion':return {...s,reducedMotion:a.value};
    case 'setTutorial':return {...s,tutorials:{...s.tutorials,[a.level]:{step:a.step,done:a.done}}};
    case 'toggleFeature':{
      const ignore=s.benches[a.scope].ignore,next=ignore.includes(a.feature)?ignore.filter(f=>f!==a.feature):[...ignore,a.feature];
      // Something must be left to look at.
      return next.length<8?edit(s,a.scope,{ignore:next}):s;
    }
    case 'explore':return isLevel(s.level)&&LEVELS[s.level].expedition&&!s.explored.includes(s.level)?emit({...s,explored:[...s.explored,s.level]},{type:'explored'}):s;
    case 'conclude':{
      const mission=LEVELS.final,result=s.benches.final.fairTest;
      if(!result||result.correct<mission.passMark)return s;
      const right=a.features.length===mission.clue.length&&mission.clue.every(f=>a.features.includes(f));
      if(!right)return emit(s,{type:'wrong-conclusion'});
      const done=s.completed.includes('final')?s:earn({...s,completed:[...s.completed,'final']},'case-closed');
      return emit(log(done,'Final Investigation solved and explained.'),{type:'solved'});
    }
    case 'removeCreature':{
      if(!s.custom.some(c=>c.id===a.creatureId))return s;
      let next={...s,custom:s.custom.filter(c=>c.id!==a.creatureId),collected:s.collected.filter(id=>id!==a.creatureId)};
      for(const scope of Object.keys(s.benches) as Scope[]){
        const examples=next.benches[scope].examples.filter(e=>e.creature.id!==a.creatureId);
        if(examples.length!==next.benches[scope].examples.length)next=edit(next,scope,{examples});
      }
      return next;
    }
    case 'setLevel':return unlocked(s.completed,a.level)?{...s,level:a.level,lastEvent:null}:s;
    case 'sortScore':return {...s,sortBest:{...s.sortBest,[a.level]:Math.max(a.score,s.sortBest[a.level]??0)}};
    case 'reset':return {...initialState(),ageBand:s.ageBand,quality:s.quality,reducedMotion:s.reducedMotion};
    case 'addNote':{
      const text=a.text.trim();
      return text?{...s,notes:[{id:newId('note'),at:new Date().toISOString(),text},...s.notes]}:s;
    }
    case 'collect':{
      if(s.collected.includes(a.creatureId)||!findCreature(s,a.creatureId))return s;
      return emit(earn({...s,collected:[...s.collected,a.creatureId]},'first-clue'),{type:'collected'});
    }
    case 'addCreature':return s.custom.some(c=>c.name===a.creature.name&&JSON.stringify(c.features)===JSON.stringify(a.creature.features))?s:{...s,custom:[a.creature,...s.custom],collected:[...s.collected,a.creature.id]};
    case 'label':{
      const b=s.benches[a.scope],creature=findCreature(s,a.creatureId);
      if(!creature||!b.categories.some(c=>c.id===a.categoryId))return s;
      const old=b.examples.find(e=>e.creature.id===creature.id);
      if(old?.label===a.categoryId)return s;
      const example:Example={id:old?.id??newId('example'),creature,label:a.categoryId};
      const examples=old?b.examples.map(e=>e===old?example:e):[...b.examples,example];
      const truth=truthFor(a.scope,creature);
      let next=edit(s,a.scope,{examples});
      if(old)next={...next,stats:{...next.stats,relabels:next.stats.relabels+1}};
      return emit(next,{type:'labelled',scope:a.scope,correct:truth===null?null:truth===a.categoryId});
    }
    case 'unlabel':{
      const b=s.benches[a.scope],examples=b.examples.filter(e=>e.creature.id!==a.creatureId);
      return examples.length===b.examples.length?s:edit(s,a.scope,{examples});
    }
    case 'addCategory':{
      const name=a.name.trim(),b=s.benches.sandbox;
      if(!name||b.categories.length>=8||b.categories.some(c=>c.name.toLowerCase()===name.toLowerCase()))return s;
      return edit(s,'sandbox',{categories:[...b.categories,{id:newId('category'),name,colour:a.colour}]});
    }
    case 'removeCategory':{
      const b=s.benches.sandbox;
      return edit(s,'sandbox',{categories:b.categories.filter(c=>c.id!==a.id),examples:b.examples.filter(e=>e.label!==a.id)});
    }
    case 'setAlgorithm':return withBench(s,a.scope,{algorithm:a.algorithm,fairTest:null});
    case 'train':{
      const b=s.benches[a.scope];
      if(!b.examples.length)return emit(s,{type:'blocked',scope:a.scope,reason:'empty'});
      const model:SavedModel={version:(b.model?.version??0)+1,datasetVersion:b.datasetVersion,algorithm:b.algorithm,
        ignore:b.ignore,trainedAt:new Date().toISOString(),examples:b.examples,categories:b.categories};
      const familiesSeen=new Set(b.examples.map(e=>e.label)).size;
      const next=log(earn(withBench(s,a.scope,{model,fairTest:null}),'first-model'),`Trained model ${model.version} on ${b.examples.length} examples.`);
      return emit(next,{type:'trained',scope:a.scope,familiesSeen});
    }
    case 'predict':{
      const b=s.benches[a.scope],model=modelOf(b),creature=findCreature(s,a.creatureId);
      if(!model)return emit(s,{type:'blocked',scope:a.scope,reason:'untrained'});
      if(isStale(b))return emit(s,{type:'blocked',scope:a.scope,reason:'stale'});
      if(!creature)return s;
      const truth=truthFor(a.scope,creature),label=model.predict(creature.features).label;
      return emit(a.scope!=='sandbox'?{...s,stats:{...s.stats,predictions:s.stats.predictions+1}}:s,
        {type:'predicted',scope:a.scope,correct:truth===null?null:truth===label,seenInTraining:model.examples.some(e=>e.creature.id===creature.id)});
    }
    case 'runFairTest':{
      const level=a.scope;
      if(!isLevel(level))return s;
      const mission=LEVELS[level],b=s.benches[level],model=modelOf(b);
      if(!model)return emit(s,{type:'blocked',scope:level,reason:'untrained'});
      if(isStale(b))return emit(s,{type:'blocked',scope:level,reason:'stale'});
      const result=evaluate(model,mission.testSet.map(creature=>({creature,actual:mission.familyOf(creature.features)})),1);
      const history=[...b.history,{examples:model.examples.length,correct:result.correct}].slice(-6);
      let next=log(withBench(s,level,{fairTest:result,history}),`${mission.title} fair test: ${result.correct} of ${result.total} correct.`);
      next={...next,best:{...next.best,[level]:Math.max(result.correct,next.best[level]??0)}};
      if(result.correct<mission.passMark)return emit({...next,stats:{...next.stats,failedTests:next.stats.failedTests+1}},{type:'tested',score:result.correct,total:result.total});
      // The last case also asks the detective to explain the rule.
      if(level==='final'&&!next.completed.includes(level))return emit(next,{type:'passed'});
      if(!next.completed.includes(level))next=earn({...next,completed:[...next.completed,level]},'case-closed');
      return emit(next,{type:'solved'});
    }
  }
}
