// 확인용 장면 보기: ?anim={동작}&t={0~1 비율} 또는 ?pose={idle|guard|dodge|broken|hitstun}
// 두 싸움꾼을 그 자세로 세우고 멈춘다. 칼이 닿는 장면을 보고 anims.ts 의 ANIM_HIT 를 맞출 때 쓴다
import { createDuel, type Fighter, type Pose } from '../core/combat';
import { PLAYER } from '../core/enemies';
import { loadFighter } from './fighter';
import { createStage } from './stage';

export async function debugView(canvas: HTMLCanvasElement, q: URLSearchParams) {
  const stage = createStage(canvas, null);
  const views = await Promise.all([loadFighter(stage, 'swordsman', 'long', 'player'), loadFighter(stage, 'bandit', 'great', 'enemy')]);
  const fake = (): Fighter => {
    const f = createDuel(PLAYER, PLAYER).player;
    const anim = q.get('anim');
    if (anim) { f.pose = 'windup'; f.attack = { anim, windup: 1, recover: 1, damage: 0, posture: 0, danger: false }; f.hitAt = 1; }
    else f.pose = (q.get('pose') ?? 'idle') as Pose;
    return f;
  };
  views.forEach(v => v.showPose(fake(), 0));
  const frac = Number(q.get('t') ?? 0.5);
  setTimeout(() => stage.scene.animationGroups.filter(g => g.isPlaying).forEach(g => { g.goToFrame(g.from + (g.to - g.from) * frac); g.pause(); }), 700);
  if (q.has('side')) { const c = stage.camera; c.alpha = -Math.PI; c.radius = 3.2; }   // 옆에서 보기
  (window as unknown as { scene: unknown }).scene = stage.scene;
  stage.engine.runRenderLoop(() => stage.scene.render());
}
