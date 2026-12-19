// ================================================================
//  main.js — 시작과 메인 루프
//
//  C 게임의 main() { init(); while (running) { update(); draw(); } } 와 같은 구조다.
//  브라우저에서는 while 대신 requestAnimationFrame 이 화면 갱신마다 frame() 을 불러 준다.
// ================================================================

const STEP = 1 / 60;          // 전투 계산 간격 (초)
const BASE_LOGICAL_H = 196;   // 전장 도트 해상도의 기준 세로 크기
const PANEL_ROW_FRAC = 0.4;    // 세로 화면에서 정비창이 덮는 전장 아래쪽 비율 (index.html 의 1.5fr : 1fr)

let ctx = null;
let lastTime = 0;
let simAcc = 0;
let hudTimer = 0, tabTimer = 0, saveTimer = 0;
let gameTime = 0;

// 창 크기가 바뀌면 도트 해상도와 확대 배율을 다시 계산한다
function resizeView() {
    const field = EL["field"];
    const dpr = window.devicePixelRatio || 1;
    let pw = Math.max(1, Math.floor(field.clientWidth * dpr));
    let ph = Math.max(1, Math.floor(field.clientHeight * dpr));
    // 전장은 정비창 뒤까지 화면 전체를 쓰고, 땅은 늘 맨 아래에 있다.
    // 세로 화면의 배율은 정비창이 덮지 않는 위 60%를 기준으로 잡아서, 전장 폭이 예전보다 좁아지지 않게 한다.
    let wide = window.matchMedia("(min-aspect-ratio: 7/5)").matches;
    VIEW.split = !wide;
    let open = wide ? 1 : 1 - PANEL_ROW_FRAC;
    let scale = Math.max(1, Math.floor(ph * open / BASE_LOGICAL_H));
    let lw = Math.floor(pw / scale), lh = Math.floor(ph / scale);
    let ground = lh - 12;                               // 깊이 띠의 맨 앞 땅 선
    if (lw == VIEW.w && lh == VIEW.h && scale == VIEW.scale && ground == VIEW.ground) return;

    let oldGround = VIEW.ground;
    VIEW.w = lw; VIEW.h = lh; VIEW.scale = scale;
    VIEW.ground = ground;
    // 이미 있는 적과 이펙트도 새 땅 높이에 맞춰 옮긴다
    let dy = VIEW.ground - oldGround;
    if (B && dy != 0) {
        // 마물은 '세계 좌표(x, 깊이 z)'로 저장되어 있어서 옮길 필요가 없다
        for (let i = 0; i < B.projectiles.length; i++) {
            let p = B.projectiles[i];
            if (p.sy != undefined) p.sy += dy;
            if (p.sty != undefined) p.sty += dy;
        }
        for (let i = 0; i < B.particles.length; i++) {
            B.particles[i].y += dy;
            if (B.particles[i].floorY != undefined) B.particles[i].floorY += dy;
        }
        B.lines = []; B.texts = [];
    }
    const cv = EL["cv"];
    cv.width = lw; cv.height = lh;
    cv.style.width = (lw * scale / dpr) + "px";
    cv.style.height = (lh * scale / dpr) + "px";
    ctx = cv.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    buildBackground();
    fortCacheKey = "";
}

// 생산 시설. 무한 방어는 실제 시간 기준 (배속과 무관, 꺼둔 동안에도),
// 캠페인은 전투 중인 시간만 (라운드 사이에 기다려서 자원을 모으지 못하게)
function produce(dt) {
    S.ether += engineEtherRate(S.fac.engine) * dt;
    S.steel += factorySteelRate(S.fac.factory) * dt * (MODE == "camp" ? CAMP_FACTORY_MULT : 1);
}

// 꺼둔 동안의 보상 (무한 방어만)
function applyOffline(sec) {
    if (MODE != "inf") return;
    sec = Math.min(sec, OFFLINE_MAX_SEC);
    if (sec < 60) return;
    let gains = {
        ether: engineEtherRate(S.fac.engine) * sec * 0.5,
        steel: factorySteelRate(S.fac.factory) * sec,
        gold: (S.lastWaveGoldPerSec || 0) * sec * OFFLINE_GOLD_EFFICIENCY
    };
    S.ether += gains.ether; S.steel += gains.steel; S.gold += gains.gold;
    storeSaveData(S);
    showOfflinePopup(sec, gains);
}

function frame(now) {
    let realDt = Math.min(0.25, (now - lastTime) / 1000);
    lastTime = now;
    if (realDt < 0) realDt = 0;

    S.stats.playSec += realDt;
    if (MODE == "camp") C.stats.playSec += realDt;
    else produce(realDt);
    updateStory(realDt);

    if (!B.paused) {
        simAcc += realDt * S.settings.speed;
        let steps = 0;
        while (simAcc >= STEP && steps < 12) {
            if (MODE == "camp" && B.phase == "fight") produce(STEP);
            updateBattle(STEP);
            gameTime += STEP;
            simAcc -= STEP;
            steps++;
        }
        if (steps >= 12) simAcc = 0;
    }

    drawScene(ctx, gameTime);

    hudTimer += realDt; tabTimer += realDt; saveTimer += realDt;
    if (hudTimer > 0.1) { hudTimer = 0; updateHUD(); }
    if (tabTimer > 0.4) { tabTimer = 0; refreshTab(false); }
    if (saveTimer > 10) { saveTimer = 0; saveGame(); }

    requestAnimationFrame(frame);
}

// 모드가 정해지고 S 가 준비되면 불린다 (mode.js)
function startGame() {
    hideScreen();
    loadFortressArt(S.fortress || 0);
    initUI();
    checkHeroJoins(true);
    autoPlaceHeroes();
    initBattle();
    resizeView();

    window.addEventListener("resize", resizeView);
    if (window.ResizeObserver) new ResizeObserver(resizeView).observe(EL["field"]);

    // 앱이 가려지면 저장, 다시 보이면 꺼둔 시간만큼 보상 (무한 방어만)
    document.addEventListener("visibilitychange", function () {
        if (document.hidden) saveGame();
        else {
            if (MODE == "inf") {
                let away = (Date.now() - S.lastSeen) / 1000;
                if (away >= 60) applyOffline(away);
            }
            lastTime = performance.now();
        }
    });
    window.addEventListener("pagehide", function () { saveGame(); });

    updateHUD();
    lastTime = performance.now();
    requestAnimationFrame(frame);
}

function main() {
    buildSprites();
    initScreens();
    bootGame();
}

window.addEventListener("load", main);
