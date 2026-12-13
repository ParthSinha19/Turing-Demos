// The Language Factory - educational Transformer engine.
// Small, deterministic, and every function returns its intermediate values so the
// factory can animate REAL computations rather than scripted approximations.
// This implements the ORIGINAL encoder-decoder Transformer (Vaswani et al., 2017).
import {
  mulberry32, randMatrix, matmul, add, scale, transpose, softmax, layerNorm,
  concatCols, sliceCols, relu, addBias, zeros, argmax,
} from './tensor.js';

export const SPECIAL = { PAD: '<pad>', UNK: '<unk>', BOS: '<start>', EOS: '<end>' };

/* ---------------------------------------------------------------- Tokeniser */

export class Tokenizer {
  /** @param {string[]} words vocabulary words (lowercase). Special tokens are added first. */
  /**
   * @param {string[]} words vocabulary entries. Entries starting with "##" are word-continuation pieces (subword mode).
   * @param {object} [options] { lowercase=true, splitPunctuation=true, subword=false }
   */
  constructor(words, options = {}) {
    this.options = { lowercase: true, splitPunctuation: true, subword: false, ...options };
    this.itos = [SPECIAL.PAD, SPECIAL.UNK, SPECIAL.BOS, SPECIAL.EOS, ...words];
    this.stoi = new Map(this.itos.map((w, i) => [w, i]));
  }
  get size() { return this.itos.length; }

  /** Split text into word / punctuation pieces according to the cutter settings. */
  split(text) {
    const t = this.options.lowercase ? text.toLowerCase() : text;
    const re = this.options.splitPunctuation ? /[A-Za-z0-9']+|[^\sA-Za-z0-9']/g : /\S+/g;
    return t.match(re) || [];
  }

  /** Greedy longest-match: "unhappiness" -> un + ##happi + ##ness, or null if it cannot be covered. */
  splitIntoPieces(word) {
    const pieces = [];
    let start = 0;
    while (start < word.length) {
      let end = word.length, found = null;
      while (end > start) {
        const cand = (start === 0 ? '' : '##') + word.slice(start, end);
        if (this.stoi.has(cand)) { found = cand; break; }
        end--;
      }
      if (!found) return null;
      pieces.push(found);
      start = end;
    }
    return pieces;
  }

  /** Text -> [{text, id, known, word}] (word = the whole word a piece came from) */
  tokenize(text) {
    const unk = this.stoi.get(SPECIAL.UNK);
    const out = [];
    for (const t of this.split(text)) {
      if (this.stoi.has(t)) { out.push({ text: t, id: this.stoi.get(t), known: true, word: t }); continue; }
      const pieces = this.options.subword ? this.splitIntoPieces(t) : null;
      if (pieces) pieces.forEach((p) => out.push({ text: p, id: this.stoi.get(p), known: true, word: t, piece: true }));
      else out.push({ text: t, id: unk, known: false, word: t });
    }
    return out;
  }

  encode(text, { bos = false, eos = false } = {}) {
    const ids = this.tokenize(text).map((t) => t.id);
    if (bos) ids.unshift(this.stoi.get(SPECIAL.BOS));
    if (eos) ids.push(this.stoi.get(SPECIAL.EOS));
    return ids;
  }

  decode(ids, { skipSpecial = true } = {}) {
    return ids
      .map((i) => this.itos[i] ?? SPECIAL.UNK)
      .filter((w) => !(skipSpecial && Object.values(SPECIAL).includes(w)))
      .join(' ')
      .replace(/ ?## ?/g, '')
      .replace(/ ([.,!?;:])/g, '$1');
  }
}

/* ----------------------------------------------------------------- Embeddings */

/** Look up one row of the embedding table per token id. */
export function embed(table, ids) {
  return ids.map((id) => table[id].slice());
}

/** Sinusoidal positional encoding from the original paper. Returns [n][d]. */
export function positionalEncoding(n, d, offset = 0) {
  const pe = zeros(n, d);
  for (let pos = 0; pos < n; pos++)
    for (let i = 0; i < d; i++) {
      const rate = 1 / Math.pow(10000, (2 * Math.floor(i / 2)) / d);
      pe[pos][i] = i % 2 === 0 ? Math.sin((pos + offset) * rate) : Math.cos((pos + offset) * rate);
    }
  return pe;
}

/* ------------------------------------------------------------------ Attention */

/** Lower-triangular mask: position i may look at j <= i. Returns additive mask (0 or -Infinity). */
export function causalMask(n, m = n) {
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: m }, (_, j) => (j <= i ? 0 : -Infinity)));
}

