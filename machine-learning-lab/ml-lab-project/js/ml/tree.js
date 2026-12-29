// CART-style decision tree (Gini impurity). Numeric features split on "<= threshold",
// category features split on "== value". Pure functions: no DOM, no globals.

export function countLabels(rows) {
  const counts = {};
  for (const r of rows) counts[r.label] = (counts[r.label] || 0) + 1;
  return counts;
}

export function gini(rows) {
  if (!rows.length) return 0;
  return 1 - Object.values(countLabels(rows)).reduce((s, n) => s + (n / rows.length) ** 2, 0);
}

export function majority(rows) {
  const c = countLabels(rows);
  return Object.keys(c).sort((a, b) => c[b] - c[a] || a.localeCompare(b))[0];
}

export function goesLeft(node, row) {
  return node.kind === 'number' ? row[node.feature] <= node.threshold : row[node.feature] === node.value;
}

function candidates(rows, f) {
  const values = [...new Set(rows.map((r) => r[f.name]))];
  if (f.type === 'number') {
    values.sort((a, b) => a - b);
    return values.slice(1).map((v, i) => ({ feature: f.name, kind: 'number', threshold: (values[i] + v) / 2 }));
  }
  return values.sort().map((value) => ({ feature: f.name, kind: 'category', value }));
}

/** features: [{name, type:'number'|'category'}] */
export function trainTree(rows, features, { maxDepth = 5, minLeaf = 1 } = {}, depth = 0) {
  const node = { label: majority(rows), count: rows.length, counts: countLabels(rows), ids: rows.map((r) => r.id), depth };
  if (depth >= maxDepth || Object.keys(node.counts).length < 2) return node;
  let best = null;
  for (const f of features) {
    for (const split of candidates(rows, f)) {
      const left = rows.filter((r) => goesLeft(split, r));
      const right = rows.filter((r) => !goesLeft(split, r));
      if (left.length < minLeaf || right.length < minLeaf) continue;
      const score = (left.length * gini(left) + right.length * gini(right)) / rows.length;
      if (!best || score < best.score - 1e-12) best = { ...split, left, right, score };
    }
  }
  if (!best || gini(rows) - best.score < 1e-9) return node;
  const opts = { maxDepth, minLeaf };
  const { left, right, score, ...split } = best;
  return { ...node, ...split, left: trainTree(left, features, opts, depth + 1), right: trainTree(right, features, opts, depth + 1) };
}

/** Returns the label, the leaf reached and the questions asked along the way. */
export function walkTree(tree, row) {
  const path = [];
  let node = tree;
  while (node.feature) {
    const yes = goesLeft(node, row);
    path.push({ node, yes });
    node = yes ? node.left : node.right;
  }
  return { label: node.label, leaf: node, path };
}

export const countLeaves = (n) => (n.feature ? countLeaves(n.left) + countLeaves(n.right) : 1);
export const treeDepth = (n) => (n.feature ? 1 + Math.max(treeDepth(n.left), treeDepth(n.right)) : 0);
