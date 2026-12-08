# blade_duel_261207 (가칭)

## JIRA
없음 (취미)

## 목적
휴대폰 웹 3D 1:1 무협 결투 게임. 적 공격 타이밍에 맞춰 튕겨내고, 적 자세를 무너뜨려 일격으로 마무리하는 손맛이 핵심. 짧고 중독성 있게.

## 현재 상태
1단계 전투 손맛 구현·배포 (2026-12-07). 계획 docs/2026-12-07-phase1-combat-plan.md.
- 끝남: 전투 규칙(튕겨내기·막기·피하기·자세·일격·목숨), 적 AI, 판 진행·로컬 저장(시험 53개), 에셋 파이프라인, 무대·싸움꾼 화면, 입력·전투 루프·화면, 손맛 연출·합성 소리, 전체 검토 반영.
- 배포: https://yongbard.github.io/blade-duel/ (공개 레포 yongbard/blade-duel, main push → Actions 가 시험·빌드·배포). 첫 배포 b882b82.
- 2단계 패시브 트리 구현·배포 (2026-12-07, 계획 docs/2026-12-07-phase2-tree-plan.md). 시험 82개.
- 남음: 적·보스·대나무 배경 원화(사용자가 나중에 생성 → 과제 7, 지금은 적이 붉게 물든 검객 모델), 폰 확인과 숫자 조정(과제 11).

정한 것
- 핵심: 타이밍 + 1:1 대결, 무협, 손맛은 "작은 세키로" 느낌(방식만 참고, 이름·캐릭터·그림은 새로)
- 조작: 공격 / 막기(누른 순간부터 0.15초 안에 닿으면 튕겨내기) / 피하기. 키보드 J·K·L 또는 → ↓ ←
- 한 판 더: 영구 성장(패시브 트리, 2단계) + 순위표(3단계)
- 성장: 장비 없음. 직업마다 시작점이 다른 트리, 포인트 영구 누적, 처음엔 검객만
- 그래픽: 원화 → TRELLIS → 얼굴 투영 → Blender 뼈대 → UAL 동작

## 데이터
없음

## 모델(출처)
미정. 후보: 원화는 AI 이미지 생성, 3D 변환은 Tripo / Hunyuan3D / TRELLIS, 손질은 Blender 휴대판(C:\Users\USER\tools)

