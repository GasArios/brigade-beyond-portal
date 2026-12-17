// ================================================================
//  sprites.js — 도트 그래픽 생성기
//
//  그림 파일 없이 코드로 도트를 찍는다.
//  작은 픽셀 버퍼(buf)에 도형을 칠한 뒤, 테두리(외곽선)를 자동으로 두르고
//  캔버스로 바꿔서 게임에서 쓴다.
//
//  buf 는 C의 구조체 { int w, h; color px[w*h]; } 와 같다.
//  색은 "#rrggbb" 문자열, 빈 칸은 null.
// ================================================================

function makeBuf(w, h) {
    let px = new Array(w * h);
    for (let i = 0; i < px.length; i++) px[i] = null;
    return { w: w, h: h, px: px };
}

function bSet(b, x, y, c) {
    x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= b.w || y >= b.h) return;
    b.px[y * b.w + x] = c;
}
function bGet(b, x, y) {
    if (x < 0 || y < 0 || x >= b.w || y >= b.h) return null;
    return b.px[y * b.w + x];
}

function bRect(b, x, y, w, h, c) {
    for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) bSet(b, x + i, y + j, c);
}

// 타원: 픽셀 중심이 타원 안에 있으면 칠한다 (계단 모양이 또렷한 도트 원)
function bEllipse(b, cx, cy, rx, ry, c) {
    let x0 = Math.floor(cx - rx - 1), x1 = Math.ceil(cx + rx + 1);
    let y0 = Math.floor(cy - ry - 1), y1 = Math.ceil(cy + ry + 1);
    for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
            let dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
            if (dx * dx + dy * dy <= 1.0) bSet(b, x, y, c);
        }
    }
}

// 삼각형 채우기
function bTri(b, ax, ay, bx, by, cx, cy, c) {
    let x0 = Math.floor(Math.min(ax, bx, cx)), x1 = Math.ceil(Math.max(ax, bx, cx));
    let y0 = Math.floor(Math.min(ay, by, cy)), y1 = Math.ceil(Math.max(ay, by, cy));
    for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
            let px = x + 0.5, py = y + 0.5;
            let d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
            let d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
            let d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
            let neg = (d1 < 0) || (d2 < 0) || (d3 < 0);
            let pos = (d1 > 0) || (d2 > 0) || (d3 > 0);
            if (!(neg && pos)) bSet(b, x, y, c);
        }
    }
}

// 선 (브레젠험). thick 만큼 굵게
function bLine(b, x0, y0, x1, y1, c, thick) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    let sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let t = thick || 1;
    while (true) {
        bRect(b, x0 - Math.floor((t - 1) / 2), y0 - Math.floor((t - 1) / 2), t, t, c);
        if (x0 == x1 && y0 == y1) break;
        let e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
    }
}

// 문자열 그림 찍기. map 의 각 글자를 pal 에서 찾아 색으로 바꾼다. '.' 은 투명
function bMap(b, x, y, rows, pal) {
    for (let j = 0; j < rows.length; j++) {
        for (let i = 0; i < rows[j].length; i++) {
            let ch = rows[j][i];
            if (ch != "." && pal[ch]) bSet(b, x + i, y + j, pal[ch]);
        }
    }
}

// 좌우 뒤집기
function bFlipX(b) {
    let o = makeBuf(b.w, b.h);
    for (let y = 0; y < b.h; y++)
        for (let x = 0; x < b.w; x++) o.px[y * b.w + (b.w - 1 - x)] = b.px[y * b.w + x];
    return o;
}

// 바깥 테두리: 빈 칸인데 상하좌우에 색이 있으면 테두리 색을 칠한다
function bOutline(b, c) {
    let o = makeBuf(b.w, b.h);
    for (let i = 0; i < b.px.length; i++) o.px[i] = b.px[i];
    for (let y = 0; y < b.h; y++) {
        for (let x = 0; x < b.w; x++) {
            if (bGet(b, x, y) != null) continue;
            if (bGet(b, x - 1, y) || bGet(b, x + 1, y) || bGet(b, x, y - 1) || bGet(b, x, y + 1)) {
                o.px[y * b.w + x] = c;
            }
        }
    }
    return o;
}

// 색 밝기 조절. amt > 0 밝게, < 0 어둡게
function shade(hex, amt) {
    let r = parseInt(hex.substr(1, 2), 16), g = parseInt(hex.substr(3, 2), 16), bl = parseInt(hex.substr(5, 2), 16);
    if (amt >= 0) {
        r = r + (255 - r) * amt; g = g + (255 - g) * amt; bl = bl + (255 - bl) * amt;
    } else {
        r = r * (1 + amt); g = g * (1 + amt); bl = bl * (1 + amt);
    }
    function h2(v) { let s = Math.round(clamp(v, 0, 255)).toString(16); return s.length < 2 ? "0" + s : s; }
    return "#" + h2(r) + h2(g) + h2(bl);
}

const COLOR_CACHE = {};
function hexToRgb(hex) {
    if (COLOR_CACHE[hex]) return COLOR_CACHE[hex];
    let v = [parseInt(hex.substr(1, 2), 16), parseInt(hex.substr(3, 2), 16), parseInt(hex.substr(5, 2), 16)];
    COLOR_CACHE[hex] = v;
    return v;
}

