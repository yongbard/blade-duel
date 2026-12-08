// 무대: 제자리 결투. 나는 원점에서 +z 를 보고, 적은 z = GAP 에서 나를 본다. 카메라는 내 뒤 비스듬히 위
// 분위기: 새벽 안개 낀 대나무 숲. 그림 파일 없이 코드로 만든다 (대나무는 한 번에 그리는 복제본, 땅은 그린 무늬)
import {
  ArcRotateCamera, Color3, Color4, CubeTexture, DefaultRenderingPipeline, DirectionalLight, DynamicTexture, Engine,
  HemisphericLight, ImageProcessingConfiguration, Matrix, MeshBuilder, ParticleSystem, Quaternion, Scene,
  ShadowGenerator, StandardMaterial, Texture, Vector3,
} from '@babylonjs/core';
import { makeRng } from '../core/rng';
import { pixelArt } from './pixel';

export const GAP = 1.9;   // 공격 동작이 앞으로 크게 숙여서 1.6 이면 겹친다

export interface Stage { engine: Engine; scene: Scene; camera: ArcRotateCamera; shadow: ShadowGenerator }

const MIST = new Color3(0.5, 0.56, 0.58);   // 안개·하늘 (먼 곳이 이 색으로 녹아든다)

function canvasTexture(name: string, scene: Scene, w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  const tex = new DynamicTexture(name, { width: w, height: h }, scene, true);
  paint(tex.getContext() as unknown as CanvasRenderingContext2D);
  tex.update();
  return tex;
}

export function createStage(canvas: HTMLCanvasElement, backdrop: string | null): Stage {
  const engine = new Engine(canvas, true, { stencil: false, preserveDrawingBuffer: false }, true);
  engine.setHardwareScalingLevel(1 / Math.min(devicePixelRatio, 2));   // 폰 화면이 아주 촘촘해도 2배까지만
  const scene = new Scene(engine);
  const sk = MIST.toLinearSpace();   // 후처리 화면에서는 하늘색이 선형 값이라야 안개 낀 땅 끝과 이어진다
  scene.clearColor = new Color4(sk.r, sk.g, sk.b, 1);
  scene.ambientColor = new Color3(0.3, 0.3, 0.32);

  // 나는 왼쪽 앞, 적은 오른쪽 안에 보이게: 내 뒤 오른쪽 위에서 둘 사이를 본다
  const camera = new ArcRotateCamera('cam', -Math.PI / 2 + 0.5, 1.12, 4.6, new Vector3(0, 0.95, GAP * 0.6), scene);
  camera.minZ = 0.05;
  camera.fov = 0.9;

  // 빛: 따뜻한 새벽 해(그림자) + 적 뒤에서 오는 차가운 테두리 빛(몸 윤곽을 띄운다) + 안개 색 하늘
  const sky = new HemisphericLight('sky', new Vector3(0, 1, 0), scene);
  sky.intensity = 0.7;
  sky.diffuse = new Color3(0.75, 0.85, 0.95);
  sky.groundColor = new Color3(0.25, 0.2, 0.16);
  const sun = new DirectionalLight('sun', new Vector3(-0.5, -0.8, 0.45), scene);
  sun.position = new Vector3(3, 6, -3);
  sun.intensity = 2.4;
  sun.diffuse = new Color3(1, 0.88, 0.72);
  const rim = new DirectionalLight('rim', new Vector3(0.3, -0.35, -1), scene);
  rim.intensity = 1.6;
  rim.diffuse = new Color3(0.65, 0.8, 1);
  rim.specular = new Color3(0.4, 0.5, 0.6);
  const shadow = new ShadowGenerator(1024, sun);
  shadow.useBlurExponentialShadowMap = true;
  shadow.blurKernel = 16;
  shadow.darkness = 0.25;

  // 금속(칼)이 비칠 주변 환경. shortcut: Babylon 공개 CDN 을 쓴다, 오프라인·배포 독립이 필요하면 파일을 받아 public 에 둔다
  scene.environmentTexture = CubeTexture.CreateFromPrefilteredData('https://assets.babylonjs.com/environments/environmentSpecular.env', scene);
  scene.environmentIntensity = 0.45;

  ground(scene);
  bamboo(scene);
  drift(scene);
  if (backdrop) {
    // 먼 배경 그림: 적 뒤쪽에 세운 큰 판
    const wall = MeshBuilder.CreatePlane('backdrop', { width: 24, height: 8 }, scene);
    wall.position = new Vector3(0, 3.2, GAP + 7);
    const wm = new StandardMaterial('backdropMat', scene);
    wm.diffuseTexture = new Texture(backdrop, scene);
    wm.emissiveColor = new Color3(0.8, 0.8, 0.8);
    wm.disableLighting = true;
    wall.material = wm;
  }
  scene.fogMode = Scene.FOGMODE_EXP2;
  scene.fogDensity = 0.06;
  scene.fogColor = MIST;

  const px = new URLSearchParams(location.search).get('pixel'), pixel = px !== null;   // ?pixel 또는 ?pixel={세로 픽셀 수}
  post(scene, camera, pixel);
  if (pixel) pixelArt(engine, scene, camera, Number(px) || undefined);
  addEventListener('resize', () => engine.resize());
  return { engine, scene, camera, shadow };
}