/**
 * Scaled dot-product attention: softmax(Q K^T / sqrt(dk) + mask) V
 * Returns every intermediate so it can be inspected.
 */
export function scaledDotProductAttention(Q, K, V, mask = null) {
  const dk = Q[0].length;
  const raw = matmul(Q, transpose(K));
  const scores = scale(raw, 1 / Math.sqrt(dk));
  const masked = mask ? add(scores, mask) : scores;
  const weights = softmax(masked);
  const output = matmul(weights, V);
  return { rawScores: raw, scores, masked, weights, output };
}

/**
 * Re-run attention with a temperature and/or hand-adjusted attention weights.
 * `weightOverrides`, when supplied, is a row-by-row non-negative weight matrix.
 * Each row is normalised before it is used, then multiplied by V by the real engine.
 * This is useful for teaching: a learner can move one weight and immediately see
 * how the blended output changes without replacing the underlying computation.
 */
export function attentionWithOverrides(Q, K, V, { mask = null, temperature = 1, weightOverrides = null } = {}) {
  const dk = Q[0].length;
  const rawScores = matmul(Q, transpose(K));
  const scores = scale(rawScores, 1 / Math.sqrt(dk));
  const masked = mask ? add(scores, mask) : scores;
  let weights = softmax(masked, temperature);
  if (Array.isArray(weightOverrides)) {
    weights = weights.map((row, i) => {
      const candidate = weightOverrides[i];
      if (!Array.isArray(candidate) || candidate.length !== row.length) return row;
      const clean = candidate.map((v, j) => (masked[i][j] === -Infinity ? 0 : Math.max(0, Number.isFinite(v) ? v : 0)));
      const total = clean.reduce((a, b) => a + b, 0);
      return total > 0 ? clean.map((v) => v / total) : row;
    });
  }
  const output = matmul(weights, V);
  return { rawScores, scores, masked, weights, output };
}

/**
 * Multi-head attention. `xq` supplies queries, `xkv` supplies keys & values.
 *  - encoder self-attention : xq === xkv (the source sentence), no mask
 *  - decoder masked self-att: xq === xkv (the output so far), causal mask
 *  - cross-attention        : xq = decoder states, xkv = ENCODER MEMORY, no mask
 */
export function multiHeadAttention(params, xq, xkv, { mask = null, heads = params.heads, disabledHeads = [] } = {}) {
  const dModel = xq[0].length;
  const dk = dModel / heads;
  const Q = matmul(xq, params.Wq);
  const K = matmul(xkv, params.Wk);
  const V = matmul(xkv, params.Wv);
  const perHead = [];
  for (let h = 0; h < heads; h++) {
    const q = sliceCols(Q, h * dk, (h + 1) * dk);
    const k = sliceCols(K, h * dk, (h + 1) * dk);
    const v = sliceCols(V, h * dk, (h + 1) * dk);
    const r = scaledDotProductAttention(q, k, v, mask);
    if (disabledHeads.includes(h)) r.output = r.output.map((row) => row.map(() => 0));
    perHead.push({ q, k, v, ...r });
  }
  const concat = concatCols(perHead.map((p) => p.output));
  const output = matmul(concat, params.Wo);
  return { Q, K, V, heads: perHead, concat, output };
}

/* ------------------------------------------------------- Feed-forward & glue */

export function feedForward(params, x) {
  const hiddenPre = addBias(matmul(x, params.W1), params.b1);
  const hidden = relu(hiddenPre);
  const output = addBias(matmul(hidden, params.W2), params.b2);
  return { hiddenPre, hidden, output };
}

/** Residual connection + layer norm ("Add & Norm"). Flags let levels break the machine on purpose. */
export function addAndNorm(x, sub, { residual = true, normalise = true } = {}) {
  const summed = residual ? add(x, sub) : sub;
  const output = normalise ? layerNorm(summed) : summed;
  return { summed, output };
}

/* --------------------------------------------------------- Layers & the model */

export function encoderLayer(p, x, opts = {}) {
  const att = multiHeadAttention(p.attn, x, x, { mask: null, ...opts.attn });
  const n1 = addAndNorm(x, att.output, opts);
  const ff = feedForward(p.ffn, n1.output);
  const n2 = addAndNorm(n1.output, ff.output, opts);
  return { att, n1, ff, n2, output: n2.output };
}

