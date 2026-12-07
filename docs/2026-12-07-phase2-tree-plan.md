# 2단계 패시브 트리 — 구현 계획

> 실행하는 에이전트에게: superpowers:executing-plans 로 과제 하나씩 진행한다. 단계는 체크박스(- [ ])로 표시한다.

목표: 판이 끝나면 쌓이는 수련치로 경지가 오르고, 경지마다 1점을 검객 구역 트리(약 40 노드)에 찍어 전투가 실제로 달라지게 한다. 영구 저장(브라우저), 다시 찍기는 언제든 무료.

구조: 트리 모양·찍기 규칙·경지 곡선·효과 계산은 src/core 의 순수 함수 + 시험. 전투 규칙(combat.ts)은 고정값 RULES 대신 결투마다 받는 PlayerMods 를 쓴다(기본값 = 지금 값이라 1단계 시험은 그대로 통과). 트리 화면은 DOM + SVG.

설계: docs/2026-12-07-blade-duel-design.md 의 "성장: 패시브 트리" 와 "단계 2". 이 계획은 검객 구역만 만든다(다른 직업 구역·해금은 4단계).

## 전체 제약

- 점수는 영구히 남는다. 다시 찍기는 언제든 무료
- 작은 노드는 숫자 조금, 큰 노드(핵심)는 싸우는 방식을 바꾼다. "색·숫자만 다른 노드만 가득" 금지
- 검객 구역 약 40 노드, 시작점 1(검객 문양)
- 버튼 3개·판정 규칙의 뼈대는 그대로. 트리는 숫자와 핵심 규칙 몇 개만 바꾼다
- 폰 세로에서 트리를 손가락으로 끌어 보고, 노드를 눌러 설명을 보고 찍는다
- md 문서에는 백틱·링크 서식을 쓰지 않는다

## 시험이 놓치기 쉬운 것

1. 예전(1단계) 저장값만 있는 브라우저: best·xp 를 잃지 않고 새 형식으로 읽는다 → 과제 3 시험
2. 찍은 노드 사이의 노드를 빼면 끊긴 노드가 생김: 이 단계는 하나씩 빼기 없이 "다시 찍기(전부)" 만 둔다 → 과제 1 시험(빼기 함수 없음, 전부 되돌리기만)
3. 저장값에 없는 노드 id(트리를 고친 뒤): 무시하고 남은 점수로 돌려준다 → 과제 3 시험
4. 트리 화면에서 끌기와 누르기 구분: 조금 끌었으면 누르기로 치지 않는다 → 과제 4 확인
5. 판정 창을 넓히는 노드를 많이 찍어도 튕겨내기 창이 연타 벌칙 간격(0.25)을 넘지 않게: 0.22 로 자른다 → 과제 2 시험

---

### Task 1: 트리 모양·찍기 규칙·경지

파일: 만들기 src/core/tree.ts, src/core/tree.test.ts

인터페이스 (만든다)

```ts
export type NodeKind = 'start' | 'small' | 'notable' | 'keystone';
export type Stat = 'maxHp' | 'maxPosture' | 'damage' | 'attackPosture' | 'parryWindow' | 'parryPosture' | 'blockPosture' | 'dodgeIFrames' | 'dodgeCooldown' | 'regenRate' | 'finisherHeal';
export type Keystone = 'riposte' | 'flow' | 'unyielding' | 'bloodPrice';
export interface TreeNode { id: string; kind: NodeKind; name: string; x: number; y: number; links: string[]; stats?: Partial<Record<Stat, number>>; keystone?: Keystone; text: string }
export const TREE: TreeNode[];            // 검객 구역, start 하나('sw-start')
export const START = 'sw-start';
export function levelFor(xp: number): { level: number; into: number; need: number };   // 경지 0 부터
export function points(xp: number): number;                    // = 경지
export function canAllocate(alloc: string[], id: string): boolean; // 이웃이 찍혀 있고(시작점은 늘 찍힌 것) 아직 안 찍힘
export function allocate(alloc: string[], id: string, xp: number): string[] | null; // 점수 남고 canAllocate 면 새 목록, 아니면 null
```

값
- 경지 n → n+1 에 필요한 수련치: 40 + 20 × n (경지 1 까지 40, 2 까지 100, 3 까지 180 …)
- 노드: 작은 노드 약 30(체력 +6, 자세 +6, 공격 피해 +6%, 공격 자세 피해 +8%, 튕겨내기 창 +0.01초, 튕겨내기 자세 피해 +8%, 막기 자세 −6%, 피하기 무적 +0.02초, 피하기 다시 쓰기 −0.04초, 자세 회복 +8%), 주요 노드 6(작은 노드 두세 개 몫), 핵심 4
- 핵심 4 (방식이 바뀐다)
  - riposte 되받기: 튕겨내기 뒤 1초 안의 첫 공격은 적 자세를 3배로 깎는다
  - flow 흐르는 칼: 튕겨내기를 이을 때마다 튕겨내기 자세 피해 +20%(최대 5번), 맞으면 처음으로
  - unyielding 버팀: 그냥 막기로 오르는 내 자세 절반, 대신 튕겨내기 창 −0.03초
  - bloodPrice 피의 값: 일격 때 최대 체력 25% 회복, 대신 최대 체력 −20%
- 배치: 시작점에서 세 갈래(튕겨내기 길, 공격 길, 버팀 길), 갈래 끝에 핵심, 가지 사이를 잇는 다리 노드. 좌표는 화면 단위(시작점 0,0)

