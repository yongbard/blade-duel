# 이미지 생성 프롬프트 — 고급 실사판 (2026-12-08)

docs/2026-12-07-image-prompts.md 의 그림체(손그림 느낌, 큰 머리)를 고급 실사 쪽으로 바꾼 판. 번호는 docs/2026-12-07-image-list.md 와 같다.

쓰는 법
- 무료 이미지 생성기(Gemini, ChatGPT 등)에 영어 그대로 붙여 넣는다. "공통 스타일" 문장 + 캐릭터 문장을 이어 붙인다.
- 그림체가 바뀌므로 01 검객도 이 문장으로 다시 뽑아야 적과 어울린다. 다시 뽑으면 검객 3D 도 다시 만든다.
- 저장: data/concept/{번호}_{이름}.png. 예: data/concept/05_bandit.png
- 지금 필요한 것: 01 검객(다시), 05 산적, 07 검은 무사, 09 여검사, 11 장군, 20 대나무 숲.

3D 변환 때문에 지키는 것 (고급이어도 빼면 안 됨)
- 빈손, 팔을 몸에서 띄운 A 자세: 손에 든 것과 몸에 붙은 팔은 3D 에서 녹아 붙는다.
- 정면, 원근 없이: 얼굴을 원화에서 그대로 옮겨 붙이므로 얼굴이 정면이어야 한다.
- 고르고 약한 조명: 그림 속 빛과 그림자가 텍스처에 그대로 구워진다. 게임 조명과 겹치면 어색하다.
- 천자락·머리카락이 몸 가까이: 멀리 뻗은 천과 흩날리는 머리는 3D 에서 덩어리로 뭉개진다.

## 공통 스타일 (캐릭터 앞에 항상 붙임)

```
Ultra high-end AAA game character concept render, photorealistic PBR materials, cinematic realism, wuxia martial arts setting with Korean Joseon-era influence. Orthographic front view, camera at chest height, no perspective distortion, face looking straight at the camera. Standing straight in a relaxed A-pose with arms held about 30 degrees away from the body, legs slightly apart, both hands open and empty, no weapon. Plain pure white background, no shadow on the ground, soft even diffuse studio lighting, no strong highlights, no rim light, no dramatic shadows. Realistic adult proportions. Highly detailed fabric weave, leather grain, worn metal and fine stitching, subtle dirt and wear. Clothing and hair kept close to the body, no long flowing cloth, no loose hair strands. Muted ink-black and off-white palette with deep crimson accents. Single character only, whole body visible from head to feet, centered, sharp focus, extremely detailed.
```

## 옆모습·뒷모습 (정면 그림을 얻은 뒤 같은 대화에서)

```
Same character, same outfit, colors and lighting, same A-pose, now shown from the exact left side view. Plain pure white background, no shadow.
```

```
Same character, same outfit, colors and lighting, same A-pose, now shown from the back. Plain pure white background, no shadow.
```

## 캐릭터

01 검객 (다시)
```
A young lean swordsman in his twenties with a calm focused face and realistic skin, black hair tied in a neat topknot, a crimson silk headband with short tails, a knee-length dark charcoal dopo robe of heavy matte hemp with visible weave, a crimson inner layer showing at the collar, a wide black sash belt reinforced with leather, cloth-wrapped forearm guards tied with leather cords, loose trousers tucked into cloth leg wraps, straw sandals.
```

05 산적
```
A rough mountain bandit in his forties with weathered tanned skin, a scruffy beard, a scar across one cheek and a crooked grin, a sweat-stained faded cloth headscarf, a torn sleeveless brown leather vest with frayed edges over bare muscular arms, a rope belt with a small cloth pouch, patched baggy hemp trousers with mud stains, worn straw sandals.
```

07 검은 무사
```
A mysterious warrior in full black lacquered lamellar armor, small glossy black plates with chipped edges showing dark iron underneath, laced together with dark red silk cords, a black iron face mask with a fierce carved expression, a short black cape ending at the waist, armored gauntlets and greaves, scratched and battle-worn.
```

09 여검사
```
A sharp-eyed female sword fighter in her twenties with a focused realistic face, long black hair tied in a tight high ponytail that rests against her back, a fitted crimson silk martial arts robe with subtle tonal embroidery, a black sash, short side slits, light leather arm guards with small metal studs, black leather boots.
```

11 장군 (보스)
```
A massive veteran general, about twice the bulk of a normal man, heavy ornate lamellar armor of dark iron plates with engraved gold trim and crimson silk cords, a tall helmet with a short crimson plume, a heavy war cape that ends at the knees and hangs close to the back, a thick black beard streaked with gray, an imposing proud scarred face.
```

## 20 대나무 숲 (무대 먼 배경, 가장 넓은 가로 비율)

공통 스타일을 붙이지 않고 이 문장만 쓴다.

```
Ultra high-end cinematic matte painting for a game arena backdrop, a dense misty bamboo forest at dawn, photorealistic, soft volumetric light rays through tall bamboo stalks, layered fog fading into the depth, muted green-gray tones with a few crimson maple leaves, no characters, no text, eye-level camera, horizon at the vertical center, seamless left and right edges, ultra wide panorama, extremely detailed.
```

## 결과 확인 기준

- 손에 아무것도 없는가
- 머리부터 발끝까지 다 보이는가
- 팔이 몸에서 떨어져 있는가
- 얼굴이 정면이고 가려지지 않았는가 (07 검은 무사는 가면이 얼굴)
- 배경이 순백이고 바닥 그림자가 없는가
- 강한 빛 반사·진한 그림자가 없는가
- 천자락·머리카락이 몸 밖으로 멀리 뻗지 않는가
