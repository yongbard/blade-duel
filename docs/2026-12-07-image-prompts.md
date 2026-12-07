# 이미지 생성 프롬프트 (2026-12-07)

번호는 docs/2026-12-07-image-list.md 의 번호와 같다.

쓰는 법
- 무료 이미지 생성기(Gemini, ChatGPT, Bing Image Creator 등)에 영어 그대로 붙여 넣는다.
- 3D 원화(A)는 "공통 스타일" 문장 + 캐릭터 문장을 이어 붙인다. 모든 캐릭터에 같은 공통 문장을 써야 화풍이 맞는다.
- 처음엔 1번 검객 하나만 뽑아 3D 변환까지 시험한다.
- 마음에 드는 정면 그림이 나오면 같은 대화에서 "옆모습·뒷모습" 문장으로 이어서 요청한다(같은 캐릭터 유지).
- 생성된 그림은 data/concept/{번호}_{이름}.png 로 저장한다. 예: data/concept/01_swordsman.png

## A. 3D 로 바꿀 원화

### 공통 스타일 (캐릭터 앞에 항상 붙임)

```
Full body character concept art for a stylized 3D mobile action game, wuxia martial arts setting with Korean Joseon-era influence. Front view, standing straight in a relaxed A-pose with arms held slightly away from the body, legs slightly apart, both hands open and empty, no weapon. Plain pure white background, no shadow on the ground, soft even lighting. Stylized proportions with a slightly large head (about 1 to 5.5 head ratio), bold simple readable shapes, short cloth edges that do not flare far from the body, hand-painted texture look, muted ink-black and off-white palette with deep crimson accents. Single character only, whole body visible from head to feet, centered.
```

### 옆모습·뒷모습 (정면 그림을 얻은 뒤 같은 대화에서)

```
Same character, same outfit and colors, same A-pose, now shown from the left side view. Plain pure white background, no shadow.
```

```
Same character, same outfit and colors, same A-pose, now shown from the back. Plain pure white background, no shadow.
```

### 주인공

1 검객 (튕겨내기 특화)
```
A young lean swordsman with a calm focused face, black hair tied in a topknot, a red cloth headband with long short tails, a knee-length dark gray dopo robe with a crimson inner layer, a wide black sash belt, wrapped forearm guards, loose trousers tucked into cloth leg wraps, straw sandals.
```

2 도객 (자세 파괴 특화)
```
A broad muscular heavy-blade warrior with a stern bearded face and short messy hair, light lamellar armor plates over the chest and shoulders in dark iron with red cords, thick leather belt, fur-trimmed short cape, heavy wrapped boots, big hands.
```

3 자객 (피하기·연타 특화)
```
A slim agile assassin, face covered by a black cloth mask showing only sharp eyes, hair hidden under a black hood, tight-fitting black layered outfit with crimson inner lining visible at the collar, several thin straps across the chest, fingerless gloves, soft cloth shoes.
```

4 창객 (거리·찌르기 특화)
```
A tall composed spear fighter wearing a wide conical straw hat (satgat) tilted slightly, a long off-white travel coat with a crimson collar trim that ends above the knees, a rope belt with a small gourd, cloth leg wraps, straw sandals.
```

### 일반 적

5 산적
```
A rough mountain bandit with a scruffy beard and a crooked grin, a stained cloth headscarf, a torn sleeveless brown vest over bare muscular arms, a rope belt, patched baggy trousers, worn straw sandals.
```

6 창병
```
A government foot soldier with a round iron helmet with a red tassel, a dark blue padded army coat with a red sash, simple shin guards, black boots, a disciplined stiff posture.
```

7 검은 무사
```
A mysterious warrior in full black lacquered armor with dark red cords, a black iron face mask with a fierce expression, a short black cape, armored gauntlets and greaves.
```

8 파계승
```
A huge fallen monk with a shaved head and an angry scarred face, a torn gray monk robe worn off one shoulder, a large dark wooden prayer bead necklace, bare feet, a big round belly and thick arms.
```

9 여검사
```
A sharp-eyed female sword fighter with long black hair in a high ponytail, a fitted crimson martial arts robe with a black sash, slits on the sides for movement, light arm guards, black boots.
```

10 그림자 자객
```
An enemy shadow assassin in a dark purple-gray hooded outfit, a pale white half-mask covering the lower face, thin wrapped arms and legs, a hunched ready posture but still in A-pose, small pouches on the belt.
```

### 보스

11 장군
```
A massive veteran general boss, about twice the bulk of a normal man, heavy ornate lamellar armor in dark iron and gold trim with crimson cords, a tall plumed helmet, a long war cape, a thick black beard, an imposing proud face.
```

12 요괴 여우
```
A fox spirit boss in half-human form, a slender woman-like figure with fox ears, sharp golden eyes, a white fox mask pushed to the side of the head, an elegant layered white and crimson robe, several large fluffy fox tails behind her kept close to the body, clawed hands.
```

