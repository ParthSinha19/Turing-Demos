import assert from 'node:assert/strict';
import { createRegistry, validateLevel } from '../js/core/registry.js';
import { createSave } from '../js/core/save.js';
import { createProgression } from '../js/core/progression.js';
import foundation from '../js/content/campaigns/foundation.js';
import * as fs from 'node:fs';

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k,v)=>m.set(k,v), removeItem: k=>m.delete(k) }; };
const reg = createRegistry();
reg.registerCampaign(foundation);
const ids = ['ch01','ch02','ch03','ch04','ch05','ch06','ch07','ch08','ch09','ch10'];
const lv = Array.from({length:10},(_, i)=>'l'+String(i+1).padStart(2,'0'));
for (const id of ids) reg.registerChapter({ id, levelIds: lv });

const storage = mem();
let save = createSave(storage);
const prog = createProgression(reg, save);

assert.ok(prog.isChapterUnlocked('foundation','ch01'));
assert.ok(!prog.isChapterUnlocked('foundation','ch02'));
assert.ok(prog.isLevelPlayable('foundation','ch01','l10'), 'all ch1 levels open from the start');
assert.ok(!prog.isLevelPlayable('foundation','ch02','l01'));
// any 3 levels (not necessarily the first 3)
assert.equal(prog.completeLevel('foundation','ch01','l10'), null);
assert.equal(prog.completeLevel('foundation','ch01','l04'), null);
assert.equal(prog.completeLevel('foundation','ch01','l07',3), 'ch02', 'third completion unlocks ch02');
assert.ok(prog.isLevelPlayable('foundation','ch02','l10'), 'all ch2 levels open once unlocked');
assert.ok(!prog.isChapterUnlocked('foundation','ch03'));
// replaying does not double count
prog.completeLevel('foundation','ch01','l07',1);
assert.equal(save.completedCount('foundation','ch01'), 3);
assert.equal(save.levelRecord('foundation','ch01','l07').stars, 3, 'best stars kept');
// chain: ch3 needs 3 in ch2
['l01','l02'].forEach(l=>prog.completeLevel('foundation','ch02',l));
assert.equal(prog.completeLevel('foundation','ch02','l09'),'ch03');
// persistence
const save2 = createSave(storage);
assert.equal(save2.completedCount('foundation','ch01'), 3);
assert.ok(createProgression(reg, save2).isChapterUnlocked('foundation','ch03'));
// previous chapters stay accessible
assert.ok(prog.isLevelPlayable('foundation','ch01','l01'));
// corrupt save falls back to blank
const bad = mem(); bad.setItem('language-factory-save','{not json'); assert.equal(createSave(bad).completedCount('foundation','ch01'),0);
// unknown chapter / invalid defs never throw
assert.ok(!prog.isChapterUnlocked('nope','ch01')); reg.registerChapter(null); reg.registerCampaign({});
// loadLevel placeholders
const r = await reg.loadLevel('ch01','l01'); assert.equal(r.level,null); assert.ok(r.error);
reg.registerLevel('ch01','bad',()=>({id:'x'})); assert.equal((await reg.loadLevel('ch01','bad')).level,null);
reg.registerLevel('ch01','boom',()=>{throw new Error('x')}); assert.equal((await reg.loadLevel('ch01','boom')).level,null);
assert.deepEqual(validateLevel({id:'a',title:'t',briefing:{story:'s'},mount(){}}),[]);
// every chapter file is data-valid and levelIds count = 10
for (const f of fs.readdirSync('js/content/chapters')) { const c=(await import('../js/content/chapters/'+f)).default; assert.equal(c.levelIds.length,10); assert.equal(c.levelTitles.length,10); }
console.log('progression tests passed');
