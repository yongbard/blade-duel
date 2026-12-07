// 트리 화면: 한 손가락 끌기로 이동, 두 손가락·+/− 로 확대, 노드를 누르면 아래 쪽지에 설명과 [찍기]
// 다시 찍기는 두 번 눌러야 된다 (브라우저 확인 창은 쓰지 않는다)
import { allocate, canAllocate, levelFor, START, TREE, type TreeNode } from '../core/tree';
import { loadSave, setAlloc } from '../core/save';

const UNIT = 46;                 // 노드 좌표 1 = 46px
const TAP_SLOP = 8;              // 이만큼 넘게 끌었으면 누르기가 아니다
const R: Record<TreeNode['kind'], number> = { start: 20, small: 9, notable: 15, keystone: 17 };
const byId = new Map(TREE.map(n => [n.id, n]));
const NS = 'http://www.w3.org/2000/svg';

export function openTree(): Promise<void> {
  const el = document.createElement('div');
  el.id = 'tree';
  el.innerHTML = `
    <div class="tree-top"><span class="lv"></span><button class="reset">다시 찍기</button><button class="close">닫기</button></div>
    <svg><g class="cam"><g class="links"></g><g class="nodes"></g></g></svg>
    <div class="zoom"><button data-z="1.25">+</button><button data-z="0.8">−</button></div>
    <div class="tip" hidden><b></b><p></p><button class="take">찍기</button></div>`;
  document.body.appendChild(el);
  const $ = <T extends Element>(s: string) => el.querySelector(s) as T;
  const svg = $<SVGSVGElement>('svg'), cam = $<SVGGElement>('.cam'), linksG = $<SVGGElement>('.links'), nodesG = $<SVGGElement>('.nodes');
  const tip = $<HTMLElement>('.tip'), resetBtn = $<HTMLButtonElement>('.reset');

  let save = loadSave(), selected: string | null = null;
  const view = { x: innerWidth / 2, y: innerHeight * 0.76, s: Math.min(1, innerHeight / 700) * 0.85 };   // 시작점이 아래쪽에 오게 (갈래가 위로 뻗음), 처음엔 거의 다 보이게
  const place = () => cam.setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.s})`);

  function render() {
    const { level } = levelFor(save.xp), left = level - save.alloc.length, on = new Set([START, ...save.alloc]);
    $<HTMLElement>('.lv').innerHTML = `경지 <b>${level}</b> · 남은 점수 <b>${left}</b>`;
    linksG.innerHTML = ''; nodesG.innerHTML = '';
    for (const n of TREE) for (const l of n.links) {
      if (l < n.id) continue;   // 선은 한 번만
      const m = byId.get(l)!, line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', `${n.x * UNIT}`); line.setAttribute('y1', `${n.y * UNIT}`);
      line.setAttribute('x2', `${m.x * UNIT}`); line.setAttribute('y2', `${m.y * UNIT}`);
      line.setAttribute('class', on.has(n.id) && on.has(m.id) ? 'on' : '');
      linksG.appendChild(line);
    }
    for (const n of TREE) {
      const r = R[n.kind], x = n.x * UNIT, y = n.y * UNIT;
      const shape = n.kind === 'keystone' ? document.createElementNS(NS, 'polygon') : document.createElementNS(NS, 'circle');
      if (n.kind === 'keystone') shape.setAttribute('points', `${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`);
      else { shape.setAttribute('cx', `${x}`); shape.setAttribute('cy', `${y}`); shape.setAttribute('r', `${r}`); }
      const state = on.has(n.id) ? 'on' : left > 0 && canAllocate(save.alloc, n.id) ? 'can' : canAllocate(save.alloc, n.id) ? 'next' : '';
      shape.setAttribute('class', `node ${n.kind} ${state} ${selected === n.id ? 'sel' : ''}`);
      shape.dataset.id = n.id;
      // 폰에서 누르기 쉽게: 보이지 않는 큰 원(반지름 22)이 누름을 받는다
      const hit = document.createElementNS(NS, 'circle');
      hit.setAttribute('cx', `${x}`); hit.setAttribute('cy', `${y}`); hit.setAttribute('r', `${Math.max(r, 22)}`);
      hit.setAttribute('class', 'hit');
      hit.dataset.id = n.id;
      nodesG.appendChild(shape);
      nodesG.appendChild(hit);
      if (n.kind !== 'small') {
        const t = document.createElementNS(NS, 'text');
        t.setAttribute('x', `${x}`); t.setAttribute('y', `${y + r + 15}`);
        t.textContent = n.name;
        nodesG.appendChild(t);
      }
    }
    if (selected) {
      const n = byId.get(selected)!, take = $<HTMLButtonElement>('.take');
      tip.hidden = false;
      $<HTMLElement>('.tip b').textContent = n.name + (n.kind === 'keystone' ? ' · 핵심' : n.kind === 'notable' ? ' · 주요' : '');
      $<HTMLElement>('.tip p').textContent = n.text;
      const can = !!allocate(save.alloc, n.id, save.xp);
      take.hidden = n.kind === 'start' || on.has(n.id);
      take.disabled = !can;
      take.textContent = can ? '찍기' : left <= 0 ? '점수 없음' : '이어진 노드부터';
    } else tip.hidden = true;
  }

  // 끌기·확대: 포인터 위치를 모아 한 손가락이면 이동, 두 손가락이면 벌린 만큼 확대
  const pts = new Map<number, { x: number; y: number }>();
  let downAt = { x: 0, y: 0 }, moved = 0, pinch = 0;
  svg.addEventListener('pointerdown', e => {
    svg.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) { downAt = { x: e.clientX, y: e.clientY }; moved = 0; }
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); moved = TAP_SLOP + 1; }
  });
  svg.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    if (pts.size === 1) { view.x += e.clientX - p.x; view.y += e.clientY - p.y; moved = Math.max(moved, Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y)); }
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) zoom(d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch = d;
    }
    place();
  });
  const up = (e: PointerEvent) => {
    if (!pts.delete(e.pointerId)) return;
    pinch = 0;   // 손가락 수가 바뀌면 남은 두 손가락 간격으로 다시 잰다
    if (pts.size === 0 && moved <= TAP_SLOP) {
      // 포인터를 잡아 두면 target 이 svg 로 바뀌므로 손을 뗀 자리의 요소를 직접 찾는다
      const id = document.elementFromPoint(e.clientX, e.clientY)?.getAttribute('data-id');
      selected = id ?? null;
      render();
    }
  };
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', e => { pts.delete(e.pointerId); pinch = 0; });
  function zoom(k: number, cx = innerWidth / 2, cy = innerHeight / 2) {
    const s = Math.min(2.5, Math.max(0.45, view.s * k)), r = s / view.s;
    view.x = cx - (cx - view.x) * r; view.y = cy - (cy - view.y) * r; view.s = s;
    place();
  }
  el.querySelectorAll<HTMLButtonElement>('.zoom button').forEach(b => b.addEventListener('click', () => zoom(Number(b.dataset.z))));

  $<HTMLButtonElement>('.take').addEventListener('click', () => {
    const next = selected && allocate(save.alloc, selected, save.xp);
    if (next) { save = setAlloc(next); render(); }
  });
  let armed = 0, disarm = 0;
  resetBtn.addEventListener('click', () => {
    if (!save.alloc.length) return;
    clearTimeout(disarm);   // 예전 타이머가 경고 글자를 먼저 지우지 않게
    if (Date.now() - armed > 2500) {
      armed = Date.now(); resetBtn.textContent = '한 번 더 누르면 전부 되돌림';
      disarm = window.setTimeout(() => { armed = 0; resetBtn.textContent = '다시 찍기'; }, 2500);
      return;
    }
    save = setAlloc([]); armed = 0; resetBtn.textContent = '다시 찍기'; render();
  });

  place();
  render();
  return new Promise(res => $<HTMLButtonElement>('.close').addEventListener('click', () => { el.remove(); res(); }, { once: true }));
}
