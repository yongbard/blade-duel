# HISTORY

## 2026-12-07
- 프로젝트 시작. 설계 대화로 핵심(타이밍 1:1 무협 결투, 버튼 3개, 영구 성장 + 순위표, 장비 없음 + 패시브 트리 직업 루트) 정함.
- 만들어야 할 이미지 목록 초안 작성: docs/2026-12-07-image-list.md
- 트리 포인트는 영구 누적으로 결정.
- 이미지 생성 프롬프트 작성: docs/2026-12-07-image-prompts.md (3D 원화 공통 스타일 + 36종)

## 2026-12-07 3D 변환 시험 (버려도 되는 것)
- 원화: data/concept/01_swordsman.png (사용자가 Gemini 로 생성)
- Hunyuan3D-2 데모(tencent/Hunyuan3D-2)는 색 입히기 오류("texgen_worker is not defined")로 실패.
- TRELLIS 데모(trellis-community/TRELLIS, HF 토큰 사용): 1분 안에 색 입힌 GLB. 삼각형 7,322, 1.4MB. 모양·옷·뒷모습 좋음, 얼굴은 흐릿. 결과 data/gen/01_swordsman.glb, 렌더 data/gen/view_01_all.png
- 뼈대: party_rpg blender_rig.py 복사본에 A 자세 팔 내림(59도) 추가. 키 1.7, 랜드마크 0.38,0.69,0.77,0.46,0.075,-0.03. 가중치 빠진 꼭짓점 0, 65관절. 결과 data/gen/01_swordsman_rig.glb
- 동작: Quaternius UAL1(party_rpg 에서 복사, data/gen/UAL1.glb)의 Sword_Idle·Attack·Regular_Combo·Block·Roll·Dash 를 뼈 이름으로 붙임(회전만). 화면 src/viewer.html. 헤드리스 화면 확인은 권한 거부로 못 함 → 사용자가 직접 확인.
- 화면 확인(사용자가 켠 로컬 서버 + Chrome 확장): 처음엔 모델이 바닥에 반쯤 잠김 → 원인은 TRELLIS 모델 원점이 몸 가운데. blender_rig.py 에 발바닥을 z=0 으로 옮기는 단계 추가 후 다시 심음(가중치 빠진 꼭짓점 8/5639). 막기 등은 UAL2 에 있어 UAL2.glb 도 복사해 같이 읽음. 칼 각도 손 기준 (0,0,-90)도. 대기·베기·막기 자세 정상, 칼은 임시 막대.
- 막기 고침: UAL Sword_Block 은 팔이 옆 아래로 빠져 손 안 각도로는 칼이 몸 밖을 향함. src/viewer.html 에서 막기 중 매 장면 칼끝이 가슴(spine_03) 기준 (-0.3, 0.75, 0.45) 점을 향하게 함 → 칼이 얼굴 앞을 비스듬히 가로지르는 받치기 자세. 주소 ?guard=x,y,z 로 조정.
- 남은 아쉬움 고침 (사용자 요청):
  - 얼굴: 색 해상도 2048 로는 그대로(TRELLIS 가 원화를 518px 로 읽어 얼굴이 30px 남짓). src/blender_face.py 로 원화 얼굴(원화 픽셀 672,114 ~ 748,182)을 앞을 보는 면에 정면 투영해 텍스처에 구움 → 눈·눈썹·입 또렷. 원본 data/gen/01_swordsman_t2048.glb, 결과 01_swordsman_face.glb(+ _tex.png). 함정: 가져온 이미지는 원본 바이트가 묶여 있어 pixels 를 바꿔도 내보내기에 안 들어감 → 저장한 PNG 로 새 이미지를 만들어 바꿔 끼움.
  - 각진 면: blender_rig.py 에 같은 자리 꼭짓점 합치기 + shade_smooth_by_angle(1.0) 추가. 최종 01_swordsman_rig.glb (꼭짓점 3691, 4.4MB — 2048 텍스처 PNG, 폰용으로는 나중에 압축).
  - 칼: src/blender_sword.py 로 장검(외날, 둥근 코등이, 붉은 끈 감은 검은 손잡이, 삼각형 506, 길이 0.82 로 실제보다 조금 크게) → data/gen/sword_long.glb. 시험 화면에 주변 환경 조명(Babylon 공개 environmentSpecular.env) 추가.
  - 동작 전환: 동작끼리 섞기(blendingSpeed 0.1), 막기 들고 날 때 칼 방향을 조금씩 따라가게(slerp 0.3).

## 2026-12-07 설계 문서
- docs/2026-12-07-blade-duel-design.md 작성 (전투 규칙, 패시브 트리, 순위표, 화면, 그래픽 제작 방법, 단계 5개). 승인 대기.
- 설계 승인(단계 순서 동의, 직업 a). 1단계 전투 손맛 구현 계획 작성: docs/2026-12-07-phase1-combat-plan.md (과제 11개).

