// 생성물(data/gen)을 폰용으로 줄여 src/public/assets 에 쓴다 (party_rpg_261116/src/tools/optimize-assets.mjs 와 같은 방식)
// - 캐릭터: src/tools/characters.json 의 id 마다 data/gen/{id}_rig.glb → {id}.glb (텍스처 WebP 1024, meshopt)
//   확인용으로 meshopt 없이 텍스처만 줄인 data/gen/{id}_1024.glb 도 쓴다 (Blender 로 얼굴 보기)
// - 칼: data/gen/sword_{long,great}.glb → sword_{long,great}.glb
// - 동작: party_rpg 의 UAL1·UAL2 에서 쓰는 동작만 남기고 메시는 버린다 → ual1.glb, ual2.glb
// - meshopt 디코더를 src/public/meshopt_decoder.js 로 복사 (Babylon 이 CDN 대신 이것을 쓴다)
// 실행: npm run assets
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, resample, textureCompress } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';

const OUT = 'src/public/assets';
const UAL = 'C:/Users/USER/Desktop/yongbeom/party_rpg_261116/public/assets/q/anim';
const KEEP = ['Sword_Idle', 'Sword_Attack', 'Sword_Regular_A', 'Sword_Regular_B', 'Sword_Regular_C', 'Sword_Regular_Combo', 'Sword_Heavy_Combo',
  'Sword_Dash', 'Sword_Block', 'Roll', 'Hit_Chest', 'Hit_Head', 'Hit_Knockback', 'Death01', 'LayToIdle', 'Jog_Fwd_Loop'];

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
fs.mkdirSync(OUT, { recursive: true });
const kb = f => (fs.statSync(f).size / 1024).toFixed(0).padStart(6) + 'KB';
let total = 0;

async function write(src, dst, prep, { compress = true } = {}) {
  const doc = await io.read(src);
  if (prep) await prep(doc);
  await doc.transform(resample(), dedup(), prune(), ...(compress ? [meshopt({ encoder: MeshoptEncoder, level: 'medium' })] : []));
  await io.write(dst, doc);
  if (dst.startsWith(OUT)) total += fs.statSync(dst).size;
  console.log(`${src.padEnd(40)} ${kb(src)} → ${dst.padEnd(36)} ${kb(dst)}`);
}

const webp = (size = 1024) => doc => doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size] }));
const webp1024 = webp();

for (const { id, tex } of JSON.parse(fs.readFileSync('src/tools/characters.json', 'utf8'))) {
  const src = `data/gen/${id}_rig.glb`;
  if (!fs.existsSync(src)) { console.log(`${src} 없음 — 건너뜀`); continue; }
  await write(src, `${OUT}/${id}.glb`, webp(tex));   // tex: 캐릭터마다 텍스처 크기 (기본 1024)
  await write(src, `data/gen/${id}_1024.glb`, webp1024, { compress: false });
}
for (const kind of ['long', 'great']) await write(`data/gen/sword_${kind}.glb`, `${OUT}/sword_${kind}.glb`);

for (const f of ['UAL1', 'UAL2']) {
  await write(`${UAL}/${f}.glb`, `${OUT}/${f.toLowerCase()}.glb`, doc => {
    const root = doc.getRoot();
    for (const a of root.listAnimations()) {
      if (KEEP.includes(a.getName())) continue;
      a.listSamplers().forEach(s => s.dispose());
      a.listChannels().forEach(c => c.dispose());
      a.dispose();
    }
    for (const n of root.listNodes()) n.setMesh(null);   // 마네킹 몸은 필요 없다 (뼈 이름만 쓴다)
  });
}

fs.copyFileSync('node_modules/meshoptimizer/meshopt_decoder.cjs', 'src/public/meshopt_decoder.js');
console.log(`합계 ${(total / 1048576).toFixed(2)}MB`);
