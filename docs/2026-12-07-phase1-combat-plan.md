# 1단계 전투 손맛 — 구현 계획

> 실행하는 에이전트에게: superpowers:subagent-driven-development(권장) 또는 superpowers:executing-plans 로 과제 하나씩 진행한다. 단계는 체크박스(- [ ])로 표시한다.

목표: 검객 하나로 일반 적 3명과 보스 1명을 연달아 상대하는 결투를 폰 브라우저에서 돌리고, 튕겨내기·자세·일격의 손맛을 확인한다.

구조: 전투 규칙(판정, 자세, 적의 공격 순서, 판 진행)은 src/core 의 순수 TypeScript 로 두고 vitest 로 시험한다. 화면(src/game, src/ui)은 core 가 내는 사건(event)을 받아 동작·효과·소리로 바꾸기만 한다. 시간은 core 가 가진 전투 시계(초)로 재고, 화면 갱신 빈도와 상관없이 1/120초 단위로 나눠 돌린다.

기술: Vite + TypeScript + Babylon.js(@babylonjs/core, @babylonjs/loaders) + vitest. 에셋은 Blender 5.3 휴대판 + Python(conda env seedvc) + gltf-transform. 배포는 GitHub Pages.

설계: docs/2026-12-07-blade-duel-design.md (이 계획은 그 문서의 "단계 1"만 만든다)

## 전체 제약

- 휴대폰 세로(아이폰 13 기준), PC 브라우저도 된다
- 버튼은 공격 / 막기 / 피하기 3개뿐
- 튕겨내기 판정: 막기를 누른 순간부터 0.15초 안에 적 공격이 닿으면 튕겨내기
- 피하기: 처음 0.25초 무적, 다시 쓰기까지 0.6초
- 적 자세가 차면 2초 휘청, 내 자세가 차면 1초 휘청
- 자세는 1초 동안 새로 쌓이지 않으면 줄기 시작, 체력이 적을수록 천천히
- 이길 때마다 체력 30% 회복, 10명마다 보스, 보스는 일격 2 ~ 3번
- 위험 공격은 막기로 못 막고 피하기로만 넘긴다
- 이 단계에서 1단계에 없는 것(트리, 로그인, 순위표, 다른 직업)은 만들지 않는다
- 캐릭터 하나 삼각형 1만 이하, 텍스처 1024, meshopt 압축, 처음 받는 크기 15MB 이하, 아이폰 13 에서 60fps
- 유료 에셋 없음. 이름·캐릭터·그림·표식은 새로 만든 것만
- push 는 할 때마다 사용자에게 먼저 묻는다. 커밋은 묻지 않고 한다
- md 문서에는 백틱(인라인 코드)과 링크 서식을 쓰지 않는다 (사용자 규칙)

## 시험이 놓치기 쉬운 것 (검토 때 꼭 볼 것)

1. 탭을 숨겼다 돌아옴(전화, 앱 전환): 화면 갱신이 몇 초 멈춘 뒤 큰 dt 가 들어와 그동안 적이 여러 번 때리면 안 된다. 숨으면 멈추고, 한 번에 넘기는 시간은 0.1초까지 → 과제 9 의 시험
2. 두 엄지로 막기를 누른 채 공격 누르기: 공격이 나가고, 공격이 끝났을 때 막기가 아직 눌려 있으면 다시 막기 자세 → 과제 2 의 시험
3. 화면 갱신이 30fps 로 떨어진 폰: 판정은 누른 시각 기준이라 같은 결과가 나와야 한다 → 과제 9 의 시험(입력 시각이 dt 안의 위치대로 처리되는지)
4. 버튼을 길게 누를 때 iOS 의 글자 선택·확대·메뉴가 뜨면 안 된다. 누름은 pointerdown 으로 바로 받는다 → 과제 9 의 확인 단계
5. 저장소를 못 쓰는 브라우저(사생활 보호 모드): 게임은 돌고 기록만 안 남는다 → 과제 5 의 시험

---

### Task 1: 프로젝트 뼈대

파일
- 만들기: package.json, tsconfig.json, vite.config.ts, .gitignore, .github/workflows/pages.yml, src/index.html, src/main.ts, src/core/rng.ts, src/core/rng.test.ts
- 옮기기: src/gen3d.py, src/blender_*.py → src/tools/ (이름 그대로), src/viewer.html → archive/spike/viewer.html
- 고치기: README.md (폴더 구조, 실행 명령의 경로)

