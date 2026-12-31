import {ACADEMY_FAMILIES} from '../learning/families';
import {buildMission,oneClue} from './build';

export const academy=buildMission({
  id:'academy',number:1,title:'Detective Academy',available:true,
  blurb:'Meet your robot and teach it to recognise three creature families.',
  outcome:'Machines learn from labelled examples.',
  passMark:7,algorithm:'tree',
},{
  prefix:'ac',families:ACADEMY_FAMILIES,...oneClue('horns',['none','curved','spiky']),
  poolNames:['Pip','Miso','Orbit','Bramble','Nova','Pebble','Zuzu','Comet','Tinker','Mochi','Sprout','Pixel','Doodle','Nimbus','Clover','Biscuit','Echo','Waffle'],
  testNames:['Juniper','Cosmo','Bubbles','Fig','Marble','Pogo','Lumi','Cricket','Tofu'],
  guideNames:['Atlas','Dot','Rex','Sunny','Moxie','Birch'],
});
