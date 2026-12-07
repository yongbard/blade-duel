import { Matrix, MeshoptCompression, Vector3 } from '@babylonjs/core';
import { createDuel, type Duel, type DuelEvent, step } from './core/combat';
import { createBrain, think, type Brain } from './core/ai';
import type { EnemyDef } from './core/enemies';
import { modsFor, playerDef, type PlayerMods } from './core/mods';
import { nextEnemy, runResult, startRun, winFight, type Run } from './core/run';
import { loadSave, recordRun } from './core/save';
import { advance, type Clock, type Pending, releaseOnHide } from './game/loop';
import { loadFighter, type FighterView } from './game/fighter';
import { createFx } from './game/fx';
import { createStage } from './game/stage';
import { createHud } from './ui/hud';
import { nextScreen, resultScreen, titleScreen } from './ui/screens';
import { openTree } from './ui/tree';

// 모델은 meshopt 로 압축돼 있다 (npm run assets). 디코더는 CDN 대신 우리 사이트에서 받는다
MeshoptCompression.Configuration = { decoder: { url: new URL('meshopt_decoder.js', document.baseURI).href } };

const canvas = document.getElementById('game') as HTMLCanvasElement;
// 처음 받는 동안 "불러오는 중", 받기에 실패하면(결투 중 포함) 새로고침 안내. 시작 화면이 뜨면 지운다
const loading = document.getElementById('loading')!;
const fail = (e: unknown) => { console.error(e); loading.textContent = '불러오지 못했어요. 새로고침해 주세요.'; loading.hidden = false; };
const q = new URLSearchParams(location.search);
if (q.has('anim') || q.has('pose')) {
  loading.hidden = true;
  const { debugView } = await import('./game/debug');
  await debugView(canvas, q);
} else {
  await game().catch(fail);
}

