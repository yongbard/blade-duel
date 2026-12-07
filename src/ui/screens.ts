// 시작·쉬는 사이·판 끝 화면 (결투 위에 덮는 DOM)
import { levelFor } from '../core/tree';

const el = document.createElement('div');
el.id = 'screen';
el.hidden = true;
document.body.appendChild(el);

/** 버튼을 여럿 두고 누른 버튼의 번호를 돌려준다 (첫 버튼이 주 버튼) */
function show(html: string, buttons: string[]): Promise<number> {
  el.innerHTML = `<div>${html}<div class="row2">${buttons.map((b, i) => `<button class="${i ? 'sub' : ''}">${b}</button>`).join('')}</div></div>`;
  el.hidden = false;
  return new Promise(res => {
    el.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => { el.hidden = true; res(i); }, { once: true }));
  });
}

/** 경지·남은 점수·수련치 막대 */
function rank(xp: number, used: number) {
  const { level, into, need } = levelFor(xp);
  return `<p>경지 ${level} · 남은 점수 ${level - used}</p><div class="xpbar"><i style="width:${(into / need) * 100}%"></i></div>`;
}

export const titleScreen = (best: number, xp: number, used: number) => show(
  `<h1>칼끝 결투</h1><p>최고 연승 ${best}</p>${rank(xp, used)}
   <p class="note">적이 빛나며 칠 때 막기를 눌러 튕겨내고,<br>자세를 무너뜨려 일격으로 끝낸다.<br>빨간 원은 막을 수 없다 — 피하기.</p>`, ['시작', '수련']);

export async function nextScreen(name: string, streak: number, boss: boolean, healed: boolean) {
  el.innerHTML = `<div><p>${streak}연승</p><h1>${boss ? '보스 · ' : ''}${name}</h1>${healed ? '<p class="note">체력 30% 회복</p>' : ''}</div>`;
  el.hidden = false;
  await new Promise(r => setTimeout(r, 1200));
  el.hidden = true;
}

export const resultScreen = (r: { streak: number; finishers: number; xp: number }, best: number, xpBefore: number, xpAfter: number, used: number) => {
  const up = levelFor(xpAfter).level - levelFor(xpBefore).level;
  return show(
    `<h1>${r.streak}연승</h1><p>일격 ${r.finishers}번 · 수련치 +${r.xp}</p>${up > 0 ? `<p class="up">경지가 올랐다 — 점수 +${up}</p>` : ''}${rank(xpAfter, used)}<p class="note">최고 연승 ${best}</p>`,
    ['다시 하기', '수련']);
};
