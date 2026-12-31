import {isStale,type AgeBand,type GameState} from '../game/store';
import {LEVELS,type LevelId} from '../missions';

export interface Demo { wrong:string; why:string; right:string; }
export interface Step { id:string; title:string; target:string; text:Record<AgeBand,string>; done:(s:GameState)=>boolean; manual?:boolean; demo?:Demo; }

const trained=(level:LevelId)=>(s:GameState)=>!!s.benches[level].model&&!isStale(s.benches[level]);
const solved=(level:LevelId)=>(s:GameState)=>s.completed.includes(level);
/** Every family has two examples and none is filed wrongly. */
const sorted=(level:LevelId)=>(s:GameState)=>{
  const {families,familyOf}=LEVELS[level],examples=s.benches[level].examples;
  return families.every(f=>examples.filter(e=>e.label===f.id).length>=2)&&examples.every(e=>e.label===familyOf(e.creature.features));
};
/** Once a level is solved, none of its steps should hold a child back. */
const or=(level:LevelId,check:(s:GameState)=>boolean)=>(s:GameState)=>solved(level)(s)||check(s);
const same=(text:string)=>({y34:text,y56:text,y78:text});

const train=(level:LevelId,extra=''):Step=>({id:'train',title:'Train your robot',target:'open-training train',done:or(level,trained(level)),
  text:same(`${extra}Open the Training Lab and press Train robot.`)});
const test=(level:LevelId,demo?:Demo):Step=>({id:'test',title:'Run the fair test',target:'open-test fair-test',done:solved(level),demo,
  text:{y34:'Open the Test Station. Run the fair test. Get 7 right.',y56:'Run the fair test on nine hidden creatures. You need 7. If you miss, improve your evidence.',
    y78:'Run the held-out test. At least 7 of 9 passes; otherwise diagnose the errors and iterate.'}});

export const TUTORIALS:Record<LevelId,Step[]>={
  academy:[
    {id:'label',title:'Scan and sort',target:'places',done:or('academy',sorted('academy')),
      text:{y34:'Tap a creature. Look at the family files. Choose its family. Do two for each family.',
        y56:'Scan creatures and use the family files to sort them. File at least two in every family.',
        y78:'Infer each family from the files, then label at least two creatures per family.'},
      demo:{wrong:'Guessing a family without looking.',why:'The robot believes every label you give it.',right:'Compare with the family files first.'}},
    train('academy'),test('academy'),
  ],
  lookalikes:[
    {id:'look',title:'Lookalikes',target:'',manual:true,done:solved('lookalikes'),
      text:same('These creatures look alike. Your robot may pick up the wrong clue. Check what it relies on.'),
      demo:{wrong:'Trusting whatever stands out most.',why:'It may only be a coincidence in the creatures you met.',right:'Compare the family files, where coincidences do not happen.'}},
    {id:'train',title:'Sort and train',target:'open-training train',done:or('lookalikes',s=>sorted('lookalikes')(s)&&trained('lookalikes')(s)),
      text:same('Sort two or more into each family, then train your robot.')},
    {id:'test',title:'Switch off bad clues',target:'open-training open-test',done:solved('lookalikes'),
      text:same('Run the fair test. If the robot is fooled, open the Training Lab, untick the clue that misleads it, and train again.')},
  ],
  laboratory:[
    {id:'repair',title:'Repair the records',target:'open-creature open-training',done:or('laboratory',sorted('laboratory')),
      text:same('Old records are waiting. Fix the wrong ones and fill in any family that is missing: two or more in each.'),
      demo:{wrong:'Trusting records because someone wrote them down.',why:'Old records can be wrong, or leave a whole family out.',right:'Check each one against the family files.'}},
    train('laboratory'),test('laboratory'),
  ],
  caves:[
    {id:'settle',title:'Two witnesses',target:'open-training',done:or('caves',sorted('caves')),
      text:same('Two witnesses disagree about each record. Use the family files to decide who is right, and fix every one.'),
      demo:{wrong:'Believing the first thing you are told.',why:'Wrong labels teach the robot the wrong lesson.',right:'Weigh both claims against the family files.'}},
    train('caves'),test('caves'),
  ],
  islands:[
    {id:'home',title:'Your home island',target:'open-training train',done:or('islands',trained('islands')),
      text:same('Sort the creatures you can see into their families, then train your robot.')},
    {id:'sail',title:'Sail further',target:'open-creature places',done:or('islands',s=>s.explored.includes('islands')),
      text:same('Your robot has only met one island. Sail to the far island, from the boat or the Creature Lab.'),
      demo:{wrong:'Teaching only with creatures from one place.',why:'The robot may learn things that are only true there.',right:'Collect examples from different places.'}},
    test('islands'),
  ],
  final:[
    {id:'gather',title:'Your own case',target:'places',done:or('final',trained('final')),
      text:same('No instructions this time. Gather evidence, sort it and train your robot. This rule needs more than one clue.'),
      demo:{wrong:'Stopping at the first clue that seems to work.',why:'It may explain only some of the creatures.',right:'Look for a creature that breaks your idea.'}},
    {...test('final'),done:or('final',s=>(s.benches.final.fairTest?.correct??0)>=LEVELS.final.passMark)},
    {id:'explain',title:'Explain it',target:'open-test',done:solved('final'),text:same('Tell the Test Station which two clues decide the family.')},
  ],
};