인터페이스
- 만든다: src/core/rng.ts 의 makeRng(seed: number): () => number (0 이상 1 미만, 같은 시드면 같은 수열, mulberry32)

- [ ] 1. git init, .gitignore 에 node_modules, dist, data/ 를 넣는다 (data/ 의 원화·생성물은 공개 레포에 올리지 않는다)
- [ ] 2. npm 으로 vite, typescript, vitest, @babylonjs/core, @babylonjs/loaders, @gltf-transform/core, @gltf-transform/extensions, @gltf-transform/functions, meshoptimizer, sharp 를 설치한다. 스크립트: dev, build, typecheck(tsc --noEmit), test(vitest run), assets(node src/tools/optimize-assets.mjs)
- [ ] 3. vite.config.ts: root 'src', base './'(레포 이름이 아직 없어서), build.outDir '../dist', test 는 node 환경·src 아래 *.test.ts, 스레드 10개까지(jamo_word_261130/vite.config.ts 와 같게)
- [ ] 4. 실패하는 시험 src/core/rng.test.ts

```ts
test('같은 시드는 같은 수열', () => {
  const a = makeRng(7), b = makeRng(7);
  expect([a(), a(), a()]).toEqual([b(), b(), b()]);
});
test('0 이상 1 미만', () => {
  const r = makeRng(1);
  for (let i = 0; i < 1000; i++) { const v = r(); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); }
});
```

- [ ] 5. npm test → 실패 확인, makeRng 구현, npm test → 통과
- [ ] 6. src/index.html: 화면 전체 캔버스 하나, viewport 에 user-scalable=no, body 에 touch-action: none, user-select: none, -webkit-touch-callout: none. src/main.ts 는 아직 "칼끝 결투" 글자만
- [ ] 7. .github/workflows/pages.yml: jamo_word_261130/.github/workflows/pages.yml 에서 Supabase 환경 변수만 뺀 것
- [ ] 8. 파일 옮기기와 README 고치기. npm run typecheck, npm test, npm run build 가 모두 통과
- [ ] 9. 커밋: "chore: project scaffold"

### Task 2: 전투 판정 (막기·튕겨내기·피하기·맞기)

파일
- 만들기: src/core/combat.ts, src/core/combat.test.ts

인터페이스 (만든다, 뒤 과제가 이 이름을 그대로 쓴다)

```ts
export type Side = 'player' | 'enemy';
export type Pose = 'idle' | 'windup' | 'recover' | 'guard' | 'dodge' | 'hitstun' | 'broken' | 'dead';
export interface AttackDef { anim: string; windup: number; recover: number; damage: number; posture: number; danger: boolean; feint?: number }
export interface FighterDef { maxHp: number; maxPosture: number; lives: number }
export interface Fighter {
  def: FighterDef; hp: number; posture: number; lives: number;
  pose: Pose; poseAt: number;            // 지금 자세가 시작된 전투 시각
  attack: AttackDef | null; hitAt: number; // 진행 중인 공격과 닿는 시각
  guardHeld: boolean; guardPressAt: number; parryOk: boolean;
  lastPostureGain: number; dodgeReadyAt: number; combo: number; queued: boolean;
}
export interface Duel { t: number; player: Fighter; enemy: Fighter }
export type DuelEvent =
  | { kind: 'telegraph'; side: Side; attack: AttackDef; hitAt: number }
  | { kind: 'swing'; side: Side; attack: AttackDef; combo: number }
  | { kind: 'parry'; side: Side }                 // side = 튕겨낸 쪽
  | { kind: 'block'; side: Side }
  | { kind: 'hit'; side: Side; damage: number }   // side = 맞은 쪽
  | { kind: 'evade'; side: Side; perfect: boolean }
  | { kind: 'broken'; side: Side }
  | { kind: 'recovered'; side: Side }
  | { kind: 'finisher'; side: Side; livesLeft: number } // side = 당한 쪽
  | { kind: 'dead'; side: Side };
export interface Input { kind: 'attack' | 'guardDown' | 'guardUp' | 'dodge'; at: number } // at = 전투 시각
export const RULES: {
  parryWindow: 0.15; spamGap: 0.25; dodgeTime: 0.4; dodgeIFrames: 0.25; dodgeCooldown: 0.6; perfectDodge: 0.12;
  hitstun: 0.3; brokenEnemy: 2.0; brokenPlayer: 1.0; regenDelay: 1.0; regenRate: 25;
  parryToAttacker: 1.0; parryToDefender: 0.25; blockToDefender: 1.0; hitToDefender: 0.5;
  playerAttacks: AttackDef[]; // 3개: windup 0.18, recover 0.25, damage 8, posture 6, anim 'Sword_Regular_A' / 'B' / 'C', danger false
};
export function createDuel(player: FighterDef, enemy: FighterDef): Duel;
export function step(d: Duel, dt: number, inputs: Input[]): DuelEvent[];
export function startEnemyAttack(d: Duel, a: AttackDef): DuelEvent[]; // 적 AI 가 부른다. telegraph 사건을 낸다. hitAt = t + windup + (feint ?? 0)
export function setEnemyGuard(d: Duel, on: boolean): void;
```

