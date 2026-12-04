import {
  Graph,
  EngineEventBus,
  TraversalSession,
  DijkstraSession,
  NavigationPlanner,
  ExecutionController,
} from '../dist/index.js';

const nodeDefinitions = [
  ['A', 'Harbour', 90, 270],
  ['B', 'Old Town', 250, 115],
  ['C', 'Market', 250, 420],
  ['D', 'Museum', 420, 110],
  ['E', 'Square', 435, 285],
  ['F', 'Park', 420, 485],
  ['G', 'Library', 605, 135],
  ['H', 'Station', 620, 330],
  ['I', 'Stadium', 625, 485],
  ['J', 'Airport', 810, 205],
  ['K', 'University', 810, 420],
  ['L', 'Lighthouse', 940, 75],
];

const edgeDefinitions = [
  ['AB', 'A', 'B', 4, 5, 2], ['AC', 'A', 'C', 5, 4, 3],
  ['BD', 'B', 'D', 3, 3, 3], ['BE', 'B', 'E', 4, 5, 2],
  ['CE', 'C', 'E', 3, 4, 2], ['CF', 'C', 'F', 4, 3, 4],
  ['DE', 'D', 'E', 2, 2, 2], ['DG', 'D', 'G', 4, 4, 2],
  ['EG', 'E', 'G', 3, 4, 3], ['EH', 'E', 'H', 4, 3, 2],
  ['FH', 'F', 'H', 3, 3, 2], ['FI', 'F', 'I', 4, 4, 3],
  ['GH', 'G', 'H', 3, 2, 3], ['GJ', 'G', 'J', 5, 4, 4],
  ['HJ', 'H', 'J', 4, 2, 3], ['HK', 'H', 'K', 3, 3, 2],
  ['JK', 'J', 'K', 4, 2, 4], ['JL', 'J', 'L', 5, 5, 3],
];

const graph = new Graph({
  nodes: nodeDefinitions.map(([id, name, x, y]) => ({ id, metadata: { name }, position: { x, y } })),
  edges: edgeDefinitions.map(([id, source, target, distance, time, cost]) => ({
    id, source, target, weights: { distance, time, cost },
  })),
});

const bus = new EngineEventBus('demo-session', 'demo-run');
const planner = new NavigationPlanner(graph, bus);
const elements = {
  map: document.querySelector('#network-map'),
  edgeLayer: document.querySelector('#edge-layer'),
  nodeLayer: document.querySelector('#node-layer'),
  algorithm: document.querySelector('#algorithm'),
  metric: document.querySelector('#metric'),
  start: document.querySelector('#start-node'),
  target: document.querySelector('#target-node'),
  speed: document.querySelector('#speed'),
  speedLabel: document.querySelector('#speed-label'),
  runStatus: document.querySelector('#run-status'),
  runSummary: document.querySelector('#run-summary'),
  currentNode: document.querySelector('#current-node'),
  frontier: document.querySelector('#frontier-state'),
  visited: document.querySelector('#visited-state'),
  path: document.querySelector('#path-state'),
  eventList: document.querySelector('#event-list'),
  eventCount: document.querySelector('#event-count'),
  visitedCount: document.querySelector('#visited-count'),
  nodeCount: document.querySelector('#node-count'),
  edgeCount: document.querySelector('#edge-count'),
  selection: document.querySelector('#selection-readout'),
  blockButton: document.querySelector('#toggle-block-button'),
  removeButton: document.querySelector('#remove-edge-button'),
  edgeFrom: document.querySelector('#edge-from'),
  edgeTo: document.querySelector('#edge-to'),
  edgeWeight: document.querySelector('#edge-weight'),
  compareResult: document.querySelector('#compare-result'),
};

let selectedEdgeId = null;
let activeSession;
let controller;
let eventRecords = [];
let customEdgeCounter = 1;
let displayedEvents = [];

function nodeName(nodeId) {
  return graph.getNode(nodeId)?.metadata?.name ?? nodeId;
}

function populateNodeSelect(select, selectedId) {
  const current = selectedId ?? select.value;
  select.innerHTML = graph.getNodes().map((node) => `<option value="${node.id}">${node.id} · ${nodeName(node.id)}</option>`).join('');
  if (graph.getNode(current)) select.value = current;
}

