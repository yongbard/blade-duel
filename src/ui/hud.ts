// 결투 화면 위 정보: 연승, 체력·자세 막대, 적 이름, 위험·일격 표식, 맞으면 붉게, 버튼 3개(+ 키보드)
import type { Duel, Input } from '../core/combat';
import './style.css';

export type Press = (kind: Input['kind'], real: number) => void;

const KEYS: Record<string, Input['kind'][]> = {   // [누를 때, 뗄 때]
  KeyJ: ['attack'], ArrowRight: ['attack'],
  KeyK: ['guardDown', 'guardUp'], ArrowDown: ['guardDown', 'guardUp'],
  KeyL: ['dodge'], ArrowLeft: ['dodge'],
};

export function createHud(onPress: Press) {
  const el = document.createElement('div');
  el.id = 'hud';
  el.hidden = true;
  el.innerHTML = `
    <div class="top">
      <div class="row"><span class="streak">연승 <b>0</b></span><span class="name"></span></div>
      <div class="bars">
        <div class="me"><div class="bar hp"><i></i></div><div class="bar posture"><i></i></div></div>
        <div class="enemy"><div class="bar hp"><i></i></div><div class="bar posture"><i></i></div></div>
      </div>
    </div>
    <div class="marker"></div>
    <div class="flash"></div>
    <div class="buttons">
      <button class="dodge" data-k="dodge">피하기</button>
      <button class="guard" data-k="guard">막기</button>
      <button class="attack" data-k="attack">공격</button>
    </div>`;
  document.body.appendChild(el);
  const $ = (s: string) => el.querySelector(s) as HTMLElement;
  const streak = $('.streak b'), name = $('.name'), marker = $('.marker'), flash = $('.flash'), attackBtn = $('.buttons .attack');
  const meHp = $('.me .hp i'), mePo = $('.me .posture i'), enHp = $('.enemy .hp i'), enPo = $('.enemy .posture i');

  // 누름은 pointerdown 으로 바로 받는다 (click 은 늦다). 막기는 떼거나 취소될 때 guardUp
  for (const b of el.querySelectorAll<HTMLButtonElement>('.buttons button')) {
    const k = b.dataset.k!;
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      b.classList.add('on');
      onPress(k === 'guard' ? 'guardDown' : (k as Input['kind']), e.timeStamp / 1000);
    });
    const up = (e: PointerEvent) => {
      if (!b.classList.contains('on')) return;
      b.classList.remove('on');
      if (k === 'guard') onPress('guardUp', e.timeStamp / 1000);
    };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  addEventListener('keydown', e => { const k = KEYS[e.code]; if (k && !e.repeat && !el.hidden) { e.preventDefault(); onPress(k[0], e.timeStamp / 1000); } });
  addEventListener('keyup', e => { const k = KEYS[e.code]; if (k?.[1] && !el.hidden) onPress(k[1], e.timeStamp / 1000); });

  const set = (i: HTMLElement, v: number) => (i.style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`);
  return {
    show(on: boolean) { el.hidden = !on; },
    setEnemy(n: string, s: number) { name.textContent = n; streak.textContent = String(s); },
    update(d: Duel) {
      set(meHp, d.player.hp / d.player.def.maxHp); set(mePo, d.player.posture / d.player.def.maxPosture);
      set(enHp, d.enemy.hp / d.enemy.def.maxHp); set(enPo, d.enemy.posture / d.enemy.def.maxPosture);
    },
    /** 적 머리 위 표식. kind 가 null 이면 숨김 */
    marker(kind: 'danger' | 'finish' | null, x = 0, y = 0) {
      marker.style.display = kind ? 'block' : 'none';
      if (!kind) return;
      marker.className = `marker ${kind}`;
      marker.style.left = `${x}px`; marker.style.top = `${y}px`;
    },
    /** 적이 무너졌을 때 공격 버튼을 "일격" 으로 */
    finishReady(on: boolean) {
      if (attackBtn.classList.contains('finish') === on) return;
      attackBtn.classList.toggle('finish', on);
      attackBtn.textContent = on ? '일격' : '공격';
    },
    hurt() {
      flash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing: 'ease-out' });
    },
  };
}
export type Hud = ReturnType<typeof createHud>;
