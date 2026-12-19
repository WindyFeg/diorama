import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const template = await readFile('viewer.html', 'utf8');
const license = await readFile('node_modules/three/LICENSE', 'utf8');
if (!template.includes('<script>')) throw new Error('Missing viewer script');

async function bundle(entry, output) {
  const { outputFiles } = await build({
    entryPoints: [entry],
    bundle: true,
    minify: true,
    loader: { '.jpg':'dataurl', '.png':'dataurl', '.webp':'dataurl', '.glsl':'text' },
    write: false,
  });
  const script = outputFiles[0].text.replaceAll(/<\/script/gi, '<\\/script');
  await writeFile(output, template.replace(/<script>.*?<\/script>/s,
    () => `<!-- Three.js\n${license} -->\n<script>${script}</script>`));
}

await Promise.all([bundle('scene.js','photo.html'), bundle('walk/explore.js','index.html')]);
