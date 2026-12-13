import { feedForward } from '../../../engine/transformer.js';
import { zeros, identity } from '../../../engine/tensor.js';

export const D_MODEL = 4;
export const TOKENS = ['The', 'small', 'robot'];
export const X = [
  [1, -2, 1, 0],
  [2, 1, -1, 1],
  [-1, 2, 0, -2],
];
export const PARAMS = {
  W1: [
    [1, 0, 0, 1, -1, 0],
    [0, 1, 0, 1, 0, -1],
    [0, 0, 1, -1, 1, 0],
    [1, -1, 1, 0, 0, 1],
  ],
  b1: [0.1, -0.1, 0, 0.2, 0, -0.1],
  W2: [
    [0.5, 0, 0, 0],
    [0, 0.5, 0, 0],
    [0, 0, 0.5, 0],
    [0.25, 0.25, 0, 0],
    [0, 0.25, 0.25, 0],
    [0.25, 0, 0.25, 0.5],
  ],
  b2: [0, 0, 0, 0],
};
export const RESULT = feedForward(PARAMS, X);
export const TOKEN_RESULT = feedForward(PARAMS, [X[1]]);

export function paramsForWidth(width) {
  const w = Math.max(1, Math.min(8, Number(width) || 1));
  const W1 = Array.from({ length: D_MODEL }, (_, i) => Array.from({ length: w }, (_, j) => {
    const base = PARAMS.W1[i][j % PARAMS.W1[i].length];
    return j < PARAMS.W1[i].length ? base : (i === j % D_MODEL ? 0.5 : 0.1);
  }));
  const W2 = Array.from({ length: w }, (_, i) => Array.from({ length: D_MODEL }, (_, j) => i < PARAMS.W2.length ? PARAMS.W2[i][j] : (i % D_MODEL === j ? 0.2 : 0)));
  return { W1, b1: Array.from({ length: w }, (_, i) => PARAMS.b1[i % PARAMS.b1.length]), W2, b2: [0, 0, 0, 0] };
}

export const DEAD_PARAMS = {
  W1: zeros(4, 4), b1: [-1, -1, -1, -1], W2: identity(4), b2: [0, 0, 0, 0],
};
export const LIVE_PARAMS = {
  W1: identity(4), b1: [1, 1, 1, 1], W2: identity(4), b2: [0, 0, 0, 0],
};
export const DEAD_RESULT = feedForward(DEAD_PARAMS, [[1, 1, 1, 1]]);
export const LIVE_RESULT = feedForward(LIVE_PARAMS, [[1, 1, 1, 1]]);

export const judgeShape = (s) => s?.input === 4 && s?.hidden === 6 && s?.output === 4;
export const judgeHidden = (s) => { const v = Array.isArray(s) ? s : s?.hidden; return Array.isArray(v) && v.length === 6 && v.some((x) => x > 0) && v.every(Number.isFinite); };
export const judgeRelu = (s) => Number(s?.input) < 0 ? s?.output === 0 : s?.output === Math.max(0, Number(s.input));
export const judgeStages = (s) => s?.linear === true && s?.gate === true && s?.projected === true && s?.output?.length === 4;
export const judgePositionwise = (s) => Array.isArray(s?.outputs) && s.outputs.length === X.length && s.outputs.every((r,i) => r.length === 4 && r.every((v,j) => Math.abs(v-RESULT.output[i][j])<1e-8)) && s?.sameWeights === true;
export const judgeWidth = (width) => [4, 6, 8].includes(Number(width)) && feedForward(paramsForWidth(width), [X[0]]).hidden[0].length === Number(width);
export const judgeAlive = (hidden) => Array.isArray(hidden) && hidden.some((v) => v > 0);
export const judgeDimensions = (s) => s?.input === 4 && s?.w1Rows === 4 && s?.w1Cols === s?.w2Rows && s?.w2Cols === 4;
export const judgeDesign = (s) => [4, 6, 8].includes(Number(s?.width)) && s?.input === 4 && s?.output === 4 && s?.active >= 3 && Array.isArray(s?.result) && s.result.length === 4;
export const judgeMastery = (s) => judgeShape(s) && s?.ran === true && s?.shared === true && s?.relu === true;
