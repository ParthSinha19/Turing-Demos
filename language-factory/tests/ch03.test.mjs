import assert from 'node:assert/strict';
import * as d from '../js/content/levels/ch03/data.js';
import * as l1 from '../js/content/levels/ch03/l01.js';import * as l2 from '../js/content/levels/ch03/l02.js';import * as l3 from '../js/content/levels/ch03/l03.js';import * as l4 from '../js/content/levels/ch03/l04.js';import * as l5 from '../js/content/levels/ch03/l05.js';import * as l6 from '../js/content/levels/ch03/l06.js';import * as l7 from '../js/content/levels/ch03/l07.js';import * as l8 from '../js/content/levels/ch03/l08.js';import * as l9 from '../js/content/levels/ch03/l09.js';import * as l10 from '../js/content/levels/ch03/l10.js';
const modules=[l1,l2,l3,l4,l5,l6,l7,l8,l9,l10];for(const [i,m] of modules.entries()){assert.equal(m.default.id,`ch03-l${String(i+1).padStart(2,'0')}`);assert.equal(typeof m.default.mount,'function');assert.equal(typeof m.judge,'function');}
assert.ok(l1.judge({order:['Dog','Bites','Man']}));assert.ok(!l1.judge({order:['Man','Bites','Dog']}));
assert.ok(l2.judge({positions:[0,1,2,3]}));assert.ok(!l2.judge({positions:[0,2,2,3]}));
const pe=d.PE(3,4);assert.ok(l3.judge({stamps:pe}));assert.ok(!l3.judge({stamps:[pe[0],pe[0],pe[0]]}));
assert.ok(l4.judge({dimensions:4}));assert.ok(!l4.judge({dimensions:2}));
assert.ok(l5.judge({position:1,sum:d.expectedSum(1)}));assert.ok(!l5.judge({position:1,sum:d.baseVector}));
assert.ok(l6.judge({near:[0,1],far:[0,5]}));assert.ok(!l6.judge({near:[0,5],far:[0,1]}));
const experiment=d.shuffledInputExperiment();assert.ok(experiment.sameWithoutPosition&&experiment.differentWithPosition);assert.ok(l7.judge({usePosition:true,...experiment}));assert.ok(!l7.judge({usePosition:false,...experiment}));
assert.ok(l8.judge({stamps:[0,1,2,3]}));assert.ok(!l8.judge({stamps:[0,3,2,1]}));
assert.ok(l9.judge({dimensions:4}));assert.ok(!l9.judge({dimensions:2}));
assert.ok(l10.judge({usePosition:true,orderFixed:true,dimensions:4}));assert.ok(!l10.judge({usePosition:false,orderFixed:true,dimensions:4}));
console.log('Chapter 3: all 10 level judges and real positional-encoding checks passed');
