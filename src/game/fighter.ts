// 싸움꾼 하나의 화면: 모델·칼·동작. 전투 규칙의 자세(pose)를 받아 동작으로 바꾼다
// 동작은 Quaternius UAL 을 뼈 이름으로 복제해 쓴다(회전만: 몸 비율이 달라서). 방법은 archive/spike/viewer.html 시험 그대로
import {
  type AnimationGroup, type AssetContainer, Color3, LoadAssetContainerAsync, PBRMaterial, Quaternion, TransformNode, Vector3,
} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import { type DuelEvent, type Fighter, FINISHER_TIME, type Side } from '../core/combat';
import { ANIM_HIT, BROKEN_FROM, BROKEN_HOLD, finishImpact, GUARD_HOLD } from './anims';
import { GAP, type Stage } from './stage';

export interface FighterView {
  root: TransformNode;
  showPose(f: Fighter, t: number): void;
  onEvent(e: DuelEvent): void;
  setTelegraph(on: boolean, danger: boolean): void;
  headPos(): Vector3;
  bladePos(): Vector3;
  dispose(): void;
}

// 비교용: ?hero={모델 id} 면 검객 모델 대신 그것을 쓴다 (예: swordsman_hd)
const HERO = new URLSearchParams(location.search).get('hero');
const asset = (name: string) => new URL(`assets/${name === 'swordsman' && HERO ? HERO : name}.glb`, document.baseURI).href;

let library: Promise<AnimationGroup[]> | null = null;
function animLibrary(stage: Stage) {
  library ??= Promise.all(['ual1', 'ual2'].map(f => LoadAssetContainerAsync(asset(f), stage.scene)))
    .then(cs => cs.flatMap(c => c.animationGroups));
  return library;
}

const SWORD_ROT = new Vector3(0, 0, -Math.PI / 2);    // 손(hand_r) 안에서 칼 각도
const GUARD_AIM = new Vector3(-0.3, 0.75, 0.45);      // 막기 때 칼끝이 향할 점 (가슴 기준 옆, 위, 앞)

