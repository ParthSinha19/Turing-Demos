export function sampleGraph() {
  return {
    directed: false,
    nodes: [
      { id: "A", position: { x: 0, y: 0 } },
      { id: "B", position: { x: 10, y: 0 } },
      { id: "C", position: { x: 0, y: 10 } },
      { id: "D", position: { x: 10, y: 10 } },
      { id: "E", position: { x: 20, y: 10 } },
      { id: "F", position: { x: 30, y: 10 } },
    ],
    edges: [
      { id: "AB", source: "A", target: "B", weights: { distance: 2, time: 8, cost: 1 } },
      { id: "AC", source: "A", target: "C", weights: { distance: 3, time: 2, cost: 8 } },
      { id: "BC", source: "B", target: "C", weights: { distance: 1, time: 2, cost: 2 } },
      { id: "BD", source: "B", target: "D", weights: { distance: 1, time: 8, cost: 2 } },
      { id: "CD", source: "C", target: "D", weights: { distance: 1, time: 1, cost: 1 } },
      { id: "DE", source: "D", target: "E", weights: { distance: 2, time: 2, cost: 2 } },
    ],
  };
}

export function sampleLevel() {
  return {
    id: "island-01",
    worldId: "island-explorer",
    title: "The First Crossing",
    description: "Connect the camp to the lighthouse.",
    difficulty: "discover",
    ageGroups: ["year-3-4"],
    order: 1,
    learningObjectives: ["Explore connected places."],
    narrative: { introduction: "Find a way to the lighthouse." },
    engineRequirements: ["graph", "bfs"],
    environment: { templateId: "island-world", theme: "coast" },
    graph: {
      nodes: [{ id: "camp" }, { id: "shore" }, { id: "lighthouse" }],
      edges: [
        { id: "path-1", source: "camp", target: "shore" },
        { id: "path-2", source: "shore", target: "lighthouse" },
      ],
    },
    mission: {
      objective: "Reach the lighthouse.",
      startNodeId: "camp",
      targetNodeId: "lighthouse",
      allowedInteractions: ["select-node"],
      successConditions: [{ type: "REACH_TARGET" }, { type: "PATH_MAX_EDGES", maxEdges: 3 }],
    },
    hints: [{ id: "hint-1", order: 1, message: "Look for a path from the camp." }],
    feedback: { successMessage: "You found a route." },
    assessment: {
      skillIds: ["traversal"],
      criteria: [{ id: "criterion-1", skillId: "traversal", description: "Find a connected path.", evidenceType: "path" }],
    },
  };
}
