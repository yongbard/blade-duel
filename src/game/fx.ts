// 손맛 연출: 화면 멈춤, 불꽃, 카메라 흔들림, 일격의 느린 화면과 카메라 붙기
import { Color4, DynamicTexture, ParticleSystem, Vector3 } from '@babylonjs/core';
import type { DuelEvent } from '../core/combat';
import type { Clock } from './loop';
import type { Stage } from './stage';

// 값 (시작값, 손맛 보며 고친다)
const PAUSE = { parry: 0.06, block: 0.03, hitPlayer: 0.05, hitEnemy: 0.03 };
const SLOW = { scale: 0.3, time: 0.6 };
const SHAKE = { parry: 0.05, hitPlayer: 0.09, finisher: 0.12 };

export interface Fx { play(e: DuelEvent, at: Vector3): void }

export function createFx(stage: Stage, clock: Clock): Fx {
  const { scene, camera } = stage;
  const dot = new DynamicTexture('dot', 64, scene, false);
  const g = dot.getContext();
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.4, 'rgba(255,255,255,.8)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  dot.update();
  dot.hasAlpha = true;

  function burst(at: Vector3, count: number, c1: Color4, c2: Color4, speed: number, size: number, blend = ParticleSystem.BLENDMODE_ADD) {
    const ps = new ParticleSystem('burst', count, scene);
    ps.particleTexture = dot;
    ps.emitter = at.clone();
    ps.minEmitBox = ps.maxEmitBox = Vector3.Zero();
    ps.color1 = c1; ps.color2 = c2; ps.colorDead = new Color4(0, 0, 0, 0);
    ps.minSize = size * 0.4; ps.maxSize = size;
    ps.minLifeTime = 0.12; ps.maxLifeTime = 0.35;
    ps.minEmitPower = speed * 0.5; ps.maxEmitPower = speed;
    ps.direction1 = new Vector3(-1, 0.4, -1); ps.direction2 = new Vector3(1, 1.4, 1);
    ps.gravity = new Vector3(0, -6, 0);
    ps.blendMode = blend;
    ps.manualEmitCount = count;
    ps.targetStopDuration = 0.5;
    // disposeOnStop 은 같이 쓰는 점 텍스처까지 지운다. 끝나면 텍스처는 남기고 입자만 지운다
    ps.onStoppedObservable.addOnce(() => ps.dispose(false));
    ps.start();
  }
  const sparks = (at: Vector3, n: number) => burst(at, n, new Color4(1, 0.95, 0.7, 1), new Color4(1, 0.55, 0.15, 1), 4, 0.07);
  const ink = (at: Vector3) => burst(at, 40, new Color4(0.02, 0.02, 0.02, 1), new Color4(0.25, 0.02, 0.04, 1), 3, 0.16, ParticleSystem.BLENDMODE_STANDARD);

  const now = () => performance.now() / 1000;
  const pause = (s: number) => (clock.pausedUntil = Math.max(clock.pausedUntil, now() + s));
  let shakeAmp = 0, shakeEnd = 0, slowEnd = 0, zoomStart = 0;
  const base = { target: camera.target.clone(), radius: camera.radius };
  const shake = (amp: number, time = 0.18) => { shakeAmp = Math.max(shakeAmp, amp); shakeEnd = now() + time; };

  scene.onBeforeRenderObservable.add(() => {
    const t = now();
    if (slowEnd && t >= slowEnd) { clock.scale = 1; slowEnd = 0; }
    // 일격: 0.25초 동안 붙었다가 0.6초에 걸쳐 돌아온다
    let radius = base.radius;
    if (zoomStart) {
      const k = (t - zoomStart);
      const w = k < 0.25 ? k / 0.25 : Math.max(0, 1 - (k - 0.25) / 0.6);
      radius = base.radius - (base.radius - 2.8) * Math.sin(w * Math.PI / 2);
      if (k > 0.85) zoomStart = 0;
    }
    camera.radius = radius;
    const left = shakeEnd - t;
    const a = left > 0 ? shakeAmp * (left / 0.18) : 0;
    if (left <= 0) shakeAmp = 0;
    camera.target.set(base.target.x + (Math.random() - 0.5) * a, base.target.y + (Math.random() - 0.5) * a, base.target.z);
  });

  return {
    play(e, at) {
      switch (e.kind) {
        case 'parry': pause(PAUSE.parry); sparks(at, 30); shake(SHAKE.parry); break;
        case 'block': pause(PAUSE.block); sparks(at, 10); break;
        case 'hit':
          if (e.side === 'player') { pause(PAUSE.hitPlayer); shake(SHAKE.hitPlayer); }
          else { pause(PAUSE.hitEnemy); burst(at, 12, new Color4(0.6, 0.05, 0.08, 1), new Color4(0.2, 0, 0, 1), 2.5, 0.08, ParticleSystem.BLENDMODE_STANDARD); }
          break;
        case 'finisher':
          clock.scale = SLOW.scale; slowEnd = now() + SLOW.time; zoomStart = now();
          ink(at); shake(SHAKE.finisher, 0.3);
          break;
      }
    },
  };
}
