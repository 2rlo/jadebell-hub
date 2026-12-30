import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Script } from 'node:vm';

const dist = new URL('../dist/', import.meta.url);
const site = 'https://demo.jeongwonjo.dev/';
const read = name => readFileSync(new URL(name, dist), 'utf8');
const html = read('index.html');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
const styles = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m => m[1]);
const assets = ['index.html', 'preview.png', ...styles, ...scripts];

// Only publish standalone assets referenced by the demo, never an extra directory or a symlink.
const files = readdirSync(dist, { withFileTypes: true });
assert(files.every(f => f.isFile() && /^[a-z][a-z0-9-]*\.(html|js|css|png)$/.test(f.name)));
assert.deepEqual(files.map(f => f.name).sort(), assets.slice().sort(), 'Check dist files and references');
assert.equal(scripts[0], 'data.js');
assert.equal(scripts.at(-1), 'actions.js');
assert.deepEqual(styles, ['hub.css', 'ui.css']);
const sources = scripts.map(file => {
  const text = read(file);
  new Script(text, { filename: file });
  return text;
});
// Classic scripts share one global scope. Detect duplicate top-level declarations too.
new Script(sources.join('\n;\n'));
for (const [, js] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Script(js);
for (const [i, flag] of ['--hub-base-loaded', '--hub-ui-loaded'].entries()) {
  assert(read(styles[i]).includes(flag), 'Missing CSS readiness marker in ' + styles[i]);
}
assert(html.includes('rel="canonical" href="' + site + '"'));
assert(html.includes('property="og:url" content="' + site + '"'));
for (const tag of ['property="og:image"', 'name="twitter:image"']) {
  assert(html.includes(tag + ' content="' + site + 'preview.png"'));
}
const preview = readFileSync(new URL('preview.png', dist));
assert.equal(preview.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
assert.equal(preview.readUInt32BE(16), 1200);
assert.equal(preview.readUInt32BE(20), 630);
console.log('Checked ' + assets.length + ' public files, JavaScript syntax and share metadata.');
