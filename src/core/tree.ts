// 패시브 트리 (검객 구역): 시작점에서 세 갈래(튕겨내기·공격·버팀), 갈래 끝마다 싸우는 방식을 바꾸는 핵심 노드
// 점수는 경지마다 1점, 영구히 쌓인다. 하나씩 빼기는 없고 다시 찍기(전부 되돌리기)만 있다 — 중간을 빼면 뒤가 끊기므로
export type NodeKind = 'start' | 'small' | 'notable' | 'keystone';
export type Stat = 'maxHp' | 'maxPosture' | 'damage' | 'attackPosture' | 'parryWindow' | 'parryPosture' | 'blockPosture' | 'dodgeIFrames' | 'dodgeCooldown' | 'regenRate' | 'finisherHeal';
export type Keystone = 'riposte' | 'flow' | 'unyielding' | 'bloodPrice';
export interface TreeNode { id: string; kind: NodeKind; name: string; x: number; y: number; links: string[]; stats?: Partial<Record<Stat, number>>; keystone?: Keystone; text: string }

export const START = 'sw-start';

// 작은 노드 종류: 이름, 효과, 설명
const SMALL: Record<string, [string, Partial<Record<Stat, number>>, string]> = {
  hp: ['단련', { maxHp: 6 }, '최대 체력 +6'],
  po: ['중심', { maxPosture: 6 }, '최대 자세 +6'],
  dm: ['날 세우기', { damage: 0.06 }, '공격 피해 +6%'],
  ap: ['무거운 칼', { attackPosture: 0.08 }, '공격의 자세 피해 +8%'],
  pw: ['눈썰미', { parryWindow: 0.01 }, '튕겨내기 판정 +0.01초'],
  pp: ['튕김', { parryPosture: 0.08 }, '튕겨내기의 자세 피해 +8%'],
  bp: ['버티기', { blockPosture: -0.06 }, '막을 때 오르는 내 자세 −6%'],
  di: ['몸놀림', { dodgeIFrames: 0.02 }, '피하기 무적 +0.02초'],
  dc: ['가벼운 발', { dodgeCooldown: -0.04 }, '피하기 다시 쓰기 −0.04초'],
  rr: ['호흡', { regenRate: 0.08 }, '자세 회복 +8%'],
};
const NOTABLE: Record<string, [string, Partial<Record<Stat, number>>, string]> = {
  read: ['칼 읽기', { parryWindow: 0.02, parryPosture: 0.1 }, '튕겨내기 판정 +0.02초, 튕겨내기의 자세 피해 +10%'],
  clear: ['맑은 눈', { parryWindow: 0.02, regenRate: 0.1 }, '튕겨내기 판정 +0.02초, 자세 회복 +10%'],
  cleave: ['베어 가르기', { damage: 0.12, attackPosture: 0.12 }, '공격 피해 +12%, 공격의 자세 피해 +12%'],
  end: ['끝장', { finisherHeal: 0.1, damage: 0.08 }, '일격 때 최대 체력 10% 회복, 공격 피해 +8%'],
  rock: ['바위', { maxPosture: 15, blockPosture: -0.1 }, '최대 자세 +15, 막을 때 오르는 내 자세 −10%'],
  tough: ['질긴 몸', { maxHp: 15, regenRate: 0.1 }, '최대 체력 +15, 자세 회복 +10%'],
};
const KEYSTONE: Record<Keystone, [string, string]> = {
  riposte: ['되받기', '튕겨낸 뒤 1초 안의 첫 공격은 적 자세를 3배로 깎는다'],
  flow: ['흐르는 칼', '튕겨내기를 이을 때마다 튕겨내기의 자세 피해 +20% (5번까지). 맞으면 처음으로'],
  unyielding: ['버팀', '그냥 막을 때 오르는 내 자세가 절반. 대신 튕겨내기 판정 −0.03초'],
  bloodPrice: ['피의 값', '일격 때 최대 체력 25% 회복. 대신 최대 체력 −20%'],
};

const nodes = new Map<string, TreeNode>();
function add(n: Omit<TreeNode, 'links'>) { nodes.set(n.id, { ...n, links: [] }); return n.id; }
function link(a: string, b: string) { nodes.get(a)!.links.push(b); nodes.get(b)!.links.push(a); }
function small(id: string, kind: keyof typeof SMALL, x: number, y: number) {
  const [name, stats, text] = SMALL[kind];
  return add({ id, kind: 'small', name, x, y, stats, text });
}