## 2026-12-07 1단계 전투 손맛 구현 (브랜치 feat/phase1)
- git 저장소 시작(main 에 문서, 작업은 feat/phase1). 계획 과제 1 ~ 6, 8 ~ 10 완료, 과제 7(적 원화) 은 사용자가 나중에 만들기로 해 건너뜀.
- 시험 51개 (src/core/*.test.ts, src/game/loop.test.ts). 판정: 0.15초 튕겨내기, 0.25초 연타 벌칙, 피하기 무적 0.25초·perfect 0.12초(빈틈 0.6초), 자세 회복 1초 뒤부터 25/초 × (0.3 + 0.7 × 체력 비율).
- 에셋: build_character.sh(원화 → 뼈대 GLB), optimize-assets.mjs(WebP 1024 + meshopt). 검객 4.3MB → 193KB, 1024 에서도 얼굴 또렷. 동작 ual1·ual2 = 409KB·575KB. src/public/assets 합계 1.17MB. 칼 long·great.
- 동작이 닿는 비율 ANIM_HIT 는 페이지에서 칼끝이 상대 쪽으로 가장 먼저 크게 뻗는 장면을 재서 정함 (Sword_Attack 0.3, Regular_A 0.55, B 0.475, C 0.1, Heavy_Combo 0.6, Dash 0.2). 두 사람 사이 1.9m.
- 확인: PC Chrome(개발 서버). 자동 입력 스크립트로 튕겨내기 10번·위험 공격 피하기·일격 → 검은 무사 쓰러짐, 1연승, 여검사로 넘어감. 콘솔 오류 없음. 빌드 dist 12MB(처음 받는 것은 js 약 1MB gzip + 에셋 1.2MB).
- 결정 기록: .superpowers/sdd/2026-12-07-phase1-combat-plan/progress.md 의 Ruling 줄 (git 에 안 들어감, 아래 요약)
  - 둘 사이 1.6 → 1.9, 카메라 뒤로(반지름 4.6), 적은 후딜 중에 막지 않음(빈틈), 일격 동작 0.6초, 결투 끝나고 1.2초 보여 줌
- 전체 검토(다른 에이전트, opus) 반영 e072141: 불꽃이 첫 번 뒤 안 나오던 것(같이 쓰는 텍스처가 지워짐), 지고 다시 하면 죽은 적이 남던 것, 앱 전환 뒤 막기가 눌린 채 남던 것, 무너진 뒤 체력 0 이 된 적이 일어나던 것, 막기 중 튕겨내기 동작이 안 나오던 것. 시험 53개.
- 미룬 작은 것: 화면 멈춤이 프레임 남은 조각 뒤에 시작(30fps 에서 최대 약 25ms), 다음 적이 쉬는 화면 뒤로 미리 보임, 적 모델을 아예 못 받으면 멈춤. 폰에서 볼 것: 두 손가락 확대, 아이폰 소리 켜짐.
- 배포(사용자 승인): feat/phase1 → main 합침, 공개 레포 yongbard/blade-duel 생성·push(b882b82), Pages 를 Actions 방식으로 켬. Actions 시험·빌드·배포 성공. https://yongbard.github.io/blade-duel/ 에서 시작 화면·결투 확인(PC Chrome, 콘솔 오류 없음). 처음 열 때 약 5초 검은 화면(읽는 중 표시 없음).

## 2026-12-07 일격 다듬기 (브랜치 feat/finisher)
- 사용자 의견: 마무리 일격이 애매 — 언제 칠지 모름, 쳐도 일격 같지 않음, 적이 쓰러지는 게 밋밋.
- 원인: 무너짐 표시가 작은 점뿐이고 무너진 자세가 넘어졌다 일어서는 동작(Hit_Knockback)이었음. 느린 화면·화면 멈춤이 전투 시계에만 걸리고 3D 동작은 평소 빠르기. 칼이 닿기 전에 적이 먼저 쓰러짐.
- 고침: 무너지면 LayToIdle 0.65 장면(칼 짚고 무릎)에서 멈춤, 머리 위 큰 붉은 고리 깜빡임, 공격 버튼이 붉은 "일격"으로. scene.animationTimeScale 을 전투 시계와 맞춤(튕겨내기 멈춤도 세짐). 일격: 숨 고르기 0.08초 → 0.3배 느린 화면·카메라 붙기 → 칼이 닿는 순간(약 0.68초 뒤) 0.12초 멈춤·붉은 베기 궤적·흰 번쩍임·먹물·핏빛·소리 → 적은 무릎에서 그대로 뒤로 무너짐(LayToIdle 거꾸로). 목숨이 남은 보스는 나가떨어졌다 일어섬. 무너지는 순간 0.1초 멈춤·흔들림·불꽃.
- 확인: PC Chrome 자동 입력으로 무너짐 → 일격 장면 연속 촬영. 시험 53개 통과.
- 배포(사용자 승인): feat/finisher → main, push a5dc36b, Actions 성공.
