import assert from 'node:assert/strict';
import * as d from '../js/content/levels/ch07/data.js';
const mods=await Promise.all(Array.from({length:10},(_,i)=>import(`../js/content/levels/ch07/l${String(i+1).padStart(2,'0')}.js`)));
for(const [i,m] of mods.entries()){assert.equal(m.default.id,`ch07-l${String(i+1).padStart(2,'0')}`);assert.equal(typeof m.default.mount,'function');assert.equal(typeof m.judge,'function');}
assert.ok(mods[0].judge({layers:6,startMagnitude:d.VANISHING.startMagnitude,endMagnitude:d.VANISHING.endMagnitude}));assert.ok(!mods[0].judge({layers:6,startMagnitude:1,endMagnitude:2}));
assert.ok(mods[1].judge({residual:true,output:d.PRESERVED.output}));assert.ok(!mods[1].judge({residual:false,output:d.VANISHING.output}));
assert.ok(mods[2].judge({result:d.ADDED}));assert.ok(!mods[2].judge({result:d.X}));
const n=d.NORMALISED.output[0],mean=n.reduce((a,b)=>a+b,0)/n.length,variance=n.reduce((a,b)=>a+(b-mean)**2,0)/n.length;
assert.ok(mods[3].judge({output:n,mean,variance}));assert.ok(!mods[3].judge({output:d.ADDED[0],mean:2.5,variance:1.25}));
assert.ok(mods[4].judge({addFirst:true,normSecond:true,output:d.NORMALISED.output}));assert.ok(!mods[4].judge({addFirst:false,normSecond:true,output:d.ADDED}));
const stable=d.runStack(6,{residual:true,normalise:true,subFactor:.75});assert.ok(mods[5].judge({layers:6,residual:true,normalise:true,output:stable.output}));assert.ok(!mods[5].judge({layers:6,residual:false,normalise:true,output:stable.output}));
assert.ok(mods[6].judge({residual:true,normalise:false,startMagnitude:d.PRESERVED.startMagnitude,endMagnitude:d.PRESERVED.endMagnitude}));assert.ok(!mods[6].judge({residual:false,normalise:false,startMagnitude:d.VANISHING.startMagnitude,endMagnitude:d.VANISHING.endMagnitude}));
const v=d.STABLE.output[0],m=v.reduce((a,b)=>a+b,0)/v.length,varr=v.reduce((a,b)=>a+(b-m)**2,0)/v.length;assert.ok(mods[7].judge({normalise:true,variance:varr}));assert.ok(!mods[7].judge({normalise:false,variance:1.8}));
assert.ok(mods[8].judge({residual:true,normalise:true,layers:4,computed:true}));assert.ok(!mods[8].judge({residual:true,normalise:false,layers:4,computed:true}));
assert.ok(mods[9].judge({layers:6,residual:true,normalise:true,output:stable.output,checkedResidual:true,checkedNorm:true}));assert.ok(!mods[9].judge({layers:6,residual:true,normalise:false,output:stable.output,checkedResidual:true,checkedNorm:true}));
assert.ok(d.VANISHING.endMagnitude<d.VANISHING.startMagnitude);assert.ok(Math.abs(varr-1)<1e-4);
console.log('Chapter 7: all 10 level judges and Add & Norm engine checks passed');