규칙 (구현이 따를 것)
- step 은 inputs 를 at 순서로, at 이 지난 순간에 처리하며 d.t 를 dt 만큼 나아가게 한다. 공격이 닿는 순간(hitAt)도 그 순서 안에서 처리한다.
- 적 공격이 닿는 순간 판정 순서: 플레이어가 dodge 이고 hitAt - poseAt ≤ dodgeIFrames → evade(perfect = hitAt - poseAt ≤ perfectDodge) / danger → hit / parryOk 이고 guardPressAt ≥ hitAt - parryWindow → parry / guardHeld → block / 그 밖 → hit.
- guardDown: idle, recover, guard 에서만 받는다(windup·dodge·hitstun·broken 에서는 무시, 기록도 안 함). 직전 받은 guardDown 과의 간격이 spamGap 미만이면 parryOk = false(연타 벌칙), 아니면 true.
- 자세 변화: parry → 공격한 쪽 +posture×parryToAttacker, 튕겨낸 쪽 +posture×parryToDefender. block → 막은 쪽 +posture×blockToDefender. hit → 맞은 쪽 hp -damage, 자세 +posture×hitToDefender, 플레이어는 hitstun(진행 중 공격 취소), 적은 windup 중이면 끊기지 않는다.
- 플레이어 공격: attack 은 idle·guard 에서 바로 windup, windup·recover 중이면 다음 하나를 예약(combo 3 까지). 닿을 때 적이 guard 면 적 자세 +posture, 아니면 적 hp -damage. 공격이 끝났을 때 guardHeld 면 guard, 아니면 idle.
- dodge: dodgeReadyAt 이 지났고 idle·guard·recover 일 때만. dodgeTime 동안 dodge.

- [ ] 1. 실패하는 시험을 쓴다. 이름과 확인할 것:
  - '0.15초 안에 누르면 튕겨내기': 적 공격 hitAt 기준 0.15초 전에 guardDown → parry 사건, 적 자세 = posture×1.0
  - '0.16초 전에 누르고 계속 누르면 그냥 막기': block 사건, 플레이어 hp 그대로, 플레이어 자세 = posture
  - '연타 벌칙': 0.2초 간격 guardDown 두 번, 두 번째가 0.1초 전이어도 parry 가 아니라 block
  - '위험 공격은 막아도 맞는다': danger 공격에 0.05초 전 guardDown → hit
  - '피하기 무적': hitAt 0.2초 전 dodge → evade, 0.3초 전 dodge → hit
  - '닿기 직전 피하기는 perfect': 0.1초 전 → evade perfect true
  - '피하기 다시 쓰기 0.6초': dodge 뒤 0.5초에 dodge 는 무시
  - '막기를 누른 채 공격': guardDown 뒤 attack → swing 사건, 공격이 끝난 뒤 player.pose = guard (검토 항목 2)
  - '공격 예약은 3번까지': attack 5번 연타 → swing 사건 3개
  - '플레이어 공격이 막힌 적': setEnemyGuard(true) 후 공격 → 적 hp 그대로, 적 자세 6
  - '맞으면 내 공격 취소': 플레이어 windup 중 적 공격이 닿음 → hit, 플레이어 swing 없음
- [ ] 2. npm test → 실패 확인
- [ ] 3. combat.ts 구현 (위 인터페이스와 규칙)
- [ ] 4. npm test → 통과
- [ ] 5. 커밋: "feat(core): duel judgement — parry, block, dodge, hit"

