import assert from 'node:assert/strict';
import { Tokenizer, MiniTransformer, causalMask, scaledDotProductAttention, positionalEncoding, multiHeadAttention, attentionWithOverrides } from '../js/engine/transformer.js';
import { layerNorm, softmaxRow, matmul, transpose } from '../js/engine/tensor.js';

const tok = new Tokenizer(['the','cat','sat','on','mat','.']);
// tokenisation
const t = tok.tokenize('The cat sat on the dog.');
assert.deepEqual(t.map(x=>x.text), ['the','cat','sat','on','the','dog','.']);
assert.equal(t[5].known, false); assert.equal(t[5].id, 1);
assert.equal(tok.decode(tok.encode('the cat sat .')), 'the cat sat.');

// softmax
const sm = softmaxRow([1,2,3]); assert.ok(Math.abs(sm.reduce((a,b)=>a+b)-1)<1e-12);
assert.deepEqual(softmaxRow([0,-Infinity]), [1,0]);
const cool = softmaxRow([1, 2], 0.5);
assert.ok(cool[1] > softmaxRow([1, 2])[1], 'lower temperature sharpens softmax');
assert.ok(Math.abs(cool.reduce((a,b)=>a+b,0)-1)<1e-12);

// attention matches manual maths
const Q=[[1,0],[0,1]],K=[[1,0],[0,1]],V=[[10,0],[0,10]];
const a = scaledDotProductAttention(Q,K,V);
const e=Math.exp(1/Math.SQRT2), w0=e/(e+1);
assert.ok(Math.abs(a.weights[0][0]-w0)<1e-12);
assert.ok(Math.abs(a.output[0][0]-10*w0)<1e-12);
const override = attentionWithOverrides(Q,K,V,{weightOverrides:[[0.75,0.25],[0.25,0.75]]});
assert.deepEqual(override.weights,[[0.75,0.25],[0.25,0.75]]);
assert.deepEqual(override.output,[[7.5,2.5],[2.5,7.5]]);
const maskedOverride = attentionWithOverrides(Q,K,V,{mask:causalMask(2),weightOverrides:[[0,1],[0.25,0.75]]});
assert.deepEqual(maskedOverride.weights[0],[1,0], 'overrides cannot reveal masked future tokens');

// causal mask: future weights exactly zero, rows sum to 1
const m = scaledDotProductAttention([[1,2],[3,1],[0,1]],[[1,0],[0,1],[1,1]],[[1,0],[0,1],[1,1]],causalMask(3));
assert.equal(m.weights[0][1],0); assert.equal(m.weights[0][2],0); assert.equal(m.weights[1][2],0);
assert.ok(Math.abs(m.weights[0][0]-1)<1e-12);

// positional encoding position 0
const pe = positionalEncoding(3,4); assert.deepEqual(pe[0],[0,1,0,1]);

// layer norm
const ln = layerNorm([[1,2,3,4]]); const mean=ln[0].reduce((a,b)=>a+b)/4; assert.ok(Math.abs(mean)<1e-9);

// model: determinism, shapes, causality of decoder, cross-attention uses memory
const model = new MiniTransformer({tokenizer:tok,dModel:8,heads:2,dff:16,encLayers:2,decLayers:2,seed:3});
const src = tok.encode('the cat sat on the mat .');
const enc = model.encode(src);
assert.equal(enc.memory.length, 7); assert.equal(enc.memory[0].length, 8);
const enc2 = new MiniTransformer({tokenizer:tok,dModel:8,heads:2,dff:16,encLayers:2,decLayers:2,seed:3}).encode(src);
assert.deepEqual(enc.memory, enc2.memory);
// encoder is position aware: shuffling words changes the memory of word 'cat'
const shuffled = model.encode(tok.encode('cat the sat on the mat .')).memory;
assert.notDeepEqual(shuffled[0], enc.memory[1]);
// without positions, shuffle gives permuted (same) outputs for same token inputs -> order blindness
const noPosA = model.encode(tok.encode('cat sat'),{usePosition:false}).memory;
const noPosB = model.encode(tok.encode('sat cat'),{usePosition:false}).memory;
noPosA[0].forEach((v,i)=>assert.ok(Math.abs(v-noPosB[1][i])<1e-9));
// decoder causality: changing a LATER token must not change earlier states
const BOS=2; const d1 = model.decode([BOS,4,5,6],enc.memory).states; const d2 = model.decode([BOS,4,5,7],enc.memory).states;
for (let i=0;i<3;i++) d1[i].forEach((v,j)=>assert.ok(Math.abs(v-d2[i][j])<1e-9));
const d3 = model.decode([BOS,4,5,6],enc.memory,{noCausalMask:true}).states;
const d4 = model.decode([BOS,4,5,7],enc.memory,{noCausalMask:true}).states;
assert.ok(d3[0].some((v,j)=>Math.abs(v-d4[0][j])>1e-6), 'without mask, past leaks from the future');
// cross attention depends on memory
const dm = model.decode([BOS,4],model.encode(tok.encode('mat .')).memory).states;
const dn = model.decode([BOS,4],enc.memory).states;
assert.ok(dm[1].some((v,j)=>Math.abs(v-dn[1][j])>1e-6));
// generate terminates and is deterministic
const g = model.generate(src,{maxLen:6}); assert.ok(g.tokens.length<=7); assert.deepEqual(g.tokens, model.generate(src,{maxLen:6}).tokens);
// head count validation
assert.throws(()=>new MiniTransformer({tokenizer:tok,dModel:7,heads:2}));
// multi-head concat dims
const mh = multiHeadAttention(model.encoder[0].attn, enc.memory, enc.memory);
assert.equal(mh.concat[0].length, 8); assert.equal(mh.heads.length, 2);
console.log('engine tests passed');

// subword + cutter options
const sw = new Tokenizer(['un','##happi','##ness','happy','.'],{subword:true});
const st = sw.tokenize('Unhappiness.'); assert.deepEqual(st.map(x=>x.text),['un','##happi','##ness','.']);
assert.equal(sw.decode(sw.encode('unhappiness.')),'unhappiness.');
assert.equal(new Tokenizer(['hello'],{splitPunctuation:false}).tokenize('hello!')[0].known,false);
assert.equal(new Tokenizer(['hello'],{lowercase:false}).tokenize('Hello')[0].known,false);
console.log('tokenizer option tests passed');