export function decoderLayer(p, y, memory, opts = {}) {
  const n = y.length;
  const mask = opts.noCausalMask ? null : causalMask(n);
  const self = multiHeadAttention(p.selfAttn, y, y, { mask, ...opts.attn });
  const n1 = addAndNorm(y, self.output, opts);
  const cross = memory ? multiHeadAttention(p.crossAttn, n1.output, memory, { mask: null, ...opts.attn }) : null;
  const n2 = cross ? addAndNorm(n1.output, cross.output, opts) : { output: n1.output };
  const ff = feedForward(p.ffn, n2.output);
  const n3 = addAndNorm(n2.output, ff.output, opts);
  return { self, n1, cross, n2, ff, n3, output: n3.output };
}

function initAttn(d, heads, rng, s) {
  return {
    heads,
    Wq: randMatrix(d, d, rng, s), Wk: randMatrix(d, d, rng, s),
    Wv: randMatrix(d, d, rng, s), Wo: randMatrix(d, d, rng, s),
  };
}
function initFfn(d, dff, rng, s) {
  return {
    W1: randMatrix(d, dff, rng, s), b1: new Array(dff).fill(0),
    W2: randMatrix(dff, d, rng, s), b2: new Array(d).fill(0),
  };
}

export class MiniTransformer {
  /**
   * @param {object} cfg { tokenizer, dModel, heads, dff, encLayers, decLayers, seed, embeddingTable? }
   */
  constructor(cfg) {
    this.cfg = { dModel: 8, heads: 2, dff: 16, encLayers: 1, decLayers: 1, seed: 7, ...cfg };
    const { tokenizer, dModel, heads, dff, encLayers, decLayers, seed } = this.cfg;
    if (dModel % heads !== 0) throw new Error('dModel must be divisible by heads');
    this.tokenizer = tokenizer;
    const rng = mulberry32(seed);
    const s = 1 / Math.sqrt(dModel);
    this.embeddings = cfg.embeddingTable
      ? cfg.embeddingTable.map((r) => r.slice())
      : randMatrix(tokenizer.size, dModel, rng, 1);
    this.encoder = Array.from({ length: encLayers }, () => ({
      attn: initAttn(dModel, heads, rng, s), ffn: initFfn(dModel, dff, rng, s),
    }));
    this.decoder = Array.from({ length: decLayers }, () => ({
      selfAttn: initAttn(dModel, heads, rng, s), crossAttn: initAttn(dModel, heads, rng, s),
      ffn: initFfn(dModel, dff, rng, s),
    }));
    // Output projection ("tied" to the embedding table, as in the original paper).
    this.outProj = transpose(this.embeddings);
  }

  /** Embedding lookup scaled by sqrt(d) plus positional encoding. */
  inputRepresentation(ids, { usePosition = true, offset = 0 } = {}) {
    const d = this.cfg.dModel;
    const emb = embed(this.embeddings, ids);
    const scaled = scale(emb, Math.sqrt(d));
    const pe = positionalEncoding(ids.length, d, offset);
    const output = usePosition ? add(scaled, pe) : scaled;
    return { emb, scaled, pe, output };
  }

  /** Run the whole ENCODER stack. Returns the "memory" the decoder will read. */
  encode(ids, opts = {}) {
    let x = this.inputRepresentation(ids, opts).output;
    const layers = [];
    for (const p of this.encoder) {
      const r = encoderLayer(p, x, opts);
      layers.push(r);
      x = r.output;
    }
    return { memory: x, layers };
  }

  /** Run the DECODER stack on the output-so-far, reading encoder memory. */
  decode(ids, memory, opts = {}) {
    let y = this.inputRepresentation(ids, opts).output;
    const layers = [];
    for (const p of this.decoder) {
      const r = decoderLayer(p, y, memory, opts);
      layers.push(r);
      y = r.output;
    }
    const logits = matmul(y, this.outProj);
    const probs = softmax(logits);
    return { states: y, layers, logits, probs };
  }

  /** Greedy autoregressive generation: one token at a time, feeding each back in. */
  generate(srcIds, { maxLen = 12, opts = {} } = {}) {
    const { BOS, EOS } = { BOS: this.tokenizer.stoi.get(SPECIAL.BOS), EOS: this.tokenizer.stoi.get(SPECIAL.EOS) };
    const enc = this.encode(srcIds, opts);
    const out = [BOS];
    const steps = [];
    for (let t = 0; t < maxLen; t++) {
      const dec = this.decode(out, enc.memory, opts);
      const lastProbs = dec.probs[dec.probs.length - 1];
      const next = argmax(lastProbs);
      steps.push({ input: out.slice(), nextId: next, probs: lastProbs, dec });
      out.push(next);
      if (next === EOS) break;
    }
    return { memory: enc.memory, encoder: enc, tokens: out, steps };
  }
}
