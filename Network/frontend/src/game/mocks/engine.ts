import type { EngineEvent, FrontendPort, LevelConfig } from '../contracts';
export function scriptedEvents(level: LevelConfig, runId: string): EngineEvent[] {
 const steps: Pick<EngineEvent, 'type' | 'payload'>[] = [
 { type: 'GRAPH_INITIALISED', payload: { graph: level.graph } },
 { type: 'NODE_DISCOVERED', payload: { nodeId: 'harbour' } },
 { type: 'NODE_VISITED', payload: { nodeId: 'harbour' } },
 { type: 'FRONTIER_UPDATED', payload: { nodeIds: ['village', 'grove'] } },
 { type: 'NODE_DISCOVERED', payload: { nodeId: 'village' } },
 { type: 'EDGE_TRAVERSED', payload: { edgeId: 'e1', sourceNodeId: 'harbour', targetNodeId: 'village' } },
 { type: 'NODE_VISITED', payload: { nodeId: 'village' } },
 { type: 'DISTANCE_UPDATED', payload: { nodeId: 'outpost', previousDistance: null, newDistance: 7 } },
 { type: 'EDGE_TRAVERSED', payload: { edgeId: 'e3', sourceNodeId: 'village', targetNodeId: 'outpost' } },
 { type: 'NODE_VISITED', payload: { nodeId: 'outpost' } },
 ...(level.worldId === 'network-city' || level.worldId === 'route-masters' ? [{ type: 'ROAD_BLOCKED' as const, payload: { edgeId: 'e5' } }, { type: 'COMPONENTS_UPDATED' as const, payload: { components: [['harbour', 'village', 'outpost'], ['grove', 'lookout', 'lighthouse']] } }, { type: 'ROUTE_RECALCULATED' as const, payload: { nodeIds: ['harbour', 'grove', 'lookout', 'lighthouse'], edgeIds: ['e2', 'e4', 'e6'], metric: 'time', totalCost: 14 } }] : [{ type: 'BACKTRACK_STARTED' as const, payload: { fromNodeId: 'outpost', toNodeId: 'village' } }]),
 { type: 'NODE_VISITED', payload: { nodeId: 'grove' } },
 { type: 'EDGE_TRAVERSED', payload: { edgeId: 'e4', sourceNodeId: 'grove', targetNodeId: 'lookout' } },
 { type: 'NODE_VISITED', payload: { nodeId: 'lookout' } },
 { type: 'POSITION_ESTIMATED', payload: { position: { x: 1, y: 0 }, confidence: 0.87, residualError: 0.2 } },
 { type: 'SIMULATION_UPDATED', payload: { position: { x: 4, y: 0 }, distance: 7, direction: 'east' } },
 { type: 'EDGE_TRAVERSED', payload: { edgeId: 'e6', sourceNodeId: 'lookout', targetNodeId: 'lighthouse' } },
 { type: 'NODE_VISITED', payload: { nodeId: 'lighthouse' } },
 { type: 'PATH_FOUND', payload: { nodeIds: ['harbour', 'grove', 'lookout', 'lighthouse'], edgeIds: ['e2', 'e4', 'e6'] } },
 { type: 'SEARCH_COMPLETED', payload: { completed: true } },
 { type: 'ASSESSMENT_UPDATED', payload: { sessionId: 'demo-session', levelId: level.id, completed: true, skillEvidence: [{ skillId: 'observe-connections', evidenceType: 'demo-observation', value: true, description: 'Scripted demonstration viewed' }], attempts: 1, hintsUsed: 0, independentlyCompleted: false } },
 { type: 'MISSION_STATE_UPDATED', payload: { completed: true } },
 ];
 return steps.map((s, sequence) => ({ ...s, eventId: `${runId}-${sequence}`, sequence, timestamp: sequence * 1000, sessionId: 'demo-session', runId }));
}
export function createMockEngine(level: LevelConfig): FrontendPort {
 const listeners = new Set<(e: EngineEvent) => void>(); let run = 0; let cursor = 0; let speed = 1; let timer: ReturnType<typeof setInterval> | null = null;
 let events = scriptedEvents(level, `demo-${level.id}-${run}`);
 const pause = () => { if (timer !== null) clearInterval(timer); timer = null; };
 const step = () => { const event = events[cursor]; if (!event) { pause(); return; } cursor++; listeners.forEach(l => l(event)); if (cursor === events.length) pause(); };
 const play = () => { if (timer === null && cursor < events.length) timer = setInterval(step, 650 / speed); };
 const reset = () => { pause(); run++; cursor = 0; events = scriptedEvents(level, `demo-${level.id}-${run}`); step(); };
 return { play, pause, step, reset, replay: () => { reset(); play(); }, setSpeed: multiplier => { if (!Number.isFinite(multiplier) || multiplier <= 0) return; const playing = timer !== null; pause(); speed = Math.min(4, Math.max(0.25, multiplier)); if (playing) play(); }, subscribe: listener => { listeners.add(listener); return () => listeners.delete(listener); }, dispose: () => { pause(); listeners.clear(); } };
}
