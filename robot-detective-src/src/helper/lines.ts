import {cluesUsed} from './explain';
import {isStale,modelOf,type AgeBand,type GameState} from '../game/store';
import {LEVELS} from '../missions';
import type {PanelId} from '../app/App';

export type Place='hq'|'academy'|Exclude<PanelId,null>;
export interface HelperLine { id:string; place:Place|'any'|Place[]; when:(s:GameState)=>boolean; concept:string;
  text:Record<AgeBand,string>; hint?:Record<AgeBand,string>;
  /** Spoken about a child's own categories, not the case. */
  sandbox?:boolean; }

const bench=(s:GameState)=>s.benches[s.level];
const mission=(s:GameState)=>LEVELS[s.level];
const event=(s:GameState,type:NonNullable<GameState['lastEvent']>['type'])=>s.lastEvent?.type===type;
const inCase=(s:GameState)=>!!s.lastEvent&&!('scope' in s.lastEvent&&s.lastEvent.scope==='sandbox');
const mislabelled=(s:GameState)=>(bench(s).model?.examples??[]).some(e=>e.label!==mission(s).familyOf(e.creature.features));
const counts=(s:GameState)=>mission(s).families.map(f=>(bench(s).model?.examples??[]).filter(e=>e.label===f.id).length);
const trainedOn=(s:GameState)=>counts(s).filter(n=>n>0).length;
const always=()=>true;
const WORK:Place[]=['academy','creature','training','test'];

/** Name the clue the robot leaned on, using a fresh look at the current model. */
export function clueNow(s:GameState):string{
  const model=modelOf(bench(s));
  if(!model)return '';
  const clues=new Set(mission(s).testSet.flatMap(c=>cluesUsed(model.predict(c.features))));
  return [...clues].join(' and ');
}