export async function loadFighter(stage: Stage, model: string, weapon: 'long' | 'great', side: Side): Promise<FighterView> {
  const { scene } = stage;
  let body: AssetContainer, stand_in = false;
  try { body = await LoadAssetContainerAsync(asset(model), scene); }
  catch { body = await LoadAssetContainerAsync(asset('swordsman'), scene); stand_in = true; }   // 원화가 아직 없는 적은 검객 모델로 대신
  body.addAllToScene();
  const root = new TransformNode(side, scene);
  body.rootNodes.forEach(n => (n.parent = root));
  if (side === 'enemy') { root.position.z = GAP; root.rotation.y = Math.PI; }
  body.meshes.forEach(m => stage.shadow.addShadowCaster(m));
  const mats = body.materials.filter((m): m is PBRMaterial => m instanceof PBRMaterial);
  if (stand_in) mats.forEach(m => (m.albedoColor = new Color3(0.55, 0.35, 0.35)));   // 대신 쓰는 모델은 붉게 물들여 구분
  const nodes = new Map(body.transformNodes.map(n => [n.name, n]));
  const hand = nodes.get('hand_r')!, chest = nodes.get('spine_03')!, head = nodes.get('Head') ?? chest;

  const swordC = await LoadAssetContainerAsync(asset(`sword_${weapon}`), scene);
  swordC.addAllToScene();
  swordC.meshes.forEach(m => stage.shadow.addShadowCaster(m));
  const sword = new TransformNode(`${side}-sword`, scene);
  swordC.rootNodes.forEach(n => (n.parent = sword));
  sword.parent = hand;
  const baseQ = Quaternion.FromEulerVector(SWORD_ROT);
  sword.rotationQuaternion = baseQ.clone();
  sword.scaling.setAll(1 / (hand.absoluteScaling.x || 1));

  const groups = new Map<string, AnimationGroup>();
  for (const src of await animLibrary(stage)) {
    const g = src.clone(`${side}-${src.name}`, t => nodes.get(t.name));
    g.targetedAnimations.filter(ta => !ta.target || ta.animation.targetProperty === 'position').forEach(ta => g.removeTargetedAnimation(ta.animation));
    g.enableBlending = true; g.blendingSpeed = 0.15;
    groups.set(src.name, g);
  }
  const seconds = (g: AnimationGroup) => (g.to - g.from) / 60;   // glTF 동작은 초당 60 프레임으로 들어온다

  let cur: AnimationGroup | null = null, holdAt: number | null = null, after: (() => void) | null = null;
  let lastKey = '', guardAim = false, last: Fighter | null = null, lastT = 0;
  // 일격을 맞은 쪽: 칼이 닿는 순간(struckUntil, 실제 시각)까지 무너진 자세로 버티고, 나가떨어져 일어설 때까지(lockUntil) 자세 갱신을 잠근다
  let struckUntil = 0, lockUntil = 0, disposed = false;
  const later = (until: number, fn: () => void) => setTimeout(() => { if (!disposed) fn(); }, Math.max(0, until - performance.now() / 1000) * 1000);
  /** 동작 하나를 duration 초에 맞춰 튼다. from 비율에서 시작하고, hold 가 있으면 그 비율에서 멈춘다 */
  function play(name: string, opts: { duration?: number; speed?: number; loop?: boolean; from?: number; hold?: number; then?: () => void } = {}) {
    const g = groups.get(name);
    if (!g) return;
    cur?.stop();   // 같은 동작이어도 멈췄다 다시 (이미 시작된 동작은 start 가 무시된다)
    cur = g;
    const from = opts.from ?? 0;
    const speed = opts.speed ?? (opts.duration ? seconds(g) * ((opts.hold ?? 1) - from) / Math.max(0.04, opts.duration) : 1);
    g.start(!!opts.loop, speed, g.from + (g.to - g.from) * from, g.to);
    holdAt = opts.hold != null ? g.from + (g.to - g.from) * opts.hold : null;
    after = opts.then ?? null;
    if (!opts.loop) g.onAnimationGroupEndObservable.addOnce(() => { if (cur === g && after) { const a = after; after = null; a(); } });
  }
  const replay = () => { lastKey = ''; if (last) showPose(last, lastT); };
  /** 무릎 꿇은 자세에서 그대로 바닥으로 무너진다: 일어서는 동작(LayToIdle)을 거꾸로 */
  function collapse() {
    const g = groups.get('LayToIdle')!;
    cur?.stop(); cur = g; holdAt = null; after = null;
    g.start(false, -seconds(g) * BROKEN_HOLD / 0.9, g.from, g.from + (g.to - g.from) * BROKEN_HOLD);
  }

  const obs = scene.onBeforeRenderObservable.add(() => {
    if (cur && holdAt != null && cur.animatables[0] && cur.animatables[0].masterFrame >= holdAt) {
      cur.goToFrame(holdAt); cur.pause(); holdAt = null;
      if (after) { const next = after; after = null; next(); }   // 멈춘 자세에서 이어서 할 일 (튕겨내기 뒤 원래 자세로)
    }
    let want = baseQ;
    if (guardAim) {
      hand.computeWorldMatrix(true); chest.computeWorldMatrix(true);
      const aim = Vector3.TransformNormal(GUARD_AIM, root.getWorldMatrix());   // 적은 돌아서 있으므로 몸 기준으로
      const dir = chest.getAbsolutePosition().add(aim).subtract(hand.getAbsolutePosition()).normalize();
      const world = new Quaternion();
      Quaternion.FromUnitVectorsToRef(Vector3.Up(), dir, world);
      want = Quaternion.Inverse(hand.absoluteRotationQuaternion).multiply(world);
    }
    Quaternion.SlerpToRef(sword.rotationQuaternion!, want, 0.3, sword.rotationQuaternion!);
  });

  function showPose(f: Fighter, t: number) {
    last = f; lastT = t;
    if (f.pose !== 'dead' && performance.now() / 1000 < lockUntil) return;
    const key = `${f.pose}:${f.poseAt}`;
    if (key === lastKey) return;
    lastKey = key;
    guardAim = f.pose === 'guard';
    const a = f.attack;
    switch (f.pose) {
      case 'idle': play('Sword_Idle', { loop: true }); break;
      case 'guard': play('Sword_Block', { hold: GUARD_HOLD, duration: 0.1 }); break;
      case 'windup': {
        const h = ANIM_HIT[a!.anim] ?? 0.4, g = groups.get(a!.anim)!;
        play(a!.anim, { speed: seconds(g) * h / Math.max(0.04, f.hitAt - f.poseAt) });
        break;
      }
      case 'recover':
        if (a && cur && groups.get(a.anim) === cur) {
          const h = ANIM_HIT[a.anim] ?? 0.4;
          cur.speedRatio = seconds(cur) * (1 - h) / Math.max(0.04, f.until - f.poseAt);   // 닿은 뒤 남은 부분을 후딜에 맞춤
        } else if (!a) play('Sword_Attack', { duration: 0.6 });   // 일격
        break;
      case 'dodge': play('Roll', { duration: 0.4 }); break;
      case 'hitstun': play('Hit_Chest', { duration: 0.3 }); break;
      case 'broken': play('LayToIdle', { from: BROKEN_FROM, hold: BROKEN_HOLD, duration: 0.25 }); break;   // 칼을 짚고 무릎 꿇음
      case 'dead': if (struckUntil) later(struckUntil, collapse); else play('Death01'); break;   // 일격으로 죽으면 칼이 닿은 뒤 무너진다
    }
  }

  function onEvent(e: DuelEvent) {
    if (!('side' in e) || e.side !== side || !last) return;
    const p = last.pose;
    if (e.kind === 'parry') play('Sword_Block', { hold: GUARD_HOLD, duration: 0.06, then: replay });
    else if (e.kind === 'block' && p !== 'windup') play('Sword_Block', { hold: GUARD_HOLD, duration: 0.08, then: replay });
    else if (e.kind === 'hit' && side === 'enemy' && p !== 'windup') play('Hit_Head', { duration: 0.35, then: replay });
    else if (e.kind === 'finisher') {
      struckUntil = performance.now() / 1000 + finishImpact(FINISHER_TIME);
      lockUntil = struckUntil + (e.livesLeft > 0 ? 1.2 : 0);
      // 목숨이 남으면 칼이 닿은 뒤 나가떨어졌다가 일어선다
      if (e.livesLeft > 0) later(struckUntil, () => play('Hit_Knockback', { duration: 0.6, hold: 0.6, then: () => play('LayToIdle', { from: 0.6, duration: 0.5, then: () => { lockUntil = 0; replay(); } }) }));
    }
  }

  function setTelegraph(on: boolean, danger: boolean) {
    const c = !on ? Color3.Black() : danger ? new Color3(0.7, 0.04, 0.04) : new Color3(0.35, 0.16, 0.04);
    mats.forEach(m => (m.emissiveColor = c));
  }

  return {
    root, showPose, onEvent, setTelegraph,
    headPos: () => { head.computeWorldMatrix(true); return head.getAbsolutePosition().add(new Vector3(0, 0.35, 0)); },
    bladePos: () => { sword.computeWorldMatrix(true); return Vector3.TransformCoordinates(new Vector3(0, 0.55, 0), sword.getWorldMatrix()); },
    dispose: () => {
      disposed = true;
      scene.onBeforeRenderObservable.remove(obs);
      groups.forEach(g => g.dispose());
      body.dispose(); swordC.dispose(); sword.dispose(); root.dispose();
    },
  };
}
