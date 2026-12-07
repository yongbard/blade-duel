// 손맛 연출: 화면 멈춤, 불꽃, 카메라 흔들림, 무너짐 강조, 일격(숨 고르기 → 느린 화면·카메라 붙기 → 닿는 순간 멈춤·궤적·번쩍임·먹물)
// 화면 멈춤과 느린 화면은 전투 시계와 3D 동작(scene.animationTimeScale)에 같이 건다
import { Color3, Color4, DynamicTexture, type Mesh, MeshBuilder, ParticleSystem, Space, StandardMaterial, Vector3 } from '@babylonjs/core';
import { type DuelEvent, FINISHER_TIME } from '../core/combat';
import { sfx } from '../sound';
import { FINISH, finishImpact } from './anims';
import type { Clock } from './loop';
import type { Stage } from './stage';

// 값 (시작값, 손맛 보며 고친다)
const PAUSE = { parry: 0.06, block: 0.03, hitPlayer: 0.05, hitEnemy: 0.03, broken: 0.1, impact: 0.12 };
const SHAKE = { parry: 0.05, hitPlayer: 0.09, broken: 0.06, impact: 0.16 };
const ZOOM = { radius: 2.5, in: 0.3, out: 0.5 };

export interface Fx { play(e: DuelEvent, at: Vector3): void }

function gradientTexture(name: string, stage: Stage, w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  const tex = new DynamicTexture(name, { width: w, height: h }, stage.scene, false);
  paint(tex.getContext() as unknown as CanvasRenderingContext2D);
  tex.update();
  tex.hasAlpha = true;
  return tex;
}