// 버퍼 → 캔버스. white 가 true 면 모든 픽셀을 흰색으로 (피격 번쩍임용)
// white 가 "dim" 이면 어둡고 푸르스름하게 (멀리 있는 마물용)
function bToCanvas(b, white) {
    let cv = document.createElement("canvas");
    cv.width = b.w; cv.height = b.h;
    let cx = cv.getContext("2d");
    let img = cx.createImageData(b.w, b.h);
    for (let i = 0; i < b.px.length; i++) {
        let c = b.px[i];
        if (c == null) continue;
        let rgb = hexToRgb(c);
        if (white == "dim") rgb = [rgb[0] * 0.72, rgb[1] * 0.72, rgb[2] * 0.80];
        else if (white) rgb = [255, 255, 255];
        img.data[i * 4] = rgb[0]; img.data[i * 4 + 1] = rgb[1]; img.data[i * 4 + 2] = rgb[2]; img.data[i * 4 + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    return cv;
}

// 한 장면(프레임)을 일반/번쩍임 두 장으로 만든다
function makeFrame(b) {
    return { img: bToCanvas(b, false), flash: bToCanvas(b, true), dim: bToCanvas(b, "dim"), w: b.w, h: b.h };
}

// ================================================================
//  마물 (모두 왼쪽을 바라봄)
// ================================================================
const OUTLINE_ENEMY = "#1a1020";

function drawBeast(f) {
    let b = makeBuf(19, 13);
    const fur = "#6d4c8c", dark = "#4a3266", light = "#9573b5", horn = "#eee2c8", eye = "#ff5c3a";
    // 다리 (프레임마다 번갈아 들기)
    let liftA = (f == 0) ? 0 : 1, liftB = (f == 0) ? 1 : 0;
    bRect(b, 6, 8, 1, 3 - liftA, dark); bRect(b, 13, 8, 1, 3 - liftA, dark);
    bRect(b, 8, 8, 1, 3 - liftB, fur);  bRect(b, 15, 8, 1, 3 - liftB, fur);
    // 몸통
    bEllipse(b, 11, 6.5, 6.2, 3.3, fur);
    bEllipse(b, 11, 8.2, 4.8, 1.3, dark);
    bEllipse(b, 11, 5.0, 5.0, 1.2, light);
    // 꼬리
    bLine(b, 17, 6, 18, 3, fur, 1);
    // 갈기 가시
    bSet(b, 9, 2, dark); bSet(b, 12, 2, dark); bSet(b, 15, 3, dark);
    // 머리
    bEllipse(b, 4.5, 5.5, 3.3, 2.8, fur);
    bRect(b, 1, 6, 3, 2, fur);
    bSet(b, 1, 8, horn); bSet(b, 3, 8, horn);          // 이빨
    bSet(b, 3, 4, eye); bSet(b, 2, 4, eye);
    bSet(b, 5, 2, horn); bSet(b, 6, 1, horn); bSet(b, 7, 1, horn); // 뿔
    return bOutline(b, OUTLINE_ENEMY);
}

function drawArmored(f) {
    let b = makeBuf(23, 15);
    const skin = "#5c544e", dark = "#3d3733", shell = "#8ea4b3", shellD = "#5d7280", shellL = "#c3d3de", eye = "#ffd23a", horn = "#eee2c8";
    let liftA = (f == 0) ? 0 : 1, liftB = (f == 0) ? 1 : 0;
    bRect(b, 6, 10, 2, 3 - liftA, dark); bRect(b, 15, 10, 2, 3 - liftA, dark);
    bRect(b, 9, 10, 2, 3 - liftB, skin); bRect(b, 18, 10, 2, 3 - liftB, skin);
    bEllipse(b, 13, 8.5, 8.3, 3.6, skin);
    // 등딱지
    bEllipse(b, 13.5, 6.5, 7.6, 3.6, shell);
    bEllipse(b, 13.5, 5.0, 6.0, 1.4, shellL);
    bLine(b, 10, 3, 10, 9, shellD, 1); bLine(b, 14, 3, 14, 9, shellD, 1); bLine(b, 18, 4, 18, 9, shellD, 1);
    // 머리
    bEllipse(b, 4.5, 8.5, 3.6, 3.0, skin);
    bRect(b, 1, 9, 3, 2, skin);
    bSet(b, 3, 7, eye);
    bSet(b, 1, 6, horn); bSet(b, 0, 5, horn); bSet(b, 2, 6, horn);  // 앞으로 난 뿔
    return bOutline(b, OUTLINE_ENEMY);
}

function drawTroll(f) {
    let b = makeBuf(20, 27);
    const skin = "#6f8f5a", dark = "#4c6a3e", light = "#93b37a", cloth = "#6b4a2b", eye = "#ffcf3a", tusk = "#eee2c8", wood = "#8a6a3a", woodD = "#5e4524";
    let step = (f == 0) ? 0 : 1;
    // 다리
    bRect(b, 7, 20, 3, 5 - step, dark); bRect(b, 11, 20, 3, 4 + step, skin);
    bRect(b, 6, 24 - step, 4, 1, dark); bRect(b, 11, 23 + step, 4, 1, skin);
    // 허리 천
    bRect(b, 6, 18, 9, 3, cloth);
    // 뒤쪽 팔
    bLine(b, 14, 11, 16, 18, dark, 2);
    // 몸통
    bEllipse(b, 10.5, 13.5, 5.8, 5.8, skin);
    bEllipse(b, 12.5, 14.5, 3.0, 4.2, dark);
    bEllipse(b, 9, 12, 3.2, 3.0, light);
    // 머리
    bEllipse(b, 8, 6, 3.4, 3.4, skin);
    bRect(b, 6, 4, 4, 1, dark);              // 눈썹
    bSet(b, 6, 5, eye);
    bSet(b, 5, 8, tusk); bSet(b, 5, 7, tusk);
    // 앞쪽 팔과 몽둥이
    if (f == 0) {
        bLine(b, 6, 11, 4, 16, skin, 2);
        bLine(b, 3, 16, 2, 6, wood, 2);
        bEllipse(b, 2.5, 5, 2.2, 2.6, woodD);
    } else {
        bLine(b, 6, 11, 3, 14, skin, 2);
        bLine(b, 3, 14, 0, 9, wood, 2);
        bEllipse(b, 1.2, 7.5, 2.0, 2.4, woodD);
    }
    return bOutline(b, OUTLINE_ENEMY);
}

function drawWyvern(f) {
    let b = makeBuf(28, 18);
    const body = "#8a3b2e", dark = "#5e241b", belly = "#d08a52", wing = "#b4583f", bone = "#5e241b", eye = "#ffe14a", horn = "#eee2c8";
    // 날개 (뒤쪽)
    if (f == 0) {
        bTri(b, 12, 9, 21, 9, 19, 0, wing);
        bLine(b, 13, 9, 19, 0, bone, 1); bLine(b, 19, 0, 20, 9, bone, 1);
    } else {
        bTri(b, 12, 10, 21, 10, 19, 17, wing);
        bLine(b, 13, 10, 19, 17, bone, 1); bLine(b, 19, 17, 20, 10, bone, 1);
    }
    // 꼬리
    bLine(b, 20, 11, 26, 13, body, 1);
    bTri(b, 25, 11, 27, 13, 25, 15, dark);
    // 몸통
    bEllipse(b, 15.5, 10.5, 5.8, 3.2, body);
    bEllipse(b, 15, 12.2, 4.2, 1.3, belly);
    // 목과 머리
    bLine(b, 11, 9, 7, 7, body, 2);
    bEllipse(b, 4.5, 6.5, 3.0, 2.1, body);
    bRect(b, 1, 7, 3, 1, dark);
    bSet(b, 3, 5, eye);
    bSet(b, 6, 4, horn); bSet(b, 7, 3, horn);
    // 다리
    bSet(b, 14, 14, dark); bSet(b, 17, 14, dark);
    return bOutline(b, OUTLINE_ENEMY);
}

function drawShaman(f) {
    let b = makeBuf(15, 22);
    const robe = "#5b3b5e", robeD = "#3d2640", skin = "#8bab6a", bone = "#eee2c8", eye = "#ff4a4a", wood = "#7a5a32";
    const orb = (f == 0) ? "#d07dff" : "#f0c2ff";
    // 지팡이
    bLine(b, 2, 4, 2, 20, wood, 1);
    bEllipse(b, 2.5, 3, 2.0, 2.0, orb);
    // 다리
    bRect(b, 6, 17, 1, 3, skin); bRect(b, 9, 17, 1, 3, skin);
    // 로브
    bTri(b, 8, 8, 3, 18, 13, 18, robe);
    bRect(b, 5, 10, 6, 7, robe);
    bLine(b, 8, 11, 8, 17, robeD, 1);
    // 팔 (지팡이 쥔 손)
    bLine(b, 6, 11, 3, 13, robe, 1);
    bSet(b, 3, 13, skin);
    // 머리와 해골 가면
    bEllipse(b, 8, 6.5, 3.2, 3.2, skin);
    bRect(b, 5, 5, 4, 4, bone);
    bSet(b, 6, 6, eye); bSet(b, 8, 6, eye);
    // 깃털 장식
    bSet(b, 6, 2, "#d9483b"); bSet(b, 8, 1, "#4fd1c5"); bSet(b, 10, 2, "#e8b23a"); bSet(b, 8, 2, "#d9483b");
    return bOutline(b, OUTLINE_ENEMY);
}

function drawQueen(f) {
    // 전투 판정은 기존 52×34 그대로. 먼 날개와 가까운 날개의 박자를 엇갈리게 한다.
    let b = makeBuf(52, 34);
    const ink = "#2a112b", body = "#8e2947", red = "#d0474a", gold = "#ffbd55";
    const tip = [1, 6, 18, 31, 23, 10];
    function wing(offset, far) {
        const y = tip[(f + offset) % tip.length];
        const x = far ? 30 : 39;
        const elbow = y < 16 ? y + 2 : y - 4;
        const end = y < 16 ? y + 8 : y - 3;
        const line = far ? "#441739" : "#561738";
        const cloth = far ? "#78234c" : "#ce3d52";
        bTri(b, 22, 18, x, elbow, x + 9, end, cloth);
        bTri(b, 23, 18, x, elbow, x, end + 4, far ? "#962a4c" : "#f06150");
        bTri(b, 25, 18, x, elbow, x - 6, end + 4, cloth);
        bLine(b, 23, 17, x - 2, elbow, line, 2);
        bLine(b, x - 2, elbow, x + 9, end, line, 2);
        bLine(b, x - 1, elbow, x, end + 4, line);
        bLine(b, x - 1, elbow, x - 6, end + 4, line);
        bLine(b, 23, 16, x - 2, elbow - 1, far ? body : gold);
        bLine(b, x - 2, elbow - 1, x + 2, y, gold);
    }
    wing(1, true);
    // 가시 꼬리, 금빛 복부와 발톱
    let tail = [0, 1, 2, 1, 0, -1][f];
    bLine(b, 33, 20, 43, 24 + tail, body, 3);
    bLine(b, 43, 24 + tail, 48, 21 + tail, red, 2);
    bTri(b, 45, 21 + tail, 51, 18 + tail, 49, 24 + tail, gold);
    bEllipse(b, 29, 19, 11, 6, body);
    bEllipse(b, 27, 22, 8, 3, "#e67b45");
    for (let i = 0; i < 2; i++) {
        let x = 27 + i * 7;
        bLine(b, x, 21, x + 1, 26, ink, 2);
        bLine(b, x + 1, 26, x - 2, 27, red, 2);
        bSet(b, x - 2, 29, "#fff6bb");
        bSet(b, x, 29, gold);
    }
    wing(0, false);
    // 3단 목 비늘, 뿔, 왕관과 눈
    bLine(b, 23, 17, 13, 10, body, 5);
    bLine(b, 12, 14, 22, 22, gold, 2);
    for (let i = 0; i < 3; i++) {
        const x = 13 + i * 4, y = 9 + i * 3;
        bTri(b, x, y + 1, x + 5, y - 4, x + 3, y + 3, red);
        bLine(b, x, y + 1, x + 5, y - 4, gold);
        bLine(b, x + 1, y + 4, x, y + 6, body);
    }
    bMap(b, 1, 2, [
        "......G.......g..", "......g..G...g...", "....G.gg.g..g.rrr", "....g.ggggggrrr..",
        "....gggYgggrr....", "...rrrrrrrrR.....", "..rRRRRRRRRRRrr..", "..RRKKKrrrRrr....",
        ".rRRYWWKrrRK.....", "RRRrrKKrRRK......", "rKRRRRRRKKg......", "KKKKKKKYK.g......",
        ".Y.rYgrg..g......", "...rRgg...G......"
    ], {K:ink, R:body, r:red, g:gold, G:"#fff3a1", Y:"#ffdf68", W:"#fffcd9"});
    bEllipse(b, 24, 19, 3, 3, ink);
    bEllipse(b, 24, 19, 2, 2, "#ff753a");
    bRect(b, 23, 18, 2, 2, "#fff5a9");
    return bOutline(b, "#130b20");
}

// ================================================================
//  SVG를 읽기 전에도 같은 무기와 발사 위치를 쓰는 26×26 대체 도트
// ================================================================
const SKIN = "#f6d3b3", SKIN_D = "#e0aa86";

function drawHeroSD(id) {
    const c = HEROES[id].colors;
    let b = makeBuf(17, 22);
    // 뒷머리
    if (id == "engineer") {
        bEllipse(b, 3.5, 10.5, 1.6, 3.4, c.hair);       // 양갈래
        bEllipse(b, 12.5, 10.5, 1.6, 3.4, c.hair);
    } else if (id == "gunner") {
        bRect(b, 3, 6, 4, 10, c.hair);                   // 긴 머리
        bRect(b, 3, 12, 2, 4, c.hairDark);
    }
    bEllipse(b, 8.5, 6.5, 5.4, 5.2, c.hair);
    // 다리
    bRect(b, 6, 18, 2, 3, c.outfitDark); bRect(b, 9, 18, 2, 3, c.outfitDark);
    // 몸통
    bRect(b, 5, 12, 7, 7, c.outfit);
    bRect(b, 5, 17, 7, 1, c.outfitDark);
    if (id == "engineer") { bRect(b, 7, 12, 3, 2, c.trim); bRect(b, 6, 14, 1, 4, c.accent); bRect(b, 10, 14, 1, 4, c.accent); }
    if (id == "gunner")   { bRect(b, 7, 12, 3, 1, c.accent); bSet(b, 8, 14, c.accent); bSet(b, 8, 16, c.accent); bRect(b, 4, 12, 2, 1, c.accent); bRect(b, 11, 12, 2, 1, c.accent); }
    if (id == "alchemist"){ bSet(b, 8, 13, c.accent); bRect(b, 5, 16, 7, 1, c.accent); }
    // 얼굴
    bEllipse(b, 9.2, 8.0, 3.9, 3.6, SKIN);
    bSet(b, 9, 8, c.eye); bSet(b, 9, 9, c.eye);
    bSet(b, 12, 8, c.eye); bSet(b, 12, 9, c.eye);
    bSet(b, 11, 11, "#c46a6a");
    // 앞머리
    bRect(b, 5, 3, 9, 2, c.hair);
    bSet(b, 6, 5, c.hair); bSet(b, 8, 5, c.hair); bSet(b, 11, 5, c.hair); bSet(b, 13, 5, c.hair); bSet(b, 13, 6, c.hair);
    bSet(b, 7, 3, shade(c.hair, 0.35)); bSet(b, 8, 3, shade(c.hair, 0.35));
    // 장비와 무기
    if (id == "engineer") {
        bRect(b, 5, 3, 9, 1, "#5a3a1e");
        bRect(b, 7, 2, 2, 2, c.accent); bRect(b, 11, 2, 2, 2, c.accent);
        bSet(b, 7, 2, "#4fd1c5"); bSet(b, 11, 2, "#4fd1c5");
    } else if (id == "gunner") {
        bEllipse(b, 8.5, 2.5, 5.3, 2.2, c.outfit);
        bRect(b, 4, 3, 10, 1, c.outfitDark);
        bRect(b, 9, 4, 6, 1, "#141a2a");
        bSet(b, 8, 2, c.accent);
    } else if (id == "alchemist") {
        bRect(b, 3, 3, 12, 1, c.outfitDark);
        bTri(b, 5, 3, 13, 3, 6, -4, c.outfit);
        bRect(b, 6, 2, 6, 1, c.accent);
    }
    const body = bOutline(b, "#24160f");
    const unit = makeBuf(26, 26);
    for (let y = 0; y < body.h; y++) {
        for (let x = 0; x < body.w; x++) bSet(unit, x + 5, y + 4, bGet(body, x, y));
    }
    // 각 무기의 끝점은 HERO_SHOT_ORIGIN과 맞춘다. 시엘의 장총은 두 자세 모두 drawMarksmanRifle이 그린다.
    const pal = {
        X: "#26182f", w: "#f3fcff", s: "#929cb4", b: "#42405b", c: "#c27440",
        g: "#ffcc68", t: "#29b5ae", T: "#78f8de", h: SKIN, r: "#cf3f50",
        a: "#eeff96", l: "#90ec65", v: "#22aa71"
    };
    if (id == "engineer") {
        bMap(unit, 14, 11, [
            ".......XwwX", "......XsX..", "......XsX..", ".....XssXXs",
            "....XgTtwwX", "...XcgXssX.", "..XhgX.....", ".XhhX......", "XgcX......."
        ], pal);
    } else if (id == "gunner") {
        bMap(unit, 10, 16, [
            "...XXXXXXXXgggX", ".XgrrrgwwwgsbbX", "XccrrrcsssbbbbX",
            ".XhhXbXXhhXcccX", ".....X.....XXX."
        ], pal);
    } else if (id == "alchemist") {
        bRect(unit, 16, 18, 3, 2, SKIN);
        bMap(unit, FLASK_FRAME.x, FLASK_FRAME.y, [
            "..XXX..", "..XgX..", ".XwsTX.", "XwTTttX",
            "XwaallX", "XTlllvX", "XtvvvvX", ".XXXXX."
        ], pal);
    } else if (id == "quartermaster") {
        bMap(unit, 11, 16, [
            ".......XXXXXXX", "XXXXX.XggwwwgX", "XwggX.XgcbbbcX",
            "XhrrgXhhXXXXXX", "XhrrX.XcX.....", ".XXX.........."
        ], pal);
    } else if (id == "warden") {
        bMap(unit, 21, 4, ["..X..", ".XTX.", "XTwtX", "XtTtX", ".XtX.", "XgXgX", ".XgX."], pal);
        bRect(unit, 23, 11, 1, 13, pal.g);
        bRect(unit, 16, 18, 7, 2, c.outfitDark);
        bRect(unit, 22, 18, 3, 2, SKIN);
    }
    return unit;
}

// ================================================================
//  영웅 초상화 (48×48 흉상)
// ================================================================
function drawPortrait(id) {
    const c = HEROES[id].colors;
    const W = 48;
    let b = makeBuf(W, W);
    const lash = "#2a1a1a", mouth = "#c4606a", blush = "#f4a7a7";
    const hairL = shade(c.hair, 0.38);

    // --- 뒷머리 ---
    if (id == "engineer") {
        bEllipse(b, 7.5, 32, 4.5, 12, c.hair); bEllipse(b, 40.5, 32, 4.5, 12, c.hair);
        bEllipse(b, 8.5, 34, 2, 9, c.hairDark); bEllipse(b, 39.5, 34, 2, 9, c.hairDark);
        bRect(b, 7, 20, 3, 3, c.accent); bRect(b, 38, 20, 3, 3, c.accent);
    } else if (id == "gunner") {
        bRect(b, 9, 20, 30, 28, c.hair);
        bLine(b, 12, 26, 12, 47, c.hairDark, 1); bLine(b, 36, 26, 36, 47, c.hairDark, 1);
        bLine(b, 16, 34, 15, 47, c.hairDark, 1); bLine(b, 32, 34, 33, 47, c.hairDark, 1);
    } else if (id == "alchemist") {
        bEllipse(b, 24, 27, 14.5, 11.5, c.hair);
        bEllipse(b, 24, 31, 12, 6, c.hairDark);
    } else if (id == "marksman") {
        bEllipse(b, 24, 24, 20, 21, c.outfitDark);          // 두건 뒤판
        bEllipse(b, 24, 24, 18, 19, c.outfit);
    } else if (id == "warden") {
        bRect(b, 7, 20, 34, 28, c.hair);                      // 길게 늘어진 머리
        bLine(b, 10, 26, 9, 47, c.hairDark, 1); bLine(b, 38, 26, 39, 47, c.hairDark, 1);
        bLine(b, 14, 34, 13, 47, c.hairDark, 1); bLine(b, 34, 34, 35, 47, c.hairDark, 1);
    } else if (id == "quartermaster") {
        bEllipse(b, 7, 30, 4, 11, c.hair);                    // 옆으로 묶은 머리
        bEllipse(b, 7.5, 32, 2, 8, c.hairDark);
        bRect(b, 7, 18, 4, 3, c.trim);
    }
    bEllipse(b, 24, 21, 15.5, 15, c.hair);

    // --- 목과 어깨(옷) ---
    bRect(b, 20, 31, 8, 7, SKIN_D);
    bEllipse(b, 24, 51, 19, 13, c.outfit);
    if (id == "engineer") {
        bTri(b, 19, 37, 29, 37, 24, 44, c.trim);
        bLine(b, 16, 41, 18, 47, c.accent, 2); bLine(b, 32, 41, 30, 47, c.accent, 2);
        bEllipse(b, 24, 45, 2.2, 2.2, c.accent); bSet(b, 24, 45, c.outfitDark);
    } else if (id == "gunner") {
        bRect(b, 18, 35, 12, 4, c.outfitDark);
        bRect(b, 18, 38, 12, 1, c.accent);
        bEllipse(b, 9, 41, 5, 2, c.accent); bEllipse(b, 39, 41, 5, 2, c.accent);
        bSet(b, 24, 42, c.accent); bSet(b, 24, 45, c.accent);
        bLine(b, 24, 39, 24, 47, c.outfitDark, 1);
    } else if (id == "alchemist") {
        bTri(b, 17, 36, 31, 36, 24, 46, c.outfitDark);
        bEllipse(b, 24, 39, 2.2, 2.2, c.accent); bSet(b, 23, 38, "#d8f7df");
        bRect(b, 14, 42, 3, 5, c.trim); bRect(b, 31, 42, 3, 5, c.trim);
    } else if (id == "marksman") {
        bTri(b, 18, 36, 30, 36, 24, 43, c.outfitDark);
        bRect(b, 22, 40, 4, 3, "#7a4a2a"); bRect(b, 23, 41, 2, 1, c.accent);
        bLine(b, 12, 39, 20, 47, "#7a4a2a", 2);
    } else if (id == "warden") {
        bRect(b, 18, 34, 12, 5, c.outfitDark);                // 높은 깃
        bRect(b, 18, 38, 12, 1, c.accent);
        bTri(b, 20, 39, 28, 39, 24, 47, c.accent);
        bEllipse(b, 24, 42, 1.8, 1.8, c.trim);
    } else if (id == "quartermaster") {
        bTri(b, 19, 36, 29, 36, 24, 43, "#e8e0c8");
        bLine(b, 14, 38, 30, 47, "#7a4a2a", 2);               // 가방끈
        bRect(b, 33, 41, 4, 2, c.trim);                       // 완장
    }

    // --- 얼굴 ---
    bEllipse(b, 24, 22, 10.5, 10, SKIN);
    bTri(b, 14.2, 23, 33.8, 23, 24, 33.5, SKIN);

    // --- 눈 ---
    const I = shade(c.eye, -0.45), i = c.eye, l = shade(c.eye, 0.18);
    const eyePal = { K: lash, I: I, i: i, l: l, h: "#ffffff", w: "#ffffff" };
    const eyeL = [
        "KKKKKK",
        "KIIIhI",
        "wIIIII",
        "wiiiii",
        ".illli",
        "..ll.."
    ];
    let eyeR = [];
    for (let j = 0; j < eyeL.length; j++) eyeR.push(eyeL[j].split("").reverse().join(""));
    let eyeY = 22;
    if (id == "gunner") {   // 날카로운 눈매: 위쪽 한 줄을 깎는다
        eyeL[0] = ".KKKKK"; eyeR[0] = "KKKKK.";
    }
    bMap(b, 15, eyeY, eyeL, eyePal);
    bMap(b, 27, eyeY, eyeR, eyePal);
    // 눈썹
    if (id == "gunner") {
        bLine(b, 15, 19, 20, 20, c.hairDark, 1); bLine(b, 27, 20, 32, 19, c.hairDark, 1);
    } else {
        bLine(b, 15, 19, 19, 19, c.hairDark, 1); bLine(b, 28, 19, 32, 19, c.hairDark, 1);
    }
    // 코, 입, 볼
    bSet(b, 24, 28, SKIN_D);
    if (id == "engineer") {
        bRect(b, 23, 30, 3, 1, mouth); bSet(b, 24, 31, "#e87d8a");
    } else if (id == "gunner") {
        bRect(b, 23, 30, 3, 1, mouth);
    } else {
        bSet(b, 22, 30, mouth); bSet(b, 23, 31, mouth); bSet(b, 24, 30, mouth); bSet(b, 25, 31, mouth); bSet(b, 26, 30, mouth);
    }
    if (id != "gunner") {
        bRect(b, 15, 29, 3, 1, blush); bRect(b, 30, 29, 3, 1, blush);
    }

    // --- 앞머리 ---
    bRect(b, 12, 9, 24, 5, c.hair);
    let tips = (id == "gunner") ? [[12, 21], [16, 18], [20, 22], [25, 17], [29, 19], [33, 23]]
             : (id == "alchemist") ? [[12, 18], [16, 17], [20, 18], [24, 17], [28, 18], [32, 17]]
             : [[12, 20], [16, 18], [20, 19], [24, 17], [28, 19], [32, 20]];
    for (let k = 0; k < tips.length; k++) {
        let x0 = tips[k][0], ty = tips[k][1];
        bTri(b, x0 - 0.5, 12, x0 + 5.5, 12, x0 + 2.5, ty, c.hair);
        bLine(b, x0 + 2, 14, x0 + 2, ty - 2, c.hairDark, 1);
    }
    // 옆머리
    bTri(b, 11, 14, 16, 14, 13, 34, c.hair); bTri(b, 32, 14, 37, 14, 35, 34, c.hair);
    bLine(b, 13, 18, 13, 31, c.hairDark, 1); bLine(b, 35, 18, 35, 31, c.hairDark, 1);
    // 머리 윤기 (천사의 고리)
    bLine(b, 15, 9, 19, 8, hairL, 1); bLine(b, 27, 8, 31, 9, hairL, 1);

    // --- 장신구 ---
    if (id == "engineer") {
        bRect(b, 10, 10, 28, 2, "#5a3a1e");
        bEllipse(b, 18.5, 10, 4, 3.6, c.accent); bEllipse(b, 18.5, 10, 2.4, 2.1, "#4fd1c5");
        bEllipse(b, 29.5, 10, 4, 3.6, c.accent); bEllipse(b, 29.5, 10, 2.4, 2.1, "#4fd1c5");
        bSet(b, 17, 9, "#d9fbf7"); bSet(b, 28, 9, "#d9fbf7");
    } else if (id == "gunner") {
        bEllipse(b, 24, 7, 15, 6, c.outfit);
        bRect(b, 10, 8, 28, 4, c.outfitDark);
        bRect(b, 10, 11, 28, 1, c.accent);
        bEllipse(b, 24, 6.5, 2.6, 2.4, c.accent); bSet(b, 24, 6, "#fff3c4");
        bEllipse(b, 25, 13, 13, 1.7, "#141a2a");
    } else if (id == "alchemist") {
        bEllipse(b, 24, 10.5, 19, 3.2, c.outfitDark);
        bTri(b, 13, 10, 35, 10, 29, -2, c.outfit);
        bTri(b, 27, 1, 31, -1, 38, 4, c.outfit);
        bRect(b, 15, 7, 18, 2, c.accent);
        bRect(b, 22, 6, 3, 4, "#c9a227"); bSet(b, 23, 7, c.outfit);
        // 바보털
        bLine(b, 20, 12, 18, 9, c.hair, 1);
    } else if (id == "marksman") {
        bEllipse(b, 24, 9, 18, 7, c.outfit);                  // 두건 앞자락
        bEllipse(b, 24, 6, 13, 3, c.trim);
        bRect(b, 8, 12, 4, 20, c.outfit); bRect(b, 36, 12, 4, 20, c.outfit);
        // 오른쪽 눈의 조준경
        bEllipse(b, 30, 24.5, 4.6, 4.6, c.accent);
        bEllipse(b, 30, 24.5, 3.2, 3.2, "#58f1d8");
        bSet(b, 29, 23, "#e0fffb");
        bLine(b, 34, 24, 37, 22, c.accent, 1);
    } else if (id == "warden") {
        // 머리 위 결계 고리
        for (let k = 0; k < 40; k++) {
            let a = k / 40 * Math.PI * 2;
            bSet(b, Math.round(24 + 15 * Math.cos(a)), Math.round(3 + 2.5 * Math.sin(a)), c.trim);
        }
        bRect(b, 14, 11, 20, 1, c.accent);
        bEllipse(b, 24, 11, 1.6, 1.6, c.trim);
    } else if (id == "quartermaster") {
        bEllipse(b, 24, 9, 13, 4.5, "#6a4a3a");               // 약모
        bRect(b, 11, 9, 26, 3, "#4a2e24");
        bEllipse(b, 21, 7, 1.6, 1.6, c.accent);
        // 둥근 안경
        let frames = [[17.5, 24.5], [29.5, 24.5]];
        for (let k = 0; k < frames.length; k++) {
            for (let a = 0; a < 32; a++) {
                let ang = a / 32 * Math.PI * 2;
                bSet(b, Math.round(frames[k][0] + 4.2 * Math.cos(ang)), Math.round(frames[k][1] + 3.6 * Math.sin(ang)), c.accent);
            }
        }
        bRect(b, 22, 24, 4, 1, c.accent);
    }
    return bOutline(b, "#2a1c18");
}

// ================================================================
//  아이콘 (자원, 스킬)
// ================================================================
function drawIcon(kind) {
    let b = makeBuf(13, 13);
    if (kind == "gold") {
        bEllipse(b, 6.5, 6.5, 5.5, 5.5, "#a6801f");
        bEllipse(b, 6.5, 6.5, 4.5, 4.5, "#e3b63e");
        bRect(b, 5, 4, 3, 5, "#a6801f"); bRect(b, 6, 4, 1, 5, "#f7e08a");
        bSet(b, 4, 3, "#fff3c4");
    } else if (kind == "steel") {
        bTri(b, 2, 9, 11, 9, 4, 4, "#8b97a3"); bTri(b, 4, 4, 11, 9, 9, 4, "#8b97a3");
        bRect(b, 4, 4, 6, 2, "#d3dde6");
        bRect(b, 2, 9, 10, 2, "#5d6873");
    } else if (kind == "ether") {
        bTri(b, 6.5, 0, 2, 6.5, 11, 6.5, "#5fe0d2");
        bTri(b, 2, 6.5, 11, 6.5, 6.5, 13, "#2e9a8f");
        bTri(b, 6.5, 1, 4, 6.5, 6.5, 6.5, "#c8faf4");
    } else if (kind == "barrage") {
        bRect(b, 5, 2, 3, 6, "#9aa6b2"); bRect(b, 5, 2, 1, 6, "#d3dde6");
        bTri(b, 5, 8, 8, 8, 6.5, 11, "#e3b63e");
        bSet(b, 3, 1, "#ff9a3c"); bSet(b, 9, 3, "#ff9a3c"); bSet(b, 2, 5, "#ffd23a");
    } else if (kind == "overdrive") {
        bEllipse(b, 6.5, 7, 5.5, 5.5, "#c9a227");
        bEllipse(b, 6.5, 7, 4.3, 4.3, "#f1e6cf");
        bLine(b, 6, 7, 9, 4, "#c0392b", 1);
        bSet(b, 6, 7, "#2a1c18");
        bSet(b, 3, 1, "#e8e8e8"); bSet(b, 4, 0, "#e8e8e8"); bSet(b, 9, 1, "#e8e8e8");
    } else if (kind == "repair") {
        bLine(b, 3, 10, 8, 5, "#9aa6b2", 2);
        bEllipse(b, 9, 4, 2.8, 2.8, "#9aa6b2");
        bRect(b, 9, 2, 3, 2, null);
        bSet(b, 10, 3, null); bSet(b, 11, 3, null);
        bSet(b, 2, 2, "#5fe0d2"); bSet(b, 1, 3, "#5fe0d2"); bSet(b, 3, 3, "#5fe0d2"); bSet(b, 2, 4, "#5fe0d2");
    }
    return bOutline(b, "#1a1210");
}

// ================================================================
//  작은 도트 글꼴 (캔버스 위 숫자용). 3×5
// ================================================================
const PIXEL_FONT = {
    "0": ["111", "101", "101", "101", "111"],
    "1": ["010", "110", "010", "010", "111"],
    "2": ["111", "001", "111", "100", "111"],
    "3": ["111", "001", "011", "001", "111"],
    "4": ["101", "101", "111", "001", "001"],
    "5": ["111", "100", "111", "001", "111"],
    "6": ["111", "100", "111", "101", "111"],
    "7": ["111", "001", "010", "010", "010"],
    "8": ["111", "101", "111", "101", "111"],
    "9": ["111", "101", "111", "001", "111"],
    ".": ["0", "0", "0", "0", "1"],
    "x": ["000", "101", "010", "101", "000"],
    "+": ["000", "010", "111", "010", "000"],
    "-": ["000", "000", "111", "000", "000"],
    "만": ["11101", "10111", "11101", "10000", "11110"],
    "억": ["01001", "10111", "01001", "11110", "00010"],
    "조": ["11111", "00100", "01010", "00100", "11111"]
};

function pixelTextWidth(s) {
    let w = 0;
    for (let i = 0; i < s.length; i++) {
        let g = PIXEL_FONT[s[i]];
        if (g) w += g[0].length + 1;
    }
    return Math.max(0, w - 1);
}

// 캔버스에 도트 글씨를 찍는다. 테두리는 검정 1px
function drawPixelText(ctx, s, x, y, color) {
    let w = pixelTextWidth(s);
    let cx = Math.round(x - w / 2);
    y = Math.round(y);
    // 테두리
    ctx.fillStyle = "#120c08";
    let pass = 0;
    for (pass = 0; pass < 2; pass++) {
        let px = cx;
        if (pass == 1) ctx.fillStyle = color;
        for (let i = 0; i < s.length; i++) {
            let g = PIXEL_FONT[s[i]];
            if (!g) continue;
            for (let r = 0; r < g.length; r++) {
                for (let k = 0; k < g[r].length; k++) {
                    if (g[r][k] != "1") continue;
                    if (pass == 0) ctx.fillRect(px + k - 1, y + r - 1, 3, 3);
                    else ctx.fillRect(px + k, y + r, 1, 1);
                }
            }
            px += g[0].length + 1;
        }
    }
}

// 화면에 띄울 짧은 숫자: 12345 → "1.2만"
function shortNum(n) {
    n = Math.floor(n);
    if (n < 10000) return n.toString();
    if (n < 1e8) return (Math.floor(n / 1000) / 10).toString() + "만";
    if (n < 1e12) return (Math.floor(n / 1e7) / 10).toString() + "억";
    return (Math.floor(n / 1e11) / 10).toString() + "조";
}

// ================================================================
//  전체 그래픽 만들기 (게임 시작 시 한 번)
// ================================================================
let SPR = {};

// 공격 자세의 26×26 좌표. 섬광과 투사체가 같은 지점에서 출발한다.
const HERO_SHOT_ORIGIN = {
    engineer: { x: 23, y: 13 },      // 렌치의 두 갈래 사이
    gunner: { x: 24, y: 17 },        // 포병총
    alchemist: { x: 22, y: 19 },     // 플라스크 몸통
    quartermaster: { x: 24, y: 17 }, // 권총
    marksman: { x: 25, y: 17 },      // 저격총
    warden: { x: 23, y: 6 }          // 지팡이의 결정
};

function drawMarksmanRifle(ctx, atk) {
    function dot(x, y, w, h, color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
    }
    const barrel = HERO_SHOT_ORIGIN.marksman.y + (atk ? 0 : 1);
    const stock = atk ? barrel : barrel + 1;
    const ink = "#251829";
    // 나무 개머리판과 강철 총열
    dot(7, stock - 1, 6, 4, ink);
    dot(11, barrel - 1, 14, 3, ink);
    dot(8, stock, 4, 2, "#91452f");
    dot(8, stock, 4, 1, "#d78043");
    dot(10, stock + 1, 2, 1, "#ffe4c7");
    dot(15, barrel, 8, 1, "#c3cddd");
    dot(12, barrel, 2, 1, "#bc783d");
    dot(14, barrel, 1, 1, "#ffda7a");
    dot(12, barrel + 1, 2, 1, "#874537");
    dot(15, barrel + 1, 5, 1, "#975131");
    dot(17, barrel + 1, 2, 1, "#ffe4c7");
    dot(23, barrel - 1, 2, 3, "#54475b");
    dot(23, barrel - 1, 1, 2, "#efb768");
    // 황동 테의 조준경
    dot(11, barrel - 2, 7, 2, ink);
    dot(12, barrel - 2, 3, 1, "#9298af");
    dot(11, barrel - 2, 1, 1, "#f4b767");
    dot(15, barrel - 2, 2, 2, "#a4653b");
    dot(16, barrel - 2, 1, 1, "#ffda7a");
    if (atk) dot(HERO_SHOT_ORIGIN.marksman.x, barrel - 1, 1, 3, "#fff3c4");
}

// 루미에의 손에 든 병을 분리해서 투척할 때도 같은 도트를 사용한다.
const FLASK_FRAME = { x: 19, y: 14, w: 7, h: 8 };
function setHeroUnit(id, canvas) {
    SPR.unit[id] = canvas;
    SPR.attackUnit[id] = canvas;
    // 자세가 다른 두 영웅만 공격용 캔버스를 한 번 더 만든다.
    if (id != "alchemist" && id != "marksman") return;
    const attack = document.createElement("canvas");
    attack.width = attack.height = 26;
    const ctx = attack.getContext("2d");
    ctx.drawImage(canvas, 0, 0);
    if (id == "alchemist") {
        const { x, y, w, h } = FLASK_FRAME;
        ctx.clearRect(x, y, w, h);
    } else {
        drawMarksmanRifle(canvas.getContext("2d"), false);
        drawMarksmanRifle(ctx, true);
    }
    SPR.attackUnit[id] = attack;
}

// SVG를 한 번만 도트 크기로 구워 둔다. 읽을 수 없으면 먼저 만든 대체 도트가 남는다.
function loadHeroUnit(id) {
    const img = new Image();
    img.onload = function () {
        let cv = document.createElement("canvas");
        cv.width = 26; cv.height = 26;
        cv.getContext("2d").drawImage(img, 0, 0, 26, 26);
        setHeroUnit(id, cv);
    };
    img.src = "art/units/" + id + ".svg";
}

function buildSprites() {
    SPR.enemy = {
        beast:   [makeFrame(drawBeast(0)), makeFrame(drawBeast(1))],
        armored: [makeFrame(drawArmored(0)), makeFrame(drawArmored(1))],
        troll:   [makeFrame(drawTroll(0)), makeFrame(drawTroll(1))],
        wyvern:  [makeFrame(drawWyvern(0)), makeFrame(drawWyvern(1))],
        shaman:  [makeFrame(drawShaman(0)), makeFrame(drawShaman(1))],
        queen:   [0, 1, 2, 3, 4, 5].map(f => makeFrame(drawQueen(f)))
    };
    SPR.unit = {};
    SPR.attackUnit = {};
    SPR.portrait = {};
    for (let i = 0; i < HERO_ORDER.length; i++) {
        let id = HERO_ORDER[i];
        setHeroUnit(id, bToCanvas(drawHeroSD(id), false));
        loadHeroUnit(id);
        SPR.portrait[id] = bToCanvas(drawPortrait(id), false).toDataURL();
    }
    SPR.icon = {};
    let icons = ["gold", "steel", "ether", "barrage", "overdrive", "repair"];
    for (let i = 0; i < icons.length; i++) {
        SPR.icon[icons[i]] = bToCanvas(drawIcon(icons[i]), false).toDataURL();
    }
}
