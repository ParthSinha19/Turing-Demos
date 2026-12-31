import type {GameState,Scope} from '../game/store';
import {LINES,clueNow,type HelperLine,type Place} from './lines';

export * from './explain';
export {LINES,type HelperLine,type Place};

const fits=(line:HelperLine,place:Place)=>line.place==='any'||(Array.isArray(line.place)?line.place.includes(place):line.place===place);

export function selectLine(state:GameState,place:Place,scope:Scope='academy'):HelperLine{
  const line=LINES.find(l=>!!l.sandbox===(scope==='sandbox')&&fits(l,place)&&l.when(state))!;
  if(line.id!=='failed-test')return line;
  const clue=clueNow(state);
  if(!clue)return line;
  const add=(band:keyof HelperLine['text'])=>`${line.text[band]} I decided by looking at ${clue}.`;
  return {...line,text:{y34:add('y34'),y56:add('y56'),y78:add('y78')}};
}
