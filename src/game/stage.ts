// 무대: 제자리 결투. 나는 원점에서 +z 를 보고, 적은 z = GAP 에서 나를 본다. 카메라는 내 뒤 비스듬히 위
import {
  ArcRotateCamera, Color3, Color4, CubeTexture, DirectionalLight, Engine, HemisphericLight, MeshBuilder,
  Scene, ShadowGenerator, StandardMaterial, Texture, Vector3,
} from '@babylonjs/core';

export const GAP = 1.9;   // 공격 동작이 앞으로 크게 숙여서 1.6 이면 겹친다

export interface Stage { engine: Engine; scene: Scene; camera: ArcRotateCamera; shadow: ShadowGenerator }

export function createStage(canvas: HTMLCanvasElement, backdrop: string | null): Stage {
  const engine = new Engine(canvas, true, { stencil: false, preserveDrawingBuffer: false }, true);
  engine.setHardwareScalingLevel(1 / Math.min(devicePixelRatio, 2));   // 폰 화면이 아주 촘촘해도 2배까지만
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.08, 0.08, 0.09, 1);
  scene.ambientColor = new Color3(0.3, 0.3, 0.32);

  // 나는 왼쪽 앞, 적은 오른쪽 안에 보이게: 내 뒤 오른쪽 위에서 둘 사이를 본다
  const camera = new ArcRotateCamera('cam', -Math.PI / 2 + 0.42, 1.25, 3.4, new Vector3(0, 1.0, GAP * 0.55), scene);
  camera.minZ = 0.05;
  camera.fov = 0.9;

  new HemisphericLight('sky', new Vector3(0, 1, 0), scene).intensity = 0.55;
  const sun = new DirectionalLight('sun', new Vector3(-0.4, -1, 0.5), scene);
  sun.position = new Vector3(3, 6, -3);
  sun.intensity = 2.2;
  const shadow = new ShadowGenerator(1024, sun);
  shadow.useBlurExponentialShadowMap = true;
  shadow.blurKernel = 16;

  // 금속(칼)이 비칠 주변 환경. shortcut: Babylon 공개 CDN 을 쓴다, 오프라인·배포 독립이 필요하면 파일을 받아 public 에 둔다
  scene.environmentTexture = CubeTexture.CreateFromPrefilteredData('https://assets.babylonjs.com/environments/environmentSpecular.env', scene);
  scene.environmentIntensity = 0.55;

  const ground = MeshBuilder.CreateGround('ground', { width: 14, height: 14 }, scene);
  const gm = new StandardMaterial('groundMat', scene);
  gm.diffuseColor = new Color3(0.32, 0.3, 0.26);
  gm.specularColor = Color3.Black();
  ground.material = gm;
  ground.receiveShadows = true;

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
  scene.fogDensity = 0.04;
  scene.fogColor = new Color3(0.08, 0.08, 0.09);

  addEventListener('resize', () => engine.resize());
  return { engine, scene, camera, shadow };
}
