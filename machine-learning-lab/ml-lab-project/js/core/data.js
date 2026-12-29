// Dataset loading and validation. The parser is DOM-free so tests can use it too.
export function splitCSVLine(line) {
  const cells = [];
  let value = '', quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"' && quoted && line[i + 1] === '"') { value += '"'; i++; }
    else if (c === '"') quoted = !quoted;
    else if (c === ',' && !quoted) { cells.push(value); value = ''; }
    else value += c;
  }
  if (quoted) throw new Error('A row contains a quote that was not closed.');
  cells.push(value);
  return cells;
}

export function parseCSV(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim() !== '');
  if (lines.length < 2) throw new Error('This file needs a heading row and at least one example.');
  const headers = splitCSVLine(lines[0]).map((x) => x.trim());
  if (headers.some((x) => !x) || new Set(headers).size !== headers.length) throw new Error('The CSV headings are empty or repeated.');
  return {
    headers,
    rows: lines.slice(1).map((line, i) => {
      const cells = splitCSVLine(line);
      if (cells.length !== headers.length) throw new Error(`Row ${i + 2} has ${cells.length} values, but ${headers.length} headings were expected.`);
      return Object.fromEntries(headers.map((h, j) => [h, cells[j].trim()]));
    }),
  };
}

/** spec comes from datasets/dataset-manifest.json */
export function toRows(parsed, spec) {
  const needed = [...spec.columns.map((c) => c.name), spec.targetColumn];
  const missing = needed.filter((n) => !parsed.headers.includes(n));
  if (missing.length) throw new Error(`${spec.id}: missing column(s) ${missing.join(', ')}`);
  return parsed.rows.map((src, i) => {
    const row = { id: `${spec.id}-${i}`, pool: src.pool || '', name: src.name || '', art: src.art || '', label: src[spec.targetColumn] };
    if (!row.label) throw new Error(`${spec.id} row ${i + 2}: the label is missing.`);
    for (const c of spec.columns) {
      const v = src[c.name];
      if (v === '' || v === 'NA') { row[c.name] = null; continue; }
      row[c.name] = c.type === 'number' ? Number(v) : v;
      if (c.type === 'number' && !Number.isFinite(row[c.name])) throw new Error(`${spec.id} row ${i + 2}: “${c.name}” must be a number.`);
    }
    return row;
  });
}

let manifest;
const cache = {};

export async function loadDataset(id) {
  if (cache[id]) return cache[id];
  if (!manifest) {
    const res = await fetch('./datasets/dataset-manifest.json');
    if (!res.ok) throw new Error('The dataset catalogue could not be loaded.');
    manifest = await res.json();
  }
  const spec = manifest.datasets.find((d) => d.id === id);
  if (!spec) throw new Error(`Unknown dataset “${id}”.`);
  const res = await fetch(spec.assetPath);
  if (!res.ok) throw new Error(`The data file could not be loaded (HTTP ${res.status}).`);
  return (cache[id] = { spec, rows: toRows(parseCSV(await res.text()), spec) });
}