13 귀신 무사 (마지막 보스)
```
A towering ghost samurai-like warrior boss, about twice human height, cracked dark armor leaking faint red mist, a horned helmet with a demonic face guard, glowing red eyes, tattered black cloth hanging from the waist, bony clawed hands.
```

### 무기 (무기마다 따로, 공통 문장 대신 아래 문장 사용)

```
A single stylized 3D game weapon prop, {weapon}, shown from the side, laid horizontally, isolated on a plain pure white background, no hands, no shadow, hand-painted texture look, ink-black and crimson accents, clean bold shapes.
```

{weapon} 자리에 넣을 것
- 14 장검: a straight single-edged long sword with a black wrapped handle and a small round guard
- 15 대도: a heavy wide curved great blade with a long two-handed handle and red cord wrapping
- 16 쌍단검: a pair of short curved daggers with black handles, placed side by side
- 17 창: a long spear with a leaf-shaped blade and a red horsehair tassel under the blade
- 18 곤봉: a thick iron-banded wooden club
- 19-1 장군 대도: an oversized ornate general's glaive with gold trim on a long pole
- 19-2 여우 부채: a large folding iron war fan with fox fur at the end
- 19-3 귀신 무사 검: a huge cracked dark greatsword glowing faintly red along the cracks

### 무대 먼 배경 (가로로 긴 그림, 비율 4:1 또는 가장 넓은 비율)

```
Wide panoramic background painting for a game arena, {scene}, traditional East Asian ink wash painting style with soft gradients, muted ink-black, gray and off-white tones with a few crimson accents, no characters, no text, horizon at the vertical center, seamless left and right edges.
```

{scene} 자리에 넣을 것
- 20 대나무 숲: a dense misty bamboo forest at dawn
- 21 산사 마당: a mountain temple courtyard with stone lanterns and distant peaks in mist
- 22 성벽 달밤: the top of a fortress wall under a huge pale full moon at night
- 23 보스 무대: a burning palace at night with smoke and drifting embers

## B. 화면에 그대로 쓰는 2D

24 제목 로고 — 제목이 정해진 뒤 {title} 에 넣는다
```
Game title logo, the words "{title}", bold expressive black calligraphy brush strokes with a crimson ink splash behind, on a plain white background, centered, no other text.
```

25 시작 화면 그림
```
Dramatic key art for a martial arts duel game, two swordsmen facing each other on a misty bamboo field at dawn, one in a dark gray robe with a red headband, the other in black armor with a mask, swords drawn, wind blowing leaves between them, ink wash painting style with crimson accents, portrait orientation, empty space at the top for a title.
```

26 직업 초상화 4 — 1 ~ 4 원화를 넣고(이미지 첨부) 함께 요청
```
Bust portrait of this same character, from the chest up, three-quarter view, confident expression, ink wash painting style with crimson accents, plain off-white paper background, square format.
```

27 버튼 아이콘 3 — {icon} 만 바꿔서
```
Flat game UI button icon, {icon}, drawn with bold black ink brush strokes and a single crimson accent, centered, plain white background, square, no text, simple and readable at small size.
```
- 공격: a sword slash arc
- 막기: a sword held horizontally blocking with a small spark
- 피하기: a swift curved motion trail like a dash

28 위험 표식
```
Flat game warning symbol, a bold crimson ink brush circle with a sharp black brush stroke slash through the center, on a plain white background, centered, square, no text.
```

29 일격 마무리 표식
```
Flat game symbol, a glowing crimson ink brush dot surrounded by a broken black brush ring, meaning a finishing strike, on a plain white background, centered, square, no text.
```

30 직업 문양 4 — {motif} 만 바꿔서
```
Round emblem for a martial arts class, {motif}, black ink brush style with crimson accent, inside a simple circular brush ring, plain white background, centered, square, no text.
```
- 검객: a crossed long sword and a falling leaf
- 도객: a heavy great blade over a mountain
- 자객: a small dagger and a crescent moon
- 창객: a spear tip and a straw hat

31 ~ 32 트리 노드 아이콘 — 트리 설계 뒤 {meaning} 을 채운다
```
Small round skill icon for a passive skill tree, representing {meaning}, black ink brush style with a crimson accent, simple symbol, plain white background, centered, square, no text, readable at very small size.
```

33 트리 바탕
```
Seamless texture of aged off-white Korean hanji paper with soft spreading black ink stains and faint fibers, flat lighting, no text, square, tileable.
```

34 적 초상화 — 5 ~ 13 원화를 첨부하고 26 문장을 그대로 사용

35 한지·먹 질감 — 33 문장 사용

36 붓 터치 게이지
```
A single long horizontal black ink brush stroke with dry bristle edges, on a plain white background, isolated, no text.
```

## 결과 확인 기준 (3D 원화)

- 손에 아무것도 없는가
- 머리부터 발끝까지 다 보이는가
- 팔이 몸에서 떨어져 있는가 (붙어 있으면 3D 에서 몸과 녹아 붙는다)
- 배경이 순백이고 그림자가 없는가
- 천자락·장식이 몸 밖으로 멀리 뻗지 않는가
