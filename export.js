import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { town } from './walk/canal.js';
import { Navigation } from './walk/navigation.js';

// The exporter reads Blobs with the browser FileReader API.
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};

const exporter = new GLTFExporter();
exporter.register(writer => {
  const textures = new Map();
  return {
    async writeMaterialAsync(material, def) {
      const name = material.userData.finish;
      if (!name) return;
      if (!textures.has(name)) {
        const bytes = await readFile(`textures/${name}.jpg`);
        const bufferView = await writer.processBufferViewImage(new Blob([bytes]));
        const images = writer.json.images ??= [];
        const maps = writer.json.textures ??= [];
        const source = images.push({ name, mimeType:'image/jpeg', bufferView }) - 1;
        textures.set(name, maps.push({ source }) - 1);
      }
      def.pbrMetallicRoughness.baseColorTexture = { index:textures.get(name) };
    }
  };
});

const { root } = town(new Navigation());
// Embedded JPEGs are stored top-down; glTF's texture origin is at the top.
const flipped = new Set();
root.traverse(obj => {
  const uv = obj.geometry?.attributes.uv;
  if (!uv || flipped.has(uv)) return;
  for (let i=0; i<uv.count; ++i) uv.setY(i,1-uv.getY(i));
  flipped.add(uv);
});
const glb = await exporter.parseAsync(root, { binary:true, trs:true });
await writeFile('HoiAn.glb', new Uint8Array(glb));
await mkdir('dist', { recursive:true });
for (const file of ['index.html', 'photo.html', 'HoiAn.glb'])
  await copyFile(file, `dist/${file}`);