/** 영화 같은 화면: 색 압축(ACES)·대비·빛 번짐·가장자리 어둡게·필름 낟알 */
function post(scene: Scene, camera: ArcRotateCamera, pixel: boolean) {
  const p = new DefaultRenderingPipeline('look', true, scene, [camera]);
  p.samples = 1;
  p.fxaaEnabled = !pixel;   // 픽셀 화면은 번지지 않게
  p.bloomEnabled = true;
  p.bloomThreshold = 0.8;
  p.bloomWeight = 0.4;
  p.bloomKernel = 48;
  p.bloomScale = 0.5;
  p.grainEnabled = !pixel;
  p.grain.intensity = 5;
  p.grain.animated = true;
  const ip = p.imageProcessing;
  ip.toneMappingEnabled = true;
  ip.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
  ip.exposure = 1.4;
  ip.contrast = 1.3;
  ip.vignetteEnabled = true;
  ip.vignetteWeight = 1.6;
  ip.vignetteColor = new Color4(0, 0, 0, 0);
  ip.colorCurvesEnabled = true;
  const c = ip.colorCurves!;
  c.globalSaturation = -12;
  c.shadowsHue = 200; c.shadowsDensity = 25;         // 그늘은 푸르게
  c.highlightsHue = 35; c.highlightsDensity = 20;    // 밝은 곳은 따뜻하게
}

/** 흙바닥: 얼룩과 잔돌 무늬를 그려 반복 */
function ground(scene: Scene) {
  const rng = makeRng(7);
  const tex = canvasTexture('dirt', scene, 512, 512, g => {
    g.fillStyle = '#5b5245'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const x0 = rng() * 512, y0 = rng() * 512, r = 8 + rng() * 60, dark = rng() < 0.5;
      for (const x of [x0 - 512, x0, x0 + 512]) for (const y of [y0 - 512, y0, y0 + 512]) {   // 가장자리를 넘는 얼룩은 반대쪽에도 그려 이음매를 없앤다
        const grad = g.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, dark ? 'rgba(40,34,26,.2)' : 'rgba(140,128,108,.18)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grad; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    for (let i = 0; i < 350; i++) {   // 잔돌
      g.fillStyle = `rgba(${rng() < 0.6 ? '38,33,26' : '130,122,105'},${0.15 + rng() * 0.25})`;
      g.fillRect(rng() * 512, rng() * 512, 1 + rng() * 3, 1 + rng() * 2);
    }
  });
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.uScale = tex.vScale = 16;
  const mesh = MeshBuilder.CreateGround('ground', { width: 100, height: 100 }, scene);
  const m = new StandardMaterial('groundMat', scene);
  m.diffuseTexture = tex;
  m.specularColor = Color3.Black();
  mesh.material = m;
  mesh.receiveShadows = true;
}

