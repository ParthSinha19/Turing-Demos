import assert from 'node:assert/strict';
import * as d from '../js/content/levels/ch10/data.js';
import * as c from '../js/content/levels/ch09/data.js';
const mods=await Promise.all(Array.from({length:10},(_,i)=>import(`../js/content/levels/ch10/l${String(i+1).padStart(2,'0')}.js`)));
for(const [i,m] of mods.entries()){assert.equal(m.default.id,`ch10-l${String(i+1).padStart(2,'0')}`);assert.equal(typeof m.default.mount,'function');assert.equal(typeof m.judge,'function');}
assert.ok(mods[0].judge({encoder:'read source',decoder:'write output',link:'encoder memory'}));assert.ok(!mods[0].judge({encoder:'write output',decoder:'read source',link:'encoder memory'}));
assert.ok(mods[1].judge({source:'hello',encoderRan:true,decoderRan:true,tokens:d.TOKENS}));assert.ok(!mods[1].judge({source:'hello',encoderRan:true,decoderRan:false,tokens:d.TOKENS}));
assert.ok(mods[2].judge({layers:2,crossLinks:[true,true],memoryRows:1}));assert.ok(!mods[2].judge({layers:2,crossLinks:[true,false],memoryRows:1}));
assert.ok(mods[3].judge({first:'<start>',generated:'ahoy'}));assert.ok(!mods[3].judge({first:'hello',generated:'ahoy'}));
assert.ok(mods[4].judge({steps:d.GENERATION.steps.map(s=>({input:s.input,next:c.TOKENIZER.itos[s.nextId]}))}));assert.ok(!mods[4].judge({steps:[{input:[2],next:'ahoy'}]}));
assert.ok(mods[5].judge({last:'<end>',stopped:true,tokens:d.TOKENS}));assert.ok(!mods[5].judge({last:'ahoy',stopped:false,tokens:['<start>','ahoy']}));
assert.ok(mods[6].judge({before:false,after:true,memoryUsed:true}));assert.ok(!mods[6].judge({before:false,after:false,memoryUsed:false}));
assert.ok(mods[7].judge({encoder:'source reader',decoder:'output writer',swapped:false}));assert.ok(!mods[7].judge({encoder:'output writer',decoder:'source reader',swapped:true}));
assert.ok(mods[8].judge({encoder:true,decoder:true,memory:true,decoderLayers:2,stopped:true}));assert.ok(!mods[8].judge({encoder:true,decoder:true,memory:false,decoderLayers:2,stopped:true}));
assert.ok(mods[9].judge({encoder:true,decoder:true,memory:true,decoderLayers:2,stopped:true,source:'hello',output:'ahoy',modernNote:true}));assert.ok(!mods[9].judge({encoder:true,decoder:true,memory:true,decoderLayers:2,stopped:true,source:'hello',output:'ahoy',modernNote:false}));
assert.equal(d.DECODER_LAYERS.length,2);assert.ok(d.ATTENTION_LINKS.every(x=>x.self&&x.cross&&x.ffn));assert.deepEqual(d.TOKENS,['<start>','ahoy','<end>']);
console.log('Chapter 10: all 10 level judges and complete Transformer checks passed');
