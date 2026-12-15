import { readdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const assets = {};
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else assets['/' + relative(root, path)] = { type: mime[extname(path)] || 'application/octet-stream', data: (await readFile(path)).toString('base64') };
  }
}
await walk(root);
const source = 'export default ' + JSON.stringify(assets) + ';\n';
if (Buffer.byteLength(source) > 3 * 1024 * 1024) throw new Error('ESA demo assets exceed 3 MB budget');
await writeFile(resolve(root, '../esa/assets.generated.mjs'), source);
console.log(`ESA assets: ${Object.keys(assets).length} files, ${Buffer.byteLength(source)} bytes`);
