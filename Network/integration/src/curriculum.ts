import { WORLD_CONFIGS, LEVEL_CONFIGS } from '@world-network/curriculum';
import type { LevelConfig, WorldConfig } from '@world-network/engine';
import type { MissionAvailability } from './contracts.js';

const worlds = WORLD_CONFIGS as WorldConfig[];
const levels = LEVEL_CONFIGS as LevelConfig[];

function orderedLevels(inputWorlds: WorldConfig[], inputLevels: LevelConfig[]): LevelConfig[] {
  const worldOrder = new Map(inputWorlds.map(world => [world.id, world.order]));
  return [...inputLevels].sort((a, b) =>
    (worldOrder.get(a.worldId) ?? 999) - (worldOrder.get(b.worldId) ?? 999) || a.order - b.order,
  );
}

export function createInitialAvailability(
  inputWorlds: WorldConfig[] = worlds,
  inputLevels: LevelConfig[] = levels,
): MissionAvailability[] {
  const ordered = orderedLevels(inputWorlds, inputLevels);
  return ordered.map((level, index) => {
    const nextLevelId = ordered[index + 1]?.id;
    const entry: MissionAvailability = {
      levelId: level.id,
      status: index === 0 ? 'available' : 'locked',
    };
    if (nextLevelId) entry.nextLevelId = nextLevelId;
    return entry;
  });
}

export function advanceAvailability(
  current: MissionAvailability[],
  completedLevelId: string,
): MissionAvailability[] {
  const completed = current.find(entry => entry.levelId === completedLevelId);
  if (!completed || completed.status === 'locked') return current;
  const next = current.map(entry => {
    if (entry.levelId === completedLevelId) return { ...entry, status: 'completed' as const };
    if (entry.levelId === completed.nextLevelId && entry.status === 'locked') {
      return { ...entry, status: 'available' as const };
    }
    return entry;
  });
  return next;
}

export const productionCurriculum = {
  worlds,
  levels,
  availability: createInitialAvailability(),
};

export function validateProductionCurriculum(): string[] {
  const errors: string[] = [];
  const worldIds = new Set(worlds.map(world => world.id));
  const levelIds = new Set<string>();
  for (const world of worlds) {
    for (const levelId of world.levelIds) {
      if (!levels.some(level => level.id === levelId)) errors.push(`Unknown level '${levelId}' in world '${world.id}'.`);
    }
  }
  for (const level of levels) {
    if (levelIds.has(level.id)) errors.push(`Duplicate level '${level.id}'.`);
    levelIds.add(level.id);
    if (!worldIds.has(level.worldId)) errors.push(`Unknown world '${level.worldId}' on level '${level.id}'.`);
    if (level.graph) {
      const nodeIds = new Set(level.graph.nodes.map(node => node.id));
      if (nodeIds.size !== level.graph.nodes.length) errors.push(`Duplicate graph node in '${level.id}'.`);
      const edgeIds = new Set(level.graph.edges.map(edge => edge.id));
      if (edgeIds.size !== level.graph.edges.length) errors.push(`Duplicate graph edge in '${level.id}'.`);
      for (const edge of level.graph.edges) {
        if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) errors.push(`Invalid endpoint on '${level.id}/${edge.id}'.`);
      }
    }
  }
  return errors;
}
