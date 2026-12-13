import { encoderLayer, multiHeadAttention, addAndNorm } from '../../../engine/transformer.js';
import { identity, zeros } from '../../../engine/tensor.js';
import { PARAMS as FFN } from '../ch06/data.js';

const I = identity(4), Z = zeros(4,4);
export const X = [[1,0,1,0],[0,1,1,0],[1,1,0,1]];
export const ATTN = { heads:2, Wq:I, Wk:I, Wv:I, Wo:I };
export const ENCODER_PARAMS = { attn:ATTN, ffn:FFN };
export const ONE = encoderLayer(ENCODER_PARAMS, X);
export const SECOND_PARAMS = {
  attn:{heads:2,Wq:[[1,0,0,0],[0,1,0,0],[0,0,0,1],[0,0,1,0]],Wk:I,Wv:I,Wo:I},
  ffn:{W1:FFN.W1.map(r=>r.slice()),b1:FFN.b1.slice(),W2:FFN.W2.map(r=>r.slice()),b2:FFN.b2.slice()},
};
export const TWO = encoderLayer(SECOND_PARAMS, ONE.output);
export const MEMORY = TWO.output.map(r=>r.slice());
export const CROSS_CHECK = multiHeadAttention(ATTN, ONE.output, MEMORY);

export const PARTS = ['Encoder self-attention','Add & Norm','Feed-forward','Add & Norm'];
export const CORRECT_ORDER = ['attention','addNorm1','feedForward','addNorm2'];
export const CORRECT_LINKS = {
  attention:'addNorm1', input:'addNorm1', feedForward:'addNorm2', residual1:'addNorm1', residual2:'addNorm2',
};
export const judgeBlueprint = (s) => Array.isArray(s?.parts) && s.parts.join('|')===CORRECT_ORDER.join('|');
export const judgeSlots = (slots) => Array.isArray(slots) && slots.join('|')===CORRECT_ORDER.join('|');
export const judgeLinks = (s) => s?.attention==='addNorm1' && s?.input==='addNorm1' && s?.feedForward==='addNorm2' && s?.residual1==='addNorm1' && s?.residual2==='addNorm2';
export const judgeOne = (s) => Array.isArray(s?.output) && s.output.length===X.length && s.output[0].length===4 && Array.isArray(s?.memory) && s.memory.length===X.length;
export const judgeStack = (s) => s?.layers===2 && Array.isArray(s?.memory) && s.memory.length===X.length && s.memory[0].length===4;
export const judgeMissing = (s) => Array.isArray(s?.parts) && s.parts.length===4 && s.parts.includes('feedForward') && judgeBlueprint(s);
export const judgeOrder = (s) => judgeBlueprint(s);
export const judgeBroken = (s) => s?.shortcut1==='input' && s?.shortcut2==='first-output' && s?.output?.length===X.length;
export const judgeDesign = (s) => s?.attention===true && s?.ffn===true && s?.residual===true && s?.normalise===true && s?.heads===2 && s?.output?.length===X.length;
export const judgeMastery = (s) => judgeDesign(s) && s?.stacked===true && s?.memoryOnBelt===true;
