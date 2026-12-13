import { Tokenizer, MiniTransformer, causalMask, scaledDotProductAttention, decoderLayer } from '../../../engine/transformer.js';
import { identity, zeros, argmax } from '../../../engine/tensor.js';

export const WORDS = ['hello','ahoy','goodbye','we','learn'];
export const TOKENIZER = new Tokenizer(WORDS);
export const IDS = { bos:TOKENIZER.stoi.get('<start>'), eos:TOKENIZER.stoi.get('<end>'), hello:TOKENIZER.stoi.get('hello'), ahoy:TOKENIZER.stoi.get('ahoy'), goodbye:TOKENIZER.stoi.get('goodbye') };
const EMBEDDINGS = [
  [0,0,0,0], [0,0,1,0], [1,0,0,0], [0,0,0,1],
  [0,1,0,0], [0,0,1,0], [-1,0,0,0], [0,-1,0,0], [0,0,0,-1],
];
const I = identity(4), Z = zeros(4,4);
const zeroAttn = { heads:2, Wq:Z, Wk:Z, Wv:Z, Wo:Z };
const liveAttn = { heads:2, Wq:I, Wk:I, Wv:I, Wo:I };
const zeroFfn = { W1:zeros(4,4), b1:[0,0,0,0], W2:zeros(4,4), b2:[0,0,0,0] };
export const MODEL = new MiniTransformer({ tokenizer:TOKENIZER, dModel:4, heads:2, dff:4, encLayers:1, decLayers:2, seed:17, embeddingTable:EMBEDDINGS });
MODEL.encoder = [{ attn:zeroAttn, ffn:zeroFfn }];
MODEL.decoder = [
  { selfAttn:liveAttn, crossAttn:liveAttn, ffn:zeroFfn },
  { selfAttn:liveAttn, crossAttn:liveAttn, ffn:zeroFfn },
];
export const SRC_IDS = TOKENIZER.encode('hello');
export const ENCODER = MODEL.encode(SRC_IDS);
export const MEMORY = ENCODER.memory;

// Calibrate a tiny, deterministic demonstration decoder. Its task is hello -> ahoy -> <end>.
// The projection columns are derived from actual decoder states, not hard-coded logits.
const firstState = MODEL.decode([IDS.bos], MEMORY).states.at(-1);
const secondState = MODEL.decode([IDS.bos, IDS.ahoy], MEMORY).states.at(-1);
const outputProjection = zeros(4, TOKENIZER.size);
for (let i=0;i<4;i++) { outputProjection[i][IDS.ahoy] = firstState[i]; outputProjection[i][IDS.eos] = secondState[i]; }
MODEL.outProj = outputProjection;
export const FIRST_DECODE = MODEL.decode([IDS.bos], MEMORY);
export const FIRST_NEXT_ID = argmax(FIRST_DECODE.probs.at(-1));
export const GENERATED = MODEL.generate(SRC_IDS,{maxLen:4});

export const Q = [[1,0],[0,1],[1,1]];
export const K = [[1,0],[0,1],[1,1]];
export const V = [[1,0],[0,1],[1,1]];
export const CAUSAL_MASK = causalMask(3);
export const MASKED = scaledDotProductAttention(Q,K,V,CAUSAL_MASK);
export const UNMASKED = scaledDotProductAttention(Q,K,V);

const changedIds = [IDS.bos, IDS.hello, IDS.goodbye];
const originalIds = [IDS.bos, IDS.hello, IDS.ahoy];
const causalA = MODEL.decode(originalIds,MEMORY).states;
const causalB = MODEL.decode(changedIds,MEMORY).states;
const openA = MODEL.decode(originalIds,MEMORY,{noCausalMask:true}).states;
const openB = MODEL.decode(changedIds,MEMORY,{noCausalMask:true}).states;
export const CAUSALITY = {
  earlierSame: causalA.slice(0,2).every((r,i)=>r.every((v,j)=>Math.abs(v-causalB[i][j])<1e-8)),
  leakChangesEarlier: openA[0].some((v,j)=>Math.abs(v-openB[0][j])>1e-6),
};

export function crossRun(memory = MEMORY) { return MODEL.decode([IDS.bos,IDS.ahoy],memory); }
export const WITHOUT_MEMORY = MODEL.decode([IDS.bos,IDS.ahoy],null);
export const WITH_MEMORY = crossRun(MEMORY);
export const OTHER_MEMORY = crossRun([[0,0,0,0],[1,1,0,0]]);

export const judgeOrder = (s) => Array.isArray(s?.tokens) && s.tokens[0]==='<start>' && s.tokens.every((v,i)=>i===0||s.tokens[i-1]!== '<end>');
export const judgeMask = (m) => Array.isArray(m) && m.length===3 && m.every((r,i)=>r.every((v,j)=>j<=i?v===0:v===-Infinity));
export const judgeMasked = (s) => Array.isArray(s?.weights) && s.weights.length===3 && s.weights.every((r,i)=>r.every((v,j)=>j>i?v===0:Number.isFinite(v))) && s.weights.every(r=>Math.abs(r.reduce((a,b)=>a+b,0)-1)<1e-8);
export const judgeMemory = (s) => Array.isArray(s?.memory) && s.memory.length===1 && s?.cross?.heads?.length===2 && s.cross.heads.every(h=>h.weights.every(r=>Math.abs(r.reduce((a,b)=>a+b,0)-1)<1e-8));
export const judgeCrossWires = (s) => s?.query==='decoder states' && s?.keys==='encoder memory' && s?.values==='encoder memory' && s?.kind==='cross-attention';
export const judgeToken = (s) => s?.token==='ahoy' && s?.argmax===IDS.ahoy && s?.memoryUsed===true;
export const judgePeeking = (s) => s?.causalSame===true && s?.openChanges===true;
export const judgeDeaf = (s) => s?.withCross===true && s?.withoutCross===false && s?.memoryChangesOutput===true;
export const judgeDesign = (s) => s?.causal===true && s?.cross===true && s?.query==='decoder states' && s?.memory==='encoder memory' && s?.heads===2;
export const judgeMastery = (s) => judgeDesign(s) && s?.generated==='ahoy' && s?.stopped===true && s?.ran===true;
