const onlyRegion = (ids) => ({ only: ids });
export const chapter6 = {
  id: 6, title: 'Rebuild the City', subtitle: 'Minimum Spanning Trees: Prim and Kruskal', district: 'all', icon: '🏗️', restores: 'all',
  intro: 'Budget is tight. Connect every place with the cheapest set of roads.',
  levels: [
    { id: 'c6l1', title: 'Grow the network (Prim)', speaker: 'maya',
      briefing: ['The Green District needs power cables to every spot. Cable costs the same as the road it follows.', 'Connect **every place** using the **least total cost**, with no pointless loops.'],
      discover: { h: 'Minimum spanning tree', body: ['A **spanning tree** connects all places with no loops. The **minimum** one has the lowest total weight.', '**Prim\'s algorithm**: start at one place, and keep adding the **cheapest road that reaches a new place**.', 'The network grows like a plant.'], concept: 'mst' },
      algo: 'prim', cfg: { start: 'PO', ...onlyRegion(['PO', 'PA', 'GA', 'TR', 'PC', 'CC']) }, predict: 3, showWeights: true,
      play: { task: 'decide', algo: 'prim', text: 'Click the **cheapest road** that reaches a new place.',
        blocks: { check: { type: 'prim' }, solution: 'prim', palette: ['makeFrontier', 'markVisited', 'add', 'take', 'setParent', 'setDist', 'whileFrontier', 'forEachRoad', 'if', 'stop'], text: 'Build Prim\'s algorithm to connect everything reachable from {start}.',
          hints: ['Like Dijkstra, but the priority is just the single road length.', 'For each road: if n is new AND road length < distance(n), set distance of n to road length.'] } },
      challenge: { cfg: { start: 'TH', ...onlyRegion(['TH', 'LI', 'FS', 'HO', 'BA', 'HU', 'SH', 'SC']) }, text: 'Connect Downtown and the Residential Quarter, starting from {start}.' },
      reflect: { why: 'At every step the cheapest road leaving the network is always safe to add. That "greedy" choice never blocks a cheaper overall solution.', takeaways: ['MST = cheapest way to connect everything.', 'Prim grows one tree.', 'No loops in a minimum tree.'] } },
    { id: 'c6l2', title: 'Join the groups (Kruskal)', speaker: 'maya',
      briefing: ['Transport and Industrial districts need a cheap link between all stations.', 'This time look at **all roads from cheapest to most expensive** and decide for each: build it or skip it?'],
      discover: { h: 'Kruskal\'s algorithm', body: ['Sort the roads by cost.', 'Take the next cheapest. If its two ends are **already connected**, it would make a loop: **skip**. Otherwise **build** it.', 'Kruskal joins small groups into bigger ones.'], concept: 'mst' },
      algo: 'kruskal', cfg: { start: 'ST', ...onlyRegion(['ST', 'SK', 'BU', 'FE', 'WA', 'RE', 'FA', 'DE']) }, predict: 4, showWeights: true,
      play: { task: 'decide', algo: 'kruskal', text: 'For each road, in cost order: **build** it or **skip** it?',
        blocks: { check: { type: 'prim' }, solution: 'prim', palette: ['makeFrontier', 'markVisited', 'add', 'take', 'setParent', 'setDist', 'whileFrontier', 'forEachRoad', 'if', 'stop'], text: 'Blocks build Prim\'s version: both algorithms find a minimum tree of the same cost.', hints: ['Prim and Kruskal give the same total cost.', 'Use the priority queue with road length as priority.'] } },
      challenge: { cfg: { start: 'TH', ...onlyRegion(['TH', 'LI', 'FS', 'HO', 'BA', 'HU', 'SH', 'SC']) }, text: 'Kruskal again on Downtown and Residential.' },
      reflect: { why: 'Both algorithms rely on the same fact: the cheapest road that does not create a loop is always safe. They just build the tree in different ways.', takeaways: ['Kruskal: sort roads, skip loops.', 'Prim: grow from one place.', 'Same minimum cost either way.'] } },
  ],
};
