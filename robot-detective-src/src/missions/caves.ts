import {buildMission,oneClue} from './build';
import type {Example} from '../learning/types';
import type {Mission} from './types';

const base=buildMission({
  id:'caves',number:4,title:'Crystal Caves',available:true,
  blurb:'The evidence disagrees with itself.',
  outcome:'Wrong labels confuse a machine.',
  passMark:7,algorithm:'tree',
},{
  prefix:'ca',...oneClue('pattern',['plain','spots','stripes']),
  families:[{id:'quartz',name:'Quartzlings',colour:'#1f6f8b'},{id:'amber',name:'Amberites',colour:'#9a5b00'},{id:'jade',name:'Jadefolk',colour:'#2f7d4f'}],
  poolNames:['Agate','Basalt','Chalk','Delve','Echoa','Feld','Geode','Hollow','Iris','Jet','Kyan','Loam','Mica','Nugget','Onyx','Pumice','Rune','Shale'],
  testNames:['Talc','Ultra','Vein','Wulf','Xeno','Yttri','Zircon','Cavern','Drip'],
  guideNames:['Argil','Beryl','Calcite','Druse','Eri','Flux'],
});
const heard=base.pool.slice(0,12);
/** The first witness is wrong about every other record; the second tells the truth then, and not otherwise. */
const claims=(k:number):[string,string]=>{
  const ids=base.families.map(f=>f.id),truth=ids.indexOf(base.familyOf(heard[k].features)),other=ids[(truth+1+(k%2))%3];
  return k%2===0?[other,ids[truth]]:[ids[truth],other];
};
export const caves:Mission={...base,witnesses:Object.fromEntries(heard.map((c,k)=>[c.id,claims(k)]))};
export const witnessRecords=():Example[]=>heard.map(creature=>({id:`record-${creature.id}`,creature,label:caves.witnesses![creature.id][0]}));
