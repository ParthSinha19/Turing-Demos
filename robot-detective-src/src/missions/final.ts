import {buildMission} from './build';

export const final=buildMission({
  id:'final',number:6,title:'Final Investigation',available:true,
  blurb:'Your case. Your evidence. Your conclusion.',
  outcome:'Plan, test and explain a model yourself.',
  passMark:7,algorithm:'tree',
},{
  prefix:'fi',
  // Two clues together: no horns makes a Lantern; with horns, the eyes decide between the other two.
  clue:['horns','eyes'],
  index:f=>f.horns==='none'?0:f.eyes==='one'?1:2,
  // Both horned families get the same horns variant for variant, so only the eyes separate them.
  shape:(family,variant)=>{
    const horns=['curved','spiky','curved','curved','spiky','spiky'][variant];
    return family===0?{horns:'none'}:family===1?{horns,eyes:'one'}:{horns,eyes:variant%2?'two':'three'};
  },
  families:[{id:'lantern',name:'Lanterns',colour:'#a16207'},{id:'compass',name:'Compasses',colour:'#1d4ed8'},{id:'quill',name:'Quills',colour:'#9d174d'}],
  poolNames:['Alder','Brook','Cinder','Dale','Ember','Fen','Glen','Heath','Isle','Juno','Knoll','Lark','Mere','Nook','Orla','Peak','Quince','Ridge'],
  testNames:['Sorrel','Tarn','Umbra','Vale','Wren','Yarrow','Zephyr','Cairn','Dell'],
  guideNames:['Argo','Bea','Cole','Dara','Enzo','Faye'],
});
