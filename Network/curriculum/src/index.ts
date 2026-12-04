import worlds from '../worlds.json' with { type: 'json' };
import levels from '../all-levels.json' with { type: 'json' };

/** Raw author-owned curriculum data. The integration package validates and adapts it. */
export const WORLD_CONFIGS: unknown = worlds;
export const LEVEL_CONFIGS: unknown = levels;