function populateSelects() {
  const previousStart = elements.start.value || 'A';
  const previousTarget = elements.target.value || 'L';
  populateNodeSelect(elements.start, previousStart);
  populateNodeSelect(elements.target, previousTarget);
  populateNodeSelect(elements.edgeFrom, 'A');
  populateNodeSelect(elements.edgeTo, 'L');
  if (elements.edgeFrom.value === elements.edgeTo.value) elements.edgeTo.value = 'B';
}

function nameList(ids) {
  return ids?.length ? ids.map((id) => `${id} ${nodeName(id)}`).join(' → ') : '—';
}

function emitLog(event) {
  const descriptions = {
    GRAPH_INITIALISED: (p) => `Graph ready: ${p.nodeIds.length} nodes, ${p.edgeIds.length} edges`,
    NODE_DISCOVERED: (p) => `Discovered ${p.nodeId}${p.parentNodeId ? ` from ${p.parentNodeId}` : ''}`,
    NODE_VISITED: (p) => `Visited ${p.nodeId}`,
    EDGE_TRAVERSED: (p) => `Traversed ${p.edgeId}: ${p.sourceNodeId} → ${p.targetNodeId}`,
    FRONTIER_UPDATED: (p) => `Frontier: ${p.nodeIds.join(', ') || 'empty'}`,
    BACKTRACK_STARTED: (p) => `Backtracked from ${p.fromNodeId} to ${p.toNodeId}`,
    PATH_FOUND: (p) => `Path found: ${p.nodeIds.join(' → ')}${p.totalCost !== undefined ? ` · ${p.totalCost} ${p.metric}` : ''}`,
    SEARCH_COMPLETED: (p) => `${p.algorithm.toUpperCase()} complete · ${p.visitedNodeIds.length} visited`,
    DISTANCE_UPDATED: (p) => `${p.nodeId} distance: ${p.previousDistance ?? '∞'} → ${p.newDistance}`,
    NODE_SELECTED: (p) => `Selected ${p.nodeId} at ${p.tentativeDistance}`,
    ROAD_BLOCKED: (p) => `Connection ${p.edgeId} closed`,
    ROAD_UNBLOCKED: (p) => `Connection ${p.edgeId} reopened`,
    ROUTE_RECALCULATED: (p) => `Route recalculated: ${p.reachable ? p.pathNodeIds.join(' → ') : 'no route available'}`,
    COMPONENTS_UPDATED: (p) => `${p.components.length} connected component(s) detected`,
    ERROR_OCCURRED: (p) => `${p.code}: ${p.message}`,
  };
  const describe = descriptions[event.type];
  const message = describe ? describe(event.payload) : event.type;
  eventRecords.unshift({ sequence: event.sequence, type: event.type, message });
  eventRecords = eventRecords.slice(0, 45);
  renderEventLog();
}

bus.subscribe(emitLog);

function renderEventLog() {
  elements.eventList.innerHTML = eventRecords.length
    ? eventRecords.slice(0, 12).map((event) => `<li><span class="event-sequence">${String(event.sequence).padStart(2, '0')} / ${event.type.slice(0, 9)}</span><span>${event.message}</span></li>`).join('')
    : '<li class="empty-event">Events will appear as the engine runs.</li>';
  elements.eventCount.textContent = `${eventRecords.length} EVENTS`;
}

function stateSnapshot() {
  if (!activeSession) return { visited: [], discovered: [], frontier: [], current: undefined, path: [] };
  const state = activeSession.state;
  if (elements.algorithm.value === 'dijkstra') {
    return {
      visited: state.exploredNodeIds,
      discovered: Object.keys(state.tentativeDistances).filter((id) => Number.isFinite(state.tentativeDistances[id])),
      frontier: state.frontierNodeIds,
      current: state.currentNodeId,
      path: state.selectedRouteNodeIds,
      traversed: [],
    };
  }
  return {
    visited: state.visitedNodeIds,
    discovered: state.discoveredNodeIds,
    frontier: state.frontierNodeIds,
    current: state.currentNodeId,
    path: activeSession.result.pathNodeIds,
    traversed: state.traversedEdgeIds,
  };
}

function edgeInCurrentPath(edge, path) {
  for (let index = 1; index < (path?.length ?? 0); index += 1) {
    const first = path[index - 1];
    const second = path[index];
    if ((edge.source === first && edge.target === second) || ((edge.directed ?? graph.directed) === false && edge.source === second && edge.target === first)) return true;
  }
  return false;
}

