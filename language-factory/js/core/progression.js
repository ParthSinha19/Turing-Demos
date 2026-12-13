// Progression rules, kept separate from content and from saving.
// Rule: chapter 1 is open. Completing ANY `unlockThreshold` levels of a chapter opens the next one.
// Once a chapter is open, all of its levels are playable, in any order, forever.

export const DEFAULT_RULES = { unlockThreshold: 3 };

export function createProgression(registry, save, rules = DEFAULT_RULES) {
  const threshold = (campaign) => campaign.unlockThreshold ?? rules.unlockThreshold;

  function isChapterUnlocked(campaignId, chapterId) {
    const campaign = registry.getCampaign(campaignId);
    if (!campaign) return false;
    const idx = campaign.chapterIds.indexOf(chapterId);
    if (idx < 0) return false;
    if (idx === 0) return true;
    if (save.state && save.state.settings && save.state.settings.teacherMode) return true; // optional classroom override
    const prev = campaign.chapterIds[idx - 1];
    // A chapter is unlocked if the previous one is unlocked AND enough of its levels are done.
    return isChapterUnlocked(campaignId, prev) && save.completedCount(campaignId, prev) >= threshold(campaign);
  }

  function isLevelPlayable(campaignId, chapterId, levelId) {
    const ch = registry.getChapter(chapterId);
    if (!ch || !isChapterUnlocked(campaignId, chapterId)) return false;
    return ch.levelIds.includes(levelId);
  }

  function chapterStatus(campaignId, chapterId) {
    const ch = registry.getChapter(chapterId);
    const campaign = registry.getCampaign(campaignId);
    const done = save.completedCount(campaignId, chapterId);
    const total = ch ? ch.levelIds.length : 0;
    return {
      unlocked: isChapterUnlocked(campaignId, chapterId),
      done, total,
      needed: threshold(campaign),
      mastered: total > 0 && done >= total,
    };
  }

  /** Call after completing a level; returns the chapter that this completion newly unlocked, if any. */
  function completeLevel(campaignId, chapterId, levelId, stars = 1) {
    const campaign = registry.getCampaign(campaignId);
    const nextBefore = nextChapterId(campaign, chapterId);
    const wasUnlocked = nextBefore ? isChapterUnlocked(campaignId, nextBefore) : true;
    save.completeLevel(campaignId, chapterId, levelId, stars);
    const nowUnlocked = nextBefore ? isChapterUnlocked(campaignId, nextBefore) : true;
    return !wasUnlocked && nowUnlocked ? nextBefore : null;
  }

  function nextChapterId(campaign, chapterId) {
    const i = campaign.chapterIds.indexOf(chapterId);
    return i >= 0 && i + 1 < campaign.chapterIds.length ? campaign.chapterIds[i + 1] : null;
  }

  return { isChapterUnlocked, isLevelPlayable, chapterStatus, completeLevel, nextChapterId: (c, ch) => nextChapterId(registry.getCampaign(c), ch) };
}
