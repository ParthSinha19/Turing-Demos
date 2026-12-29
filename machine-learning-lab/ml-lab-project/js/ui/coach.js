// Guided walking tutorial: one instruction at a time, worked out from what the child has done.
import { signature, canSubmit } from '../core/mission.js';
import { ROOMS } from '../world/map.js';

const roomName = (id) => (id === 'board' ? 'Mission Board' : ROOMS.find((r) => r.id === id)?.name);

export function coachStep(ctx) {
  const p = ctx.progress, j = ctx.level === 'junior', at = ctx.station;
  if (p.done && at === 'notebook') return { text: 'This notebook keeps your discoveries, specimens and reports. The Cluster Garden and more missions open as you research. Tour complete!', finish: true };
  if (!at) {
    const to = ctx.next;
    return { text: to === 'board' && !p.briefed ? 'Welcome! Walk to the Mission Board in the middle. Click it, or use the arrow keys and press Enter.' : `Follow the glowing footprints to the ${roomName(to)}.`, sel: `[data-room="${to}"]` };
  }
  if (at === 'board') return { text: 'Every mission starts with a briefing. Read it, or press 🔊, then accept.', sel: '[data-act="accept"]' };
  if (at === 'discovery') {
    const n = (pre) => Object.keys(p.explored).filter((k) => k.startsWith(pre)).length;
    if (n('look:') < (j ? 3 : 4)) return { text: j ? 'Look before you teach! Tap three pictures.' : 'Open every card. Read the features before you trust a label.', sel: j ? '.spec' : '.shelf' };
    if (n(j ? 'group:' : 'feat:') < 2) return { text: j ? 'Now group them by colour, then by shape.' : 'Compare two features. Which one separates leaves from pebbles?', sel: '.toolbar' };
    return { text: 'Great looking. On to the Workshop!', sel: '[data-act="done"]' };
  }
  if (at === 'workshop') {
    const parts = ctx.parts(), prep = p.prep;
    if (!p.runs.length) {
      if (j && parts.box.some((r) => !prep.include.includes(r.id))) return { text: 'Drag each picture to its basket. ✅ Leaf in the leaf basket. ❌ Never a pebble in the leaf basket.', sel: '.baskets' };
      const bad = parts.box.find((r) => r.fault === 'mislabel' && !prep.labels[r.id]);
      if (!j && bad) return { text: 'One card has the WRONG label. Compare its features with its label and fix it.', sel: '.cards' };
      return { text: 'Your examples are ready. To the Training Chamber!', sel: '[data-act="ready"]' };
    }
    if (!p.crateOpen) return { text: 'Dot had never seen a brown leaf. Open the crate to get more kinds of example.', sel: '[data-act="crate"]' };
    const missing = parts.crate.filter((r) => !prep.include.includes(r.id));
    if (missing.length) return { text: j ? 'Sort the new pictures into baskets too.' : 'Add the new cards to the training data.', sel: j ? '.tray' : `[data-act="use"][data-id="${missing[0].id}"]` };
    return { text: 'Better examples! Teach Dot again.', sel: '[data-act="ready"]' };
  }
  if (at === 'training') return ctx.result() ? { text: 'This is the real question tree Dot built. Now test it on things it has never seen.', sel: '[data-act="test"]' } : { text: 'Press the button and watch Dot learn.', sel: '[data-act="train"]' };
  if (at === 'testing') {
    if (p.testedSig !== signature(p.prep)) return { text: 'Guess what Dot will say, then ask. These are brand new!', sel: '[data-act="one"]' };
    return { text: p.runs.length > 1 ? 'Compare the two results. Then go and file your report.' : 'A mistake is a clue, not a failure. Investigate it!', sel: '[data-act="investigate"]' };
  }
  if (at === 'investigate') {
    if (!p.cases.length) {
      if (!ctx.ui.sel) return { text: 'Tap the case file to open it.', sel: '.casefiles' };
      if (!ctx.ui.verdict) return { text: 'Why did it happen? Pick a theory. The evidence will be checked.', sel: '.causes' };
      return { text: 'Read the evidence, then file the case.', sel: '[data-act="file"]' };
    }
    if (canSubmit(ctx.mission, p).ok) return { text: 'You found the problem, fixed it and compared. Submit!', sel: '[data-act="submit"]' };
    return { text: 'Now fix the problem. Press Improve the machine.', sel: '[data-act="improve"]' };
  }
  return null;
}