function renderMap() {
  const snapshot = stateSnapshot();
  const visited = new Set(snapshot.visited);
  const discovered = new Set(snapshot.discovered);
  const frontier = new Set(snapshot.frontier);
  const traversed = new Set(snapshot.traversed ?? []);
  const path = snapshot.path ?? [];
  const nodes = new Map(graph.getNodes().map((node) => [node.id, node]));

  elements.edgeLayer.innerHTML = graph.getEdges().map((edge) => {
    const source = nodes.get(edge.source);
    const target = nodes.get(edge.target);
    if (!source?.position || !target?.position) return '';
    const midX = (source.position.x + target.position.x) / 2;
    const midY = (source.position.y + target.position.y) / 2 - 9;
    const classes = [
      'edge-line',
      edge.blocked ? 'edge-blocked' : '',
      selectedEdgeId === edge.id ? 'edge-selected' : '',
      !edge.blocked && edgeInCurrentPath(edge, path) ? 'edge-route' : '',
      traversed.has(edge.id) ? 'edge-traversed' : '',
    ].filter(Boolean).join(' ');
    return `<g data-edge="${edge.id}"><line class="${classes}" x1="${source.position.x}" y1="${source.position.y}" x2="${target.position.x}" y2="${target.position.y}" /><text class="edge-weight" x="${midX}" y="${midY}" text-anchor="middle">${edge.weights?.distance ?? '–'}</text></g>`;
  }).join('');

  elements.nodeLayer.innerHTML = graph.getNodes().map((node, index) => {
    const position = node.position;
    if (!position) return '';
    const classes = [
      'node-group',
      discovered.has(node.id) ? 'node-discovered' : '',
      visited.has(node.id) ? 'node-visited' : '',
      frontier.has(node.id) ? 'node-frontier' : '',
      snapshot.current === node.id ? 'node-current' : '',
    ].filter(Boolean).join(' ');
    return `<g class="${classes}" transform="translate(${position.x} ${position.y})"><circle class="node-core" r="18" /><text class="node-number" y="1">${node.id}</text><text class="node-label" y="34">${nodeName(node.id)}</text></g>`;
  }).join('');

  elements.edgeLayer.querySelectorAll('[data-edge]').forEach((group) => {
    group.addEventListener('click', () => selectEdge(group.dataset.edge));
  });
  elements.nodeCount.textContent = String(graph.nodeCount);
  elements.edgeCount.textContent = String(graph.edgeCount);
  elements.visitedCount.textContent = String(snapshot.visited.length);
  elements.currentNode.textContent = snapshot.current ? `${snapshot.current} · ${nodeName(snapshot.current)}` : '—';
  elements.frontier.textContent = snapshot.frontier.join(', ') || '—';
  elements.visited.textContent = snapshot.visited.join(' → ') || '—';
  elements.path.textContent = nameList(path);
}

function selectEdge(edgeId) {
  selectedEdgeId = edgeId;
  const edge = graph.getEdge(edgeId);
  elements.selection.textContent = edge ? `${edge.id} · ${edge.source} ↔ ${edge.target}${edge.blocked ? ' · CLOSED' : ''}` : 'No connection selected';
  elements.blockButton.disabled = !edge;
  elements.removeButton.disabled = !edge;
  elements.blockButton.textContent = edge?.blocked ? 'Reopen connection' : 'Block connection';
  renderMap();
}

function updateRunSummary() {
  if (!activeSession) return;
  const state = activeSession.state;
  if (state.completed) {
    if (elements.algorithm.value === 'dijkstra') {
      const result = activeSession.result;
      elements.runSummary.textContent = result.reachable
        ? `Route complete. ${result.pathNodeIds.join(' → ')} · total ${result.totalCost} ${result.metric}.`
        : 'Search complete. No open route connects these locations.';
    } else {
      const result = activeSession.result;
      elements.runSummary.textContent = result.state.targetFound
        ? `Target found after visiting ${result.state.visitedNodeIds.length} location(s). Path: ${result.pathNodeIds.join(' → ')}.`
        : `Search complete. The target was not reachable from ${elements.start.value}.`;
    }
  } else {
    elements.runSummary.textContent = `Execution in progress. ${stateSnapshot().visited.length} location(s) visited so far.`;
  }
}

