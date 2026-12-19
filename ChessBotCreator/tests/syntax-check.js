'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const jsFiles = [];
for (const folder of ['backend/js', 'js', 'tests']) {
  for (const entry of fs.readdirSync(path.join(root, folder))) {
    if (entry.endsWith('.js')) jsFiles.push(path.join(root, folder, entry));
  }
}
for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(`${path.relative(root, file)}\n${result.stderr || result.stdout}`);
    process.exit(1);
  }
}
const html = fs.readFileSync(path.join(root, 'chess-bot-creator.html'), 'utf8');
const inline = html.match(/<script>([\s\S]*?)<\/script>/);
if (!inline) throw new Error('Integrated HTML has no inline application script.');
new vm.Script(inline[1], { filename: 'chess-bot-creator.inline.js' });
console.log(`JavaScript syntax: ${jsFiles.length + 1} files parsed successfully.`);