/** Ordered: the first line that matches the place and state wins. */
export const LINES:HelperLine[]=[
  {id:'sandbox-empty',sandbox:true,place:'any',when:s=>!s.benches.sandbox.examples.length,concept:'Your own categories',
    text:{y34:'Make your own groups. Then put creatures in them.',y56:'Add your own categories and label creatures. I will learn whatever rule you use.',y78:'Define your own classes and label examples. There is no answer key here: you decide the rule.'}},
  {id:'sandbox-train',sandbox:true,place:'any',when:s=>!s.benches.sandbox.model||isStale(s.benches.sandbox),concept:'Training',
    text:{y34:'Train me on your groups.',y56:'Train me so I learn your latest examples.',y78:'Train (or retrain) so the model reflects your current data and method.'}},
  {id:'sandbox-ready',sandbox:true,place:'any',when:always,concept:'Testing your own rule',
    text:{y34:'Ask me about a creature. Do you agree with me?',y56:'Try me on a creature you did not label. Does my answer follow your rule?',y78:'Probe the model with unseen creatures and judge it against the rule you intended.'}},
  {id:'solved',place:WORK,when:s=>event(s,'solved')&&!isStale(bench(s)),concept:'Training, then testing on new examples',
    text:{y34:'Case closed! You showed me examples and I learned the families.',
      y56:'Case closed. You labelled examples, trained me and checked me on creatures I had never seen. Optional challenge: how few examples can you use and still pass?',
      y78:'Case closed. A model fitted to your labels generalised to a held-out set. Optional challenge: compare the two methods on the smallest dataset that still passes.'}},
  {id:'explain',place:WORK,when:s=>event(s,'passed'),concept:'Explaining a model',
    text:{y34:'I passed! Now tell me which two clues matter.',y56:'The test is passed. Can you explain it? Name the two clues that decide the family.',y78:'The model passes the held-out test. State which two features determine the class.'}},
  {id:'wrong-conclusion',place:WORK,when:s=>event(s,'wrong-conclusion'),concept:'Checking an explanation',
    text:{y34:'Not those two. Look again.',y56:'That explanation does not fit. Find two creatures that differ in one clue but share a family.',y78:'That hypothesis is not consistent with the data. Hold features fixed and vary one at a time.'}},
  {id:'untrained',place:WORK,when:s=>inCase(s)&&s.lastEvent?.type==='blocked'&&s.lastEvent.reason==='untrained',concept:'Training comes before testing',
    text:{y34:'I have not learned anything yet. Train me first.',y56:'I cannot predict before I am trained. Label some creatures, then press Train robot.',y78:'There is no model yet. Label examples and train before asking for predictions.'}},
  {id:'wrong-label',place:WORK,when:s=>inCase(s)&&s.lastEvent?.type==='labelled'&&s.lastEvent.correct===false,concept:'Wrong labels teach wrong patterns',
    text:{y34:'Are you sure? Look closely at that one again.',y56:'Something does not match. I will copy your labels, mistakes and all. Check that one again.',y78:'That label disagrees with the pattern in this family. Noisy labels pull a model away from the real rule.'},
    hint:{y34:'Compare it with the family files. What is the same?',y56:'Put two creatures from one family side by side. Which feature do they share?',y78:'Hold the other features fixed and look for the one that stays the same within a family.'}},
  {id:'stale',place:WORK,when:s=>!!bench(s).model&&isStale(bench(s)),concept:'A model only knows the data it was trained on',
    text:{y34:'Something changed. Train me again.',y56:'Your evidence or method changed, but I still remember the old training. Train me again.',y78:'The model is a snapshot of an earlier dataset or method. Retrain before you evaluate it.'}},
  {id:'seen-before',place:'test',when:s=>inCase(s)&&s.lastEvent?.type==='predicted'&&s.lastEvent.seenInTraining,concept:'Testing on training data proves little',
    text:{y34:'I have seen that one before! Try a new one.',y56:'That creature was one of my examples, so I might just be remembering it. Test me on a new one.',y78:'That is a training example. A correct answer there may be memorisation, not generalisation.'}},
  {id:'failed-labels',place:WORK,when:s=>event(s,'tested')&&mislabelled(s),concept:'Errors can come from wrong labels',
    text:{y34:'I got some wrong. Some of my examples may be in the wrong family.',
      y56:'Not yet. Some of my examples may be filed under the wrong family. Compare them with the family files.',
      y78:'Below the pass mark, and some training labels disagree with the family files. Audit the labels before adding data.'},
    hint:{y34:'Look at the family files again.',y56:'Check one family at a time against its file.',y78:'Compare the confusion table with your labels: consistent swaps point to misnamed classes.'}},
  {id:'failed-test',place:WORK,when:s=>event(s,'tested'),concept:'Errors show what the data is missing',
    text:{y34:'I got some wrong. I need better examples.',y56:'Not yet. Look at which ones I got wrong and add examples that would help.',y78:'Below the pass mark. Use the errors to decide which examples are missing or mislabelled.'},
    hint:{y34:'Give me examples from every family.',y56:'Check which feature I am using. If it is the wrong one, give me more varied examples.',y78:'Find which feature I relied on. If it is irrelevant, vary it within each family or switch it off.'}},
  {id:'one-family',place:WORK,when:s=>!!bench(s).model&&trainedOn(s)===1,concept:'A model can only answer with labels it has seen',
    text:{y34:'I only know one family. Everything looks like that one to me!',y56:'You have only taught me one family, so I will call every creature that. Show me the others.',y78:'With a single class in the training data, the model can only ever predict that class.'}},
  {id:'unbalanced',place:'training',when:s=>!!bench(s).model&&Math.max(...counts(s))>=3*Math.max(1,Math.min(...counts(s))),concept:'Balanced data',
    text:{y34:'One family has lots of examples. Another has hardly any.',y56:'My examples are lopsided. I may guess the big family too often.',y78:'Your classes are imbalanced, which can bias predictions towards the majority class.'}},
  {id:'muddled',place:WORK,when:s=>s.level==='laboratory'&&!bench(s).model,concept:'Data can be wrong and lopsided',
    text:{y34:'The old records are muddled. Check each one with the family files. One family is missing!',
      y56:'I found old records. Some are filed in the wrong family and one family is missing. Check them against the family files.',
      y78:'The inherited dataset has label noise, class imbalance and a missing class. Audit and repair it before you train.'}},
  {id:'disputed',place:WORK,when:s=>s.level==='caves'&&!bench(s).model,concept:'Conflicting labels',
    text:{y34:'Two witnesses do not agree. Check each one with the family files.',
      y56:'My records came from witnesses who disagree. Decide who is right before you train me.',
      y78:'The labels conflict and roughly half the first reports are wrong. Resolve them against the family files before training.'}},
  {id:'first-label',place:WORK,when:s=>bench(s).examples.length>0&&!bench(s).model,concept:'Labelled examples',
    text:{y34:'Good. Now label some more, then train me.',y56:'You have started collecting evidence. Label several creatures in every family, then train me.',y78:'Each labelled creature is a training example. Aim for several, varied, in every class.'}},
  {id:'one-island',place:WORK,when:s=>s.level==='islands'&&!!bench(s).model&&!s.explored.includes('islands'),concept:'Generalising needs varied data',
    text:{y34:'I only know one island. Sail further!',y56:'Everything I know comes from one island. Sail to the far island before you trust me.',y78:'The training data comes from a single location, so chance regularities may not hold elsewhere. Widen the sample.'}},
  {id:'collect',place:['academy','creature'],when:s=>s.collected.filter(id=>[...mission(s).pool,...mission(s).expedition??[]].some(c=>c.id===id)).length<3,concept:'Collecting data',
    text:{y34:'Walk up to a creature and scan it.',y56:'Explore and scan creatures. We need examples before I can learn anything.',y78:'Start by gathering data. Scan a range of creatures and note which features vary.'},
    hint:{y34:'Tap a creature to go to it.',y56:'You can also use the list of places at the side.',y78:'Variety now will help the model later.'}},
  {id:'champion',place:'hq',when:s=>s.completed.includes('final'),concept:'Training, testing and explaining',
    text:{y34:'You solved every case! Try the alien game.',y56:'All six cases are solved. Beat your best alien sorting score.',y78:'All six investigations are complete. Compare methods in your own categories.'}},
  {id:'welcome',place:'hq',when:s=>!s.completed.length,concept:'Machines learn from examples',
    text:{y34:'Hello, detective! I am your robot. Go to the Detective Academy.',y56:'Welcome, detective. I learn from examples, and right now I have none. Head to the Detective Academy.',y78:'Welcome. I am an untrained classifier with a good attitude. Start at the Detective Academy to give me labelled data.'}},
  {id:'next',place:'hq',when:always,concept:'Machines learn from examples',
    text:{y34:'Well done! Go to the next open gate.',y56:'Case closed. Travel to the next open gateway, or try the random alien challenge.',y78:'Case complete. Continue to the next open gateway, or test your speed on random aliens.'}},
  {id:'training',place:'training',when:always,concept:'Training',
    text:{y34:'Press Train robot so I can learn.',y56:'Check your evidence, then train me. If you change anything, train again.',y78:'Review class balance and variety before training. The model is fixed until you retrain.'},
    hint:{y34:'Every family needs examples.',y56:'Aim for at least four of each family.',y78:'Vary the features that you think do not matter.'}},
  {id:'test',place:'test',when:always,concept:'Testing on unseen data',
    text:{y34:'Pick a creature and ask me.',y56:'Try me on a creature, decide if I am right, then run the fair test.',y78:'Single tries show behaviour. The fixed held-out set gives a fair comparison between models.'}},
  {id:'notes',place:'notes',when:always,concept:'Recording findings',
    text:{y34:'Write what you found out.',y56:'Good detectives write down what they expected and what happened.',y78:'Record your hypothesis, the change you made and the measured result.'}},
  {id:'general',place:'any',when:always,concept:'Machines learn from examples',
    text:{y34:'I learn from the examples you show me.',y56:'I only know what your examples teach me.',y78:'A model reflects its training data, including its gaps.'}},
];
