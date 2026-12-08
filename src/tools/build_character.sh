#!/usr/bin/env bash
# 원화 한 장 → 뼈대 심은 캐릭터 GLB. 값은 src/tools/characters.json 에서 읽는다
#   1 gen3d.py (TRELLIS, 색 해상도 2048) → data/gen/{id}_src.glb   (이미 있으면 건너뜀: 무료 데모 사용량 아끼기)
#   2 blender_face.py (원화 얼굴 투영)  → data/gen/{id}_face.glb   (face 를 전신 사각형으로 주면 몸 앞면 전체)
#     detail: true 면 blender_detail.py (색의 잔 명암 → 요철 지도) 를 이어서. src: 다른 캐릭터의 생성물을 원본으로
#   3 blender_rig.py (뼈대)             → data/gen/{id}_rig.glb
#   4 blender_view.py (확인 그림)        → data/gen/view_{id}_*.png
# 실행 (프로젝트 루트에서): bash src/tools/build_character.sh {id}
set -euo pipefail
id="$1"
ROOT="$(pwd)"
PY="${PY:-C:/Users/USER/anaconda3/envs/seedvc/python.exe}"
BLENDER="${BLENDER:-C:/Users/USER/tools/blender-5.3.0-windows-x64/blender.exe}"
SKEL="${SKEL:-C:/Users/USER/Desktop/yongbeom/party_rpg_261116/data/quaternius/base/Universal Base Characters[Standard]/Base Characters/Godot - UE/Superhero_Male_FullBody.gltf}"
get() { node -e "const c=require('./src/tools/characters.json').find(c=>c.id==='$id'); if(!c) process.exit(2); const v=c['$1']; console.log(v===undefined?'':Array.isArray(v)?v.join(','):v)"; }
concept=$(get concept); face=$(get face); height=$(get height); marks=$(get marks); armdown=$(get armDown); detail=$(get detail); srcid=$(get src)
G="$ROOT/data/gen"
mkdir -p "$G"
srcid="${srcid:-$id}"
[ -f "$G/${srcid}_src.glb" ] || PYTHONUTF8=1 "$PY" src/tools/gen3d.py "$concept" "$G/${srcid}_src.glb" 2048
if [ "$detail" = true ]; then
  "$BLENDER" -b --factory-startup -P src/tools/blender_face.py -- "$G/${srcid}_src.glb" "$ROOT/$concept" "$G/${id}_body.glb" "$face" | grep -E "FACE|Error"
  "$BLENDER" -b --factory-startup -P src/tools/blender_detail.py -- "$G/${id}_body.glb" "$G/${id}_face.glb" | grep -E "DETAIL|Error"
else
  "$BLENDER" -b --factory-startup -P src/tools/blender_face.py -- "$G/${srcid}_src.glb" "$ROOT/$concept" "$G/${id}_face.glb" "$face" | grep -E "FACE|Error"
fi
"$BLENDER" -b --factory-startup -P src/tools/blender_rig.py -- "$G/${id}_face.glb" "$SKEL" "$G/${id}_rig.glb" "$height" "$marks" "$armdown" | grep -E "RIG|Error"
"$BLENDER" -b --factory-startup -P src/tools/blender_view.py -- "$G/${id}_rig.glb" "$G/view_${id}" | grep -E "tris|Error"
"$BLENDER" -b --factory-startup -P src/tools/blender_view.py -- "$G/${id}_rig.glb" "$G/view_${id}_face" face | grep -cE "Saved" >/dev/null
echo "OK $G/${id}_rig.glb"
