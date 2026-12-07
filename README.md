# blade_duel_261207 (가칭)

## JIRA
없음 (취미)

## 목적
휴대폰 웹 3D 1:1 무협 결투 게임. 적 공격 타이밍에 맞춰 튕겨내고, 적 자세를 무너뜨려 일격으로 마무리하는 손맛이 핵심. 짧고 중독성 있게.

## 현재 상태
설계 대화 중 (2026-12-07). 3D 변환 시험(버려도 되는 것) 끝: 원화 → TRELLIS → 얼굴 투영 → 뼈대 심기 → 장검 + UAL 칼 동작까지 브라우저에서 확인. 설계 승인(docs/2026-12-07-blade-duel-design.md). 1단계 구현 계획 docs/2026-12-07-phase1-combat-plan.md 작성, 검토 대기.

정한 것
- 핵심: 타이밍 + 1:1 대결, 무협, 손맛은 "작은 세키로" 느낌(방식만 참고, 이름·캐릭터·그림은 새로)
- 조작: 버튼 3개 이하 (제안: 공격 / 막기(정확하면 튕겨내기) / 피하기)
- 한 판 더: 영구 성장 + 순위표
- 성장: 장비 없음. 패시브 트리, 직업마다 시작점이 다른 여러 루트. 트리 포인트는 판이 끝나도 남는 영구 누적
- 그래픽: 무료 서버·배포 안에서 최대한 고급. 3D, 원화 → AI 3D 변환 → Blender 손질 경로 검토 중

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
│   ├── core/                     전투 규칙 (순수 TypeScript + vitest 시험)
│   │   └── rng.ts                시드 난수
│   ├── public/                   그대로 배포되는 에셋 (npm run assets 가 씀)
│   │   ├── assets/               swordsman.glb, sword_long·great.glb, ual1·2.glb (쓰는 칼 동작만)
│   │   └── meshopt_decoder.js    압축 모델 풀개 (Babylon 이 CDN 대신 이것을 씀)
│   └── tools/                    에셋 스크립트
│       ├── characters.json       캐릭터마다 원화·얼굴 사각형·키·랜드마크·팔 각도
│       ├── build_character.sh    원화 → 뼈대 심은 GLB 한 번에 (bash src/tools/build_character.sh {id})
│       ├── optimize-assets.mjs   data/gen → src/public/assets (WebP 1024, meshopt)
│       ├── gen3d.py              원화 → TRELLIS 무료 데모(HF Space)로 색 입힌 GLB
│       ├── blender_face.py       원화 얼굴을 모델 얼굴 텍스처에 정면 투영
│       ├── blender_rig.py        Quaternius 65관절 뼈대 심기 (A 자세 팔 각도, 발바닥 z=0, 매끈하게)
│       ├── blender_sword.py      칼(long 장검, great 대도)을 Blender 로 만들어 GLB 로
│       └── blender_view.py       GLB 를 앞·옆·뒤·3/4 (또는 얼굴) 렌더링
├── data/                         git 에 안 넣음
│   ├── concept/                  원화 (01_swordsman.png)
│   └── gen/                      3D 생성물·확인 그림
├── docs/                         설계, 계획, 이미지 목록·프롬프트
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
