# 원화 한 장 → TRELLIS 무료 데모(HF Space, trellis-community/TRELLIS)로 색 입힌 GLB. 시험용.
# 실행: python src/gen3d.py data/concept/01_swordsman.png data/gen/01_swordsman.glb [색 해상도=1024] [seed=0]
import shutil, sys
from pathlib import Path
from gradio_client import Client, handle_file

src, out = sys.argv[1], sys.argv[2]
tex = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
seed = int(sys.argv[4]) if len(sys.argv) > 4 else 0
token = Path.home().joinpath('.cache/huggingface/token').read_text().strip()
c = Client('trellis-community/TRELLIS', hf_token=token)
c.predict(api_name='/start_session')
img = c.predict(image=handle_file(src), api_name='/preprocess_image')  # 배경 지우기
r = c.predict(image=handle_file(img), multiimages=[], seed=seed, ss_guidance_strength=7.5, ss_sampling_steps=12,
              slat_guidance_strength=3.0, slat_sampling_steps=12, multiimage_algo='stochastic',
              mesh_simplify=0.95, texture_size=tex, api_name='/generate_and_extract_glb')
shutil.copy(r[2], out)
shutil.copy(r[0]['video'], out.replace('.glb', '_turn.mp4'))
print('saved', out)