### Task 3: 자세 무너짐·일격·목숨·자세 회복

파일
- 고치기: src/core/combat.ts, src/core/combat.test.ts

인터페이스
- 쓴다: 과제 2 전부
- 바꾸지 않는다. 사건 broken, recovered, finisher, dead 를 실제로 내게 한다.

규칙
- 자세가 maxPosture 이상이 되거나 적 hp 가 0 이하가 되면 broken 사건, pose broken. 적은 brokenEnemy(2초), 플레이어는 brokenPlayer(1초). hp 0 으로 무너진 적은 시간이 지나도 풀리지 않는다.
- 시간으로 풀리면 recovered 사건, 자세는 maxPosture×0.5.
- 적이 broken 일 때 플레이어 attack → 바로 finisher(windup 없음). lives -1. 0 이면 dead 사건, 아니면 hp·자세를 처음으로 되돌리고 idle.
- 플레이어 hp 0 → dead 사건.
- perfect 피하기(evade perfect): 그 적 공격의 recover 가 0.6초 길어진다(빈틈). 그동안 적은 막지 않는다.
- 자세 회복: 마지막으로 자세가 오른 지 regenDelay(1초) 뒤부터 초당 regenRate × (0.3 + 0.7 × hp/maxHp) 만큼 준다. broken 중에는 안 준다.

- [ ] 1. 실패하는 시험: '자세가 차면 적 2초 휘청', '휘청 중 공격은 일격', '목숨 2 인 보스는 일격 두 번에 쓰러짐(첫 일격 뒤 hp·자세 처음으로)', '체력 0 인 적은 시간이 지나도 휘청 그대로', '내 자세가 차면 1초 동안 공격·막기 무시', '자세 회복은 1초 뒤부터', '체력 절반이면 회복이 0.65배', '플레이어 hp 0 → dead', 'perfect 피하기 뒤 0.6초는 적이 막지 않고 다음 공격도 안 한다'
- [ ] 2. npm test → 실패 확인
- [ ] 3. 구현
- [ ] 4. npm test → 통과
- [ ] 5. 커밋: "feat(core): posture break, finisher, lives, posture regen"

### Task 4: 적 정의와 적 AI

파일
- 만들기: src/core/enemies.ts, src/core/ai.ts, src/core/ai.test.ts

인터페이스
- 쓴다: AttackDef, FighterDef, Duel, startEnemyAttack, setEnemyGuard (과제 2), makeRng (과제 1)
- 만든다:

```ts
// enemies.ts
export interface EnemyDef extends FighterDef {
  id: 'bandit' | 'swordswoman' | 'blackguard' | 'general'; name: string; model: string; weapon: 'long' | 'great';
  guardChance: number; gap: [number, number];
  patterns: { weight: number; chain: AttackDef[] }[];
  boss: boolean;
}
export const ENEMIES: Record<EnemyDef['id'], EnemyDef>;
export const NORMALS: EnemyDef[]; // bandit, swordswoman, blackguard
export const PLAYER: FighterDef;  // maxHp 100, maxPosture 100, lives 1
// ai.ts
export interface Brain { rng: () => number; nextAt: number; chain: AttackDef[]; idx: number; guardDecidedFor: number }
export function createBrain(seed: number): Brain;
export function think(b: Brain, d: Duel, def: EnemyDef, speed: number): DuelEvent[]; // step 전에 매번 부른다
```

적 값 (시작값, 손맛 보며 고친다. windup 은 예고부터 닿기까지, 초)
- 산적 bandit: hp 60, 자세 60, 목숨 1, 대도, guardChance 0.2, gap 0.9 ~ 1.6. 패턴: 내려찍기 1타(windup 0.75, damage 18, posture 20), 2연타(0.6 / 0.45, 12·12, 15·15), 위험 휘두르기(0.9, 22, 25, danger)는 weight 1/5
- 여검사 swordswoman: hp 50, 자세 55, 목숨 1, 장검, guardChance 0.4, gap 0.6 ~ 1.1. 패턴: 3연타(0.45 / 0.3 / 0.3, 8씩, 12씩), 찌르기 위험(0.55, 15, 20, danger), 2연타 뒤 멈칫(feint 0.35) 1타
- 검은 무사 blackguard: hp 80, 자세 80, 목숨 1, 장검, guardChance 0.5, gap 0.8 ~ 1.4. 패턴: 멈칫 내려찍기(0.7 + feint 0.4, 20, 28), 4연타(0.5 / 0.35 / 0.35 / 0.5), 위험 돌진(0.8, 25, 30, danger)
- 장군 general (보스): hp 160, 자세 120, 목숨 2, 대도, guardChance 0.45, gap 0.7 ~ 1.3. 패턴 4개: 위 셋을 섞은 것 + 위험 2연(일반 0.6 → 위험 0.5)
- 동작 이름(anim)은 있는 것만: Sword_Attack, Sword_Regular_A, Sword_Regular_B, Sword_Regular_C, Sword_Heavy_Combo, Sword_Dash

