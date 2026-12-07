import { MeshoptCompression } from '@babylonjs/core';

// 모델은 meshopt 로 압축돼 있다 (npm run assets). 디코더는 CDN 대신 우리 사이트에서 받는다
MeshoptCompression.Configuration = { decoder: { url: new URL('meshopt_decoder.js', document.baseURI).href } };

const canvas = document.getElementById('game') as HTMLCanvasElement;
const q = new URLSearchParams(location.search);
if (q.has('anim') || q.has('pose')) {
  const { debugView } = await import('./game/debug');
  await debugView(canvas, q);
} else {
  document.body.insertAdjacentHTML('beforeend', '<div style="position:fixed;inset:0;display:grid;place-items:center;font-size:28px">칼끝 결투</div>');
}
