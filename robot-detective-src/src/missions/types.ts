import type {Algorithm,Category,Creature,CreatureFeatures,FeatureKey} from '../learning/types';

export type MissionId='academy'|'lookalikes'|'laboratory'|'caves'|'islands'|'final';
export type LevelId=MissionId;
export interface MissionSummary { id:MissionId; number:1|2|3|4|5|6; title:string; blurb:string; outcome:string; available:boolean; }
export interface Mission extends MissionSummary {
  families:Category[];
  /** The feature or features that decide the family. */
  clue:FeatureKey[];
  /** The hidden rule. Every creature, including a child's own, belongs to exactly one family. */
  familyOf:(f:CreatureFeatures)=>string;
  /** Sets the deciding features of a creature so it belongs to the given family. */
  shape:(family:number,variant:number)=>Partial<CreatureFeatures>;
  /** Creatures the child can discover and label. */
  pool:Creature[];
  /** Held out: never shown as training data. */
  testSet:Creature[];
  /** Already identified creatures, so a child can work out which name goes with which clue. Never trainable. */
  guides:Creature[];
  passMark:number;
  algorithm:Algorithm;
  /** Creatures that can only be met after travelling further. */
  expedition?:Creature[];
  /** Two conflicting family claims for a creature; one of them is true. */
  witnesses?:Record<string,[string,string]>;
}
