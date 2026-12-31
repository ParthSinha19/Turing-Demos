import type {Quality} from '../game/store';

export type Level='low'|'medium'|'high';
export interface Device { cores?:number; memory?:number; coarse:boolean; }
export function resolveQuality(q:Quality,d:Device):Level{
  if(q!=='auto')return q;
  if((d.memory??8)<=4||(d.cores??8)<=4)return 'low';
  return (d.cores??0)>=8&&(d.memory??0)>=8&&!d.coarse?'high':'medium';
}
export const thisDevice=():Device=>({cores:navigator.hardwareConcurrency,memory:(navigator as {deviceMemory?:number}).deviceMemory,
  coarse:window.matchMedia?.('(pointer: coarse)').matches??false});
export const SETTINGS:Record<Level,{dpr:[number,number];shadows:boolean;scenery:number}>={
  low:{dpr:[1,1],shadows:false,scenery:40},
  medium:{dpr:[1,1.5],shadows:false,scenery:110},
  high:{dpr:[1,2],shadows:true,scenery:220},
};
