import {buildMission,oneClue} from './build';

export const lookalikes=buildMission({
  id:'lookalikes',number:2,title:'Forest of Lookalikes',available:true,
  blurb:'Creatures that look alike hide the clue that matters.',
  outcome:'Good features help a machine tell things apart.',
  passMark:7,algorithm:'tree',
},{
  prefix:'fo',...oneClue('antennae',['none','one','two']),
  families:[{id:'dew',name:'Dewdrops',colour:'#1769aa'},{id:'fern',name:'Fernfolk',colour:'#3f7a2a'},{id:'bark',name:'Barklings',colour:'#8a4b1f'}],
  poolNames:['Ash','Briar','Cedar','Dapple','Elm','Flint','Hazel','Ivy','Jasper','Kale','Lark','Moss','Nettle','Oak','Pine','Quill','Reed','Sage'],
  testNames:['Thistle','Umber','Vine','Willow','Yew','Bracken','Clay','Dune','Fennel'],
  guideNames:['Aster','Beech','Cress','Damson','Elder','Fir'],
  // The trap: in the part of the forest you can reach, each family happens to be one colour.
  // Deeper in (the fair test) the colours are swapped round. Everyone has the same body.
  vary:(_,family,kind)=>({colour:['mint','sky','violet'][kind==='test'?(family+1)%3:family],body:'oval'}),
});