export function createFx(stage: Stage, clock: Clock): Fx {
  const { scene, camera } = stage;
  const dot = gradientTexture('dot', stage, 64, 64, g => {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.4, 'rgba(255,255,255,.8)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  });

  function burst(at: Vector3, count: number, c1: Color4, c2: Color4, speed: number, size: number, blend = ParticleSystem.BLENDMODE_ADD, life = 0.35) {
    const ps = new ParticleSystem('burst', count, scene);
    ps.particleTexture = dot;
    ps.emitter = at.clone();
    ps.minEmitBox = ps.maxEmitBox = Vector3.Zero();
    ps.color1 = c1; ps.color2 = c2; ps.colorDead = new Color4(0, 0, 0, 0);
    ps.minSize = size * 0.4; ps.maxSize = size;
    ps.minLifeTime = life * 0.35; ps.maxLifeTime = life;
    ps.minEmitPower = speed * 0.5; ps.maxEmitPower = speed;
    ps.direction1 = new Vector3(-1, 0.4, -1); ps.direction2 = new Vector3(1, 1.4, 1);
    ps.gravity = new Vector3(0, -6, 0);
    ps.blendMode = blend;
    ps.manualEmitCount = count;
    ps.targetStopDuration = life + 0.15;
    // disposeOnStop 은 같이 쓰는 점 텍스처까지 지운다. 끝나면 텍스처는 남기고 입자만 지운다
    ps.onStoppedObservable.addOnce(() => ps.dispose(false));
    ps.start();
  }
  const sparks = (at: Vector3, n: number) => burst(at, n, new Color4(1, 0.95, 0.7, 1), new Color4(1, 0.55, 0.15, 1), 4, 0.07);
  const blood = (at: Vector3, n: number, power = 2.5) => burst(at, n, new Color4(0.6, 0.05, 0.08, 1), new Color4(0.2, 0, 0, 1), power, 0.09, ParticleSystem.BLENDMODE_STANDARD);
  const ink = (at: Vector3) => burst(at, 60, new Color4(0.02, 0.02, 0.02, 1), new Color4(0.3, 0.02, 0.05, 1), 4.5, 0.12, ParticleSystem.BLENDMODE_STANDARD, 0.7);

  // 일격 궤적: 적을 비스듬히 가로지르는 붉고 흰 띠. 빠르게 그어졌다가 사라진다
  const slashTex = gradientTexture('slash', stage, 256, 32, g => {
    const grad = g.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, 'rgba(160,10,30,0)'); grad.addColorStop(0.15, 'rgba(200,20,40,.9)');
    grad.addColorStop(0.55, 'rgba(255,245,235,1)'); grad.addColorStop(0.85, 'rgba(200,20,40,.9)'); grad.addColorStop(1, 'rgba(160,10,30,0)');
    g.fillStyle = grad; g.fillRect(0, 10, 256, 12);
  });
  const slash = MeshBuilder.CreatePlane('slash', { width: 2.4, height: 0.22 }, scene) as Mesh;
  const sm = new StandardMaterial('slashMat', scene);
  sm.diffuseTexture = slashTex; sm.opacityTexture = slashTex; sm.emissiveColor = Color3.White();
  sm.disableLighting = true; sm.backFaceCulling = false;
  slash.material = sm;
  slash.isPickable = false;
  slash.setEnabled(false);
  let slashAt = 0;

  // 화면 전체 번쩍임 (DOM)
  const flash = document.createElement('div');
  flash.style.cssText = 'position:fixed;inset:0;pointer-events:none;background:#fff;opacity:0;mix-blend-mode:screen';
  document.body.appendChild(flash);

  const now = () => performance.now() / 1000;
  const pause = (s: number) => (clock.pausedUntil = Math.max(clock.pausedUntil, now() + s));
  let shakeAmp = 0, shakeEnd = 0, slowEnd = 0, zoomStart = 0, zoomEnd = 0, impactAt = 0;
  let impactPos = Vector3.Zero();
  const base = { target: camera.target.clone(), radius: camera.radius };
  const shake = (amp: number, time = 0.18) => { shakeAmp = Math.max(shakeAmp, amp); shakeEnd = now() + time; };

  function impact() {
    pause(PAUSE.impact);
    shake(SHAKE.impact, 0.35);
    ink(impactPos); blood(impactPos, 40, 4);
    sfx('finisher'); sfx('dead');
    flash.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' });
    // 궤적은 카메라를 보게 세우고 비스듬히 눕힌다
    slash.setEnabled(true);
    slash.position.copyFrom(impactPos);
    slash.lookAt(camera.position);
    slash.rotate(Vector3.Forward(), -0.55, Space.LOCAL);
    slashAt = now();
  }

  scene.onBeforeRenderObservable.add(() => {
    const t = now();
    // 3D 동작도 전투 시계와 같은 빠르기로 (멈춤 중에는 0)
    scene.animationTimeScale = t < clock.pausedUntil ? 0 : clock.scale;
    if (slowEnd && t >= slowEnd) { clock.scale = 1; slowEnd = 0; }
    if (impactAt && t >= impactAt) { impactAt = 0; impact(); }

    if (slashAt) {
      const k = t - slashAt;
      slash.scaling.x = Math.min(1, k / 0.06);
      sm.alpha = k < 0.12 ? 1 : Math.max(0, 1 - (k - 0.12) / 0.35);
      if (k > 0.5) { slashAt = 0; slash.setEnabled(false); }
    }

    // 일격: 적 쪽으로 다가가 붙었다가 돌아온다
    let w = 0;
    if (zoomStart) {
      w = t < zoomStart + ZOOM.in ? (t - zoomStart) / ZOOM.in : t < zoomEnd ? 1 : Math.max(0, 1 - (t - zoomEnd) / ZOOM.out);
      if (t > zoomEnd + ZOOM.out) zoomStart = 0;
    }
    const e = Math.sin(w * Math.PI / 2);
    camera.radius = base.radius + (ZOOM.radius - base.radius) * e;
    const left = shakeEnd - t;
    const a = left > 0 ? shakeAmp * Math.min(1, left / 0.18) : 0;
    if (left <= 0) shakeAmp = 0;
    camera.target.set(
      base.target.x + (Math.random() - 0.5) * a,
      base.target.y + 0.1 * e + (Math.random() - 0.5) * a,
      base.target.z + 0.45 * e,   // 적 쪽으로
    );
  });

  return {
    play(e, at) {
      switch (e.kind) {
        case 'parry': pause(PAUSE.parry); sparks(at, 30); shake(SHAKE.parry); sfx('parry'); break;
        case 'block': pause(PAUSE.block); sparks(at, 10); sfx('block'); break;
        case 'hit':
          if (e.side === 'player') { pause(PAUSE.hitPlayer); shake(SHAKE.hitPlayer); }
          else { pause(PAUSE.hitEnemy); blood(at, 12); }
          sfx('hit');
          break;
        case 'broken':
          if (e.side === 'enemy') { pause(PAUSE.broken); shake(SHAKE.broken); sparks(at, 20); }
          sfx('broken');
          break;
        case 'finisher': {
          // 숨 고르기 → 느린 화면으로 휘두름 → 칼이 닿는 순간 impact()
          pause(FINISH.lead);
          const hitIn = finishImpact(FINISHER_TIME);
          clock.scale = FINISH.slow;
          impactAt = now() + hitIn;
          impactPos = at.clone();
          slowEnd = impactAt + FINISH.after;
          zoomStart = now(); zoomEnd = slowEnd;
          break;
        }
        case 'dead': if (e.side === 'player') sfx('dead'); break;   // 적은 일격이 닿는 순간 소리를 낸다
        case 'swing': sfx('swing'); break;
        case 'evade': sfx('evade'); break;
      }
    },
  };
}
