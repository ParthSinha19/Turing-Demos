import type {Category,CreatureFeatures} from './types';

export const ACADEMY_FAMILIES:Category[]=[
  {id:'moon',name:'Moonwalkers',colour:'#5426B5'},
  {id:'moss',name:'Moss Keepers',colour:'#1F7A5C'},
  {id:'ember',name:'Ember Crew',colour:'#B4491F'},
];
const BY_HORNS:Record<string,string>={none:'moon',curved:'moss',spiky:'ember'};
export const academyFamilyOf=(f:CreatureFeatures)=>BY_HORNS[f.horns];
