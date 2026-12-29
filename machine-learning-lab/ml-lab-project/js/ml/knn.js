// k-nearest neighbours. Numbers are standardised using TRAINING statistics only.
export function fitScaler(rows, features) {
  const scale = {};
  for (const f of features) {
    if (f.type !== 'number') continue;
    const mean = rows.reduce((s, r) => s + r[f.name], 0) / rows.length;
    const sd = Math.sqrt(rows.reduce((s, r) => s + (r[f.name] - mean) ** 2, 0) / rows.length) || 1;
    scale[f.name] = { mean, sd };
  }
  return scale;
}

export function trainKnn(rows, features, { k = 3 } = {}) {
  return { rows, features, k, scale: fitScaler(rows, features) };
}

export function neighbours(model, row, k = model.k) {
  return model.rows
    .map((t) => ({
      row: t,
      d: Math.sqrt(model.features.reduce((sum, f) => {
        if (f.type !== 'number') return sum + (t[f.name] === row[f.name] ? 0 : 1);
        return sum + ((t[f.name] - row[f.name]) / model.scale[f.name].sd) ** 2;
      }, 0)),
    }))
    .sort((a, b) => a.d - b.d || String(a.row.id).localeCompare(String(b.row.id), 'en', { numeric: true }))
    .slice(0, k);
}

export function predictKnn(model, row) {
  const near = neighbours(model, row);
  const votes = {};
  for (const n of near) votes[n.row.label] = (votes[n.row.label] || 0) + 1;
  // Ties go to the label of the closest neighbour among the tied ones.
  const top = Math.max(...Object.values(votes));
  return { label: near.find((n) => votes[n.row.label] === top).row.label, near, votes };
}
