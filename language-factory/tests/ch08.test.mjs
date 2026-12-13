import assert from 'node:assert/strict';
import * as d from '../js/content/levels/ch08/data.js';
const mods=await Promise.all(Array.from({length:10},(_,i)=>import(`../js/content/levels/ch08/l${String(i+1).padStart(2,'0')}.js`)));
for(const [i,m] of mods.entries()){assert.equal(m.default.id,`ch08-l${String(i+1).padStart(2,'0')}`);assert.equal(typeof m.default.mount,'function');assert.equal(typeof m.judge,'function');}
assert.ok(mods[0].judge({parts:d.CORRECT_ORDER}));assert.ok(!mods[0].judge({parts:[...d.CORRECT_ORDER].reverse()}));
assert.ok(mods[1].judge(d.CORRECT_ORDER));assert.ok(!mods[1].judge(['attention','feedForward','addNorm1','addNorm2']));
assert.ok(mods[2].judge(d.CORRECT_LINKS));assert.ok(!mods[2].judge({...d.CORRECT_LINKS,input:'addNorm2'}));
assert.ok(mods[3].judge({output:d.ONE.output,memory:d.ONE.output}));assert.ok(!mods[3].judge({output:d.X,memory:[]}));
assert.ok(mods[4].judge({layers:2,memory:d.MEMORY}));assert.ok(!mods[4].judge({layers:1,memory:d.MEMORY}));
assert.ok(mods[5].judge({parts:d.CORRECT_ORDER}));assert.ok(!mods[5].judge({parts:['attention','addNorm1','addNorm2']}));
assert.ok(mods[6].judge({parts:d.CORRECT_ORDER}));assert.ok(!mods[6].judge({parts:['feedForward','attention','addNorm1','addNorm2']}));
assert.ok(mods[7].judge({shortcut1:'input',shortcut2:'first-output',output:d.ONE.output}));assert.ok(!mods[7].judge({shortcut1:'attention',shortcut2:'first-output',output:d.ONE.output}));
assert.ok(mods[8].judge({attention:true,ffn:true,residual:true,normalise:true,heads:2,output:d.ONE.output}));assert.ok(!mods[8].judge({attention:true,ffn:true,residual:false,normalise:true,heads:2,output:d.ONE.output}));
assert.ok(mods[9].judge({attention:true,ffn:true,residual:true,normalise:true,heads:2,output:d.MEMORY,stacked:true,memoryOnBelt:true}));assert.ok(!mods[9].judge({attention:true,ffn:true,residual:true,normalise:true,heads:2,output:d.MEMORY,stacked:true,memoryOnBelt:false}));
assert.equal(d.ONE.output.length,d.X.length);assert.equal(d.MEMORY[0].length,4);assert.equal(d.CROSS_CHECK.heads.length,2);
console.log('Chapter 8: all 10 level judges and encoder engine checks passed');
