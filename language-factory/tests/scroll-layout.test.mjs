import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../css/style.css', import.meta.url), 'utf8');
const screens = await readFile(new URL('../js/ui/screens.js', import.meta.url), 'utf8');
const runner = await readFile(new URL('../js/ui/levelRunner.js', import.meta.url), 'utf8');

assert.match(css, /#screen\.is-level-screen\s*\{[^}]*overflow-y:\s*auto/s,
  'the exercise screen itself owns vertical scrolling');
assert.match(css, /#screen\.is-level-screen\s*\{[^}]*-webkit-overflow-scrolling:\s*touch/s,
  'the screen supports momentum scrolling on touch devices');
assert.match(css, /#screen\.is-level-screen::-webkit-scrollbar\s*\{[^}]*width:\s*14px/s,
  'the exercise screen has a visible scrollbar on WebKit browsers');
assert.match(css, /\.level-viewport\s*\{[^}]*position:\s*relative/s,
  'level content remains in normal document flow');
assert.match(css, /\.level-viewport\s*\{[^}]*overflow:\s*visible/s,
  'the viewport does not clip the content that must be scrolled');
assert.match(screens, /screen\.classList\.add\('is-level-screen'\)/);
assert.match(screens, /screen\.tabIndex\s*=\s*0/);
assert.match(screens, /screen\.setAttribute\('aria-label'/);
assert.doesNotMatch(runner, /class="level-body"[^>]*tabindex=/,
  'avoid a nested focus/scroll target inside the exercise');
console.log('Scroll layout: the exercise screen is the scroll container and supports keyboard/touch');
