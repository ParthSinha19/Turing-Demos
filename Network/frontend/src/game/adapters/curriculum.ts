import type { CurriculumPort } from '../contracts';
const catalogue: Record<string, string> = { 'island-explorer': 'island-world', 'network-city': 'network-city', 'space-detective': 'space-environment', 'grid-city': 'grid-city', 'route-masters': 'route-environment', 'navigator-hq': 'navigation-hq' };
export function validateCurriculum(port: CurriculumPort): string[] {
 const errors: string[] = []; const worldIds = new Set<string>(); const levelIds = new Set<string>();
 for (const w of port.worlds) { if (worldIds.has(w.id)) errors.push(`Duplicate world ${w.id}`); worldIds.add(w.id); }
 for (const l of port.levels) {
  if (levelIds.has(l.id)) errors.push(`Duplicate level ${l.id}`); levelIds.add(l.id);
  if (!worldIds.has(l.worldId)) errors.push(`Unknown world ${l.worldId}`);
  if (catalogue[l.worldId] !== l.environment.templateId) errors.push(`Unsupported template ${l.environment.templateId}`);
  if (!l.mission.objective || !l.mission.successConditions.length || !l.engineRequirements.length) errors.push(`Incomplete mission ${l.id}`);
  const nodes = new Set(l.graph?.nodes.map(n => n.id)); const edges = new Set<string>();
  if (l.graph && nodes.size !== l.graph.nodes.length) errors.push(`Duplicate nodes ${l.id}`);
  for (const e of l.graph?.edges ?? []) { if (!nodes.has(e.source) || !nodes.has(e.target) || edges.has(e.id)) errors.push(`Invalid edge ${e.id}`); edges.add(e.id); }
  for (const id of [l.mission.startNodeId, l.mission.targetNodeId]) if (id && !nodes.has(id)) errors.push(`Unknown mission node ${id}`);
  if (l.hints.some((h, i) => i > 0 && h.order <= (l.hints[i - 1]?.order ?? 0))) errors.push(`Hint ordering ${l.id}`);
  if (l.assessment.criteria.some(c => !l.assessment.skillIds.includes(c.skillId))) errors.push(`Unknown assessment skill ${l.id}`);
 }
 for (const w of port.worlds) if (w.levelIds.some(id => !levelIds.has(id))) errors.push(`Unknown level in ${w.id}`);
 for (const a of port.availability) if (!levelIds.has(a.levelId) || (a.nextLevelId && !levelIds.has(a.nextLevelId))) errors.push(`Unknown availability ${a.levelId}`);
 return errors;
}