AI 규칙
- 적이 idle 이고 d.t ≥ nextAt 이면 weight 로 패턴을 골라 첫 공격을 startEnemyAttack. windup·recover 는 speed 로 나눈다.
- 공격 하나가 끝나 recover 로 들어가면 chain 의 다음 공격을 바로 시작, chain 이 끝나면 nextAt = t + gap 사이 무작위 ÷ speed.
- 플레이어가 새 공격을 시작할 때마다(swing 사건 한 번에 한 번) guardChance 로 막을지 정해 setEnemyGuard. 적이 windup 중이면 막지 않는다.

- [ ] 1. 실패하는 시험: '같은 시드면 같은 공격 순서'(시드 3 으로 60초 돌려 telegraph 의 anim 목록이 두 번 같다), '연타는 틈 없이 이어진다'(3연타의 두 번째 telegraph 가 첫 공격의 recover 시작과 같은 시각), 'speed 1.5 면 windup 이 1/1.5', '멈칫 공격의 hitAt 은 windup + feint', '적 windup 중에는 막지 않는다', '모든 적의 anim 은 허용 목록 안에 있다'
- [ ] 2. 실패 확인 → 구현 → 통과
- [ ] 3. 커밋: "feat(core): enemies and enemy AI"

### Task 5: 판 진행과 로컬 저장

파일
- 만들기: src/core/run.ts, src/core/run.test.ts, src/core/save.ts, src/core/save.test.ts

인터페이스
- 쓴다: EnemyDef, ENEMIES, NORMALS, PLAYER (과제 4), makeRng (과제 1)
- 만든다:

```ts
// run.ts
export interface Run { streak: number; finishers: number; playerHp: number; rng: () => number }
export function startRun(seed: number): Run; // playerHp = PLAYER.maxHp
export function nextEnemy(r: Run): { def: EnemyDef; speed: number; hpScale: number };
export function winFight(r: Run, hpLeft: number, finishers: number): void;
export function runResult(r: Run): { streak: number; finishers: number; xp: number };
// save.ts
export interface SaveData { best: number; xp: number }
export function loadSave(storage?: Storage | null): SaveData;
export function recordRun(res: { streak: number; xp: number }, storage?: Storage | null): SaveData;
```

규칙
- 다음 적이 (streak + 1) 이 10 의 배수면 장군, 아니면 NORMALS 에서 무작위(같은 적 연속은 피한다).
- speed = min(1.5, 1 + 0.04 × streak), hpScale = 1 + 0.05 × streak.
- winFight: streak +1, finishers 더함, playerHp = min(max, hpLeft + max × 0.3).
- xp = streak × 10 + finishers × 2 (2단계 트리에서 쓴다. 지금은 저장만).
- 저장 키 'blade-duel-save'. storage 가 없거나 읽기·쓰기가 예외를 던지면 기본값 { best: 0, xp: 0 } 으로 계속 (검토 항목 5).

- [ ] 1. 실패하는 시험: '10번째 적은 장군', '같은 일반 적이 연달아 나오지 않는다', 'speed 는 1.5 를 넘지 않는다', '이기면 체력 30% 회복, 최대를 넘지 않음', 'xp = streak×10 + finishers×2', '최고 기록은 더 클 때만 바뀜, xp 는 쌓임', '저장소가 예외를 던져도 기본값으로 돈다'(getItem·setItem 이 throw 하는 가짜 Storage)
- [ ] 2. 실패 확인 → 구현 → 통과
- [ ] 3. 커밋: "feat(core): run progression and local save"

### Task 6: 에셋 파이프라인 정리와 검객 에셋

