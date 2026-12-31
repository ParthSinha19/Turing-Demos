import type {LevelId} from '../missions';

export const DAY={sky:'#8fd3f0',ground:'#77b866'};
/** What makes each level look like a different place. */
export const THEMES:Record<LevelId,{sky:string;ground:string;scenery:string[];shape:'tree'|'crate'|'crystal';density:number;lamps:boolean;water?:boolean}>={
  academy:{...DAY,scenery:['#2f9e78','#4db88a','#1f7a5c','#8bcf7a'],shape:'tree',density:1,lamps:false},
  // A deep, misty forest.
  lookalikes:{sky:'#b7d3c6',ground:'#3f6b45',scenery:['#1c4a35','#2b6046','#173b2c','#47734a'],shape:'tree',density:3,lamps:false},
  // Indoors: warm walls, a wooden floor, old crates and lamps.
  laboratory:{sky:'#e9c58f',ground:'#9a6a45',scenery:['#6f4b33','#8d6a48','#5f6b7a','#7d8894'],shape:'crate',density:1,lamps:true},
  // A bright cavern studded with crystals.
  caves:{sky:'#a9d6dc',ground:'#5d7480',scenery:['#7fe0ff','#b7f5e8','#8fb8d8','#d6f4ff'],shape:'crystal',density:2,lamps:true},
  // A sandy island in open water.
  islands:{sky:'#9fe0ef',ground:'#e6cf8c',scenery:['#2f9e78','#57b86a','#8bcf7a'],shape:'tree',density:1,lamps:false,water:true},
  // Sunset over headquarters' old meadow.
  final:{sky:'#ffd3a1',ground:'#8aa862',scenery:['#8a5a33','#b4693a','#5f7a3a','#2f6b50'],shape:'tree',density:2,lamps:true},
};
