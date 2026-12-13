// THE ONE PLACE where content is registered. No folder scanning: GitHub Pages cannot list directories.
// Levels are registered as lazy loaders (dynamic import) so only the level being played is downloaded.
import foundation from './campaigns/foundation.js';
import ch01 from './chapters/ch01.js';
import ch02 from './chapters/ch02.js';
import ch03 from './chapters/ch03.js';
import ch04 from './chapters/ch04.js';
import ch05 from './chapters/ch05.js';
import ch06 from './chapters/ch06.js';
import ch07 from './chapters/ch07.js';
import ch08 from './chapters/ch08.js';
import ch09 from './chapters/ch09.js';
import ch10 from './chapters/ch10.js';

const CHAPTERS = [ch01, ch02, ch03, ch04, ch05, ch06, ch07, ch08, ch09, ch10];

/** Levels that exist. A level listed in a chapter but missing here shows as "being built" (never crashes). */
const LEVELS = {
  ch01: {
    l01: () => import('./levels/ch01/l01.js'),
    l02: () => import('./levels/ch01/l02.js'),
    l03: () => import('./levels/ch01/l03.js'),
    l04: () => import('./levels/ch01/l04.js'),
    l05: () => import('./levels/ch01/l05.js'),
    l06: () => import('./levels/ch01/l06.js'),
    l07: () => import('./levels/ch01/l07.js'),
    l08: () => import('./levels/ch01/l08.js'),
    l09: () => import('./levels/ch01/l09.js'),
    l10: () => import('./levels/ch01/l10.js'),
  },
  ch02: {
    l01: () => import('./levels/ch02/l01.js'),
    l02: () => import('./levels/ch02/l02.js'),
    l03: () => import('./levels/ch02/l03.js'),
    l04: () => import('./levels/ch02/l04.js'),
    l05: () => import('./levels/ch02/l05.js'),
    l06: () => import('./levels/ch02/l06.js'),
    l07: () => import('./levels/ch02/l07.js'),
    l08: () => import('./levels/ch02/l08.js'),
    l09: () => import('./levels/ch02/l09.js'),
    l10: () => import('./levels/ch02/l10.js'),
  },
  ch03: {
    l01: () => import('./levels/ch03/l01.js'),
    l02: () => import('./levels/ch03/l02.js'),
    l03: () => import('./levels/ch03/l03.js'),
    l04: () => import('./levels/ch03/l04.js'),
    l05: () => import('./levels/ch03/l05.js'),
    l06: () => import('./levels/ch03/l06.js'),
    l07: () => import('./levels/ch03/l07.js'),
    l08: () => import('./levels/ch03/l08.js'),
    l09: () => import('./levels/ch03/l09.js'),
    l10: () => import('./levels/ch03/l10.js'),
  },
  ch04: {
    l01: () => import('./levels/ch04/l01.js'),
    l02: () => import('./levels/ch04/l02.js'),
    l03: () => import('./levels/ch04/l03.js'),
    l04: () => import('./levels/ch04/l04.js'),
    l05: () => import('./levels/ch04/l05.js'),
    l06: () => import('./levels/ch04/l06.js'),
    l07: () => import('./levels/ch04/l07.js'),
    l08: () => import('./levels/ch04/l08.js'),
    l09: () => import('./levels/ch04/l09.js'),
    l10: () => import('./levels/ch04/l10.js'),
  },
  ch05: {
    l01: () => import('./levels/ch05/l01.js'),
    l02: () => import('./levels/ch05/l02.js'),
    l03: () => import('./levels/ch05/l03.js'),
    l04: () => import('./levels/ch05/l04.js'),
    l05: () => import('./levels/ch05/l05.js'),
    l06: () => import('./levels/ch05/l06.js'),
    l07: () => import('./levels/ch05/l07.js'),
    l08: () => import('./levels/ch05/l08.js'),
    l09: () => import('./levels/ch05/l09.js'),
    l10: () => import('./levels/ch05/l10.js'),
  },
  ch06: {
    l01: () => import('./levels/ch06/l01.js'), l02: () => import('./levels/ch06/l02.js'),
    l03: () => import('./levels/ch06/l03.js'), l04: () => import('./levels/ch06/l04.js'),
    l05: () => import('./levels/ch06/l05.js'), l06: () => import('./levels/ch06/l06.js'),
    l07: () => import('./levels/ch06/l07.js'), l08: () => import('./levels/ch06/l08.js'),
    l09: () => import('./levels/ch06/l09.js'), l10: () => import('./levels/ch06/l10.js'),
  },
  ch07: {
    l01: () => import('./levels/ch07/l01.js'), l02: () => import('./levels/ch07/l02.js'),
    l03: () => import('./levels/ch07/l03.js'), l04: () => import('./levels/ch07/l04.js'),
    l05: () => import('./levels/ch07/l05.js'), l06: () => import('./levels/ch07/l06.js'),
    l07: () => import('./levels/ch07/l07.js'), l08: () => import('./levels/ch07/l08.js'),
    l09: () => import('./levels/ch07/l09.js'), l10: () => import('./levels/ch07/l10.js'),
  },
  ch08: {
    l01: () => import('./levels/ch08/l01.js'), l02: () => import('./levels/ch08/l02.js'),
    l03: () => import('./levels/ch08/l03.js'), l04: () => import('./levels/ch08/l04.js'),
    l05: () => import('./levels/ch08/l05.js'), l06: () => import('./levels/ch08/l06.js'),
    l07: () => import('./levels/ch08/l07.js'), l08: () => import('./levels/ch08/l08.js'),
    l09: () => import('./levels/ch08/l09.js'), l10: () => import('./levels/ch08/l10.js'),
  },
  ch09: {
    l01: () => import('./levels/ch09/l01.js'), l02: () => import('./levels/ch09/l02.js'),
    l03: () => import('./levels/ch09/l03.js'), l04: () => import('./levels/ch09/l04.js'),
    l05: () => import('./levels/ch09/l05.js'), l06: () => import('./levels/ch09/l06.js'),
    l07: () => import('./levels/ch09/l07.js'), l08: () => import('./levels/ch09/l08.js'),
    l09: () => import('./levels/ch09/l09.js'), l10: () => import('./levels/ch09/l10.js'),
  },
  ch10: {
    l01: () => import('./levels/ch10/l01.js'), l02: () => import('./levels/ch10/l02.js'),
    l03: () => import('./levels/ch10/l03.js'), l04: () => import('./levels/ch10/l04.js'),
    l05: () => import('./levels/ch10/l05.js'), l06: () => import('./levels/ch10/l06.js'),
    l07: () => import('./levels/ch10/l07.js'), l08: () => import('./levels/ch10/l08.js'),
    l09: () => import('./levels/ch10/l09.js'), l10: () => import('./levels/ch10/l10.js'),
  },
};

export function registerAllContent(registry) {
  registry.registerCampaign(foundation);
  for (const ch of CHAPTERS) registry.registerChapter(ch);
  for (const [chId, levels] of Object.entries(LEVELS))
    for (const [lvId, loader] of Object.entries(levels)) registry.registerLevel(chId, lvId, loader);
}
