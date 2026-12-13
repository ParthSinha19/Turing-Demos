import assert from 'node:assert/strict';
import * as d from '../js/content/levels/ch05/data.js';
import * as l1 from '../js/content/levels/ch05/l01.js';import * as l2 from '../js/content/levels/ch05/l02.js';import * as l3 from '../js/content/levels/ch05/l03.js';import * as l4 from '../js/content/levels/ch05/l04.js';import * as l5 from '../js/content/levels/ch05/l05.js';import * as l6 from '../js/content/levels/ch05/l06.js';import * as l7 from '../js/content/levels/ch05/l07.js';import * as l8 from '../js/content/levels/ch05/l08.js';import * as l9 from '../js/content/levels/ch05/l09.js';import * as l10 from '../js/content/levels/ch05/l10.js';
import { concatCols } from '../js/engine/tensor.js';
const modules=[l1,l2,l3,l4,l5,l6,l7,l8,l9,l10];for(const [i,m] of modules.entries()){assert.equal(m.default.id,`ch05-l${String(i+1).padStart(2,'0')}`);assert.equal(typeof m.default.mount,'function');assert.equal(typeof m.judge,'function');}
assert.ok(l1.judge({roles:['subject','object']}));assert.ok(!l1.judge({roles:['subject']}));
const roles={head0:'subject',head1:'object'};assert.ok(l2.judge(roles));assert.ok(!l2.judge({head0:'subject',head1:'subject'}));
assert.ok(l3.judge(d.RESULT));assert.ok(!l3.judge({heads:[]}));
const joined=concatCols(d.RESULT.heads.map(h=>h.output));assert.ok(l4.judge(joined));assert.ok(!l4.judge([]));
assert.ok(l5.judge({output:d.RESULT.output,concat:d.RESULT.concat}));assert.ok(!l5.judge({output:d.RESULT.concat,concat:d.RESULT.concat}));
for(const n of [1,2,4])assert.ok(l6.judge(n));assert.ok(!l6.judge(3));
assert.ok(l7.judge({disabled:[]}));assert.ok(!l7.judge({disabled:[1]}));
assert.ok(!l8.judge({headA:d.DUPLICATE_RESULT.heads[0].output[0],headB:d.DUPLICATE_RESULT.heads[1].output[0]}));assert.ok(l8.judge({headA:d.RESULT.heads[0].output[0],headB:d.RESULT.heads[1].output[0]}));
assert.ok(l9.judge(roles));assert.ok(!l9.judge({head0:'object',head1:'subject'}));
assert.ok(l10.judge({...roles,ran:true,joined:true,projected:true}));assert.ok(!l10.judge({...roles,ran:true,joined:false,projected:true}));
console.log('Chapter 5: all 10 level judges and multi-head engine checks passed');