/** 대나무 숲: 결투 자리 둘레에 줄기 수백 개. 카메라 쪽은 비워 둔다(둘을 가리지 않게) */
function bamboo(scene: Scene) {
  const rng = makeRng(11);
  const tex = canvasTexture('bamboo', scene, 64, 512, g => {
    const grad = g.createLinearGradient(0, 0, 64, 0);   // 둥근 줄기 느낌: 가운데 밝게
    grad.addColorStop(0, '#2c3a2a'); grad.addColorStop(0.45, '#6f8466'); grad.addColorStop(1, '#253224');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 512);
    for (let y = 40; y < 512; y += 96) {   // 마디
      g.fillStyle = 'rgba(20,26,18,.8)'; g.fillRect(0, y, 64, 5);
      g.fillStyle = 'rgba(190,200,170,.35)'; g.fillRect(0, y + 5, 64, 2);
    }
  });
  const stalk = MeshBuilder.CreateCylinder('bamboo', { height: 1, diameter: 1, tessellation: 7, cap: 0 }, scene);
  const m = new StandardMaterial('bambooMat', scene);
  m.diffuseTexture = tex;
  m.specularColor = new Color3(0.08, 0.1, 0.08);
  stalk.material = m;
  const center = new Vector3(0, 0, GAP / 2), toCam = new Vector3(0.48, 0, -0.88);
  const mats: Matrix[] = [];
  while (mats.length < 320) {
    const a = rng() * Math.PI * 2, r = 3.6 + Math.pow(rng(), 0.7) * 16;
    const dir = new Vector3(Math.cos(a), 0, Math.sin(a));
    if (Vector3.Dot(dir, toCam) > 0.35 - r * 0.02) continue;   // 카메라 쪽 부채꼴 비움 (멀수록 조금 더 비움)
    const h = 7 + rng() * 6, d = 0.07 + rng() * 0.08;
    const lean = Quaternion.FromEulerAngles((rng() - 0.5) * 0.12, rng() * Math.PI, (rng() - 0.5) * 0.12);
    const pos = center.add(dir.scale(r)).add(new Vector3(0, h / 2 - 0.1, 0));
    mats.push(Matrix.Compose(new Vector3(d, h, d), lean, pos));
  }
  stalk.thinInstanceAdd(mats);
  stalk.isPickable = false;
}

/** 공중에 떠도는 먼지 (느리게 떨어지며 흔들림) */
function drift(scene: Scene) {
  const dot = canvasTexture('mote', scene, 32, 32, g => {
    const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 32, 32);
  });
  dot.hasAlpha = true;
  const ps = new ParticleSystem('drift', 90, scene);
  ps.particleTexture = dot;
  ps.emitter = new Vector3(0, 2.6, GAP / 2);
  ps.minEmitBox = new Vector3(-5, -1, -4); ps.maxEmitBox = new Vector3(5, 1.5, 5);
  ps.color1 = new Color4(0.9, 0.85, 0.7, 0.5); ps.color2 = new Color4(0.6, 0.7, 0.55, 0.35); ps.colorDead = new Color4(0.5, 0.5, 0.5, 0);
  ps.minSize = 0.015; ps.maxSize = 0.04;
  ps.minLifeTime = 6; ps.maxLifeTime = 10;
  ps.emitRate = 12;
  ps.direction1 = new Vector3(-0.15, -0.12, -0.05); ps.direction2 = new Vector3(0.2, -0.04, 0.1);
  ps.minEmitPower = 0.3; ps.maxEmitPower = 0.6;
  ps.minAngularSpeed = -1; ps.maxAngularSpeed = 1;
  ps.blendMode = ParticleSystem.BLENDMODE_STANDARD;
  ps.preWarmCycles = 200;
  ps.start();
}
