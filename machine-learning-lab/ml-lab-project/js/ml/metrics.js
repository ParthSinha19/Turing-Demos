export function evaluate(predictions, labels) {
  const matrix = labels.map(() => labels.map(() => 0));
  let correct = 0;
  for (const p of predictions) {
    if (p.predicted === p.actual) correct++;
    const a = labels.indexOf(p.actual), b = labels.indexOf(p.predicted);
    if (a >= 0 && b >= 0) matrix[a][b]++;
  }
  const perClass = labels.map((label, i) => {
    const tp = matrix[i][i];
    const actual = matrix[i].reduce((s, n) => s + n, 0);
    const guessed = matrix.reduce((s, row) => s + row[i], 0);
    return { label, total: actual, correct: tp, recall: actual ? tp / actual : null, precision: guessed ? tp / guessed : null };
  });
  return { correct, total: predictions.length, accuracy: predictions.length ? correct / predictions.length : 0, matrix, perClass, labels };
}
