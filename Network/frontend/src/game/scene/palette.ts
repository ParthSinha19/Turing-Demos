/** Three.js cannot parse oklch: resolve semantic CSS tokens through browser colour management. */
export function scenePalette() {
 const names = ['water', 'deep-water', 'land', 'sand', 'rock', 'path', 'rail', 'accent', 'visited', 'discovered', 'space', 'moon', 'building', 'ink', 'paper'] as const;
 const canvas = document.createElement('canvas'); canvas.width = 1; canvas.height = 1;
 const ctx = canvas.getContext('2d', { willReadFrequently: true });
 const styles = getComputedStyle(document.documentElement);
 return Object.fromEntries(names.map(name => {
  if (!ctx) return [name, 'gray'];
  ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = styles.getPropertyValue(`--scene-${name}`).trim(); ctx.fillRect(0, 0, 1, 1);
  const data = ctx.getImageData(0, 0, 1, 1).data;
  return [name, `#${Array.from(data).slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join('')}`];
 })) as Record<typeof names[number], string>;
}
export type ScenePalette = ReturnType<typeof scenePalette>;
