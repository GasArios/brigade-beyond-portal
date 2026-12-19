// ================================================================
//  render.js — 전장 그리기
//
//  전장은 낮은 해상도(세로 약 200도트)의 캔버스에 그리고,
//  화면에는 정수배로 확대해서 보여준다. 그래서 도트가 또렷하다.
//
//  [깊이(z축)]
//  전장은 대각선 방향의 '깊이 띠'다. 깊이 z 는 0(가장 앞) ~ 1(가장 뒤).
//  깊이가 1 늘면 화면에서 위로 DEPTH_H, 오른쪽으로 DEPTH_DX 만큼 옮겨 그린다.
//  DEPTH_H : DEPTH_DX = 3 : 1 이라서 도트 계단이 늘 같은 모양으로 깔끔하다.
//  성, 땅, 그림자 등 모든 것이 이 한 가지 각도를 따른다.
// ================================================================

const DEPTH_H = 36;        // 깊이 띠의 화면 높이 (도트)
const DEPTH_DX = 12;       // 깊이 띠가 오른쪽으로 기우는 양 (= DEPTH_H / 3)
const DEPTH_WORLD = 60;    // 깊이 1의 실제 거리 (사거리·범위 계산용)

// 세계 좌표 → 화면 좌표.  x: 가로 위치, z: 깊이, alt: 땅에서의 높이
function projX(x, z)   { return x + z * DEPTH_DX; }
function projY(z, alt) { return VIEW.ground - z * DEPTH_H - alt; }

// 요새 치수 (도트 단위). 요새 캔버스 안에서의 좌표
const FORT_X = 4;          // 요새 캔버스의 왼쪽 끝 (화면 좌표)
const FRONT_X0 = 4;        // 앞면 왼쪽 (요새 캔버스 기준)
const FRONT_X1 = 56;       // 앞면 오른쪽 = 옆면이 시작되는 모서리
const FOUND_H = 14;        // 기초부 높이
const FLOOR_H = 30;        // 층 높이
const MOUNT_W = 9;         // 포대 거치대 너비
const SLOT_Z = [0.26, 0.74];   // 층마다 포대 2칸의 깊이: 0번 = 앞쪽, 1번 = 뒤쪽
const FORT_RIGHT = FORT_X + FRONT_X1 + MOUNT_W + 2;   // 마물이 멈추는 곳 (세계 x)

// 굴뚝 [앞면 기준 x, 깊이, 높이]
const CHIMNEYS = [[FRONT_X0 + 8, 0.5, 12], [FRONT_X0 + 34, 0.5, 9]];
const FLAG_AT = [FRONT_X0 + 25, 0.82];

let VIEW = { w: 320, h: 200, ground: 188, scale: 3, split: false };
let bgCanvas = null;       // 배경 (크기가 바뀔 때만 다시 그림)
let portalCanvas = null;
let fortCanvas = null;     // 요새 (층 수가 바뀔 때만 다시 그림)
let fortCacheKey = "";

function floorTop(i) { return VIEW.ground - FOUND_H - FLOOR_H * (i + 1); }   // 앞면에서 i층의 위쪽 y
function roofTop()   { return VIEW.ground - FOUND_H - FLOOR_H * S.floors; }

// ---------- 요새 도트 그림 (game/art/fortresses/png, 112×192 칸) ----------
// 칸 안의 (8, 180)이 지면 기준점이고, 영웅·포대 자리는 지금 코드의 좌표와 같다.
// 그림을 못 읽으면 아래 buildFortress 로 그리는 예전 성을 쓴다.
const FORT_ART_W = 112, FORT_ART_H = 192;
const FORT_ART_DX = 12, FORT_ART_DY = 180;     // 칸 왼쪽 위 = (FORT_X - 12, 지면 - 180)
let FORT_ART_ID = 0;
let FORT_IMG = [null, null, null, null];        // 층수(1~3)별 그림
let FORT_IMG_OK = [false, false, false, false];

function loadFortressArt(id) {
    FORT_ART_ID = (FORTRESS_META[id] ? id : 0);
    for (let f = 1; f <= MAX_FLOORS; f++) {
        // let 으로 선언한 f 는 반복마다 따로라서, 아래 함수들이 각자 자기 층 번호를 기억한다
        let img = new Image();
        img.onload = function () { FORT_IMG[f] = img; FORT_IMG_OK[f] = true; };
        img.onerror = function () { FORT_IMG_OK[f] = false; console.warn("요새 그림을 못 읽음", img.src); };
        img.src = "art/fortresses/png/" + FORTRESS_META[FORT_ART_ID].file + "-" + f + "f.png";
    }
}
function fortArtReady() { return FORT_IMG_OK[S.floors]; }
function fortArtMeta()  { return FORTRESS_META[FORT_ART_ID].floors[S.floors]; }
function fortCellX()    { return FORT_X - FORT_ART_DX; }
function fortCellY()    { return VIEW.ground - FORT_ART_DY; }
// 요새 그림 맨 위 (화면 y). 연기를 피울 높이 등에 쓴다
function fortTopY() { return fortArtReady() ? fortCellY() + fortArtMeta().bbox[1] : roofTop() - DEPTH_H; }

// 지붕 위의 한 점 (앞면 기준 x, 깊이 z) → 화면 좌표
function deckScreen(localX, z) {
    return { x: FORT_X + localX + Math.round(z * DEPTH_DX), y: roofTop() - Math.round(z * DEPTH_H) };
}
function chimneyTop(i) {
    let c = CHIMNEYS[i];
    let p = deckScreen(c[0] + 3, c[1]);
    return { x: p.x, y: p.y - c[2] - 1 };
}

// 도트 요새는 포대 중심이 가로 10, 세로 15칸씩 떨어진다.
// 그림을 불러오기 전에는 기존 절차식 성의 위치를 유지한다.
function mountPos(floor, slot) {
    if (fortArtReady()) {
        return { x: FORT_X + FRONT_X1 + 4 + slot * 10, y: floorTop(floor) + 1 - slot * 15 };
    }
    let z = SLOT_Z[slot];
    return { x: FORT_X + FRONT_X1 - 1 + Math.round(z * DEPTH_DX), y: floorTop(floor) + 11 - Math.round(z * DEPTH_H) };
}
function turretPivot(floor, slot) {
    let m = mountPos(floor, slot);
    return { x: m.x + 4, y: m.y + 3 };
}
// 포대의 세계 좌표 (사거리 계산용)
function turretWorld(floor, slot) {
    let z = SLOT_Z[slot];
    // 사거리와 관통탄의 기준 높이는 옆면의 그림 좌표와 독립적이다.
    const aimY = floorTop(floor) + 14 - Math.round(z * DEPTH_H);
    return { x: FORT_X + FRONT_X1 + 3, z: z, alt: VIEW.ground - z * DEPTH_H - aimY };
}
// 영웅 그림(26×26)의 왼쪽 x 와 발 위치 y. 층마다 발코니 2개: slot 0 = 왼쪽, 1 = 오른쪽
const HERO_X = [4, 30];
function heroPos(floor, slot) {
    return { x: FORT_X + HERO_X[slot], y: floorTop(floor) + FLOOR_H - 3 };
}
// 포탈은 요새 뒤쪽 먼 땅 위에 서 있다
function portalCenter() {
    const floors = S ? S.floors : 1;
    return { x: FORT_X + 40, y: Math.max(52, VIEW.ground - DEPTH_H - 46 - 22 * (floors - 1)) };
}

// ---------- 색 보간과 디더링 ----------
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function lerpColor(a, b, t) {
    let A = hexToRgb(a), B = hexToRgb(b);
    return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
}

function skyColorAt(t) {
    const stops = [[0, "#100b22"], [0.42, "#271a40"], [0.70, "#4d2a4e"], [0.88, "#8a4248"], [1.0, "#c96d45"]];
    for (let i = 0; i < stops.length - 1; i++) {
        if (t <= stops[i + 1][0]) {
            let k = (t - stops[i][0]) / (stops[i + 1][0] - stops[i][0]);
            return lerpColor(stops[i][1], stops[i + 1][1], k);
        }
    }
    return hexToRgb(stops[stops.length - 1][1]);
}