## 폴더 구조
```
blade_duel_261207/
├── README.md, HISTORY.md, package.json, vite.config.ts, tsconfig.json
├── .github/workflows/pages.yml   main push → 시험·빌드 → GitHub Pages
├── src/                          Vite 루트
│   ├── index.html, main.ts       화면 시작점
│   ├── core/                     전투 규칙 (순수 TypeScript + vitest 시험, *.test.ts)
│   │   ├── combat.ts             판정·자세·일격·목숨 (step 이 사건을 낸다)
│   │   ├── enemies.ts, ai.ts     적 넷(산적·여검사·검은 무사·장군)의 값과 공격 순서, 적 AI
│   │   ├── run.ts, save.ts       판 진행(10명마다 장군, 30% 회복), 로컬 기록(최고 연승·수련치·찍은 노드)
│   │   ├── tree.ts, mods.ts      패시브 트리(검객 구역 42 노드, 경지 곡선, 찍기 규칙), 찍은 노드 → 전투 값
│   │   └── rng.ts                시드 난수
│   ├── game/                     Babylon 화면
│   │   ├── stage.ts              무대·카메라·빛·그림자
│   │   ├── fighter.ts, anims.ts  모델·칼·동작(pose → 동작, 칼이 닿는 비율 ANIM_HIT)
│   │   ├── loop.ts               실제 시간 → 전투 시간 조각(1/120초, 멈춤·느린 화면)
│   │   ├── fx.ts                 화면 멈춤·불꽃·흔들림·일격 느린 화면
│   │   ├── look.ts               화면 기법 시험 ?look={pixel|palette|toon|ink} (기본은 매끈한 3D)
│   │   └── debug.ts              확인 화면 ?anim={동작}&t={비율} 또는 ?pose={자세}
│   ├── ui/                       hud.ts(막대·버튼·표식), screens.ts(시작·다음 적·판 끝), tree.ts(트리 화면), style.css
│   ├── sound.ts                  Web Audio 합성 효과음
│   ├── public/                   그대로 배포되는 에셋 (npm run assets 가 씀)
│   │   ├── assets/               swordsman.glb(원화 앞면 전체 투영, 텍스처 2048), sword_long·great.glb, ual1·2.glb (쓰는 칼 동작만)
│   │   └── meshopt_decoder.js    압축 모델 풀개 (Babylon 이 CDN 대신 이것을 씀)
│   └── tools/                    에셋 스크립트
│       ├── characters.json       캐릭터마다 원화·얼굴 사각형·키·랜드마크·팔 각도
│       ├── build_character.sh    원화 → 뼈대 심은 GLB 한 번에 (bash src/tools/build_character.sh {id})
│       ├── optimize-assets.mjs   data/gen → src/public/assets (WebP 1024, meshopt)
│       ├── gen3d.py              원화 → TRELLIS 무료 데모(HF Space)로 색 입힌 GLB
│       ├── blender_face.py       원화를 모델 텍스처에 정면 투영 (사각형이 얼굴이면 얼굴만, 전신이면 앞면 전체)
│       ├── blender_detail.py     색의 잔 명암 → 요철 지도(normal map)
│       ├── blender_rig.py        Quaternius 65관절 뼈대 심기 (A 자세 팔 각도, 발바닥 z=0, 매끈하게)
│       ├── blender_sword.py      칼(long 장검, great 대도)을 Blender 로 만들어 GLB 로
│       └── blender_view.py       GLB 를 앞·옆·뒤·3/4 (또는 얼굴) 렌더링
├── data/                         git 에 안 넣음
│   ├── concept/                  원화 (01_swordsman.png)
│   └── gen/                      3D 생성물·확인 그림
├── docs/                         설계, 계획, 이미지 목록·프롬프트
├── results/                      화면 기법 비교(2026-12-08-look-compare.md, look/ 그림)
├── repos/pixelcore/              시험해 본 2D 픽셀 엔진 (git 에 안 넣음)
├── archive/spike/viewer.html     2026-12-07 3D 시험 화면
└── conversations/                대화 기록
```

## 실행
게임: npm run dev (http://localhost:5173), 시험: npm test, 형 검사: npm run typecheck, 빌드: npm run build

에셋 (캐릭터 하나: characters.json 에 줄 추가 → bash src/tools/build_character.sh {id} → npm run assets):
conda env: seedvc (gradio_client 있음), Blender: C:\Users\USER\tools\blender-5.3.0-windows-x64\blender.exe
```
python src/tools/gen3d.py data/concept/01_swordsman.png data/gen/01_swordsman_t2048.glb 2048
blender -b --factory-startup -P src/tools/blender_face.py -- {원본.glb} {원화.png} {출력.glb} 672,114,748,182   (원화 얼굴 사각형 픽셀)
blender -b --factory-startup -P src/tools/blender_sword.py -- {출력.glb}
blender -b --factory-startup -P src/tools/blender_view.py -- {절대경로 모델.glb} {절대경로 출력 접두어}
blender -b --factory-startup -P src/tools/blender_rig.py -- {얼굴 투영 모델.glb} {Superhero_Male_FullBody.gltf} {출력.glb} 1.7 0.38,0.69,0.77,0.46,0.075,-0.03 59
python -m http.server 8765   (프로젝트 루트에서) → http://localhost:8765/archive/spike/viewer.html
```
뼈대 원본: C:\Users\USER\Desktop\yongbeom\party_rpg_261116\data\quaternius\base\Universal Base Characters[Standard]\Base Characters\Godot - UE\Superhero_Male_FullBody.gltf

## 경로
로컬: C:\Users\USER\Desktop\yongbeom\blade_duel_261207
레포: github.com/yongbard/blade-duel (main), 배포: https://yongbard.github.io/blade-duel/
