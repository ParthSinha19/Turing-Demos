import { addAndNorm } from '../../../engine/transformer.js';
import { add, scale, layerNorm } from '../../../engine/tensor.js';

export const X = [[1, 2, 3, 4]];
export const SOFT = scale(X, 0.4);
export const GROW = scale(X, 0.5);
export const ADDED = add(X, SOFT);
export const NORMALISED = addAndNorm(X, SOFT);

export function runStack(layers = 6, { residual = false, normalise = false, subFactor = 0.4 } = {}) {
  let value = X.map((r) => r.slice());
  const trace = [];
  for (let i = 0; i < layers; i++) {
    const sub = scale(value, subFactor);
    const result = addAndNorm(value, sub, { residual, normalise });
    value = result.output;
    trace.push({ input: result.summed, output: value.map((r) => r.slice()) });
  }
  return { output: value, trace, startMagnitude: Math.sqrt(X[0].reduce((s,v)=>s+v*v,0)), endMagnitude: Math.sqrt(value[0].reduce((s,v)=>s+v*v,0)) };
}

export const VANISHING = runStack(6, { residual: false, normalise: false, subFactor: 0.35 });
export const PRESERVED = runStack(6, { residual: true, normalise: false, subFactor: 0.35 });
export const RUNAWAY = runStack(6, { residual: true, normalise: false, subFactor: 0.75 });
export const STABLE = runStack(6, { residual: true, normalise: true, subFactor: 0.75 });

export const judgeLost = (s) => s?.layers===6 && s?.endMagnitude<s?.startMagnitude;
export const judgeShortcut = (s) => s?.residual === true && Array.isArray(s?.output) && s.output[0].some((v,i)=>Math.abs(v-X[0][i])>1e-6);
export const judgeAdd = (s) => Array.isArray(s?.result) && s.result.length===1 && s.result[0].every((v,i)=>Math.abs(v-ADDED[0][i])<1e-8);
export const judgeNorm = (s) => Array.isArray(s?.output) && Math.abs(s.mean)<1e-6 && Math.abs(s.variance-1)<1e-4;
export const judgeOrder = (s) => s?.addFirst===true && s?.normSecond===true && Array.isArray(s?.output) && s.output[0].every((v,i)=>Math.abs(v-NORMALISED.output[0][i])<1e-8);
export const judgeStableStack = (s) => s?.layers===6 && s?.residual===true && s?.normalise===true && Array.isArray(s?.output) && s.output.flat().every(Number.isFinite);
export const judgeVanishing = (s) => s?.residual===true && s?.normalise===false && s?.endMagnitude>s?.startMagnitude;
export const judgeRunaway = (s) => s?.normalise===true && s?.variance<1.01 && s?.variance>0.99;
export const judgeDesign = (s) => s?.residual===true && s?.normalise===true && s?.layers>=2 && s?.layers<=6 && s?.computed===true;
export const judgeMastery = (s) => judgeStableStack(s) && s?.checkedResidual===true && s?.checkedNorm===true;