async function game() {
  const stage = createStage(canvas, null);
  const pending: Pending[] = [];
  const hud = createHud((kind, real) => pending.push({ kind, real }));
  const player = await loadFighter(stage, 'swordsman', 'long', 'player');

  // 한 결투의 상태 (fight 가 null 이면 결투 중이 아님)
  let fight: { duel: Duel; brain: Brain; def: EnemyDef; speed: number; enemy: FighterView; finishers: number; endAt: number | null } | null = null;
  let run: Run, mods: PlayerMods;   // 판마다 저장된 트리로 정한다
  const clock: Clock = { t: 0, scale: 1, pausedUntil: 0 };
  let lastReal = performance.now() / 1000;
  const fx = createFx(stage, clock);
  if (import.meta.env.DEV) Object.assign(window, { fight: () => fight, scene: stage.scene });   // 개발 중 확인용
  const down = new Vector3(0, -0.45, 0);

  // 탭이 숨으면 멈추고 막기는 놓은 것으로 한다(손을 뗀 신호가 안 올 수 있다). 돌아오면 그 사이 시간은 버린다
  const release = () => pending.splice(0, pending.length, ...releaseOnHide(performance.now() / 1000));
  document.addEventListener('visibilitychange', () => { lastReal = performance.now() / 1000; if (document.hidden) release(); });
  addEventListener('blur', release);

  async function startFight() {
    const { def, speed, hpScale } = nextEnemy(run);
    const scaled: EnemyDef = { ...def, maxHp: Math.round(def.maxHp * hpScale) };
    hud.show(false);
    const [enemy] = await Promise.all([
      loadFighter(stage, def.model, def.weapon, 'enemy'),
      nextScreen(def.name, run.streak, def.boss, run.streak > 0),
    ]);
    fight?.enemy.dispose();
    const duel = createDuel(playerDef(mods), scaled, mods);
    duel.player.hp = run.playerHp;
    clock.t = 0; clock.scale = 1; clock.pausedUntil = 0;
    fight = { duel, brain: createBrain(Date.now() + run.streak), def: scaled, speed, enemy, finishers: 0, endAt: null };
    hud.setEnemy(def.name, run.streak);
    hud.show(true);
    pending.length = 0;
    lastReal = performance.now() / 1000;
  }

  function onEvents(events: DuelEvent[]) {
    const f = fight!;
    for (const e of events) {
      player.onEvent(e); f.enemy.onEvent(e);
      if (e.kind === 'telegraph') f.enemy.setTelegraph(true, e.attack.danger);
      if (e.kind === 'hit' && e.side === 'player') hud.hurt();
      // 연출 위치: 막기·튕겨내기는 내 칼, 맞음은 맞은 쪽 가슴
      const who = 'side' in e && e.side === 'player' ? player : f.enemy;
      const at = e.kind === 'parry' || e.kind === 'block' ? (e.side === 'player' ? player : f.enemy).bladePos() : who.headPos().add(down);
      fx.play(e, at);
      if (e.kind === 'finisher') f.finishers += 1;
      // 쓰러지는 모습을 잠깐 보여 준다 (적은 일격이 닿은 뒤 쓰러지므로 더 길게)
      if (e.kind === 'dead') f.endAt = performance.now() / 1000 + (e.side === 'enemy' ? 2.3 : 1.2);
    }
  }

  async function endFight() {
    const f = fight!, won = f.duel.enemy.pose === 'dead';
    f.endAt = Infinity;   // 다음 결투를 준비하는 동안 이 결투는 멈춰 둔다
    if (won) {
      winFight(run, f.duel.player.hp, f.finishers);
      await startFight();
      return;
    }
    run.finishers += f.finishers;
    hud.show(false);
    f.enemy.dispose();
    fight = null;
    const before = loadSave().xp, res = runResult(run), saved = recordRun(res);
    const pick = await resultScreen(res, saved.best, before, saved.xp, saved.alloc.length);
    if (pick === 1) await openTree();
    newRun();
  }

  function newRun() {
    mods = modsFor(loadSave().alloc);
    run = startRun(Date.now(), playerDef(mods).maxHp);
    startFight().catch(fail);
  }

  /** 3D 위치 → 화면(CSS 픽셀) 위치 */
  const project = (p: Vector3) => {
    const w = stage.engine.getRenderWidth(), h = stage.engine.getRenderHeight();
    const v = Vector3.Project(p, Matrix.IdentityReadOnly, stage.scene.getTransformMatrix(), stage.camera.viewport.toGlobal(w, h));
    const k = canvas.clientWidth / w;
    return { x: v.x * k, y: v.y * k };
  };

  stage.engine.runRenderLoop(() => {
    const now = performance.now() / 1000;
    const dt = now - lastReal;
    lastReal = now;
    const f = fight;
    if (f && !f.endAt) {
      const { steps } = advance(clock, dt, pending.splice(0), now);
      for (const s of steps) {
        onEvents(think(f.brain, f.duel, f.def, f.speed));
        onEvents(step(f.duel, s.dt, s.inputs));
        if (f.endAt) break;
      }
    } else pending.length = 0;
    if (f) {
      if (f.duel.enemy.pose !== 'windup') f.enemy.setTelegraph(false, false);
      player.showPose(f.duel.player, f.duel.t);
      f.enemy.showPose(f.duel.enemy, f.duel.t);
      hud.update(f.duel);
      const e = f.duel.enemy;
      const mark = e.pose === 'broken' ? 'finish' : e.pose === 'windup' && e.attack?.danger ? 'danger' : null;
      if (mark) { const p = project(f.enemy.headPos()); hud.marker(mark, p.x, p.y); } else hud.marker(null);
      hud.finishReady(e.pose === 'broken');
      if (f.endAt && now >= f.endAt) endFight().catch(fail);
    }
    stage.scene.render();
  });

  // 시작 화면: [수련] 이면 트리를 보고 돌아온다
  loading.hidden = true;
  for (;;) {
    const s = loadSave();
    if (await titleScreen(s.best, s.xp, s.alloc.length) === 0) break;
    await openTree();
  }
  newRun();
}
