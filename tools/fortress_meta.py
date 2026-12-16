# 요새 PNG에서 게임이 쓰는 위치 정보를 뽑아 game/js/fortress_meta.js 로 쓴다.
# 요새 그림을 바꾸면 이 스크립트를 다시 돌린다:  python3 tools/fortress_meta.py
#   bbox  : 그림이 있는 영역 [왼쪽, 위, 오른쪽, 아래] (112×192 칸 기준)
#   lamps : 깜빡일 가스등 위치 (가운데 밝은 줄의 맨 위 점)
#   gems  : 맥동할 에테르 보석 점
#   flag  : 펄럭일 깃발 사각형 [x, y, 너비, 높이] (교두보만)
import json, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PNG = os.path.join(ROOT, "game", "art", "fortresses", "png")
IDS = ["00-bridgehead", "01-aether-spire", "02-golden-lion", "03-green-mist", "04-crimson-keep", "05-moonward",
       "06-clockwork-command", "07-brigade-hq", "08-brass-clocktower", "09-legion-barracks", "10-iron-engine"]

def meta(path, want_gems, want_flag):
    im = Image.open(path).convert("RGBA")
    W, H = im.size
    def px(x, y):
        if x < 0 or y < 0 or x >= W or y >= H: return None
        p = im.getpixel((x, y))
        return "#%02x%02x%02x" % p[:3] if p[3] else None
    bb = im.getbbox()
    lamps = []
    for x in range(W):
        for y in range(1, H - 3):
            if px(x, y) == "#ffed9f" and px(x, y + 1) == "#ffed9f" and px(x, y + 2) == "#ffed9f" \
               and px(x, y - 1) != "#ffed9f" and px(x - 1, y) == "#ffb953":
                lamps.append([x, y])
    gems = []
    if want_gems:
        gems = [[x, y] for x in range(W) for y in range(H) if px(x, y) in ("#44ebd9", "#d9fff8")]
    flag = None
    if want_flag:
        # 교두보 지붕 위 깃발: 깃대(x 37~42)는 빼고 천 부분만. 지붕 모양은 층수와 상관없이 같다
        flag = [43, bb[1] + 2, 17, 13]
    return {"bbox": list(bb), "lamps": lamps, "gems": gems, "flag": flag}

out = {}
for i, name in enumerate(IDS):
    out[i] = { "file": name, "floors": [None] + [meta(os.path.join(PNG, "%s-%df.png" % (name, f)), i == 0, i == 0) for f in (1, 2, 3)] }

js = "// 자동 생성 파일 (tools/fortress_meta.py). 손으로 고치지 말 것.\n"
js += "// 요새 PNG(112×192 칸)의 그림 영역, 가스등, 보석, 깃발 위치\n"
js += "const FORTRESS_META = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
open(os.path.join(ROOT, "game", "js", "fortress_meta.js"), "w").write(js)
for i in (0,):
    for f in (1, 2, 3): print(i, f, out[i]["floors"][f]["bbox"], len(out[i]["floors"][f]["lamps"]), out[i]["floors"][f]["flag"])
print("bytes", len(js))
