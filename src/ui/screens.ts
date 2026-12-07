// 시작·쉬는 사이·판 끝 화면 (결투 위에 덮는 DOM)
const el = document.createElement('div');
el.id = 'screen';
el.hidden = true;
document.body.appendChild(el);

function show(html: string, button: string): Promise<void> {
  el.innerHTML = `<div>${html}<button>${button}</button></div>`;
  el.hidden = false;
  return new Promise(res => {
    el.querySelector('button')!.addEventListener('click', () => { el.hidden = true; res(); }, { once: true });
  });
}

export const titleScreen = (best: number) => show(
  `<h1>칼끝 결투</h1><p>최고 연승 ${best}</p>
   <p class="note">적이 빛나며 칠 때 막기를 눌러 튕겨내고,<br>자세를 무너뜨려 일격으로 끝낸다.<br>빨간 원은 막을 수 없다 — 피하기.</p>`, '시작');

export async function nextScreen(name: string, streak: number, boss: boolean, healed: boolean) {
  el.innerHTML = `<div><p>${streak}연승</p><h1>${boss ? '보스 · ' : ''}${name}</h1>${healed ? '<p class="note">체력 30% 회복</p>' : ''}</div>`;
  el.hidden = false;
  await new Promise(r => setTimeout(r, 1200));
  el.hidden = true;
}

export const resultScreen = (r: { streak: number; finishers: number; xp: number }, best: number) => show(
  `<h1>${r.streak}연승</h1><p>일격 ${r.finishers}번 · 수련치 +${r.xp}</p><p class="note">최고 연승 ${best}</p>`, '다시 하기');