파일
- 고치기: src/tools/blender_sword.py (무기 두 가지: long = 지금 장검, great = 대도: 칼날 길이 0.9, 폭 0.06, 살짝 휜 날, 긴 손잡이 0.3)
- 만들기: src/tools/optimize-assets.mjs, src/tools/characters.json, src/tools/build_character.sh
- 결과: src/public/assets/swordsman.glb, sword_long.glb, sword_great.glb, ual.glb, src/public/meshopt_decoder.js

인터페이스
- 만든다: src/tools/characters.json — 캐릭터마다 { id, concept, face: [x0,y0,x1,y1], height, marks: "hip,shoulder,neck,hand,leg,front", armDown }. 검객 값: concept data/concept/01_swordsman.png, face 672,114,748,182, height 1.7, marks 0.38,0.69,0.77,0.46,0.075,-0.03, armDown 59
- 만든다: build_character.sh {id} — characters.json 을 읽어 gen3d.py(색 해상도 2048) → blender_face.py → blender_rig.py → blender_view.py(확인 그림 data/gen/view_{id}_*.png) 를 차례로 돌린다. 생성물은 data/gen/{id}_*.glb
- 만든다: optimize-assets.mjs — data/gen/{id}_rig.glb 와 무기 glb, UAL(party_rpg_261116/public/assets/q/anim/UAL1.glb·UAL2.glb 를 합친 하나, 설계 문서의 동작 목록만 남김)을 meshopt(medium) + 텍스처 WebP 1024 로 줄여 src/public/assets 에 쓰고, meshopt 디코더를 복사한다(party_rpg_261116/src/tools/optimize-assets.mjs 와 같은 방식). 파일마다 전후 크기를 찍는다.

- [ ] 1. blender_sword.py 에 종류 인자를 더하고 great 를 만든다. blender_view.py 로 두 칼 그림을 보고 모양이 맞는지 확인
- [ ] 2. characters.json, build_character.sh 작성. 검객으로 돌려 data/gen/view_swordsman_*.png 가 2026-12-07 시험 결과와 같은지 확인
- [ ] 3. optimize-assets.mjs 작성, npm run assets. 확인: swordsman.glb 1.5MB 이하, 합계 출력. 얼굴을 1024 로 줄인 뒤에도 눈·눈썹이 보이는지 blender_view.py face 로 확인(안 보이면 얼굴만 2048 로 두는 대신 전체 텍스처를 2048 로 하고 크기를 적는다)
- [ ] 4. 커밋: "feat(assets): character pipeline, swordsman, swords, animations"

### Task 7: 적 3명·보스·무대 에셋 (사용자 원화 필요)

파일
- 고치기: src/tools/characters.json (적 4명 줄 추가)
- 결과: src/public/assets/bandit.glb, swordswoman.glb, blackguard.glb, general.glb, bamboo.webp

- [ ] 1. 사용자에게 원화를 부탁한다: docs/2026-12-07-image-prompts.md 의 5 산적, 9 여검사, 7 검은 무사, 11 장군, 20 대나무 숲. 저장 위치 data/concept/05_bandit.png, 09_swordswoman.png, 07_blackguard.png, 11_general.png, 20_bamboo.png. 받을 때까지 이 과제는 멈추고 과제 8 로 간다
- [ ] 2. 원화마다: blender_probe(party_rpg_261116/src/tools/blender_probe.py) 와 원화를 보고 face·marks·armDown 을 재서 characters.json 에 적는다 (재는 법: README "실행" 과 HISTORY 2026-12-07 의 검객 기록)
- [ ] 3. build_character.sh 로 넷을 만든다. 확인 그림에서 손이 비었는지, 얼굴이 또렷한지, 가중치 빠진 꼭짓점이 1% 이하인지 본다. 장군은 키 2.0
- [ ] 4. 20_bamboo.png 는 가로 2048 WebP 로 줄여 bamboo.webp
- [ ] 5. npm run assets, 합계 15MB 이하 확인
- [ ] 6. 커밋: "feat(assets): enemies, general, bamboo backdrop"

### Task 8: 무대와 싸움꾼 화면

파일
- 만들기: src/game/stage.ts, src/game/fighter.ts, src/game/anims.ts

인터페이스
- 쓴다: DuelEvent, Fighter, Pose (과제 2), EnemyDef (과제 4)
- 만든다:

