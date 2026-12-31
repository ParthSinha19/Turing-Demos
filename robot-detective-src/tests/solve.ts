import {gameReducer,initialState,type Action,type GameState} from '../src/game/store';
import {LEVELS,LEVEL_IDS,type LevelId} from '../src/missions';

export const run=(s:GameState,actions:Action[])=>actions.reduce(gameReducer,s);
export const everyone=(id:LevelId)=>[...LEVELS[id].pool,...LEVELS[id].expedition??[]];
export const labelAll=(id:LevelId,people=everyone(id)):Action[]=>people.flatMap((c):Action[]=>[
  {type:'collect',creatureId:c.id},{type:'label',scope:id,creatureId:c.id,categoryId:LEVELS[id].familyOf(c.features)}]);
/** Plays a level the way it is meant to be solved. */
export function solve(s:GameState,id:LevelId):GameState{
  let next=run(s,[{type:'setLevel',level:id},{type:'explore'},...labelAll(id)]);
  if(id==='lookalikes')next=run(next,[{type:'toggleFeature',scope:id,feature:'colour'}]);
  next=run(next,[{type:'train',scope:id},{type:'runFairTest',scope:id}]);
  return id==='final'?run(next,[{type:'conclude',features:LEVELS.final.clue}]):next;
}
export const solveUpTo=(id:LevelId)=>LEVEL_IDS.slice(0,LEVEL_IDS.indexOf(id)).reduce(solve,initialState());
