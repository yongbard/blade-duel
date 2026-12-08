# 화면 기법 비교 (2026-12-08)

같은 장면(막기 자세로 마주 선 두 검객, 확인 화면 ?pose=guard)을 기법마다 한 장씩 찍었다. 그림은 results/look/ 에 있다.
0 ~ 6 은 지금 3D 게임 위에 화면 처리만 바꾼 것이라 게임에서 바로 켤 수 있다. 7 ~ 9 는 Pixelcore(2D 엔진)다.

보는 법 (개발 서버 npm run dev 를 켠 뒤): http://localhost:5173/?look={기법} 을 붙이면 실제 결투가 그 기법으로 나온다. 픽셀 계열은 &lines={세로 픽셀 수} 로 굵기를 바꾼다. 확인 화면은 앞에 ?pose=guard& 를 붙인다.

```
번호  기법              그림                             주소                       한 줄 평
0    처음(전)           0_before.jpg                     (지난 배포판)               검은 허공, 베이지 판. 비교 기준
1    매끈 3D            1_smooth.jpg                     기본                       안개 대나무 숲, 영화 색. 캐릭터는 찰흙 느낌이 남음
2    픽셀 300           2_pixel300.jpg                   ?look=pixel                도트 느낌 강함. 찰흙 느낌이 가장 많이 사라짐
3    픽셀 420           3_pixel420.jpg                   ?look=pixel&lines=420      옷 주름·손이 더 세세함. 도트 느낌은 약해짐
4    색표 픽셀          4_palette.jpg                    ?look=palette              정한 24색 + 격자 무늬 섞기. 옛 게임기 느낌, 바닥이 자글자글
5    셀 셰이딩          5_toon.jpg                       ?look=toon                 원래 해상도 + 굵은 윤곽선 + 밝기 5단계. 만화 느낌, 바닥이 한 색으로 뭉침
6    수묵화             6_ink.jpg                        ?look=ink                  먹·한지 두 색 + 붉은 것만. 무협 분위기가 가장 강함, 붉은 띠는 거의 안 보임(다듬을 곳)
7    Pixelcore 예시 1   7_pixelcore_gallery_fog.png      (저장소 갤러리, 엔진 렌더)   층마다 안개가 다른 풍경. 빛 계산이 가장 고급
8    Pixelcore 예시 2   8_pixelcore_gallery_figure.png   (저장소 갤러리, 엔진 렌더)   큰 인물 하나와 빛. 인물 표현 수준을 보는 그림
9    Pixelcore 우리 장면 9_pixelcore_ours_blockout.png   (data/gen/pixelcore/duel)  자리만 잡은 밑그림. 인물은 아직 상자
```

## Pixelcore 를 시험하며 안 것

- 3D 를 픽셀로 바꾸는 도구가 아니다. 장면을 층·모양·재질·빛으로 코드에서 손으로 조립하는 2D 엔진이다. 우리 장면을 갤러리 수준으로 만들려면 장면 하나에 1 ~ 2 시간 정도의 조립이 든다(엔진 안내: 정지 화면 45분, 움직이는 것 90분).
- 이 PC 의 Chrome 기본 그래픽 방식(Windows 의 D3D11)에서 엔진의 화면 합성 셰이더가 연결되지 않아 엔진 기본 예제조차 안 뜬다. Vulkan 이나 소프트웨어 방식(SwiftShader)으로는 뜬다. 게임에 쓰면 Windows PC 로 들어온 사람에게 화면이 안 나올 수 있다. 폰(안드로이드·아이폰)에서는 확인 안 함.
- 게임으로 쓰면 화면을 2D(옆에서 보는 결투)로 새로 만들어야 한다. 전투 규칙(src/core)은 그대로 쓸 수 있다.
- 저장소: repos/pixelcore (xikhar/pixelcore 0.2.0, MIT). 시험 장면: data/gen/pixelcore/duel.

## 성능 (PC Chrome 1920x855)

- 1 매끈 3D: 약 95fps. 2 ~ 6 은 같은 장면에 화면 처리 한 번을 더하므로 비슷하거나(5, 6) 더 가볍다(2 ~ 4, 낮은 해상도). 폰 fps 는 아직 모름.

## 모델 비교: 지금 검객 vs 원화 전신 투영 검객 (swordsman_hd)

Hunyuan3D 2.1 은 라이선스가 한국에서의 사용과 결과물 사용을 허락하지 않아 쓰지 않았다. 대신 같은 TRELLIS 모델에 Blender 로 손질만 더했다(로컬, 추가 라이선스 없음).

- 원화를 몸 앞면 전체에 투영(지금은 얼굴만). 원화의 흰 배경이 실루엣 가장자리에 번지지 않게 캐릭터 영역만 칠함.
- 텍스처 2048 유지(지금 모델은 폰용으로 1024 로 줄임). 파일 193KB → 763KB.
- 색의 잔 명암으로 요철 지도(normal map)를 만들어 붙임(src/tools/blender_detail.py).
- 모양(삼각형 7,458개)과 뒷면은 그대로. 옆·뒤 원화가 있으면 세 방향 투영으로 뒷면도 또렷하게 할 수 있음.

```
그림                                     내용
10_model_old_vs_new.jpg                  같은 장면, 왼쪽 지금 / 오른쪽 새 모델 (매끈 3D)
11_model_old_vs_new_close.jpg            적(앞모습) 확대. 깃·옷단·각반·얼굴 선이 또렷해짐
12_model_old_vs_new_pixel420.jpg         픽셀 420 화면에서 왼쪽 지금 / 오른쪽 새 모델
13_model_views_old_new.png               Blender 렌더 앞·3/4·뒤, 각 쌍의 왼쪽이 지금, 오른쪽이 새 모델
```

보는 법: 주소에 &hero=swordsman_hd 를 붙이면 검객 자리에 새 모델이 나온다. 예: http://localhost:5173/?hero=swordsman_hd&look=pixel&lines=420
멈춘 자세는 찍을 때마다 조금 다르다(멈추는 순간의 차이).