// 고정 난수 (매번 같은 배경이 나오게)
let seedState = 1;
function srand(s) { seedState = s; }
function srnd() { seedState = (seedState * 16807) % 2147483647; return (seedState - 1) / 2147483646; }

// ---------- 배경 ----------
function buildBackground() {
    const w = VIEW.w, h = VIEW.h, g = VIEW.ground;
    const far = g - DEPTH_H;            // 깊이 띠의 맨 뒤 = 지평선
    bgCanvas = document.createElement("canvas");
    bgCanvas.width = w; bgCanvas.height = h;
    const ctx = bgCanvas.getContext("2d");
    let img = ctx.createImageData(w, h);
    const LEVELS = 16;

    function put(x, y, rgb) {
        let i = (y * w + x) * 4;
        img.data[i] = rgb[0]; img.data[i + 1] = rgb[1]; img.data[i + 2] = rgb[2]; img.data[i + 3] = 255;
    }

    // 하늘: 색을 16단계로 나누고 베이어 디더링으로 단계 사이를 섞는다
    for (let y = 0; y < far; y++) {
        let t = y / far;
        let lv = t * (LEVELS - 1);
        let lo = Math.floor(lv), frac = lv - lo;
        let c0 = skyColorAt(lo / (LEVELS - 1)), c1 = skyColorAt(Math.min(LEVELS - 1, lo + 1) / (LEVELS - 1));
        for (let x = 0; x < w; x++) {
            let th = (BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
            put(x, y, frac > th ? c1 : c0);
        }
    }
    // 별
    srand(7);
    for (let k = 0; k < w * 0.35; k++) {
        let x = Math.floor(srnd() * w), y = Math.floor(srnd() * far * 0.5);
        let c = srnd() < 0.2 ? [200, 240, 235] : [150, 140, 190];
        put(x, y, c);
    }
    ctx.putImageData(img, 0, 0);

    // 큰 달 (푸른빛)과 작은 달 (붉은빛)
    let mx = Math.floor(w * 0.70), my = Math.floor(far * 0.24);
    drawDitherCircle(ctx, mx, my, 25, "#312852");
    drawDitherCircle(ctx, mx, my, 19, "#443c65");
    drawDitherCircle(ctx, mx, my, 15, "#655880");
    fillCircle(ctx, mx, my, 11, "#cfe9e3");
    fillCircle(ctx, mx + 3, my + 2, 9, "#b4d8d0");
    fillCircle(ctx, mx - 4, my - 3, 2, "#a3c9c1");
    fillCircle(ctx, mx + 4, my + 4, 3, "#9cc2ba");
    fillCircle(ctx, mx - 1, my + 5, 1, "#a3c9c1");
    let rx = Math.floor(w * 0.86), ry = Math.floor(far * 0.12);
    fillCircle(ctx, rx, ry, 4, "#d9735a");
    fillCircle(ctx, rx + 1, ry + 1, 3, "#b85a46");

    // 먼 산 (두 겹)
    for (let x = 0; x < w; x++) {
        let h1 = far - 40 - 16 * Math.sin(x * 0.031 + 1.0) - 9 * Math.sin(x * 0.083 + 2) - 4 * Math.sin(x * 0.21);
        ctx.fillStyle = "#2a1c38"; ctx.fillRect(x, Math.floor(h1), 1, far - Math.floor(h1));
        ctx.fillStyle = "#3e2a4c"; ctx.fillRect(x, Math.floor(h1), 1, 1);
    }
    // 떠 있는 섬
    drawFloatingIsland(ctx, Math.floor(w * 0.52), Math.floor(far * 0.40), 1);
    if (w > 300) drawFloatingIsland(ctx, Math.floor(w * 0.88), Math.floor(far * 0.52), 0.6);
    for (let x = 0; x < w; x++) {
        let h2 = far - 18 - 8 * Math.sin(x * 0.047 + 3) - 5 * Math.sin(x * 0.12 + 1) - 3 * Math.sin(x * 0.31);
        ctx.fillStyle = "#3a2340"; ctx.fillRect(x, Math.floor(h2), 1, far - Math.floor(h2));
        ctx.fillStyle = "#5a3550"; ctx.fillRect(x, Math.floor(h2), 1, 1);
    }
    // 먼 숲 실루엣
    srand(31);
    for (let x = 0; x < w; x += 3) {
        let th = 4 + Math.floor(srnd() * 6);
        ctx.fillStyle = "#2b2236";
        ctx.fillRect(x, far - th, 2, th);
        ctx.fillRect(x - 1, far - th + 2, 4, th - 2);
    }

    // ---- 땅: 대각선 깊이 띠 ----
    ctx.fillStyle = "#3c2c22"; ctx.fillRect(0, far, w, h - far);
    // 먼 쪽은 안개가 낀 것처럼 보랏빛을 섞는다 (디더링)
    for (let y = far; y < far + 14; y++) {
        let k = 1 - (y - far) / 14;
        for (let x = 0; x < w; x++) {
            if ((BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16 < k * 0.7) { ctx.fillStyle = "#3f2f3a"; ctx.fillRect(x, y, 1, 1); }
        }
    }
    // 지평선의 풀
    ctx.fillStyle = "#4e6b3a"; ctx.fillRect(0, far, w, 1);
    ctx.fillStyle = "#38522c"; ctx.fillRect(0, far + 1, w, 1);
    // 깊이 방향 바퀴 자국: 앞에서 뒤로 3:1 기울기
    for (let x0 = -DEPTH_DX; x0 < w; x0 += 28) {
        for (let y = far + 2; y < g; y++) {
            if ((y & 1) == 1) continue;
            let z = (g - y) / DEPTH_H;
            ctx.fillStyle = "#33251c";
            ctx.fillRect(Math.round(x0 + z * DEPTH_DX), y, 1, 1);
        }
    }
    // 띠의 맨 앞 가장자리와 그 앞쪽 흙
    ctx.fillStyle = "#4a382c"; ctx.fillRect(0, g, w, 1);
    ctx.fillStyle = "#2f2219"; ctx.fillRect(0, g + 1, w, h - g - 1);
    srand(99);
    for (let k = 0; k < w * 0.9; k++) {
        let x = Math.floor(srnd() * w), y = far + 3 + Math.floor(srnd() * (h - far - 3));
        ctx.fillStyle = srnd() < 0.5 ? "#4a382c" : "#2f2219";
        ctx.fillRect(x, y, 1 + Math.floor(srnd() * 2), 1);
    }
    // 돌멩이 (멀수록 작게)
    for (let k = 0; k < w * 0.07; k++) {
        let x = Math.floor(srnd() * w), y = far + 4 + Math.floor(srnd() * (g - far - 4));
        let big = (y > far + DEPTH_H / 2);
        ctx.fillStyle = "#5c4a3c"; ctx.fillRect(x, y, big ? 3 : 2, big ? 2 : 1);
        ctx.fillStyle = "#6e5b4a"; ctx.fillRect(x, y, big ? 2 : 1, 1);
    }
    // 풀 무더기 (띠 전체에 흩어짐)
    for (let k = 0; k < w * 0.22; k++) {
        let x = Math.floor(srnd() * w), y = far + 3 + Math.floor(srnd() * (g - far - 2));
        ctx.fillStyle = srnd() < 0.5 ? "#5e8446" : "#4e6b3a";
        ctx.fillRect(x, y - 1, 1, 1);
        if (srnd() < 0.4) ctx.fillRect(x + 1, y - 2, 1, 2);
    }

    // 앞쪽 흙: 세로 화면에서 정비창이 숨으면 보이는 땅 아래쪽.
    // 아래(카메라 쪽)로 갈수록 어두워지고, 돌과 풀은 가까울수록 크다.
    const fg = g + 3;
    if (h - fg > 8) {
        for (let y = fg; y < h; y++) {
            let k = (y - fg) / (h - fg);
            ctx.fillStyle = "#211812";
            for (let x = 0; x < w; x++) {
                if (k * 0.85 > (BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16) ctx.fillRect(x, y, 1, 1);
            }
        }
        srand(123);
        for (let k = 0; k < w * 0.06; k++) {
            let x = Math.floor(srnd() * w), y = fg + 2 + Math.floor(srnd() * (h - fg - 4));
            let s = 2 + Math.floor((y - fg) / (h - fg) * 5);           // 가까울수록 큰 돌
            ctx.fillStyle = "#1a120d"; ctx.fillRect(x, y + 1, s + 1, Math.ceil(s / 2));
            ctx.fillStyle = "#4a3a2e"; ctx.fillRect(x, y, s, Math.ceil(s / 2));
            ctx.fillStyle = "#6e5b4a"; ctx.fillRect(x, y, Math.ceil(s / 2), 1);
        }
        for (let k = 0; k < w * 0.12; k++) {
            let x = Math.floor(srnd() * w), y = fg + 3 + Math.floor(srnd() * (h - fg - 3));
            let tall = 2 + Math.floor((y - fg) / (h - fg) * 4);        // 가까울수록 긴 풀
            ctx.fillStyle = srnd() < 0.5 ? "#4e6b3a" : "#3c5530";
            ctx.fillRect(x, y - tall, 1, tall);
            ctx.fillRect(x + 2, y - tall + 1, 1, tall - 1);
            if (srnd() < 0.5) ctx.fillRect(x - 1, y - tall + 2, 1, tall - 2);
        }
    }

    buildPortal();
}

function fillCircle(ctx, cx, cy, r, color) {
    ctx.fillStyle = color;
    for (let y = -r; y <= r; y++) {
        let span = Math.floor(Math.sqrt(r * r - y * y) + 0.5);
        ctx.fillRect(cx - span, cy + y, span * 2 + 1, 1);
    }
}
function drawDitherCircle(ctx, cx, cy, r, color) {
    ctx.fillStyle = color;
    for (let y = -r; y <= r; y++) {
        for (let x = -r; x <= r; x++) {
            if (x * x + y * y <= r * r && ((x + y) & 1) == 0) ctx.fillRect(cx + x, cy + y, 1, 1);
        }
    }
}
function drawFloatingIsland(ctx, cx, cy, s) {
    let w = Math.floor(22 * s), hgt = Math.floor(10 * s);
    for (let y = 0; y < hgt; y++) {
        let half = Math.floor(w / 2 * (1 - y / hgt));
        ctx.fillStyle = y < 2 ? "#4b5f3e" : (y < 4 ? "#4a3a46" : "#3a2c3a");
        ctx.fillRect(cx - half, cy + y, half * 2, 1);
    }
    ctx.fillStyle = "#6a8a5a"; ctx.fillRect(cx - Math.floor(w / 2) + 1, cy, w - 2, 1);
    ctx.fillStyle = "#7fb7c8";
    ctx.fillRect(cx + Math.floor(w / 4), cy + 2, 1, hgt + 6);
    // 첨탑마다 작은 등불을 켠 부유 도시. TOWERS[i] = [가로 위치, 높이]
    const TOWERS = [[-7, 4], [-3, 9], [0, 15], [4, 6], [7, 10]];
    for (let i = 0; i < TOWERS.length; i++) {
        let tx = cx + Math.round(TOWERS[i][0] * s), th = Math.round(TOWERS[i][1] * s);
        ctx.fillStyle = "#241c39"; ctx.fillRect(tx - 1, cy - th, 3, th);
        ctx.fillStyle = "#593555"; ctx.fillRect(tx - 1, cy - th, 1, th);
        ctx.fillRect(tx, cy - th - 3, 1, 4);
        ctx.fillStyle = "#f5ac80"; ctx.fillRect(tx, cy - th + 1, 1, 2);
    }
    ctx.fillStyle = "#80f8dc"; ctx.fillRect(cx, cy - Math.round(15 * s) - 4, 1, 2);
}

// 포탈 고리와 룬
function buildPortal() {
    const rx = 30, ry = 46;
    portalCanvas = document.createElement("canvas");
    portalCanvas.width = rx * 2 + 9; portalCanvas.height = ry * 2 + 9;
    const ctx = portalCanvas.getContext("2d");
    const cx = rx + 4, cy = ry + 4;
    // 고리와 나선형 광채를 한 번만 그려 둔다.
    const ether = ["#fff6d3", "#7af9de", "#329db2", "#275787", "#2d396c", "#282257", "#201947"];
    for (let y = -cy; y <= cy; y++) {
        for (let x = -cx; x <= cx; x++) {
            let r = Math.hypot(x / rx, y / ry);
            let a = Math.atan2(y / ry, x / rx);
            let color;
            if (r > 1.07) continue;
            if (r > 1.045) color = "#e5a05a";
            else if (r > 1.02) color = "#522e41";
            else if (r > 0.948) color = Math.cos(a * 16) > 0.75 ? "#865048" : "#1b1b38";
            else if (r > 0.923) color = "#58e6dd";
            else if (r > 0.895) color = "#2a6191";
            else {
                let sh = Math.min(r * 14, 3.5 + 4 * (0.9 - r)) + Math.sin(3 * a + r * 10) * 0.8;
                let dither = BAYER4[(x & 3) + (y & 3) * 4] / 16;
                color = ether[clamp(Math.floor(sh + dither), 0, ether.length - 1)];
            }
            ctx.fillStyle = color;
            ctx.fillRect(cx + x, cy + y, 1, 1);
        }
    }
    for (let k = 0; k < 12; k++) {
        let a = k * Math.PI / 6;
        let x = cx + Math.round(rx * Math.cos(a)), y = cy + Math.round(ry * Math.sin(a));
        const n = k % 3 == 0 ? 4 : 3;
        for (let j = -n; j <= n; j++) {
            const half = Math.floor((n - Math.abs(j)) * 0.8);
            ctx.fillStyle = j < 0 ? "#ffdd86" : "#bc6943";
            ctx.fillRect(x - half, y + j, half * 2 + 1, 1);
        }
        ctx.fillStyle = "#30264b";
        ctx.fillRect(x - 1, y - 1, 3, 3);
    }
}

// ---------- 요새: 앞면 + 옆면 + 지붕, 세 면이 보이는 기울인 상자 ----------
function buildFortress(floors) {
    const bodyH = FOUND_H + floors * FLOOR_H;
    const H = bodyH + DEPTH_H + 28;                 // 지붕 위 굴뚝·깃대 자리 포함
    const W = FRONT_X1 + DEPTH_DX + 6;
    fortCanvas = document.createElement("canvas");
    fortCanvas.width = W; fortCanvas.height = H;
    const ctx = fortCanvas.getContext("2d");
    const base = H;                                  // 앞면 바닥 y
    const roofY = base - bodyH;                      // 앞면 꼭대기 y
    const FW = FRONT_X1 - FRONT_X0;                  // 앞면 너비
    function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }

    // 1) 옆면: 앞면 오른쪽 모서리에서 오른쪽 위로 기울어진 면. 한 칸 갈 때마다 3칸 올라간다
    for (let i = 0; i < DEPTH_DX; i++) {
        let up = i * 3, x = FRONT_X1 + i;
        R(x, roofY - up, 1, bodyH, "#36334a");
        R(x, base - up - FOUND_H, 1, FOUND_H, "#463f52");                 // 기초부 돌
        if (i % 4 == 2) R(x, base - up - FOUND_H + 6, 1, 1, "#2e2a38");
        for (let f = 0; f <= floors; f++) {                                // 층 경계 황동 띠
            let yb = base - FOUND_H - FLOOR_H * f - up;
            R(x, yb, 1, 1, f == 0 ? "#8c4d3b" : "#c98a4e");
            R(x, yb + 1, 1, 1, "#4a2c36");
            if (f < floors && i % 4 == 1) {                                 // 리벳
                R(x, yb - 4, 1, 1, "#6e6884");
                R(x, yb - FLOOR_H + 5, 1, 1, "#6e6884");
            }
        }
        R(x, roofY - up, 1, 1, "#8d84a0");                                 // 옆면 윗모서리
    }
    // 앞면과 옆면이 만나는 모서리의 그늘
    R(FRONT_X1, roofY, 1, bodyH, "#25222f");

    // 2) 지붕(윗면): 앞쪽 모서리에서 뒤로 갈수록 오른쪽으로 밀리는 평행사변형
    for (let k = 1; k <= DEPTH_H; k++) {
        let off = Math.floor(k / 3);
        R(FRONT_X0 + off, roofY - k, FW, 1, (k % 6 == 0) ? "#4f4862" : "#5c5472");
        R(FRONT_X0 + off, roofY - k, 1, 1, "#6a6282");
    }
    // 뒤쪽 난간
    R(FRONT_X0 + DEPTH_DX, roofY - DEPTH_H - 3, FW, 3, "#433c52");
    R(FRONT_X0 + DEPTH_DX, roofY - DEPTH_H - 3, FW, 1, "#7a7088");

    // 3) 굴뚝 (지붕 위, 깊이 0.5)
    for (let i = 0; i < CHIMNEYS.length; i++) {
        let lx = CHIMNEYS[i][0], z = CHIMNEYS[i][1], ch = CHIMNEYS[i][2];
        let cx = lx + Math.round(z * DEPTH_DX), cy = roofY - Math.round(z * DEPTH_H);
        R(cx, cy - ch, 6, ch, "#3a3d48");
        R(cx + 1, cy - ch, 1, ch, "#5d6270");
        R(cx - 1, cy - ch - 1, 8, 2, "#c9a227");
        R(cx - 1, cy - ch - 1, 8, 1, "#ffdc8b");
        R(cx, cy - ch + 4, 6, 1, "#a95639");
        R(cx, cy - 1, 6, 1, "#25222f");
    }
    // 깃대 (깃발은 매 프레임 그림)
    let fx = FLAG_AT[0] + Math.round(FLAG_AT[1] * DEPTH_DX), fyb = roofY - Math.round(FLAG_AT[1] * DEPTH_H);
    R(fx, fyb - 18, 1, 18, "#8b909d");
    R(fx, fyb - 19, 1, 1, "#c9a227");

    // 4) 옆면 쪽 성가퀴 (기울기를 따라)
    for (let j = 1; j < DEPTH_DX; j += 4) {
        let x = FRONT_X1 - 2 + j, y = roofY - j * 3 - 4;
        R(x, y, 3, 4, "#4f4860"); R(x, y, 3, 1, "#7a7088"); R(x + 2, y, 1, 4, "#2e2a38");
    }

    // 5) 앞면: 기초부
    let fy = base - FOUND_H;
    R(FRONT_X0, fy, FW, FOUND_H, "#585064");
    for (let row = 0; row < 4; row++) {
        let y = fy + row * 4;
        R(FRONT_X0, y, FW, 1, "#3d3646");
        for (let x = FRONT_X0 + (row % 2) * 4; x < FRONT_X1; x += 8) R(x, y, 1, 4, "#3d3646");
    }
    R(FRONT_X0, fy, FW, 2, "#8c4d3b"); R(FRONT_X0, fy, FW, 1, "#ffca77");
    R(8, fy + 3, 10, FOUND_H - 3, "#1c1420");                   // 정문
    R(9, fy + 2, 8, 1, "#1c1420");
    for (let x = 10; x < 18; x += 2) R(x, fy + 4, 1, FOUND_H - 4, "#4a4250");
    R(23, fy + 4, 13, 7, "#261d33");                            // 통풍구
    for (let x = 24; x < 36; x += 3) R(x, fy + 5, 1, 5, "#d37a45");
    R(38, fy + 3, 9, 8, "#2a2234");                             // 에테르 코어 창 자리 (빛은 매 프레임 그림)
    R(37, fy + 2, 11, 1, "#c9a227"); R(37, fy + 11, 11, 1, "#8d7019");
    R(FRONT_X0, fy + 12, FW, 2, "#332539");

    // 6) 앞면: 층마다 영웅 발코니 2개 (왼쪽, 오른쪽)와 황동 기둥 3개
    const BAYS = [6, 32];               // 발코니 왼쪽 끝 (너비 22)
    const PILLARS = [4, 29, 54];        // 양 끝 기둥과 가운데 기둥
    const PILLAR_W = [2, 3, 2];
    const BOLTS = [3, 6, 22, 26];
    for (let i = 0; i < floors; i++) {
        let y = base - FOUND_H - FLOOR_H * (i + 1);
        R(FRONT_X0, y, FW, FLOOR_H, "#48485c");
        R(FRONT_X0 - 1, y, FW + 1, 1, "#ffe1a1"); R(FRONT_X0, y + 1, FW, 1, "#b67343");
        R(FRONT_X0, y + 2, FW, 1, "#492736"); R(FRONT_X0, y + 3, FW, 1, "#30223a");
        for (let k = 0; k < BAYS.length; k++) {
            let x = BAYS[k];
            R(x, y + 4, 22, 23, "#1c1427");                     // 발코니 안쪽 (영웅이 잘 보이게 어둡게)
            R(x + 1, y + 8, 20, 17, "#302034");
            R(x + 2, y + 12, 18, 13, "#3c2437");
            R(x, y + 27, 22, 1, "#efb665"); R(x - 1, y + 28, 24, 2, "#754137");   // 난간
        }
        for (let p = 0; p < PILLARS.length; p++) {
            let x = PILLARS[p], w = PILLAR_W[p];
            R(x, y + 4, w, 24, "#713a35"); R(x, y + 4, 1, 24, "#d28148");
            for (let b = 0; b < BOLTS.length; b++) {
                R(x - 1, y + BOLTS[b], w + 2, 2, "#562d32"); R(x - 1, y + BOLTS[b], w + 2, 1, "#edb568");
            }
        }
        // 가운데 기둥의 계기창 (빛은 매 프레임 그림)
        R(29, y + 8, 3, 7, "#151327"); R(29, y + 7, 3, 1, "#d99154"); R(29, y + 15, 3, 1, "#f2ad58");
    }
    // 앞면 오른쪽 모서리 기둥 (옆면과의 경계를 또렷하게)
    R(FRONT_X1 - 1, roofY, 1, bodyH, "#6a5a6e");

    // 7) 앞쪽 성가퀴
    for (let x = FRONT_X0; x < FRONT_X1 - 3; x += 7) {
        R(x, roofY - 4, 5, 4, "#585064");
        R(x, roofY - 4, 5, 1, "#7a7088");
        R(x + 4, roofY - 4, 1, 4, "#3d3646");
    }

    // 8) 구리 배관 (앞면 왼쪽)
    let pipeTop = roofY - 4;
    R(1, pipeTop, 2, base - pipeTop - 2, "#b87333");
    R(1, pipeTop, 1, base - pipeTop - 2, "#d9935a");
    for (let y = pipeTop + 8; y < base - 4; y += 12) R(0, y, 4, 2, "#8a5524");

    fortCacheKey = "" + floors;
}

// ---------- 포대 그리기 ----------
// 공통 강철, 개틀링 황동, 박격포 청동, 야포와 코일의 에테르 순서. 점은 투명.
const GUN_COLORS = {
    k: "#21192c", s: "#595974", m: "#8993ab", l: "#bdc9d6", w: "#eef3eb",
    b: "#a46929", g: "#e3a52f", y: "#ffda59", h: "#fff19c",
    r: "#944832", o: "#dc6734", t: "#ff9846", p: "#ffca84",
    d: "#247585", c: "#2cc6bc", a: "#65f0da", e: "#c3fff5"
};
const GUN_BASE = [
    ".wlllllm.",
    "lmkkkkkls",
    "lmsssssms",
    "wmskkksls",
    "lmsssssms",
    "sskkkkkss",
    "mlllllllm"
];
// 축 덮개도 포신과 같은 계열로 칠해 축소 화면에서 종류를 구분한다.
const GUN_HUB = {
    gatling:  [".hhy.", "hyyyg", "yybgg", "gyggb", ".bbb."],
    mortar:   [".ppt.", "pttto", "ttrto", "otoor", ".rrr."],
    fieldgun: [".aac.", "acccd", "ccsdd", "dcccd", ".ddd."],
    coil:     [".sss.", "sllms", "smggs", "ssbss", ".sss."]
};
// 위에서 아래로 읽는 포신 단면. 대각선에서는 한 칸 더 써서 폭을 유지한다.
function gunSection(type, i, n, diagonal) {
    if (type === "gatling") {
        if (i === 3) return diagonal ? "hyygb" : "hygb";
        if (i === n - 2) return diagonal ? "hykgg" : "hykg";
        return diagonal ? "wlksl" : "lmkl";
    }
    // 야포는 포구와 약실의 청록 고리 사이로 가는 단일 포신을 드러낸다.
    if (i === n) return diagonal ? "accdd" : "accd";
    if (i === n - 1) return diagonal ? "eaacd" : "aacd";
    if (i === 4 || i === 5) return diagonal ? "aacd" : "acd";
    return diagonal ? "lms" : "lm";
}
const GUN_MORTAR = [
    "...ppt.",
    "..tkkkt",
    ".ptkkko",
    "ptottoo",
    "ttoorr.",
    "ltor...",
    "mmr....",
    "ss....."
];
const GUN_COIL = [
    "..aaa..",
    ".aeeac.",
    ".caacd.",
    ".hgggb.",
    "...s...",
    "phgggob",
    "..sms.."
];
// 매 프레임 도트를 다시 찍지 않고 사용한 각도와 반동 단계만 보관한다.
const GUN_CACHE = new Map();

function gunSprite(type, angle, recoil, small) {
    // 128등분이면 가장 긴 포신도 한 칸 이내에서 방향이 바뀐다.
    const direct = type === "gatling" || type === "fieldgun";
    const step = direct ? (Math.round(angle * 64 / Math.PI) & 127) : 0;
    const kick = type === "coil" ? 0 : Math.max(0, Math.min(2, Math.ceil(recoil * 2)));
    const key = type + "/" + step + "/" + kick + "/" + small;
    if (GUN_CACHE.has(key)) return GUN_CACHE.get(key);
    const b = makeBuf(33, 33);
    function stamp(x, y, rows) {
        for (let j = 0; j < rows.length; j++) {
            for (let i = 0; i < rows[j].length; i++) {
                const c = rows[j][i];
                if (c !== ".") bSet(b, 16 + x + i, 16 + y + j, GUN_COLORS[c]);
            }
        }
    }
    stamp(-4, -3, GUN_BASE);
    if (direct) {
        // 긴 축을 한 도트씩 훑어 비스듬히 쏠 때에도 총열 사이의 선을 유지한다.
        const rad = step * Math.PI / 64;
        const dx = Math.cos(rad), dy = Math.sin(rad);
        const vertical = Math.abs(dy) > Math.abs(dx);
        const axis = Math.max(Math.abs(dx), Math.abs(dy));
        const length = (type === "fieldgun" && !small ? 13 : 9) - kick;
        const n = Math.round(length * axis);
        for (let i = 0; i <= n; i++) {
            const x = Math.round(i * dx / axis), y = Math.round(i * dy / axis);
            const section = gunSection(type, i, n, axis < 0.86);
            for (let j = 0; j < section.length; j++) {
                const offset = j - (section.length >> 1);
                const bx = x - (vertical ? Math.sign(dy) * offset : 0);
                const by = y + (vertical ? 0 : offset);
                bSet(b, 16 + bx, 16 + by, GUN_COLORS[section[j]]);
            }
        }
    } else if (type === "mortar") {
        stamp(-1, -8 + kick, GUN_MORTAR);
    } else if (type === "coil") {
        stamp(-3, small ? -8 : -10, GUN_COIL);
    }
    stamp(-2, -2, GUN_HUB[type]);
    const img = bToCanvas(bOutline(b, GUN_COLORS.k), false);
    GUN_CACHE.set(key, img);
    return img;
}

function drawTurret(ctx, type, px, py, angle, recoil, t = 0) {
    ctx.drawImage(gunSprite(type, angle, recoil, false), px - 16, py - 16);
    if (type === "coil") {
        // 게임 시간 4초 주기. 캐시된 결정 위에만 밝은 청록색을 얹어 크기와 윤곽을 유지한다.
        ctx.save();
        ctx.globalAlpha *= 0.18 * (1 - Math.cos(t * Math.PI / 2));
        ctx.fillStyle = "#e0fff9";
        ctx.fillRect(px - 1, py - 10, 3, 1);
        ctx.fillRect(px - 2, py - 9, 5, 2);
        ctx.restore();
    }
}

function turretIconUrl(type) {
    const cv = document.createElement("canvas");
    cv.width = 16; cv.height = 14;
    // UI용은 야포 포신과 코일 기둥을 줄여 외곽선까지 넣는다.
    const x = type === "coil" ? 7 : type === "mortar" ? 6 : 5;
    const y = type === "coil" || type === "mortar" ? 9 : 8;
    // 수평인 두 줄 총열과 위로 기울인 단일 포신을 작은 크기에서도 구별한다.
    const angle = type === "gatling" ? 0 : -0.35;
    cv.getContext("2d").drawImage(gunSprite(type, angle, 0, true), x - 16, y - 16);
    return cv.toDataURL();
}

// ---------- 장면 전체 그리기 ----------
function drawScene(ctx, t) {
    const w = VIEW.w, h = VIEW.h, g = VIEW.ground;
    let shx = 0, shy = 0;
    if (B.shake > 0.05 && S.settings.shake) {
        shx = Math.round(rand(-1, 1) * B.shake); shy = Math.round(rand(-1, 1) * B.shake);
    }
    ctx.save();
    ctx.translate(shx, shy);

    ctx.drawImage(bgCanvas, 0, 0);
    drawClouds(ctx, t);
    drawTwinkles(ctx, t);
    drawPortal(ctx, t);

    // 요새: 도트 그림이 있으면 그것, 없으면 코드로 그린 예전 성
    if (fortArtReady()) drawFortressArt(ctx, t);
    else {
        if (fortCacheKey != "" + S.floors) buildFortress(S.floors);
        ctx.drawImage(fortCanvas, FORT_X, g - fortCanvas.height);
        drawFortressLive(ctx, t);
    }

    // 왼쪽 칸에서 날아오는 발사선이 옆 영웅의 얼굴을 덮지 않게 한다.
    drawLines(ctx, true);
    drawProjectiles(ctx, t, true);
    // 영웅 (앞면 발코니)
    for (let i = 0; i < HERO_ORDER.length; i++) drawHero(ctx, HERO_ORDER[i], i, t);

    // 포대 (옆면). 뒤쪽 칸부터 그려야 앞쪽 칸이 위에 겹친다
    for (let f = 0; f < S.floors; f++) {
        for (let s = SLOTS_PER_FLOOR - 1; s >= 0; s--) {
            let type = S.slots[f][s];
            if (!type) {
                let m = mountPos(f, s);
                ctx.fillStyle = "#25222f"; ctx.fillRect(m.x + 1, m.y + 1, 4, 5);
                ctx.fillStyle = "#6e6884"; ctx.fillRect(m.x + 1, m.y + 1, 4, 1);
                continue;
            }
            let p = turretPivot(f, s);
            let st = B.turretState[f][s];
            drawTurret(ctx, type, p.x, p.y, st.angle, st.recoil, t);
        }
    }

    // 세레스의 수호 결계
    if (B.barrierT > 0) drawBarrier(ctx, t);

    // 마물: 먼 것(깊이가 큰 것)부터 그린다
    let list = B.enemies.slice();
    list.sort(function (a, b) { return (b.z - a.z) || (a.alt - b.alt); });
    for (let i = 0; i < list.length; i++) drawEnemyShadow(ctx, list[i]);
    for (let i = 0; i < list.length; i++) drawEnemy(ctx, list[i], t);

    drawProjectiles(ctx, t);
    drawLines(ctx);
    drawParticles(ctx);
    drawTexts(ctx);

    ctx.restore();

    // 과압 연사 중: 화면 가장자리 증기
    if (B.overdriveT > 0) {
        ctx.fillStyle = "#e8e2d4";
        for (let k = 0; k < 14; k++) {
            let y = Math.floor((k * 37 + t * 40) % h);
            ctx.fillRect(0, y, 1 + (k % 2), 1);
            ctx.fillRect(w - 2, (y + 50) % h, 1 + (k % 2), 1);
        }
    }
}

// 수호 결계: 요새를 덮는 반원 돔을 도트로 찍는다. 끝나기 1초 전부터 깜빡인다.
function drawBarrier(ctx, t) {
    const bottom = VIEW.ground;
    const top = fortTopY() - 6;
    const cx = Math.floor((FORT_X + FORT_RIGHT + DEPTH_DX) / 2);
    const rx = Math.floor((FORT_RIGHT + DEPTH_DX - FORT_X) / 2) + 10;
    const ry = bottom - top;
    if (B.barrierT < 1 && Math.floor(t * 10) % 2 == 0) return;
    const n = Math.floor((rx + ry) * 2);
    for (let k = 0; k <= n; k++) {
        const a = Math.PI * k / n;
        const x = Math.round(cx + rx * Math.cos(a));
        const y = Math.round(bottom - ry * Math.sin(a));
        // 테두리를 따라 밝은 점이 흘러간다
        const lit = ((k + Math.floor(t * 30)) % 12) < 2;
        ctx.fillStyle = lit ? "#e0fffb" : "#58f1d8";
        ctx.fillRect(x, y, 1, 1);
    }
    // 안쪽은 아주 옅게 칠한다
    ctx.save();
    ctx.globalAlpha = 0.10 + 0.04 * Math.sin(t * 6);
    ctx.fillStyle = "#58f1d8";
    ctx.beginPath();
    ctx.ellipse(cx, bottom, rx - 1, ry - 1, 0, Math.PI, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
}

let clouds = null;
function drawClouds(ctx, t) {
    if (!clouds) {
        clouds = [];
        srand(5);
        for (let k = 0; k < 4; k++) clouds.push({ x: srnd() * 400, y: 18 + srnd() * 46, w: 18 + Math.floor(srnd() * 22), sp: 1.5 + srnd() * 2 });
    }
    for (let k = 0; k < clouds.length; k++) {
        let c = clouds[k];
        let x = Math.floor(((c.x + t * c.sp) % (VIEW.w + 60)) - 40);
        let y = Math.floor(c.y);
        ctx.fillStyle = "#5a3556";
        ctx.fillRect(x, y + 2, c.w, 3);
        ctx.fillRect(x + 4, y, c.w - 10, 2);
        ctx.fillStyle = "#74415e";
        ctx.fillRect(x + 5, y, c.w - 14, 1);
        ctx.fillRect(x + 2, y + 2, c.w - 6, 1);
    }
}

function drawTwinkles(ctx, t) {
    srand(11);
    for (let k = 0; k < 10; k++) {
        let x = Math.floor(srnd() * VIEW.w), y = Math.floor(srnd() * (VIEW.ground - DEPTH_H) * 0.45);
        let ph = srnd() * 6;
        if (Math.sin(t * 2 + ph) > 0.6) {
            ctx.fillStyle = "#e0fffb";
            ctx.fillRect(x, y, 1, 1);
            ctx.fillStyle = "#8fbfc0";
            ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x, y + 1, 1, 1);
        }
    }
}

function drawPortal(ctx, t) {
    let c = portalCenter();
    const rx = 30, ry = 46;
    ctx.drawImage(portalCanvas, c.x - rx - 4, c.y - ry - 4);
    // 소용돌이
    for (let k = 0; k < 90; k++) {
        let r = (k / 90);
        let a = (k % 3) * 2.094 + r * 6.7 + t * (1.6 - r) * 1.6;
        let x = Math.round(c.x + Math.cos(a) * (rx - 3) * r);
        let y = Math.round(c.y + Math.sin(a) * (ry - 3) * r);
        let col = (k % 3 == 0) ? "#4fd1c5" : ((k % 3 == 1) ? "#7a4fd1" : "#2c1c4c");
        if (k % 11 == 0) col = "#e0fffb";
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
    }
    // 고리 룬
    for (let k = 0; k < 12; k++) {
        let a = k / 12 * Math.PI * 2;
        let on = Math.sin(t * 2 + k) > 0;
        ctx.fillStyle = on ? "#7fe6dc" : "#2e9a8f";
        ctx.fillRect(Math.round(c.x + Math.cos(a) * rx), Math.round(c.y + Math.sin(a) * ry) - 1, 1, 3);
    }
}

// 도트 그림 요새 + 살아 있는 부분 (깃발, 가스등, 보석, 균열)
function drawFortressArt(ctx, t) {
    const img = FORT_IMG[S.floors];
    const M = fortArtMeta();
    const ox = fortCellX(), oy = fortCellY();
    if (M.flag) {
        // 깃발 사각형만 빼고 그린 뒤(even-odd 잘라내기), 깃발은 세로줄마다 흔들어서 따로 그린다
        const F = M.flag;
        ctx.save();
        ctx.beginPath();
        ctx.rect(ox, oy, FORT_ART_W, FORT_ART_H);
        ctx.rect(ox + F[0], oy + F[1], F[2], F[3]);
        ctx.clip("evenodd");
        ctx.drawImage(img, ox, oy);
        ctx.restore();
        for (let k = 0; k < F[2]; k++) {
            let amp = Math.min(1, k / 5);                       // 깃대 쪽은 덜 흔들린다
            let wave = Math.round(Math.sin(t * 5 - k * 0.6) * amp);
            ctx.drawImage(img, F[0] + k, F[1], 1, F[3], ox + F[0] + k, oy + F[1] + wave, 1, F[3]);
        }
    } else {
        ctx.drawImage(img, ox, oy);
    }
    // 가스등: 등마다 박자가 달라서 가끔 하나씩 어두워진다
    ctx.fillStyle = "#db7740";
    for (let i = 0; i < M.lamps.length; i++) {
        let L = M.lamps[i];
        let n = Math.sin(t * 1.7 + i * 2.3) + 0.6 * Math.sin(t * 4.3 + i * 1.1);
        if (n > 1.15) ctx.fillRect(ox + L[0] - 1, oy + L[1], 2, 3);
    }
    // 에테르 보석: 천천히 맥동
    if (M.gems.length > 0 && Math.sin(t * 2.4) < -0.2) {
        ctx.fillStyle = "#26929e";
        for (let i = 0; i < M.gems.length; i++) ctx.fillRect(ox + M.gems[i][0], oy + M.gems[i][1], 1, 1);
    }
    drawFortressCracks(ctx);
}

// 피해 표시: 체력이 낮으면 층마다 금이 간다 (가운데 기둥과 오른쪽 발코니)
function drawFortressCracks(ctx) {
    let ratio = B.fortHp / B.fortMax;
    if (ratio >= 0.5) return;
    ctx.fillStyle = "#1c1420";
    for (let i = 0; i < S.floors; i++) {
        let top = floorTop(i);
        ctx.fillRect(FORT_X + 30, top + 2, 1, 4); ctx.fillRect(FORT_X + 31, top + 5, 1, 3); ctx.fillRect(FORT_X + 30, top + 8, 1, 2);
        if (ratio < 0.25) { ctx.fillRect(FORT_X + 48, top + 12, 1, 5); ctx.fillRect(FORT_X + 49, top + 16, 1, 3); }
    }
}

function drawFortressLive(ctx, t) {
    const g = VIEW.ground;
    // 에테르 코어 빛
    let pulse = 0.5 + 0.5 * Math.sin(t * 3);
    let cx = FORT_X + 38, cy = g - FOUND_H + 3;
    ctx.fillStyle = "#1f6d66"; ctx.fillRect(cx, cy, 9, 8);
    ctx.fillStyle = pulse > 0.5 ? "#7fe6dc" : "#4fd1c5"; ctx.fillRect(cx + 2, cy + 2, 5, 4);
    ctx.fillStyle = "#e0fffb"; ctx.fillRect(cx + 3, cy + 3, 2, 1);
    // 층마다 가운데 기둥의 계기창 빛과 작은 기어 (층마다 반대로 돈다)
    for (let i = 0; i < S.floors; i++) {
        let top = floorTop(i);
        ctx.fillStyle = (Math.sin(t * 2 + i) > 0) ? "#4fd1c5" : "#2e9a8f";
        ctx.fillRect(FORT_X + 30, top + 9, 1, 5);
        let gx = FORT_X + 30, gy = top + 20;
        fillCircle(ctx, gx, gy, 2, "#ab653e");
        ctx.fillStyle = "#e7a959";
        for (let k = 0; k < 6; k++) {
            let a = t * (i % 2 ? -1 : 1) + k * Math.PI / 3;
            ctx.fillRect(gx + Math.round(3 * Math.cos(a)), gy + Math.round(3 * Math.sin(a)), 1, 1);
        }
        ctx.fillStyle = "#ffdc92"; ctx.fillRect(gx, gy, 1, 1);
    }
    // 깃발 (지붕 뒤쪽 깃대)
    let fp = deckScreen(FLAG_AT[0], FLAG_AT[1]);
    let fx = fp.x + 1, fy = fp.y - 18;
    for (let k = 0; k < 10; k++) {
        let wave = Math.round(Math.sin(t * 5 - k * 0.6) * 1);
        ctx.fillStyle = (k < 2) ? "#c9a227" : "#2a7f78";
        ctx.fillRect(fx + k, fy + wave, 1, 6);
        ctx.fillStyle = "#4fd1c5";
        if (k > 3 && k < 7) ctx.fillRect(fx + k, fy + 2 + wave, 1, 2);
    }
    drawFortressCracks(ctx);
}

// 26도트 발코니 중앙에 정렬한다. 도구와 시전 효과만 움직여 원본의 도트 선을 유지한다.
function drawHero(ctx, id, i, t) {
    if (!heroDeployed(id)) return;
    let hs = S.heroes[id];
    let p = heroPos(hs.floor, hs.slot);
    let atk = B.heroAtkAnim[id] > 0;
    let bob = Math.floor(t * 2 + i) % 2;
    const unit = atk ? SPR.attackUnit[id] : SPR.unit[id];
    const x = p.x + (atk ? 1 : 0), y = p.y - 26 + (atk ? 0 : bob);
    ctx.drawImage(unit, x, y);
    function dot(dx, dy, w, h, color) {
        ctx.fillStyle = color;
        ctx.fillRect(x + dx, y + dy, w, h);
    }
    const glow = Math.floor(t * 4) % 2 == 0;
    if (id == "engineer" && glow) dot(14, 5, 1, 1, "#ffffff");
    if (id == "alchemist" && !atk) {
        dot(24, glow ? 11 : 12, 1, 1, "#caff85");
        if (glow) dot(22, 13, 1, 1, "#7cf0a4");
    }
    if (!atk || !HERO_SHOT_ORIGIN[id]) return;
    const { x: hx, y: hy } = HERO_SHOT_ORIGIN[id];
    if (id == "engineer") {
        dot(hx - 2, hy, 5, 1, "#7cf0df");
        dot(hx, hy - 2, 1, 5, "#fff8bc");
        dot(hx - 1, hy, 3, 1, "#fff8bc");
    } else if (id == "gunner" || id == "quartermaster") {
        dot(hx, hy - 1, 1, 3, "#fff3c4");
        dot(hx + 1, hy, 1, 1, "#ffe9a8");
        if (id == "gunner") {
            dot(hx, hy - 2, 1, 1, "#ff914d");
            dot(hx, hy + 2, 1, 1, "#ff914d");
        }
    } else if (id == "warden") {
        dot(hx - 2, hy, 5, 1, "#58f1d8");
        dot(hx, hy - 2, 1, 5, "#58f1d8");
        dot(hx - 1, hy, 3, 1, "#e0fffb");
        dot(hx, hy - 1, 1, 3, "#e0fffb");
    } else if (id == "alchemist") {
        // 투척 순간에 보이는 빈손
        dot(18, 17, 4, 4, "#211d2a");
        dot(21, 16, 3, 3, "#211d2a");
        dot(18, 18, 2, 2, "#a56383");
        dot(19, 18, 1, 2, "#eabb70");
        dot(20, 18, 2, 1, "#ffe4c7");
        dot(20, 19, 1, 1, "#f0a58d");
        dot(21, 17, 2, 1, "#ffe4c7");
    }
}

// 발밑 그림자: 깊이감의 핵심. 땅 위(alt = 0) 자기 깊이 위치에 그린다
function drawEnemyShadow(ctx, e) {
    if (e.under) return;
    let x = Math.round(projX(e.x, e.z)), y = Math.round(projY(e.z, 0));
    let sw = Math.max(4, Math.floor(e.w * (e.def.air ? 0.5 : 0.75)));
    let sx = x + Math.floor((e.w - sw) / 2);
    ctx.fillStyle = "#241a14";
    ctx.fillRect(sx + 1, y, sw - 2, 1);
    ctx.fillRect(sx, y - 1, sw, 1);
    // 바위트롤 족장: 피해 감소 오라가 닿는 범위를 땅에 점선 고리로 보여 준다
    if (e.def.guardAura) {
        let r = e.def.guardAura.r, cx = e.x + e.w / 2;
        ctx.fillStyle = "rgba(255, 226, 140, 0.8)";
        for (let k = 0; k < 40; k++) {
            let a = k / 40 * Math.PI * 2 + (performance.now() / 1600);
            let wz = e.z + Math.sin(a) * r / DEPTH_WORLD;
            if (wz < 0 || wz > 1) continue;
            ctx.fillRect(Math.round(projX(cx + Math.cos(a) * r, wz)), Math.round(projY(wz, 0)), 2, 1);
        }
    }
}

function drawEnemy(ctx, e, t) {
    // 땅속의 땅굴 벌레: 움직이는 흙더미만 보인다
    if (e.under) {
        let gx = Math.round(projX(e.x + e.w / 2, e.z)), gy = Math.round(projY(e.z, 0));
        let bump = (Math.floor(t * 8 + e.id) % 2);
        ctx.fillStyle = "#2a1c14"; ctx.fillRect(gx - 6, gy, 13, 1);              // 갈라진 땅
        ctx.fillStyle = "#6b5440"; ctx.fillRect(gx - 5, gy - 2 - bump, 11, 2 + bump);
        ctx.fillStyle = "#a08868"; ctx.fillRect(gx - 3, gy - 3 - bump, 7, 1);
        ctx.fillStyle = "#c8b090"; ctx.fillRect(gx - 1, gy - 4 - bump, 2, 1);
        return;
    }
    let frames = SPR.enemy[e.type];
    // 보스와 정예는 걸음 한 주기 동안 여러 자세를 재생한다.
    const rate = e.def.boss || e.def.elite ? 2 : 1;
    let fi = Math.floor(e.anim * rate) % frames.length;
    let fr = frames[fi];
    let x = Math.round(projX(e.x, e.z)), y = Math.round(projY(e.z, e.alt) - fr.h);
    if (e.def.air) y += Math.round(Math.sin(t * 3 + e.id) * 1.5);
    // 먼 쪽 절반은 살짝 어둡게
    let img = e.flash > 0 ? fr.flash : (e.z > 0.5 ? fr.dim : fr.img);
    let fade = (e.bornT != undefined) ? Math.min(1, (B.waveTime - e.bornT) / 0.4) : 1;
    if (fade < 1) ctx.globalAlpha = Math.max(0, fade);
    ctx.drawImage(img, x, y);
    ctx.globalAlpha = 1;
    // 둔화 표시
    if (e.slowT > 0) {
        ctx.fillStyle = "#7bd389";
        ctx.fillRect(x + 2, y - 1, 1, 1); ctx.fillRect(x + fr.w - 3, y + 1, 1, 1);
    }
    // 체력바
    const showHp = e.hp < e.maxHp && !e.def.boss;
    if (showHp) {
        let bw = Math.max(8, Math.floor(fr.w * 0.7));
        let bx = x + Math.floor((fr.w - bw) / 2), by = y - 3;
        ctx.fillStyle = "#120c08"; ctx.fillRect(bx - 1, by - 1, bw + 2, 3);
        ctx.fillStyle = "#5a1c1c"; ctx.fillRect(bx, by, bw, 1);
        ctx.fillStyle = "#e0553a"; ctx.fillRect(bx, by, Math.max(1, Math.round(bw * e.hp / e.maxHp)), 1);
    }
    // 부대 표시 ×N
    if (e.squad > 1) {
        // 분할 화면에서는 숫자의 채도를 낮추고 체력바가 없으면 빈 줄을 줄인다.
        const compact = VIEW.split && !e.def.boss;
        const labelY = y - (compact && !showHp ? 7 : 9);
        const labelColor = compact ? (e.z > 0.5 ? "#bc9e70" : "#d9ba81") : "#ffd23a";
        drawPixelText(ctx, "x" + shortNum(e.squad), x + fr.w / 2, labelY, labelColor);
    }
}

function drawProjectiles(ctx, t, behindHeroes = false) {
    for (let i = 0; i < B.projectiles.length; i++) {
        let p = B.projectiles[i];
        // 던진 병이 발코니를 벗어날 때까지 옆 영웅의 뒤로 보낸다.
        const behind = p.kind == "flask" &&
            p.sx + FLASK_FRAME.x - HERO_SHOT_ORIGIN.alchemist.x < FORT_X + HERO_X[1] + 27;
        if (behind !== behindHeroes) continue;
        if (p.kind == "barrage" && p.delay > 0) continue;
        let x = Math.round(p.sx), y = Math.round(p.sy);
        if (p.kind == "mortar") {
            ctx.fillStyle = "#2a2420"; ctx.fillRect(x - 1, y - 1, 3, 3);
            ctx.fillStyle = "#ffb347"; ctx.fillRect(x, y - 2, 1, 1);
        } else if (p.kind == "shell") {
            ctx.fillStyle = "#4fd1c5"; ctx.fillRect(x - 6, y, 6, 1);
            ctx.fillStyle = "#e0fffb"; ctx.fillRect(x - 1, y - 1, 3, 3);
        } else if (p.kind == "flask") {
            const f = FLASK_FRAME, origin = HERO_SHOT_ORIGIN.alchemist;
            ctx.drawImage(SPR.unit.alchemist, f.x, f.y, f.w, f.h,
                x + f.x - origin.x, y + f.y - origin.y, f.w, f.h);
        } else if (p.kind == "fireball" && p.sting) {
            // 독침 말벌의 침
            ctx.fillStyle = "#2a2010"; ctx.fillRect(x, y, 3, 1);
            ctx.fillStyle = "#f0d040"; ctx.fillRect(x - 1, y, 1, 1);
        } else if (p.kind == "fireball" && p.acid) {
            // 늪 히드라의 산성 침
            ctx.fillStyle = "#2f6b3a"; ctx.fillRect(x - 1, y - 1, 3, 3);
            ctx.fillStyle = "#9ad14b"; ctx.fillRect(x, y - 1, 1, 2);
            ctx.fillStyle = "#e2ffb0"; ctx.fillRect(x, y, 1, 1);
        } else if (p.kind == "fireball") {
            let big = p.big ? 2 : 1;
            ctx.fillStyle = "#c0392b"; ctx.fillRect(x - big, y - big, 2 * big + 1, 2 * big + 1);
            ctx.fillStyle = "#ffb347"; ctx.fillRect(x - big + 1, y - big + 1, 2 * big - 1, 2 * big - 1);
            ctx.fillStyle = "#fff3c4"; ctx.fillRect(x, y, 1, 1);
        } else if (p.kind == "barrage") {
            ctx.fillStyle = "#9aa6b2"; ctx.fillRect(x - 1, y - 2, 2, 4);
            ctx.fillStyle = "#ffb347"; ctx.fillRect(x - 1, y - 4, 2, 2);
            ctx.fillStyle = "#fff3c4"; ctx.fillRect(x - 1, y - 5, 1, 1);
        }
    }
}

function drawLines(ctx, behindHeroes = false) {
    for (let i = 0; i < B.lines.length; i++) {
        let L = B.lines[i];
        if (L.behindHeroes !== behindHeroes) continue;
        ctx.fillStyle = L.color;
        if (L.jag) {
            // 번개: 들쭉날쭉한 선
            let n = Math.max(2, Math.floor(Math.hypot(L.x1 - L.x0, L.y1 - L.y0) / 5));
            let px = L.x0, py = L.y0;
            for (let k = 1; k <= n; k++) {
                let tt = k / n;
                let nx = L.x0 + (L.x1 - L.x0) * tt + (k < n ? L.jag[k % L.jag.length] : 0);
                let ny = L.y0 + (L.y1 - L.y0) * tt + (k < n ? L.jag[(k + 3) % L.jag.length] : 0);
                pixelLine(ctx, px, py, nx, ny);
                px = nx; py = ny;
            }
        } else {
            pixelLine(ctx, L.x0, L.y0, L.x1, L.y1);
        }
    }
}

function pixelLine(ctx, x0, y0, x1, y1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    let sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, guard = 0;
    while (guard++ < 2000) {
        ctx.fillRect(x0, y0, 1, 1);
        if (x0 == x1 && y0 == y1) break;
        let e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
    }
}

function drawParticles(ctx) {
    for (let i = 0; i < B.particles.length; i++) {
        let p = B.particles[i];
        let k = p.life / p.max;
        if (p.kind == "ring") {
            // 땅 위 폭발 고리: 깊이 띠의 기울기만큼 납작하게
            let r = Math.round(p.size * (1 - k) + 1);
            ctx.fillStyle = p.color;
            for (let a = 0; a < 16; a++) {
                let an = a / 16 * Math.PI * 2;
                ctx.fillRect(Math.round(p.x + Math.cos(an) * r), Math.round(p.y + Math.sin(an) * r * 0.45), 1, 1);
            }
            continue;
        }
        if (p.kind == "flash") {
            let r = Math.round(p.size * k);
            ctx.fillStyle = p.color;
            ctx.fillRect(Math.round(p.x - r), Math.round(p.y - r), r * 2 + 1, r * 2 + 1);
            continue;
        }
        let s = p.size;
        if (p.kind == "smoke") s = Math.max(1, Math.round(p.size * (0.5 + (1 - k))));
        ctx.fillStyle = (p.color2 && k < 0.5) ? p.color2 : p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s);
    }
}

function drawTexts(ctx) {
    for (let i = 0; i < B.texts.length; i++) {
        let tx = B.texts[i];
        drawPixelText(ctx, tx.s, tx.x, tx.y, tx.color);
    }
}
