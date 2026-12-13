import assert from 'node:assert/strict';
import * as d from '../js/content/levels/ch06/data.js';
const mods=await Promise.all(Array.from({length:10},(_,i)=>import(`../js/content/levels/ch06/l${String(i+1).padStart(2,'0')}.js`)));
for(const [i,m] of mods.entries()){assert.equal(m.default.id,`ch06-l${String(i+1).padStart(2,'0')}`);assert.equal(typeof m.default.mount,'function');assert.equal(typeof m.judge,'function');}
assert.ok(mods[0].judge({input:4,hidden:6,output:4}));assert.ok(!mods[0].judge({input:4,hidden:5,output:4}));
assert.ok(mods[1].judge(d.TOKEN_RESULT.hidden[0]));assert.ok(!mods[1].judge([0,0,0,0,0,0]));
assert.ok(mods[2].judge({input:-2,output:0}));assert.ok(!mods[2].judge({input:-2,output:-2}));
assert.ok(mods[3].judge({linear:true,gate:true,projected:true,output:d.TOKEN_RESULT.output[0]}));assert.ok(!mods[3].judge({linear:true,gate:false,projected:true,output:d.TOKEN_RESULT.output[0]}));
assert.ok(mods[4].judge({outputs:d.RESULT.output,sameWeights:true}));assert.ok(!mods[4].judge({outputs:d.RESULT.output.slice(1),sameWeights:true}));
assert.ok(mods[5].judge(6));assert.ok(!mods[5].judge(5));
assert.ok(mods[6].judge(d.LIVE_RESULT.hidden[0]));assert.ok(!mods[6].judge(d.DEAD_RESULT.hidden[0]));
assert.ok(mods[7].judge({input:4,w1Rows:4,w1Cols:6,w2Rows:6,w2Cols:4}));assert.ok(!mods[7].judge({input:4,w1Rows:4,w1Cols:6,w2Rows:5,w2Cols:4}));
assert.ok(mods[8].judge({width:6,input:4,output:4,active:4,result:d.RESULT.output[0]}));assert.ok(!mods[8].judge({width:6,input:4,output:4,active:2,result:d.RESULT.output[0]}));
assert.ok(mods[9].judge({input:4,hidden:6,output:4,ran:true,shared:true,relu:true}));assert.ok(!mods[9].judge({input:4,hidden:6,output:4,ran:true,shared:false,relu:true}));
assert.equal(d.RESULT.hidden[0].length,6);assert.equal(d.RESULT.output[0].length,4);assert.ok(d.TOKEN_RESULT.hidden[0].some(v=>v===0));
console.log('Chapter 6: all 10 level judges and feed-forward engine checks passed');
