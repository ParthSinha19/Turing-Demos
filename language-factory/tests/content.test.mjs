import assert from 'node:assert/strict';
import { createRegistry, validateLevel } from '../js/core/registry.js';
import { registerAllContent } from '../js/content/index.js';

const registry = createRegistry();
registerAllContent(registry);
const campaign = registry.getCampaign('foundation');
assert.ok(campaign, 'foundation campaign is registered');
assert.equal(campaign.chapterIds.length, 10);

let loaded = 0;
for (const chapterId of campaign.chapterIds) {
  const chapter = registry.getChapter(chapterId);
  assert.ok(chapter, `${chapterId} chapter exists`);
  assert.equal(chapter.levelIds.length, 10, `${chapterId} has ten levels`);
  for (const levelId of chapter.levelIds) {
    assert.ok(registry.hasLevel(chapterId, levelId), `${chapterId}/${levelId} is registered`);
    const { level, error } = await registry.loadLevel(chapterId, levelId);
    assert.ok(level, `${chapterId}/${levelId} loads: ${error || ''}`);
    assert.deepEqual(validateLevel(level), [], `${chapterId}/${levelId} passes structural validation`);
    assert.equal(typeof level.mount, 'function');
    if (Number(chapterId.slice(2)) >= 2) {
      const mod = await import(`../js/content/levels/${chapterId}/${levelId}.js`);
      assert.equal(typeof mod.judge, 'function', `${chapterId}/${levelId} exports a pure judge function`);
    }
    loaded++;
  }
}
assert.equal(loaded, 100, 'Chapters 1–10 expose 100 loadable levels');
assert.equal(registry.warnings.length, 0, 'no warnings when loading Chapters 1–5');
console.log('Content registry: all 100 levels in Chapters 1–10 load and validate');