add({ id: START, kind: 'start', name: '검객', x: 0, y: 0, text: '검객의 시작점. 튕겨내기·공격·버팀 세 갈래로 뻗는다' });

/** 시작점에서 angle(도, 0 = 오른쪽, −90 = 위) 쪽으로 한 갈래. 'N:키' 는 주요 노드, 마지막은 핵심 */
function branch(prefix: string, angle: number, steps: string[], keystone: Keystone): string[] {
  const a = (angle * Math.PI) / 180, px = -Math.sin(a), py = Math.cos(a);
  let prev = START;
  const ids: string[] = [];
  steps.forEach((s, i) => {
    const r = 1.1 + i * 0.95, zig = (i % 2 ? 0.28 : -0.28);
    const x = +(Math.cos(a) * r + px * zig).toFixed(2), y = +(Math.sin(a) * r + py * zig).toFixed(2);
    const id = `${prefix}${i + 1}`;
    if (s.startsWith('N:')) {
      const [name, stats, text] = NOTABLE[s.slice(2)];
      add({ id, kind: 'notable', name, x, y, stats, text });
    } else small(id, s as keyof typeof SMALL, x, y);
    link(prev, id);
    ids.push(id);
    prev = id;
  });
  const r = 1.1 + steps.length * 0.95 + 0.3;
  const [name, text] = KEYSTONE[keystone];
  const kid = add({ id: `${prefix}K`, kind: 'keystone', name, x: +(Math.cos(a) * r).toFixed(2), y: +(Math.sin(a) * r).toFixed(2), keystone, text });
  link(prev, kid);
  ids.push(kid);
  return ids;
}

const P = branch('p', -128, ['pw', 'pp', 'pw', 'N:read', 'pp', 'rr', 'pw', 'N:clear', 'pp', 'di', 'pw'], 'riposte');
const A = branch('a', -90, ['dm', 'ap', 'dm', 'N:cleave', 'ap', 'hp', 'dm', 'N:end', 'ap', 'dm', 'ap'], 'bloodPrice');
const E = branch('e', -52, ['po', 'bp', 'hp', 'N:rock', 'bp', 'rr', 'po', 'N:tough', 'bp', 'hp', 'po'], 'unyielding');

/** 두 갈래 사이 다리: from 과 to 를 잇는 작은 노드 둘 */
function bridge(id: string, from: string, to: string, kinds: [keyof typeof SMALL, keyof typeof SMALL]) {
  const f = nodes.get(from)!, t = nodes.get(to)!;
  const at = (k: number) => [+(f.x + (t.x - f.x) * k).toFixed(2), +(f.y + (t.y - f.y) * k).toFixed(2)] as const;
  const b1 = small(`${id}1`, kinds[0], ...at(1 / 3));
  const b2 = small(`${id}2`, kinds[1], ...at(2 / 3));
  link(from, b1); link(b1, b2); link(b2, to);
  return [b1, b2];
}
// 튕겨내기 ↔ 공격 다리 (가운데에서 흐르는 칼이 갈라져 나간다), 공격 ↔ 버팀 다리
const [pa1] = bridge('pa', P[5], A[5], ['di', 'dc']);
{
  const b = nodes.get(pa1)!, [name, text] = KEYSTONE.flow;
  link(pa1, add({ id: 'paK', kind: 'keystone', name, x: +(b.x - 0.4).toFixed(2), y: +(b.y - 1.0).toFixed(2), keystone: 'flow', text }));
}
bridge('ae', A[2], E[2], ['dc', 'rr']);

export const TREE: TreeNode[] = [...nodes.values()];

/** 경지 n → n+1 에 수련치 40 + 20n */
export function levelFor(xp: number): { level: number; into: number; need: number } {
  let level = 0, rest = xp;
  while (rest >= 40 + 20 * level) { rest -= 40 + 20 * level; level += 1; }
  return { level, into: rest, need: 40 + 20 * level };
}
export const points = (xp: number) => levelFor(xp).level;

export function canAllocate(alloc: string[], id: string): boolean {
  const n = nodes.get(id);
  if (!n || n.kind === 'start' || alloc.includes(id)) return false;
  return n.links.some(l => l === START || alloc.includes(l));
}

export function allocate(alloc: string[], id: string, xp: number): string[] | null {
  if (alloc.length >= points(xp) || !canAllocate(alloc, id)) return null;
  return [...alloc, id];
}
