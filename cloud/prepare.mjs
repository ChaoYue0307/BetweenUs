// Run from any directory. AppDeploy supplies the html-static scaffold and SDK.
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'cloud-build');
const read = file => readFile(resolve(root, file), 'utf8');
const write = async (file, body) => {
  const path = resolve(out, file);
  await mkdir(dirname(path), {recursive:true});
  return writeFile(path, body);
};

const html = (await read('index.html'))
  .replace(/  <link rel="stylesheet"[^\n]+\n/, '')
  .replace(/  <script src="\.\/questions.js"[\s\S]+?<\/body>/, '  <script type="module" src="./src/main.ts"></script>\n</body>');
await write('index.html', html);
await write('src/main.ts', await read('cloud/main.ts'));
for (const name of ['styles.css','questions.js','cases.js','notes.js','logic.js','publicity.js','app.js']) {
  await write('src/' + name, (await read(name)).replace('./public/resources/lake.webp','./resources/lake.webp').replaceAll('./public/resources/','/resources/'));
}
for (const name of ['backend/index.ts','tests/tests.json']) await write(name, await read(name));
await mkdir(resolve(out, 'public/resources'), {recursive:true});
for (const file of ['lake.webp','ui.woff2','title.woff2']) {
  await copyFile(resolve(root, 'public/resources', file), resolve(out, 'public/resources', file));
}
