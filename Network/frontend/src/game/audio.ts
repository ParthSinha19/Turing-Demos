import feedback from '@/assets/audio/feedback.ogg.asset.json';
/** One lazily unlocked audio graph, capped at four feedback voices. */
export function createAudio() {
 let context: AudioContext | null = null; let master: GainNode | null = null; let ui: GainNode | null = null; let buffer: AudioBuffer | null = null; let enabled = false; let loading = false; let voices = 0;
 async function unlock() {
  if (!context) { context = new AudioContext(); master = context.createGain(); ui = context.createGain(); const limiter = context.createDynamicsCompressor(); ui.connect(master); master.connect(limiter); limiter.connect(context.destination); master.gain.value = enabled ? 0.35 : 0; }
  await context.resume();
  if (!buffer && !loading) { loading = true; try { const response = await fetch(feedback.url); if (response.ok) buffer = await context.decodeAudioData(await response.arrayBuffer()); } catch { /* Audio is optional; visual events remain authoritative. */ } finally { loading = false; } }
 }
 return { unlock, setEnabled(value: boolean) { enabled = value; if (master && context) master.gain.setTargetAtTime(value ? 0.35 : 0, context.currentTime, 0.03); }, play() { if (!enabled || !context || !ui || !buffer || voices >= 4 || document.hidden) return; const sound = context.createBufferSource(); sound.buffer = buffer; sound.connect(ui); voices++; sound.onended = () => { voices--; sound.disconnect(); }; sound.start(); }, dispose() { void context?.close(); } };
}
