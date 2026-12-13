import assert from 'node:assert/strict';
import * as d from '../js/content/levels/ch09/data.js';
const mods=await Promise.all(Array.from({length:10},(_,i)=>import(`../js/content/levels/ch09/l${String(i+1).padStart(2,'0')}.js`)));
for(const [i,m] of mods.entries()){assert.equal(m.default.id,`ch09-l${String(i+1).padStart(2,'0')}`);assert.equal(typeof m.default.mount,'function');assert.equal(typeof m.judge,'function');}
assert.ok(mods[0].judge({tokens:['<start>','we','learn']}));assert.ok(!mods[0].judge({tokens:['we','<start>','learn']}));
assert.ok(mods[1].judge(d.CAUSAL_MASK));assert.ok(!mods[1].judge([[0,0,-Infinity],[0,0,-Infinity],[0,0,0]]));
assert.ok(mods[2].judge(d.MASKED));assert.ok(!mods[2].judge(d.UNMASKED));
assert.ok(mods[3].judge({memory:d.MEMORY,cross:d.WITH_MEMORY.layers[0].cross}));assert.ok(!mods[3].judge({memory:[],cross:null}));
assert.ok(mods[4].judge({query:'decoder states',keys:'encoder memory',values:'encoder memory',kind:'cross-attention'}));assert.ok(!mods[4].judge({query:'encoder memory',keys:'decoder states',values:'encoder memory',kind:'cross-attention'}));
assert.ok(mods[5].judge({token:d.TOKENIZER.itos[d.FIRST_NEXT_ID],argmax:d.FIRST_NEXT_ID,memoryUsed:true}));assert.ok(!mods[5].judge({token:'hello',argmax:d.IDS.hello,memoryUsed:true}));
assert.ok(mods[6].judge({causalSame:d.CAUSALITY.earlierSame,openChanges:d.CAUSALITY.leakChangesEarlier}));assert.ok(!mods[6].judge({causalSame:false,openChanges:false}));
const memoryChanges=d.WITH_MEMORY.states.some((r,i)=>r.some((v,j)=>Math.abs(v-d.OTHER_MEMORY.states[i][j])>1e-6));
assert.ok(mods[7].judge({withCross:!!d.WITH_MEMORY.layers[0].cross,withoutCross:!!d.WITHOUT_MEMORY.layers[0].cross,memoryChangesOutput:memoryChanges}));assert.ok(!mods[7].judge({withCross:false,withoutCross:false,memoryChangesOutput:false}));
assert.ok(mods[8].judge({causal:true,cross:true,query:'decoder states',memory:'encoder memory',heads:2}));assert.ok(!mods[8].judge({causal:false,cross:true,query:'decoder states',memory:'encoder memory',heads:2}));
assert.ok(mods[9].judge({causal:true,cross:true,query:'decoder states',memory:'encoder memory',heads:2,generated:'ahoy',stopped:true,ran:true}));assert.ok(!mods[9].judge({causal:true,cross:false,query:'decoder states',memory:'encoder memory',heads:2,generated:'ahoy',stopped:true,ran:true}));
assert.deepEqual(d.GENERATED.tokens,[d.IDS.bos,d.IDS.ahoy,d.IDS.eos]);assert.equal(d.TOKENIZER.decode(d.GENERATED.tokens),'ahoy');assert.equal(d.CAUSALITY.earlierSame,true);assert.equal(d.CAUSALITY.leakChangesEarlier,true);
console.log('Chapter 9: all 10 level judges, causal masking and designed decoder generation checks passed');
