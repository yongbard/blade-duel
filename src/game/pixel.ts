// 픽셀아트 화면 (시험, 주소에 ?pixel): 낮은 해상도로 그려 또렷한 픽셀로 키우고, 깊이 차이로 윤곽선, 색은 단계로 끊는다
import { type ArcRotateCamera, Effect, type Engine, PostProcess, type Scene, Vector2 } from '@babylonjs/core';

Effect.ShadersStore.pixelOutlineFragmentShader = `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform sampler2D depthSampler;
uniform vec2 texel;
uniform float levels;
void main() {
  vec3 c = texture2D(textureSampler, vUV).rgb;
  float d = texture2D(depthSampler, vUV).r;
  float n = max(max(texture2D(depthSampler, vUV + vec2(texel.x, 0.)).r, texture2D(depthSampler, vUV - vec2(texel.x, 0.)).r),
                max(texture2D(depthSampler, vUV + vec2(0., texel.y)).r, texture2D(depthSampler, vUV - vec2(0., texel.y)).r));
  float l = max(dot(c, vec3(0.299, 0.587, 0.114)), 1e-4);
  c *= (floor(l * levels + 0.5) / levels) / l;                // 밝기만 단계로 (색조는 그대로)
  if ((n - d) / max(d, 1e-4) > 0.12) c *= 0.35;               // 뒤가 멀리 떨어진 앞쪽 가장자리 = 윤곽선
  gl_FragColor = vec4(c, 1.);
}`;

/** 세로 lines 픽셀로 그린다. 화면 크기가 바뀌면 다시 맞춘다 */
export function pixelArt(engine: Engine, scene: Scene, camera: ArcRotateCamera, lines = 300) {
  const canvas = engine.getRenderingCanvas()!;
  canvas.style.imageRendering = 'pixelated';
  const fit = () => { engine.setHardwareScalingLevel(canvas.clientHeight / lines); engine.resize(); };
  fit();
  addEventListener('resize', fit);
  camera.maxZ = 60;   // 깊이 값을 가까운 곳에 촘촘히 쓰게
  const depth = scene.enableDepthRenderer(camera, false).getDepthMap();
  const pp = new PostProcess('pixel', 'pixelOutline', ['texel', 'levels'], ['depthSampler'], 1, camera);
  pp.onApply = e => {
    e.setTexture('depthSampler', depth);
    e.setVector2('texel', new Vector2(1 / engine.getRenderWidth(), 1 / engine.getRenderHeight()));
    e.setFloat('levels', 14);
  };
}
