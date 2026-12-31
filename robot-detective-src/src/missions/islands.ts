import {buildMission,oneClue} from './build';

const HOME=['mint','coral','violet'];
export const islands=buildMission({
  id:'islands',number:5,title:'Unknown Islands',available:true,
  blurb:'Creatures your robot has never met.',
  outcome:'Learning a pattern is not the same as memorising.',
  passMark:7,algorithm:'tree',
},{
  prefix:'is',...oneClue('eyes',['one','two','three']),
  families:[{id:'tide',name:'Tidelings',colour:'#146c94'},{id:'reef',name:'Reefers',colour:'#b23a48'},{id:'palm',name:'Palmkin',colour:'#4d7c0f'}],
  poolNames:['Abalone','Breeze','Coral','Dune','Eddy','Foam','Gull','Harbor','Inlet'],
  farNames:['Jetty','Kelp','Lagoon','Mango','Nautilus','Oyster','Pearl','Quay','Raft'],
  testNames:['Sandy','Tern','Urchin','Voyage','Wave','Yawl','Atoll','Bay','Cove'],
  guideNames:['Anchor','Buoy','Crab','Driftwood','Ebb','Fin'],
  // On the home island each family happens to share a colour. Elsewhere it does not.
  vary:(variant,family,kind)=>({colour:kind==='pool'?HOME[family]:kind==='test'?HOME[(family+1)%3]:['gold','sky','berry'][(variant+family)%3]}),
});