function updateControls() {
  const status = controller?.status ?? 'idle';
  elements.runStatus.textContent = status.toUpperCase();
  elements.runStatus.className = `state-pill ${status}`;
}

function render() {
  renderMap();
  updateRunSummary();
  updateControls();
}

function createSession() {
  controller?.dispose();
  bus.beginRun(`demo-${Date.now()}`);
  const algorithm = elements.algorithm.value;
  const start = elements.start.value;
  const target = elements.target.value;
  if (algorithm === 'dijkstra') {
    activeSession = new DijkstraSession(graph, start, target, elements.metric.value, bus);
  } else {
    activeSession = new TraversalSession(graph, algorithm, start, target, bus);
  }
  controller = new ExecutionController({
    step: () => { activeSession.step(); render(); return activeSession.state; },
    reset: () => { activeSession.reset(); resetEventLog(); render(); },
    isCompleted: () => activeSession.state.completed,
  }, 620);
  controller.setSpeed(Number(elements.speed.value));
  controller.subscribe(updateControls);
  render();
}

function resetEventLog() {
  eventRecords = [];
  renderEventLog();
}

function toggleRoad() {
  const edge = selectedEdgeId ? graph.getEdge(selectedEdgeId) : undefined;
  if (!edge) return;
  if (edge.blocked) planner.unblockRoad(edge.id);
  else planner.blockRoad(edge.id);
  createSession();
  selectEdge(edge.id);
}

function addConnection() {
  const source = elements.edgeFrom.value;
  const target = elements.edgeTo.value;
  const weight = Number(elements.edgeWeight.value);
  if (!source || !target || source === target || !Number.isFinite(weight) || weight < 0) {
    elements.runSummary.textContent = 'Choose two different locations and enter a non-negative distance.';
    return;
  }
  const id = `CUSTOM-${customEdgeCounter++}`;
  graph.addEdge({ id, source, target, weights: { distance: weight, time: weight, cost: weight } });
  populateSelects();
  createSession();
  selectEdge(id);
}

function removeConnection() {
  if (!selectedEdgeId) return;
  graph.removeEdge(selectedEdgeId);
  selectedEdgeId = null;
  elements.selection.textContent = 'No connection selected';
  elements.blockButton.disabled = true;
  elements.removeButton.disabled = true;
  populateSelects();
  createSession();
}

function compareTraversals() {
  const start = elements.start.value;
  const target = elements.target.value;
  const bfs = new TraversalSession(graph.clone(), 'bfs', start, target, new EngineEventBus('compare', 'bfs')).runToCompletion();
  const dfs = new TraversalSession(graph.clone(), 'dfs', start, target, new EngineEventBus('compare', 'dfs')).runToCompletion();
  const bfsPath = bfs.pathNodeIds.length ? bfs.pathNodeIds.join(' → ') : 'No path';
  const dfsPath = dfs.pathNodeIds.length ? dfs.pathNodeIds.join(' → ') : 'No path';
  elements.compareResult.hidden = false;
  elements.compareResult.innerHTML = `<strong>BFS</strong> visited ${bfs.state.visitedNodeIds.length}: ${bfsPath}<br><strong>DFS</strong> visited ${dfs.state.visitedNodeIds.length}: ${dfsPath}<br><span>BFS guarantees the fewest edges in an unweighted graph. DFS explores branches and may take a longer route.</span>`;
}

document.querySelector('#play-button').addEventListener('click', () => controller.play());
document.querySelector('#step-button').addEventListener('click', () => { controller.step(); render(); });
document.querySelector('#pause-button').addEventListener('click', () => controller.pause());
document.querySelector('#reset-button').addEventListener('click', () => { controller.reset(); resetEventLog(); render(); });
document.querySelector('#toggle-block-button').addEventListener('click', toggleRoad);
document.querySelector('#remove-edge-button').addEventListener('click', removeConnection);
document.querySelector('#add-edge-button').addEventListener('click', addConnection);
document.querySelector('#compare-button').addEventListener('click', compareTraversals);

[elements.algorithm, elements.metric, elements.start, elements.target].forEach((select) => {
  select.addEventListener('change', () => createSession());
});
elements.speed.addEventListener('input', () => {
  const speed = Number(elements.speed.value);
  elements.speedLabel.textContent = `${speed}×`;
  controller?.setSpeed(speed);
});

populateSelects();
elements.start.value = 'A';
elements.target.value = 'L';
createSession();