- [ ] 1. 실패하는 시험: '경지 곡선 40·100·180', '시작점 이웃만 찍을 수 있다', '점수가 없으면 못 찍는다', '이미 찍은 것은 다시 못 찍는다', '모든 링크는 양쪽에 있다(대칭)', '모든 노드가 시작점에서 이어진다', '노드 수 35 ~ 45, 핵심 4', '빼기 함수는 없다(내보내기 목록 확인)'
- [ ] 2. 실패 확인 → 구현 → 통과 → 커밋 "feat(core): swordsman passive tree"

### Task 2: 효과 계산과 전투 반영

파일: 만들기 src/core/mods.ts, src/core/mods.test.ts / 고치기 src/core/combat.ts, src/core/combat.test.ts

인터페이스

```ts
// mods.ts
export interface PlayerMods {
  maxHp: number; maxPosture: number; damage: number; attackPosture: number;       // 배수 (기본 1, 1, 1, 1 — maxHp·maxPosture 는 더하는 값)
  parryWindow: number; parryPosture: number; blockPosture: number;
  dodgeIFrames: number; dodgeCooldown: number; regenRate: number; finisherHeal: number;
  keystones: Keystone[];
}
export const BASE_MODS: PlayerMods;   // 지금 RULES 값과 같은 결과가 나는 기본
export function modsFor(alloc: string[]): PlayerMods;
// combat.ts
export function createDuel(player: FighterDef, enemy: FighterDef, mods?: PlayerMods): Duel;   // Duel 에 mods 를 둔다
```

규칙
- 판정 값은 d.mods 에서 읽는다(튕겨내기 창, 피하기 무적·다시 쓰기, 막기 자세 배수, 튕겨내기 자세 배수, 자세 회복 배수, 플레이어 공격 피해·자세 배수). 적의 값은 그대로.
- 튕겨내기 창은 0.22 를 넘지 않는다.
- 핵심 규칙은 combat.ts 안에서 d.mods.keystones 로 켠다: riposte(튕겨낸 시각 기록 → 1초 안 첫 공격 자세 피해 ×3), flow(연속 튕겨내기 수, 맞으면 0), unyielding(막기 자세 ×0.5, 창 −0.03), bloodPrice(일격 때 회복, 최대 체력은 modsFor 에서 깎음).
- 판 진행(run.ts)·main 은 저장된 찍은 목록으로 modsFor 를 구해 결투마다 넘긴다. 최대 체력이 바뀌면 판 시작 체력도 그것으로.

- [ ] 1. 실패하는 시험: 'BASE_MODS 면 1단계 결과와 같다(기존 시험 그대로 통과)', '튕겨내기 창 +0.05 면 0.19초 전 누름도 튕겨내기', '창은 0.22 를 넘지 않는다', '피하기 무적 +0.1 이면 0.33초 전 피하기도 성공', 'riposte: 튕겨낸 뒤 0.5초 안 첫 공격은 적 자세 18', 'flow: 세 번째 연속 튕겨내기는 자세 피해 1.4배, 맞으면 처음으로', 'unyielding: 막기 자세 절반', 'bloodPrice: 일격 때 최대 체력 25% 회복', 'modsFor 는 찍은 노드 값을 더한다'
- [ ] 2. 실패 확인 → 구현 → 통과(1단계 시험 포함) → 커밋 "feat(core): tree modifiers in combat"

### Task 3: 저장 형식 2

파일: 고치기 src/core/save.ts, src/core/save.test.ts

인터페이스: SaveData = { best: number; xp: number; alloc: string[] }, setAlloc(alloc: string[], storage?) : SaveData. 저장 키는 그대로('blade-duel-save'), alloc 이 없으면 [].

- [ ] 1. 실패하는 시험: '1단계 저장값(best·xp 만)을 읽으면 alloc 은 []', '트리에 없는 id 는 읽을 때 버린다', '찍은 수가 점수보다 많으면(곡선을 바꿨을 때) 전부 되돌린다', 'setAlloc 은 best·xp 를 건드리지 않는다'
- [ ] 2. 실패 확인 → 구현 → 통과 → 커밋 "feat(core): save v2 with allocated nodes"

### Task 4: 트리 화면과 연결

파일: 만들기 src/ui/tree.ts / 고치기 src/ui/screens.ts, src/ui/style.css, src/main.ts

- 시작 화면: 시작 · 수련(트리) 버튼, 경지와 남은 점수 표시, 수련치 막대
- 트리 화면: 전체 화면 SVG. 한 손가락 끌기로 이동, 두 손가락 벌리기·화면 +/− 버튼으로 확대. 노드 모양: 시작 큰 원(문양 자리), 작은 노드 작은 원, 주요 노드 큰 원, 핵심 마름모. 찍은 노드와 선은 붉은 금색, 찍을 수 있는 노드는 테두리가 밝게. 누르면 아래 쪽지에 이름·설명·[찍기]. 위에 경지·남은 점수·[다시 찍기]·[닫기]. 8px 넘게 끌었으면 누르기로 치지 않는다
- 판 끝 화면: 얻은 수련치, 경지가 올랐으면 "경지 n — 점수 +1", [수련] 버튼
- 결투 시작 때 modsFor(저장된 alloc) 를 createDuel 에 넘긴다

- [ ] 1. 구현, npm run typecheck·npm test 통과
- [ ] 2. Chrome 으로 확인: 노드 찍기·다시 찍기·새로고침 뒤 남아 있음, 찍은 효과(튕겨내기 창 노드 여러 개 → 결투에서 d.mods 값) 확인, 폰 크기 창에서 끌기·누르기 구분
- [ ] 3. 커밋 "feat: passive tree screen"

### Task 5: 전체 검토와 배포

- [ ] 1. 브랜치 전체 검토(다른 에이전트), Critical·Important 고침
- [ ] 2. README·HISTORY·conversations 갱신
- [ ] 3. push 는 사용자에게 묻고 승인 뒤에만
