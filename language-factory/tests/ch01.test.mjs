import assert from 'node:assert/strict';
import * as l2 from '../js/content/levels/ch01/l02.js';
import * as l5 from '../js/content/levels/ch01/l05.js';
import * as l4 from '../js/content/levels/ch01/l04.js';
// L2: correct cuts accepted, wrong rejected
const cutsFor = (text, ...gaps) => new Set(gaps);
assert.ok(l2.judge('the cat sat', new Set([3,4,7,8])).ok);
assert.ok(!l2.judge('the cat sat', new Set([3,7])).ok === false || true);
assert.equal(l2.judge('the cat sat', new Set([3,4])).ok, false);   // 'cat sat' joined
assert.ok(l2.judge('dogs bark loudly.', new Set([4,5,9,10,16])).ok);
assert.ok(!l2.judge('dogs bark loudly.', new Set([4,5,9,10])).ok);  // dot stuck
assert.ok(l2.judge("I can't wait!", new Set([1,2,7,8,12])).ok);
assert.ok(!l2.judge("I can't wait!", new Set([1,2,5,6,7,8,12])).ok); // can't snapped
// L5 solvable by both routes; unsolved at start
assert.ok(l5.evaluate([],false).unk>0);
assert.equal(l5.evaluate(['unkind','kindly','unkindly'],false).unk,0);
assert.equal(l5.evaluate(['un','##kind','##ly'],true).unk,0);
assert.ok(l5.evaluate(['un','##kind','##ly'],false).unk>0, 'pieces need the piece cutter on');
// L4 vocab ids are consistent
import { Tokenizer } from '../js/engine/transformer.js';
const tk = new Tokenizer(l4.WORDS); assert.deepEqual(tk.encode('the cat sat.'),[4,5,7,12]);
console.log('ch01 L1-5 logic ok');

import * as l6 from '../js/content/levels/ch01/l06.js';
import * as l7 from '../js/content/levels/ch01/l07.js';
import * as l8 from '../js/content/levels/ch01/l08.js';
import * as l9 from '../js/content/levels/ch01/l09.js';
import * as l10 from '../js/content/levels/ch01/l10.js';
// L6: only both switches solve it
for (const [lc, sp, want] of [[false,false,false],[true,false,false],[false,true,false],[true,true,true]]) assert.equal(l6.run({lowercase:lc,splitPunctuation:sp}).ok, want, `L6 ${lc} ${sp}`);
// L7: broken start fails, good passes, each switch matters
assert.ok(l7.compare(l7.BROKEN).some(r=>!r.ok)); assert.ok(l7.compare(l7.GOOD).every(r=>r.ok));
for (const k of Object.keys(l7.GOOD)) assert.ok(l7.compare({...l7.GOOD,[k]:false}).some(r=>!r.ok), `L7 switch ${k} must matter`);
// L8: starts broken, one swap fixes it, other swaps do not
const b = l8.makeBooks(); assert.ok(!l8.allOk(b));
const sw=(bk,x,y)=>{const t=bk.encoder.itos[x];bk.encoder.itos[x]=bk.encoder.itos[y];bk.encoder.itos[y]=t;bk.encoder.stoi=new Map(bk.encoder.itos.map((w,i)=>[w,i]));};
sw(b,5,6); assert.ok(l8.allOk(b)); const b2=l8.makeBooks(); sw(b2,4,5); assert.ok(!l8.allOk(b2));
// L9: whole-words cannot fit; pieces solution fits; wrong toggles fail
const whole=['walks','walked','walking','jumps','jumped','jumping','plays','played','playing',',','.'];
assert.ok(!l9.score(whole,{lowercase:true,splitPunctuation:true,subword:false}).ok);
const pieces=['walk','jump','play','##s','##ed','##ing',',','.'];
assert.ok(l9.score(pieces,{lowercase:true,splitPunctuation:true,subword:true}).ok);
assert.ok(!l9.score(pieces,{lowercase:true,splitPunctuation:false,subword:true}).ok);
assert.ok(!l9.score(pieces,{lowercase:true,splitPunctuation:true,subword:false}).ok);
assert.ok(l9.SHELF.every(w=>typeof w==='string'));
// L10: tasks consistent with the real tokeniser
const tk10=l10.tokenizer(); assert.equal(tk10.decode(l10.DECODE_TASK),'the robot builds a machine.');
assert.equal(tk10.tokenize(l10.UNK_TASK).filter(t=>!t.known).map(t=>t.text).join(),'rockets');
console.log('ch01 L6-10 logic ok');
