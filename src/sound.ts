// 소리: 파일 없이 Web Audio 로 합성한다 (party_rpg_261116/src/sound.ts 와 같은 방식). 첫 터치·키 입력 때 켜진다 (자동 재생 제한)
export type Sfx = 'parry' | 'block' | 'hit' | 'swing' | 'evade' | 'broken' | 'finisher' | 'dead';

let ctx: AudioContext | null = null, bus: GainNode, noise: AudioBuffer;

function start() {
  if (ctx) { if (ctx.state === 'suspended') void ctx.resume(); return; }
  ctx = new AudioContext();
  bus = ctx.createGain();
  bus.gain.value = 0.7;
  bus.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
// 잡는 단계(capture)에서 받는다: 버튼이 preventDefault 해도 놓치지 않게
addEventListener('pointerdown', start, true);
addEventListener('keydown', start, true);

/** 소리 하나: 시작 음량에서 decay 초 동안 줄어든다 */
function env(at: number, vol: number, decay: number) {
  const g = ctx!.createGain();
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  g.connect(bus);
  return g;
}
function tone(freq: number, vol: number, decay: number, type: OscillatorType = 'sine', delay = 0, endFreq?: number) {
  const at = ctx!.currentTime + delay, o = ctx!.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, at + decay);
  o.connect(env(at, vol, decay));
  o.start(at); o.stop(at + decay + 0.02);
}
function hiss(vol: number, decay: number, filter: BiquadFilterType, freq: number, endFreq?: number, delay = 0) {
  const at = ctx!.currentTime + delay, s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter();
  s.buffer = noise;
  f.type = filter; f.Q.value = 1.2;
  f.frequency.setValueAtTime(freq, at);
  if (endFreq) f.frequency.exponentialRampToValueAtTime(endFreq, at + decay);
  s.connect(f).connect(env(at, vol, decay));
  s.start(at); s.stop(at + decay + 0.02);
}

export function sfx(name: Sfx) {
  if (!ctx || ctx.state !== 'running') return;
  switch (name) {
    case 'parry':   // 쨍: 서로 어긋난 높은 쇳소리 + 짧은 잡음
      for (const [f, v] of [[1870, 0.35], [2650, 0.25], [3410, 0.18], [4920, 0.1]]) tone(f, v, 0.55, 'sine');
      hiss(0.5, 0.06, 'highpass', 3000);
      break;
    case 'block':   // 둔탁한 쇳소리
      tone(620, 0.25, 0.18, 'triangle'); tone(930, 0.12, 0.12, 'sine');
      hiss(0.35, 0.08, 'bandpass', 1200);
      break;
    case 'hit':     // 베임: 아래로 쓸리는 잡음 + 낮은 퍽
      hiss(0.5, 0.18, 'bandpass', 2400, 500); tone(140, 0.35, 0.15, 'sine', 0, 60);
      break;
    case 'swing':   // 휘두름
      hiss(0.18, 0.16, 'bandpass', 700, 2200);
      break;
    case 'evade':
      hiss(0.15, 0.22, 'lowpass', 1600, 400);
      break;
    case 'broken':  // 낮은 울림
      tone(92, 0.5, 1.2, 'sine'); tone(138, 0.2, 0.9, 'triangle');
      break;
    case 'finisher':
      hiss(0.7, 0.35, 'bandpass', 3200, 300); tone(70, 0.6, 0.8, 'sine', 0.05, 40); tone(1870, 0.15, 0.6, 'sine', 0.05);
      break;
    case 'dead':
      tone(110, 0.4, 0.5, 'sine', 0, 50); hiss(0.25, 0.3, 'lowpass', 600);
      break;
  }
}
