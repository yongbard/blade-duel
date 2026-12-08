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

## 2026-12-07 2단계 패시브 트리 (브랜치 feat/tree)
- 계획 docs/2026-12-07-phase2-tree-plan.md, 과제 1 ~ 4 완료.
- 트리 src/core/tree.ts: 검객 구역 42 노드(작은 31, 주요 6, 핵심 4, 시작 1). 세 갈래 — 튕겨내기 길(끝 되받기), 공격 길(끝 피의 값), 버팀 길(끝 버팀), 튕겨내기·공격 다리에서 흐르는 칼. 경지 n → n+1 수련치 40 + 20n. 하나씩 빼기 없음, 다시 찍기(두 번 눌러 전부)만.
- 효과 src/core/mods.ts: 기본값은 1단계 값 그대로. 튕겨내기 창 최대 0.22초, 막기 자세 배수 최소 0.2, 피하기 다시 쓰기 최소 0.3초. 핵심: 되받기(튕겨낸 뒤 1초 안 첫 공격 자세 ×3), 흐르는 칼(이은 튕겨내기마다 +20%, 5번까지, 맞으면 처음), 버팀(막기 자세 절반·창 −0.03), 피의 값(일격 회복 25%·최대 체력 −20%).
- 저장 형식 2: { best, xp, alloc }. 1단계 저장값 그대로 읽음. 읽을 때 순서대로 다시 찍어 보아 끊기거나 점수 넘치면 전부 되돌림.
- 화면: 시작·판 끝에 경지·남은 점수·수련치 막대·[수련]. 트리 화면(끌기 이동, 두 손가락·+/− 확대, 누르면 설명·찍기). 시험 81개.
- 확인: PC Chrome — 경지 4(수련치 300) 에서 노드 찍기·저장, 끌기는 누르기로 안 침, 결투에 튕겨내기 창 0.16 반영, 판 끝 화면.
- 전체 검토 반영(f8e746d): 공격 피해 +6% 가 반올림에 묻혀 효과 없던 것, 폰에서 작은 노드가 15px 라 누르기 힘들던 것(보이지 않는 반지름 22 누름 원), 다시 찍기 경고 타이머가 안 지워져 경고 없이 지워질 수 있던 것. 시험 82개. 미룬 작은 것: 되받기가 일격 뒤 보스 다음 목숨에 넘어감, 세 손가락 확대 튐.
- 배포(사용자 승인): feat/tree → main 합침, push. Actions 시험·빌드·배포.

## 2026-12-08 작은 고침 (브랜치 fix/small)
- 처음 받는 동안 "불러오는 중…" 표시(시작 화면이 뜨면 지움). 모델 받기에 실패하면(처음·다음 적) 멈추는 대신 "불러오지 못했어요. 새로고침해 주세요."
- 되받기 보너스가 일격에 쓰여 보스 다음 목숨으로 넘어가지 않게(시험 추가, 실패 확인 뒤 고침).
- 트리 화면: 손가락 수가 바뀌면 확대 기준 간격을 다시 잼(세 손가락 뒤 튐).
- 확인: 시험 83개, 형 검사, PC Chrome 에서 불러오는 중 → 시작 화면에서 사라짐. 실패 문구는 실제로 띄워 보지 않음. push 안 함.
- 2단계 배포: 사용자가 직접 main push(cd95d7e). Actions 의 배포 단계가 올린 묶음을 못 찾아 한 번 실패 → 다시 돌려 성공. 배포 사이트에 트리 화면 들어간 것 확인.

## 2026-12-08 화면 연출 (브랜치 feat/look)
- 사용자: AAA 처럼 보이게, 단 로컬 자원만으로. 그림 파일 없이 코드로 무대를 바꿈(src/game/stage.ts).
- 새벽 안개 대나무 숲: 줄기 320개를 한 번에 그리는 복제본(카메라 쪽 부채꼴은 비움), 그려 만든 흙바닥 무늬(이음매 없이 반복), 떠도는 먼지 90개.
- 빛: 따뜻한 해(그림자) + 적 뒤의 차가운 테두리 빛 + 안개색 하늘. 안개 EXP2 0.06, 땅 100m.
- 후처리: ACES 색 압축, 노출 1.4, 대비 1.3, 빛 번짐, 가장자리 어둡게, 필름 낟알, 그늘 푸르게·밝은 곳 따뜻하게.
- 고친 것: 후처리 화면에서는 하늘색을 선형 값으로 줘야 안개 낀 땅 끝과 이어짐(안 그러면 지평선에 띠).
- 확인: PC Chrome 1920x855 에서 약 95fps. 시험 83개, 빌드. 전후 화면 data/gen/look/before.jpg, after_pose.jpg, after_fight.jpg. 폰 fps 는 아직 모름.
- 픽셀아트 화면 시험(src/game/pixel.ts, 주소에 ?pixel 또는 ?pixel={세로 픽셀 수}, 기본 300): 낮은 해상도로 그려 또렷하게 키움, 깊이 차이 윤곽선, 밝기만 14단계. 사용자 의견 "캐릭터가 찰흙 같다" 에 대한 시험. 기본 화면은 그대로. 화면 data/gen/look/pixel300.jpg, pixel420.jpg.
- 화면 기법 비교(results/2026-12-08-look-compare.md, 그림 results/look/): 매끈 3D, 픽셀 300·420, 색표 픽셀(24색 + 격자 섞기), 셀 셰이딩, 수묵화를 주소 ?look={pixel|palette|toon|ink}(&lines=) 로 바꿀 수 있게 함(src/game/look.ts, pixel.ts 대체). 기본 화면은 그대로.
- Pixelcore(repos/pixelcore, xikhar/pixelcore 0.2.0, MIT) 시험: 장면을 코드로 손수 조립하는 2D 엔진. 이 PC Chrome 기본(D3D11)에서는 합성 셰이더 연결 실패로 기본 예제도 안 뜸, Vulkan·SwiftShader 로는 뜸. 우리 장면은 밑그림까지만(data/gen/pixelcore/duel), 비교에는 저장소 갤러리 렌더를 씀.
- 모델 손질 비교(swordsman_hd): Hunyuan3D 2.1 은 라이선스가 한국 제외라 쓰지 않음. 같은 TRELLIS 원본(data/gen/swordsman_src.glb)에 원화 전신 앞면 투영(blender_face.py, 사각형 515,57,898,715, 배경 번짐 막음) + 잔 명암 요철 지도(src/tools/blender_detail.py) + 텍스처 2048(characters.json tex). build_character.sh 가 detail·src 를 읽음. 결과 src/public/assets/swordsman_hd.glb(763KB), 주소 &hero=swordsman_hd. 비교 그림 results/look/10 ~ 13.
- 사용자: 매끈 3D + 새 모델이 훨씬 낫다 → 검객 기본 모델을 새 방식으로(characters.json swordsman: 전신 사각형 515,57,898,715, tex 2048, detail). swordsman_hd 항목·에셋은 지움. src/public/assets/swordsman.glb 193KB → 763KB, 에셋 합계 1.73MB. 화면 기법(?look)은 기본 꺼짐 그대로.
- 배포(사용자 승인): feat/look → main, push caa0d78, Actions 성공. 배포 사이트에서 대나무 숲·새 모델·불러오는 중 사라짐 확인.
- 배포 뒤 발견: 적 공격 예고 빛(주황 emissive)이 새 색 처리(노출 1.4·빛 번짐)에 커져 적이 주황 덩어리로 보임 → 세기를 약 1/3 로(fix/telegraph). 로컬에서 예고 빛 켠 채 옷 무늬 보이는 것 확인. push 대기.
