import assert from 'node:assert/strict';
import * as d from '../js/content/levels/ch04/data.js';
import * as l1 from '../js/content/levels/ch04/l01.js';import * as l2 from '../js/content/levels/ch04/l02.js';import * as l3 from '../js/content/levels/ch04/l03.js';import * as l4 from '../js/content/levels/ch04/l04.js';import * as l5 from '../js/content/levels/ch04/l05.js';import * as l6 from '../js/content/levels/ch04/l06.js';import * as l7 from '../js/content/levels/ch04/l07.js';import * as l8 from '../js/content/levels/ch04/l08.js';import * as l9 from '../js/content/levels/ch04/l09.js';import * as l10 from '../js/content/levels/ch04/l10.js';
import { attentionWithOverrides, scaledDotProductAttention } from '../js/engine/transformer.js';
const modules=[l1,l2,l3,l4,l5,l6,l7,l8,l9,l10];for(const [i,m] of modules.entries()){assert.equal(m.default.id,`ch04-l${String(i+1).padStart(2,'0')}`);assert.equal(typeof m.default.mount,'function');assert.equal(typeof m.judge,'function');}
assert.ok(l1.judge({word:'cat'}));assert.ok(!l1.judge({word:'milk'}));
assert.ok(l2.judge({links:[['it','cat'],['drank','milk']]}));assert.ok(!l2.judge({links:[['it','milk'],['drank','cat']]}));
assert.ok(l3.judge({roles:{query:'question',key:'label',value:'content'}}));assert.ok(!l3.judge({roles:{query:'label',key:'question',value:'content'}}));
assert.ok(l4.judge({query:d.Q[6],key:d.K[1],scaled:3/Math.SQRT2}));assert.ok(!l4.judge({query:d.Q[6],key:d.K[1],scaled:3}));
assert.ok(l5.judge({weights:d.ATTENTION.weights[6]}));assert.ok(!l5.judge({weights:Array(9).fill(1/9)}));
const override=Array(9).fill(0);override[1]=.7;override[8]=.3;const out=attentionWithOverrides(d.Q,d.K,d.V,{weightOverrides:d.Q.map((_,i)=>i===6?override:null)}).output[6];assert.ok(l6.judge({weights:override,output:out}));assert.ok(!l6.judge({weights:override.map(v=>v*.5),output:out}));assert.ok(!l6.judge({weights:override,output:[999,999]}),'a plausible but incorrect output vector is rejected');
const fixedKeys=d.K.map(v=>v.slice());fixedKeys[1]=[3,0];assert.ok(l7.judge({query:d.Q,keys:fixedKeys}));assert.ok(!l7.judge({query:d.Q,keys:d.K.map(()=>[0,0])}));
assert.ok(l8.judge({factor:1/Math.SQRT2}));assert.ok(!l8.judge({factor:1}));
const pattern=Array(9).fill(0);pattern[1]=.55;pattern[4]=.15;pattern[8]=.3;assert.ok(l9.judge({weights:pattern}));pattern[1]=.2;assert.ok(!l9.judge({weights:pattern}));
assert.ok(l10.judge({predicted:'cat',faultFixed:true,weights:d.ATTENTION.weights[6]}));assert.ok(!l10.judge({predicted:'milk',faultFixed:true,weights:d.ATTENTION.weights[6]}));
const raw=scaledDotProductAttention(d.Q,d.K,d.V);assert.equal(raw.weights.length,9);assert.ok(Math.abs(raw.weights[6].reduce((a,b)=>a+b,0)-1)<1e-8);
console.log('Chapter 4: all 10 level judges and attention engine checks passed');