```ts
// stage.ts
export interface Stage { engine: Engine; scene: Scene; camera: ArcRotateCamera; shadow: ShadowGenerator }
export function createStage(canvas: HTMLCanvasElement, backdrop: string): Stage;
// fighter.ts
export interface FighterView { root: TransformNode; showPose(f: Fighter, t: number): void; onEvent(e: DuelEvent): void; setTelegraph(on: boolean, danger: boolean): void; dispose(): void }
export function loadFighter(stage: Stage, model: string, weapon: 'long' | 'great', side: Side): Promise<FighterView>;
// anims.ts
export const ANIM_HIT: Record<string, number>; // 동작마다 칼이 닿는 순간 (동작 길이에 대한 비율)
```

규칙
- stage: 나는 왼쪽 앞, 적은 오른쪽 안, 둘 사이 1.6m. 카메라는 내 뒤 비스듬히 위. 해 1개 + 그림자 1개, 주변 환경 조명(시험 때 쓴 environmentSpecular.env), 바닥, 대나무 배경 그림을 먼 판에. 위치를 옮기는 이동은 없다(이 단계는 제자리 결투).
- fighter: 시험 화면(archive/spike/viewer.html)의 방법 그대로 — 뼈 이름으로 동작 복제, 위치 키 제거, 칼은 hand_r 에 (0,0,-90)도, 막기 자세에서 칼끝을 가슴 기준 (-0.3, 0.75, 0.45) 로 향함, 동작 섞기 0.1.
- 공격 동작은 windup 끝에 ANIM_HIT 비율이 오도록 재생 속도를 맞춘다. pose 별 동작: idle Sword_Idle, guard Sword_Block(막는 자세 장면에서 멈춤), dodge Roll(0.4초에 맞춤), hitstun Hit_Chest, broken Hit_Knockback 뒤 Sword_Idle 느리게, dead Death01.
- 예고: telegraph 사건 때 적 몸에 붉은 빛(발광) 켜고 닿으면 끔. danger 면 머리 위 표식(과제 9 의 화면 요소가 위치를 받아 그린다).

- [ ] 1. 확인용 주소 ?pose={pose}&anim={이름}&t={초} 로 한 장면을 멈춰 볼 수 있게 한다(시험 화면과 같은 방식)
- [ ] 2. 검객과 산적(원화가 아직이면 검객 복제본)을 세워 idle, 공격 닿는 장면, guard, dodge, broken 을 Chrome 으로 찍어 본다. 칼이 닿는 장면에서 칼이 상대 쪽을 향하는지 보고 ANIM_HIT 를 맞춘다
- [ ] 3. npm run typecheck, npm test 통과
- [ ] 4. 커밋: "feat(game): stage and fighter views"

### Task 9: 입력·전투 루프·화면

파일
- 만들기: src/game/loop.ts, src/game/loop.test.ts, src/ui/hud.ts, src/ui/screens.ts, src/ui/style.css
- 고치기: src/main.ts

인터페이스
- 쓴다: 과제 2 ~ 8 전부
- 만든다:

```ts
// loop.ts — 화면과 떨어진 시간 관리 (시험 가능)
export const SUBSTEP = 1 / 120;
export const MAX_FRAME = 0.1;
export interface Clock { t: number; scale: number; pausedUntil: number }
export function advance(c: Clock, realDt: number, pending: { kind: Input['kind']; real: number }[], frameReal: number): { steps: { dt: number; inputs: Input[] }[] };
```

규칙
- advance: realDt 를 MAX_FRAME 으로 자르고, scale(느린 화면)과 pausedUntil(화면 멈춤)을 반영해 전투 시간으로 바꾼 뒤 SUBSTEP 단위로 나눈다. 누름은 누른 실제 시각(performance.now)을 전투 시각으로 바꿔 해당 조각에 넣는다.
- 탭이 숨으면(visibilitychange) 멈추고, 돌아오면 그 사이 시간은 버린다.
- 버튼: 화면 아래 세 개(왼쪽부터 피하기, 막기, 공격), 엄지 닿는 크기 72px 이상. pointerdown 으로 받고 막기는 pointerup·pointercancel 에 guardUp. 키보드: J 공격, K 막기(누르고 있기), L 피하기, 방향키 ← ↓ → 도 같게.
- HUD: 위에 연승, 나와 적의 체력·자세 막대(붓 터치 모양은 2단계 이후, 지금은 CSS), 적 이름. 위험 표식은 적 머리 위 화면 좌표에 붉은 원(CSS, 그림 28번이 생기면 교체).
- 화면: 시작(제목 "칼끝 결투", 최고 연승, 시작 버튼) → 결투 → 적을 이기면 0.8초 쉬고 다음 적(체력 회복 표시) → 지면 판 끝(연승, 일격 수, 얻은 수련치, 다시 하기).

