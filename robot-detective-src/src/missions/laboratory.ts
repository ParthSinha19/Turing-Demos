import {buildMission,oneClue} from './build';
import type {Example} from '../learning/types';

export const laboratory=buildMission({
  id:'laboratory',number:3,title:'Forgotten Laboratory',available:true,
  blurb:'The old records are muddled. Who has been left out?',
  outcome:'Balanced, correct data makes fairer predictions.',
  passMark:7,algorithm:'tree',
},{
  prefix:'lab',...oneClue('limbs',['two','four','six']),
  families:[{id:'spark',name:'Sparks',colour:'#a35c00'},{id:'cog',name:'Cogs',colour:'#3d5a80'},{id:'fizz',name:'Fizzers',colour:'#8b2f6b'}],
  poolNames:['Amp','Bolt','Coil','Dial','Fuse','Gear','Halo','Ion','Jolt','Knob','Lens','Magnet','Neon','Ohm','Prism','Quark','Rivet','Spool'],
  testNames:['Tesla','Volt','Watt','Xenon','Yarn','Zinc','Beaker','Clamp','Diode'],
  guideNames:['Axle','Bulb','Cork','Disc','Flask','Valve'],
});

/** What the last detective left behind: mostly one family, two of them filed wrongly, and one family missing. */
export function muddledRecords():Example[]{
  const of=(family:string)=>laboratory.pool.filter(c=>laboratory.familyOf(c.features)===family);
  const spark=of('spark'),cog=of('cog');
  return [...spark.slice(0,3).map(c=>[c,'spark'] as const),...cog.slice(0,2).map(c=>[c,'spark'] as const),[cog[2],'cog'] as const]
    .map(([creature,label])=>({id:`record-${creature.id}`,creature,label}));
}
