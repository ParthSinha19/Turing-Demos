import type { AssessmentResult, EngineEvent, GraphConfig, Vector2 } from '../contracts';
export interface VisualState {
 runId: string; sequence: number; visited: string[]; discovered: string[]; frontier: string[]; traversed: string[]; blocked: string[]; path: string[];
 currentNode: string | null; backtracking: boolean; costs: Record<string, number>; components: string[][]; position: Vector2 | null; confidence: number | null; residualError: number | null;
 simulation: Record<string, unknown>; completed: boolean; assessment: AssessmentResult | null; error: string | null;
}
export const initialVisualState = (): VisualState => ({ runId: '', sequence: -1, visited: [], discovered: [], frontier: [], traversed: [], blocked: [], path: [], currentNode: null, backtracking: false, costs: {}, components: [], position: null, confidence: null, residualError: null, simulation: {}, completed: false, assessment: null, error: null });
const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every(x => typeof x === 'string');
const add = (a: string[], id: string) => a.includes(id) ? a : [...a, id];
export function consumeEvent(state: VisualState, event: EngineEvent, graph?: GraphConfig): VisualState {
 if (!Number.isInteger(event.sequence) || event.sequence < 0 || !event.runId || !event.eventId || !event.sessionId) return { ...state, error: 'This expedition received an unreadable update.' };
 if (event.runId !== state.runId && event.type !== 'GRAPH_INITIALISED') return { ...state, error: 'An update arrived for a different expedition.' };
 if (event.runId === state.runId && event.sequence <= state.sequence) return state;
 const next = event.type === 'GRAPH_INITIALISED' ? initialVisualState() : { ...state };
 next.runId = event.runId; next.sequence = event.sequence;
 if (!record(event.payload)) return { ...next, error: 'This expedition received an unreadable update.' };
 const p = event.payload;
 const node = typeof p['nodeId'] === 'string' ? p['nodeId'] : null;
 const edge = typeof p['edgeId'] === 'string' ? p['edgeId'] : null;
 const validNode = (id: string) => !graph || graph.nodes.some(n => n.id === id);
 const validEdge = (id: string) => !graph || graph.edges.some(e => e.id === id);
 const invalid = () => ({ ...next, error: 'A location or connection is missing. Please restart the expedition.' });
 switch (event.type) {
 case 'GRAPH_INITIALISED': return next;
 case 'NODE_DISCOVERED': case 'NODE_VISITED': case 'NODE_SELECTED':
  if (!node || !validNode(node)) return invalid();
  if (event.type === 'NODE_DISCOVERED') next.discovered = add(next.discovered, node);
  else if (event.type === 'NODE_VISITED') { next.visited = add(next.visited, node); next.currentNode = node; next.backtracking = false; }
  else next.currentNode = node; break;
 case 'EDGE_TRAVERSED': case 'ROAD_BLOCKED': case 'ROAD_UNBLOCKED':
  if (!edge || !validEdge(edge)) return invalid();
  if (event.type === 'EDGE_TRAVERSED') next.traversed = add(next.traversed, edge);
  else if (event.type === 'ROAD_BLOCKED') next.blocked = add(next.blocked, edge);
  else next.blocked = next.blocked.filter(x => x !== edge); break;
 case 'FRONTIER_UPDATED':
  if (!strings(p['nodeIds']) || !p['nodeIds'].every(validNode)) return invalid(); next.frontier = p['nodeIds']; break;
 case 'BACKTRACK_STARTED':
  if (typeof p['toNodeId'] !== 'string' || !validNode(p['toNodeId'])) return invalid(); next.currentNode = p['toNodeId']; next.backtracking = true; break;
 case 'DISTANCE_UPDATED':
  if (!node || !validNode(node) || typeof p['newDistance'] !== 'number' || !Number.isFinite(p['newDistance'])) return invalid(); next.costs = { ...next.costs, [node]: p['newDistance'] }; break;
 case 'PATH_FOUND': case 'ROUTE_RECALCULATED':
  if (!strings(p['nodeIds']) || !strings(p['edgeIds']) || !p['nodeIds'].every(validNode) || !p['edgeIds'].every(validEdge)) return invalid(); next.path = p['edgeIds']; break;
 case 'COMPONENTS_UPDATED':
  if (!Array.isArray(p['components']) || !p['components'].every(c => strings(c) && c.every(validNode))) return invalid(); next.components = p['components'] as string[][]; break;
 case 'POSITION_ESTIMATED':
  if (!record(p['position']) || typeof p['position']['x'] !== 'number' || typeof p['position']['y'] !== 'number' || !Number.isFinite(p['position']['x']) || !Number.isFinite(p['position']['y'])) return invalid(); next.position = { x: p['position']['x'], y: p['position']['y'] }; next.confidence = typeof p['confidence'] === 'number' ? p['confidence'] : null; next.residualError = typeof p['residualError'] === 'number' && Number.isFinite(p['residualError']) ? p['residualError'] : null; break;
 case 'SIMULATION_UPDATED': next.simulation = p; break;
 case 'MISSION_STATE_UPDATED':
  if (typeof p['completed'] !== 'boolean') return invalid(); next.completed = p['completed']; break;
 case 'ASSESSMENT_UPDATED':
  if (typeof p['levelId'] !== 'string' || typeof p['sessionId'] !== 'string' || typeof p['completed'] !== 'boolean' || !Array.isArray(p['skillEvidence']) || typeof p['attempts'] !== 'number' || typeof p['hintsUsed'] !== 'number' || typeof p['independentlyCompleted'] !== 'boolean') return invalid(); next.assessment = p as unknown as AssessmentResult; break;
 case 'ERROR_OCCURRED': next.error = typeof p['message'] === 'string' ? p['message'] : 'This expedition needs a restart.'; break;
 case 'SEARCH_COMPLETED': break; // Search completion is NOT mission success.
 }
 return next;
}
