import {academy} from './academy';
import {caves} from './caves';
import {final} from './final';
import {islands} from './islands';
import {laboratory} from './laboratory';
import {lookalikes} from './lookalikes';
import type {LevelId,Mission,MissionId,MissionSummary} from './types';

export * from './types';
export {academy,lookalikes,laboratory,caves,islands,final};
export {randomAlien} from './build';
export {muddledRecords} from './laboratory';
export {witnessRecords} from './caves';
export const LEVELS:Record<LevelId,Mission>={academy,lookalikes,laboratory,caves,islands,final};
export const LEVEL_IDS:LevelId[]=['academy','lookalikes','laboratory','caves','islands','final'];
export const isLevel=(id:unknown):id is LevelId=>(LEVEL_IDS as unknown[]).includes(id);
/** Levels where the child may tell the robot to ignore a feature. */
export const canChooseClues=(id:LevelId|'sandbox')=>id==='lookalikes'||id==='final'||id==='sandbox';
/** A level opens once the one before it is passed. */
export const unlocked=(completed:MissionId[],id:MissionId)=>{
  const i=LEVEL_IDS.indexOf(id);
  return i===0||(i>0&&completed.includes(LEVEL_IDS[i-1]));
};
/** One star for passing, two for at most one mistake, three for none. */
export const starsFor=(correct:number,total:number,passMark:number)=>correct<passMark?0:correct===total?3:correct===total-1?2:1;
export const MISSIONS:MissionSummary[]=LEVEL_IDS.map(id=>LEVELS[id]);