- [ ] 1. 실패하는 시험 loop.test.ts: '큰 dt 는 0.1초로 자른다'(realDt 5초 → 전투 시간 합 0.1), '조각은 1/120초', '누른 시각대로 조각에 들어간다'(30fps 한 프레임 안의 앞쪽에 누른 것이 앞 조각에, 검토 항목 3), '화면 멈춤 중에는 전투 시간이 안 간다', '느린 화면 0.3 이면 전투 시간이 0.3배'
- [ ] 2. 실패 확인 → loop.ts 구현 → 통과
- [ ] 3. hud.ts, screens.ts, main.ts 로 연결. 판 시작 seed 는 Date.now()
- [ ] 4. npm run dev 를 띄우고(사용자에게 부탁하거나 허용된 방법으로) Chrome 으로 한 판 해 본다: 튕겨내기·막기·피하기·일격이 사건대로 보이는지, 버튼을 길게 눌러도 글자 선택·확대가 안 생기는지(검토 항목 4), 다른 탭에 갔다 와도 맞아 있지 않은지(검토 항목 1)
- [ ] 5. 커밋: "feat: playable duel loop, HUD, screens"

### Task 10: 손맛 연출과 소리

파일
- 만들기: src/game/fx.ts, src/sound.ts
- 고치기: src/main.ts

인터페이스
- 쓴다: DuelEvent (과제 2), Stage (과제 8), Clock (과제 9)
- 만든다: playFx(stage: Stage, clock: Clock, e: DuelEvent, at: Vector3): void, sfx(name: 'parry' | 'block' | 'hit' | 'swing' | 'evade' | 'broken' | 'finisher' | 'dead'): void

값 (시작값)
- parry: 화면 멈춤 0.06초, 칼 닿은 자리 불꽃(밝은 주황·흰색 입자 30개), 카메라 흔들림 약하게, 쨍 소리
- block: 멈춤 0.03초, 불꽃 10개, 둔탁한 소리
- hit(내가 맞음): 멈춤 0.05초, 화면 가장자리 붉게 0.2초, 흔들림 중간
- broken: 적 머리 위 일격 표식(그림 29번 자리, 지금은 CSS), 낮은 울림
- finisher: 느린 화면 0.3배 0.6초, 카메라가 둘에게 붙었다 돌아옴, 먹 튀김(검은 입자), 큰 베기 소리
- 소리는 party_rpg_261116/src/sound.ts 처럼 Web Audio 로 합성(파일 없음), 첫 터치에 켠다. 배경음은 이 단계에 없다

- [ ] 1. fx.ts, sound.ts 구현, main.ts 에서 사건마다 부른다
- [ ] 2. Chrome 으로 튕겨내기·일격 장면을 찍어 본다
- [ ] 3. npm run typecheck, npm test 통과
- [ ] 4. 커밋: "feat: hit-stop, sparks, finisher slow-mo, synthesized sfx"

### Task 11: 폰 배포와 손맛 확인

- [ ] 1. npm run build, dist 크기 15MB 이하 확인
- [ ] 2. 사용자에게 레포 이름(게임 이름이 정해졌으면 그것)과 GitHub 공개 레포 생성·push 를 묻는다. push 하면 Actions 가 시험·빌드 뒤 Pages 에 올린다는 것도 같이 말한다. 승인 받은 뒤에만 push
- [ ] 3. 사용자가 폰(아이폰)으로 열어 본다. 확인 항목: 60fps 에 가까운지, 튕겨내기 판정이 누른 느낌과 맞는지, 버튼 크기, 글자 크기
- [ ] 4. 받은 의견을 docs/2026-12-07-blade-duel-design.md 의 숫자(판정 창, 적 속도 등)에 반영할 목록으로 정리해 HISTORY 에 적는다
- [ ] 5. README·HISTORY·conversations 갱신, 커밋
