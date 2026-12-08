// 화면 기법 시험 (주소 ?look={pixel|palette|toon|ink}, 픽셀 계열은 &lines={세로 픽셀 수}). 기본은 매끈한 3D
// pixel: 낮은 해상도 + 윤곽선 + 밝기 단계 / palette: 픽셀 + 정한 24색에 맞춤(격자 무늬 섞기)
// toon: 원래 해상도 + 굵은 윤곽선 + 밝기 단계 / ink: 수묵화(먹·한지 두 색 + 붉은 것만 남김)
import { type ArcRotateCamera, Effect, type Engine, PostProcess, type Scene, Vector2 } from '@babylonjs/core';

export type Look = 'smooth' | 'pixel' | 'palette' | 'toon' | 'ink';
const MODE: Record<Exclude<Look, 'smooth'>, number> = { pixel: 0, palette: 1, toon: 0, ink: 2 };

// 먹색 8, 대나무 4, 흙 5, 살 2, 붉은 3, 한지 2
const PALETTE = ['0e0f12', '1c1f24', '2b3036', '3d444b', '56606a', '76828c', '9aa6ad', 'c3cbcf', '1f2b1f', '2f4430', '4a6448', '6f8a66',
  '2a231c', '43382c', '5e5040', '85735c', 'b09a7c', 'c9a07f', '8e6650', '4a1016', '7c1a22', 'b3262e', 'e8e2d4', 'f4efe4']
  .flatMap(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255));

Effect.ShadersStore.lookFragmentShader = `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform sampler2D depthSampler;
uniform vec2 texel;
uniform vec2 size;
uniform float levels;
uniform float mode;
uniform float reach;
uniform vec3 pal[24];
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
float bayer4(vec2 a) { return bayer2(.5 * a) * .25 + bayer2(a); }
void main() {
  vec3 c = texture2D(textureSampler, vUV).rgb;
  float d = texture2D(depthSampler, vUV).r;
  vec2 o = texel * reach;
  float n = max(max(texture2D(depthSampler, vUV + vec2(o.x, 0.)).r, texture2D(depthSampler, vUV - vec2(o.x, 0.)).r),
                max(texture2D(depthSampler, vUV + vec2(0., o.y)).r, texture2D(depthSampler, vUV - vec2(0., o.y)).r));
  bool edge = (n - d) / max(d, 1e-4) > 0.12;   // 뒤가 멀리 떨어진 앞쪽 가장자리
  float l = max(dot(c, vec3(0.299, 0.587, 0.114)), 1e-4);
  if (mode < 0.5) {
    c *= (floor(l * levels + 0.5) / levels) / l;   // 밝기만 단계로 (색조는 그대로)
    if (edge) c *= 0.35;
  } else if (mode < 1.5) {
    vec3 q = c + (bayer4(vUV * size) - 0.5) * 0.08;
    float best = 1e9; vec3 pick = c;
    for (int i = 0; i < 24; i++) { vec3 e = q - pal[i]; float k = dot(e, e); if (k < best) { best = k; pick = pal[i]; } }
    c = edge ? pal[0] : pick;
  } else {
    float s = floor(l * levels + 0.5) / levels;
    c = mix(vec3(0.07, 0.07, 0.08), vec3(0.93, 0.9, 0.83), smoothstep(0.02, 0.4, s));   // 한지가 주가 되게
    vec3 o3 = texture2D(textureSampler, vUV).rgb;
    if (o3.r > 0.12 && o3.g < o3.r * 0.55 && o3.b < o3.r * 0.5) c = vec3(0.62, 0.1, 0.12);   // 진한 붉은 것(띠·피)만 남긴다 (살색 제외)
    if (edge) c = vec3(0.07, 0.07, 0.08);
  }
  gl_FragColor = vec4(c, 1.);
}`;

export function lookFromUrl(): Look {
  const v = new URLSearchParams(location.search).get('look');
  return v === 'pixel' || v === 'palette' || v === 'toon' || v === 'ink' ? v : 'smooth';
}

/** 기법을 카메라 맨 끝 후처리로 붙인다. 픽셀 계열은 세로 lines 픽셀로 그린다 */
export function applyLook(look: Look, engine: Engine, scene: Scene, camera: ArcRotateCamera) {
  if (look === 'smooth') return;
  const pixel = look === 'pixel' || look === 'palette';
  if (pixel) {
    const lines = Number(new URLSearchParams(location.search).get('lines')) || 300;
    const canvas = engine.getRenderingCanvas()!;
    canvas.style.imageRendering = 'pixelated';
    const fit = () => { engine.setHardwareScalingLevel(canvas.clientHeight / lines); engine.resize(); };
    fit();
    addEventListener('resize', fit);
  }
  camera.maxZ = 60;   // 깊이 값을 가까운 곳에 촘촘히 쓰게
  const depth = scene.enableDepthRenderer(camera, false).getDepthMap();
  const pp = new PostProcess('look', 'look', ['texel', 'size', 'levels', 'mode', 'reach', 'pal'], ['depthSampler'], 1, camera);
  pp.onApply = e => {
    const w = engine.getRenderWidth(), h = engine.getRenderHeight();
    e.setTexture('depthSampler', depth);
    e.setVector2('texel', new Vector2(1 / w, 1 / h));
    e.setVector2('size', new Vector2(w, h));
    e.setFloat('levels', look === 'toon' ? 5 : look === 'ink' ? 6 : 14);
    e.setFloat('mode', MODE[look]);
    e.setFloat('reach', pixel ? 1 : 2);
    e.setArray3('pal', PALETTE);
  };
}
