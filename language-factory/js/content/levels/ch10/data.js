import * as D from '../ch09/data.js';

export const SOURCE_TEXT = 'hello';
export const SOURCE_IDS = D.SRC_IDS;
export const ENCODER = D.MODEL.encode(SOURCE_IDS);
export const DECODER = D.MODEL.decode([D.IDS.bos,D.IDS.ahoy],ENCODER.memory);
export const GENERATION = D.MODEL.generate(SOURCE_IDS,{maxLen:4});
export const DECODER_LAYERS = DECODER.layers;
export const ATTENTION_LINKS = DECODER.layers.map((layer)=>({self:!!layer.self,cross:!!layer.cross,ffn:!!layer.ff}));
export const TOKENS = GENERATION.tokens.map((id)=>D.TOKENIZER.itos[id]);

export const judgeDepartments = (s) => s?.encoder==='read source' && s?.decoder==='write output' && s?.link==='encoder memory';
export const judgeTrace = (s) => s?.source==='hello' && s?.encoderRan===true && s?.decoderRan===true && s?.tokens?.length===3;
export const judgeDelivery = (s) => s?.layers===2 && Array.isArray(s?.crossLinks) && s.crossLinks.length===2 && s.crossLinks.every(Boolean) && s?.memoryRows===1;
export const judgeStart = (s) => s?.first==='<start>' && s?.generated==='ahoy';
export const judgeLoop = (s) => Array.isArray(s?.steps) && s.steps.length===2 && s.steps[0].input.length===1 && s.steps[1].input.length===2 && s.steps.every(x=>x.next);
export const judgeStop = (s) => s?.last==='<end>' && s?.stopped===true && s?.tokens?.at(-1)==='<end>';
export const judgeCable = (s) => s?.before===false && s?.after===true && s?.memoryUsed===true;
export const judgeRoles = (s) => s?.encoder==='source reader' && s?.decoder==='output writer' && s?.swapped===false;
export const judgeDesign = (s) => s?.encoder===true && s?.decoder===true && s?.memory===true && s?.decoderLayers===2 && s?.stopped===true;
export const judgeMastery = (s) => judgeDesign(s) && s?.source==='hello' && s?.output==='ahoy' && s?.modernNote===true;
