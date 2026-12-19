// ================================================================
//  mode.js — 게임 모드 (무한 방어 / 작전 캠페인)와 시작 화면
//
//  두 모드는 세이브가 완전히 따로다.
//    무한 방어  : S = 무한 방어 세이브 (localStorage "brigade_save_v1")
//    작전 캠페인: C = 캠페인 세이브 ("brigade_campaign_v1"), S = C.run.state (진행 중인 작전의 상태)
//  전투 코드(battle.js)는 늘 S 만 보고, 모드마다 다른 규칙은 아래 함수들에 물어본다.
//
//  모드를 바꿀 때는 저장하고 페이지를 다시 읽는다 (상태를 깨끗하게 비우는 가장 쉬운 방법).
//  다시 읽은 뒤 어디로 갈지는 sessionStorage 의 "brigade_boot" 에 적어 둔다.
// ================================================================

let MODE = "";        // "inf" = 무한 방어, "camp" = 작전 캠페인, "" = 아직 시작 화면
let C = null;         // 캠페인 세이브
let OP = null;        // 진행 중인 작전 (OPERATIONS 의 한 항목)
const BOOT_KEY = "brigade_boot";
let briefOp = null;   // 작전 목록에서 고른 작전

// ================================================================
//  모드별 규칙 (battle.js, ui.js 가 부른다)
// ================================================================
// 이번 웨이브의 난이도 단계
function waveLevel() {
    if (MODE == "camp") return OP.lv0 + (S.wave - 1) * OP.step;
    return S.wave;
}
function isBossWave() {
    if (MODE == "camp") return OP.boss && S.wave == OP.rounds;
    return S.wave % 10 == 0;
}
// 웨이브 클리어 보상에 더하는 본국 보급 비율
function supplyBonus() {
    if (MODE == "camp") return OP.supply;
    return S.wave <= INFINITE_SUPPLY_UNTIL ? INFINITE_SUPPLY : 0;
}
function floorCap() { return MODE == "camp" ? OP.floors : MAX_FLOORS; }
function floorCost(n) { return MODE == "camp" ? CAMP_FLOOR_COST[n] : FLOOR_COST[n]; }
function turretAllowed(type) { return MODE != "camp" || OP.turrets.indexOf(type) >= 0; }
function factoryAllowed() {
    if (MODE == "camp") return OP.factory;
    return S.bestWave >= 15 || S.wave >= FACILITIES.factory.unlockWave;
}
// 본 스토리 기록은 모드마다 따로 둔다
function storyFlags() { return MODE == "camp" ? C.story : S.story; }

function saveGame() {
    if (MODE == "inf") storeSaveData(S);
    else if (MODE == "camp") storeCampaign(C);
}

// 웨이브를 막아낸 뒤 불린다. true = 다음 웨이브로, false = 작전 끝
function afterWaveCleared() {
    if (MODE != "camp" || S.wave < OP.rounds) return true;
    B.phase = "done";
    campaignVictory();
    return false;
}
// 웨이브를 못 막은 순간 불린다. 캠페인이면 예비대를 쓴다
function noteWaveFailed() {
    if (MODE != "camp") return;
    C.run.fails++;
    C.stats.fails++;
    if (C.run.reserves > 0) C.run.reserves--;
    else C.run.lost = true;
    storeCampaign(C);
}
// 실패 연출이 끝난 뒤 불린다. true = 같은 웨이브 다시, false = 작전 실패
function afterWaveFailed() {
    if (MODE != "camp" || !C.run || !C.run.lost) return true;
    B.phase = "done";
    campaignDefeat();
    return false;
}

// ================================================================
//  시작과 모드 전환
// ================================================================
function bootGame() {
    let boot = null;
    try { boot = sessionStorage.getItem(BOOT_KEY); sessionStorage.removeItem(BOOT_KEY); } catch (e) { }
    if (boot == "inf") startInfinite();
    else if (boot == "camp") openCampaign();
    else if (boot == "camp-list") { C = loadCampaign(); showOperations(); }
    else if (boot && boot.indexOf("op:") == 0) { C = loadCampaign(); beginOperation(boot.substring(3)); }
    else showTitle();
}

// target: "" = 시작 화면, "inf" = 무한 방어, "camp" = 캠페인 (진행 중인 작전이 있으면 이어하기),
//         "camp-list" = 작전 목록, "op:1-2" = 그 작전 새로 시작
function rebootTo(target) {
    if (MODE) saveGame();
    try { if (target) sessionStorage.setItem(BOOT_KEY, target); else sessionStorage.removeItem(BOOT_KEY); } catch (e) { }
    location.reload();
}

function startInfinite() {
    MODE = "inf";
    S = loadSaveData();
    let fresh = (S.stats.playSec < 1 && S.wave == 1);
    let awaySec = (Date.now() - (S.lastSeen || Date.now())) / 1000;
    startGame();
    if (S.balanceReset) {
        delete S.balanceReset;
        banner("밸런스 개편", "teal", 4200, "새 성장 공식으로 처음부터 다시 시작해요 (예전 기록은 백업)");
    }
    else if (fresh) banner("무한 방어", "teal", 2600, "끝없이 몰려오는 마물을 막으며 요새를 키우세요");
    else if (awaySec >= 60) applyOffline(awaySec);
}

function openCampaign() {
    C = loadCampaign();
    if (C.run) resumeOperation();
    else showOperations();
}

// 작전 새로 시작: 자원과 레벨은 0부터, 영웅은 캠페인에서 합류한 사람들
function beginOperation(id) {
    OP = findOperation(id);
    if (!OP) { showOperations(); return; }
    MODE = "camp";
    for (let i = 0; i < OP.join.length; i++) C.joined[OP.join[i]] = true;
    C.run = { op: OP.id, reserves: CAMPAIGN_RESERVES, fails: 0, lost: false, state: newRunState(OP) };
    storeCampaign(C);
    S = C.run.state;
    startGame();
    let shown = false;
    for (let i = 0; i < OP.before.length; i++) {
        if (!C.story[OP.before[i]]) { queueStory(OP.before[i]); shown = true; }
    }
    banner("작전 " + OP.id + " " + OP.name, "teal", shown ? 1200 : 2200, OP.rounds + "라운드 · 예비대 " + CAMPAIGN_RESERVES);
}

function resumeOperation() {
    OP = findOperation(C.run.op);
    MODE = "camp";
    S = C.run.state;
    startGame();
    banner("작전 " + OP.id + " 이어하기", "teal", 1800, "라운드 " + S.wave + "/" + OP.rounds);
}

function newRunState(op) {
    let st = newSave();
    st.gold = op.start.gold; st.steel = op.start.steel; st.ether = op.start.ether;
    for (let i = 0; i < TURRET_ORDER.length; i++) {
        let t = TURRET_ORDER[i];
        st.turretLv[t] = (op.unlocked.indexOf(t) >= 0) ? 1 : 0;
    }
    for (let i = 0; i < HERO_ORDER.length; i++) {
        let h = st.heroes[HERO_ORDER[i]];
        h.joined = !!C.joined[HERO_ORDER[i]];
        h.lv = 1; h.floor = -1; h.slot = 0;
    }
    st.settings = C.settings;
    return st;
}

// ================================================================
//  작전 결과
// ================================================================
function starText(n) {
    let s = "";
    for (let i = 0; i < 3; i++) s += (i < n) ? "★" : "☆";
    return s;
}

function campaignVictory() {
    let stars = Math.max(1, 3 - C.run.fails);
    let prev = C.stars[OP.id] || 0;
    C.stars[OP.id] = Math.max(prev, stars);
    C.stats.clears++;
    let fails = C.run.fails;
    C.run = null;
    storeCampaign(C);
    let h = '<h3>작전 ' + OP.id + " " + OP.name + ' 성공</h3><div class="result-stars">' + starText(stars) + "</div>";
    h += "<p>" + (fails == 0 ? "예비대 투입 없이 완수했어요." : "예비대를 " + fails + "번 투입했어요. 투입 없이 완수하면 별 3개.") + "</p>";
    let next = OPERATIONS[operationIndex(OP.id) + 1];
    if (prev == 0 && next) h += '<p style="color:var(--teal)">다음 작전 해금: ' + next.id + " " + next.name + "</p>";
    if (prev == 0 && !next) h += '<p style="color:var(--teal)">지금 공개된 작전을 모두 완수했어요.</p>';
    h += '<div class="btnrow">' + (next ? '<button class="wbtn" data-act="op-go" data-arg="' + next.id + '">다음 작전</button>' : "") +
         '<button class="wbtn" data-act="op-list">작전 목록</button></div>';
    openModal(h, true, "", true);
    for (let i = 0; i < OP.after.length; i++) if (!C.story[OP.after[i]]) queueStory(OP.after[i]);
}

function campaignDefeat() {
    C.run = null;
    storeCampaign(C);
    let h = "<h3>작전 " + OP.id + " 실패</h3><p>예비대가 모두 소진됐어요. 포대 배치나 영웅 자리, 강화 순서를 바꿔서 다시 도전해 보세요.</p>";
    h += '<div class="btnrow"><button class="wbtn" data-act="op-go" data-arg="' + OP.id + '">다시 도전</button>' +
         '<button class="wbtn" data-act="op-list">작전 목록</button></div>';
    openModal(h, true, "", true);
}

// ================================================================
//  시작 화면과 작전 목록 (게임이 돌기 전에 보이는 화면)
// ================================================================
function screenEl() { return document.getElementById("screen"); }

function initScreens() {
    screenEl().addEventListener("click", function (ev) {
        let el = ev.target.closest("[data-act]");
        if (!el) {
            if (ev.target.classList.contains("brief-bg")) closeBrief();
            return;
        }
        handleScreenAction(el.getAttribute("data-act"), el.getAttribute("data-arg"));
    });
}

function hideScreen() { screenEl().classList.add("hidden"); screenEl().innerHTML = ""; }

function unitImg(id, cls) {
    return '<img class="' + (cls || "unit") + '" alt="' + HEROES[id].name + '" src="art/units/' + id + '.svg">';
}

function showTitle() {
    MODE = "";
    // 무한 방어 세이브는 읽기만 한다 (요약 표시용)
    let infText = "처음 시작";
    try {
        let raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
            let d = JSON.parse(raw);
            infText = "웨이브 " + d.wave + " · 최고 " + d.bestWave;
        }
    } catch (e) { }
    let c = loadCampaign();
    let campText = "처음 시작";
    let starSum = 0, cleared = 0;
    for (let k in c.stars) { starSum += c.stars[k]; cleared++; }
    if (c.run) {
        let op = findOperation(c.run.op);
        campText = "진행 중: 작전 " + op.id + " · 라운드 " + c.run.state.wave + "/" + op.rounds;
    } else if (cleared > 0) campText = "작전 " + cleared + "/" + OPERATIONS.length + " 완수 · ★" + starSum;

    let h = '<div class="title-wrap">';
    h += '<img class="t-insignia" alt="" src="art/ui/controls/crest.png">';
    h += "<h1>포탈 너머의 여단장</h1>";
    h += '<div class="t-sub">아케인 · 스팀펑크 방치형 요새 방어</div>';
    h += '<div class="t-cast">';
    for (let i = 0; i < HERO_ORDER.length; i++) h += unitImg(HERO_ORDER[i], "t-unit");
    h += "</div>";
    h += '<div class="mode-cards">';
    h += '<button class="mode-card" data-act="m-inf"><b>무한 방어</b><span>끝없이 몰려오는 마물을 막으며 요새를 키운다. 꺼둔 동안에도 자원이 쌓인다.</span><em>' + infText + "</em></button>";
    h += '<button class="mode-card" data-act="m-camp"><b>작전 캠페인</b><span>정해진 라운드 안에 요새를 키워 작전을 완수한다. 여단의 이야기가 펼쳐진다.</span><em>' + campText + "</em></button>";
    h += "</div>";
    h += '<div class="t-foot">두 모드는 세이브가 따로예요 · ' + gameVersionText() + "</div>";
    h += "</div>";
    screenEl().innerHTML = h;
    screenEl().classList.remove("hidden");
}

function opUnlocked(i) { return i == 0 || (C.stars[OPERATIONS[i - 1].id] || 0) > 0; }

function showOperations() {
    MODE = "";
    if (!C) C = loadCampaign();
    let starSum = 0;
    for (let k in C.stars) starSum += C.stars[k];
    let h = '<div class="ops-wrap"><div class="ops-head"><button class="wbtn" data-act="to-title">처음 화면</button>' +
            "<b>작전 캠페인</b><span>★ " + starSum + " / " + OPERATIONS.length * 3 + "</span></div>";
    if (C.run) {
        let rop = findOperation(C.run.op);
        h += '<button class="resume-card" data-act="op-resume"><b>진행 중인 작전 ' + rop.id + " " + rop.name + "</b><span>라운드 " +
             C.run.state.wave + "/" + rop.rounds + " · 예비대 " + C.run.reserves + "</span><em>이어하기 ▶</em></button>";
    }
    for (let c = 0; c < CAMPAIGN_CHAPTERS.length; c++) {
        const CH = CAMPAIGN_CHAPTERS[c];
        h += '<div class="ch"><div class="ch-name">' + CH.name + '</div><div class="ch-desc">' + CH.desc + '</div><div class="op-grid">';
        for (let i = 0; i < OPERATIONS.length; i++) {
            const O = OPERATIONS[i];
            if (O.chapter != CH.id) continue;
            let open = opUnlocked(i);
            let st = C.stars[O.id] || 0;
            h += '<button class="op-card' + (open ? "" : " locked") + (st > 0 ? " cleared" : "") + '" data-act="' + (open ? "op-brief" : "op-locked") + '" data-arg="' + O.id + '">' +
                 '<span class="op-id">' + O.id + '</span><span class="op-name">' + O.name + "</span>" +
                 '<span class="op-meta">' + (open ? (st > 0 ? '<i class="op-stars">' + starText(st) + "</i>" : O.rounds + "라운드" + (O.boss ? " · 보스" : "")) : "잠김") + "</span></button>";
        }
        h += "</div></div>";
    }
    h += '<div class="ch locked"><div class="ch-name">3장 군벌</div><div class="ch-desc">다음 업데이트에서 이어져요.</div></div>';
    h += '<div id="brief" class="hidden"></div></div>';
    screenEl().innerHTML = h;
    screenEl().classList.remove("hidden");
}

function openBrief(id) {
    const O = findOperation(id);
    briefOp = O;
    let h = '<div class="brief-bg"><div class="brief"><div class="b-top"><span class="op-id">' + O.id + "</span><b>" + O.name + "</b>" +
            (C.stars[O.id] ? '<i class="op-stars">' + starText(C.stars[O.id]) + "</i>" : "") + "</div>";
    h += "<p>" + O.brief + "</p>";
    h += '<div class="b-rows">';
    h += row("라운드", O.rounds + "라운드" + (O.boss ? " (마지막 라운드 보스)" : ""));
    h += row("예비대", CAMPAIGN_RESERVES + "번 다시 도전 가능");
    h += row("증축 한도", O.floors + "층");
    let tnames = [];
    for (let i = 0; i < O.turrets.length; i++) tnames.push(TURRETS[O.turrets[i]].short);
    h += row("쓸 수 있는 포대", tnames.join(", "));
    h += row("시작 자원", "금 " + O.start.gold + " · 강철 " + O.start.steel + " · 에테르 " + O.start.ether);
    if (O.supply > 0) h += row("본국 보급", "라운드 보상 +" + Math.round(O.supply * 100) + "%");
    else h += row("본국 보급", "없음" + (O.factory ? " (공장 건설 가능)" : ""));
    h += "</div>";
    // 이 작전에 나서는 영웅
    let cast = "";
    for (let i = 0; i < HERO_ORDER.length; i++) {
        let id = HERO_ORDER[i];
        let isNew = O.join.indexOf(id) >= 0 && !C.joined[id];
        if (C.joined[id] || O.join.indexOf(id) >= 0) cast += '<span class="b-hero">' + unitImg(id, "b-unit") + (isNew ? '<i class="b-new">합류</i>' : "") + "</span>";
    }
    h += '<div class="b-cast">' + cast + "</div>";
    h += '<div class="hint">별: 예비대 투입 없이 완수 ★★★, 1번 ★★, 2번 ★. 작전마다 금과 포대 레벨은 0부터 다시 쌓아요.</div>';
    if (C.run && C.run.op == O.id) {
        h += '<div class="btnrow"><button class="wbtn go" data-act="op-resume">이어하기 (라운드 ' + C.run.state.wave + ')</button>' +
             '<button class="wbtn" data-act="op-start" data-arg="' + O.id + '">처음부터</button><button class="wbtn" data-act="brief-close">닫기</button></div>';
    } else {
        if (C.run) h += '<div class="hint" style="color:var(--red)">진행 중인 작전 ' + C.run.op + "은(는) 포기돼요.</div>";
        h += '<div class="btnrow"><button class="wbtn go" data-act="op-start" data-arg="' + O.id + '">작전 개시</button><button class="wbtn" data-act="brief-close">닫기</button></div>';
    }
    h += "</div></div>";
    let el = document.getElementById("brief");
    el.innerHTML = h;
    el.classList.remove("hidden");
}
function closeBrief() {
    let el = document.getElementById("brief");
    if (el) { el.classList.add("hidden"); el.innerHTML = ""; }
    briefOp = null;
}

function handleScreenAction(act, arg) {
    switch (act) {
    case "m-inf": startInfinite(); break;
    case "m-camp": openCampaign(); break;
    case "to-title": showTitle(); break;
    case "op-brief": openBrief(arg); break;
    case "op-locked": screenToast("앞 작전을 완수하면 열려요"); break;
    case "brief-close": closeBrief(); break;
    case "op-start": beginOperation(arg); break;
    case "op-resume": resumeOperation(); break;
    }
}

// 시작 화면에서는 ui.js 의 toast 가 아직 준비 전이라 따로 둔다
function screenToast(msg) {
    let box = document.getElementById("toast");
    let t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2000);
}

// 안드로이드 뒤로 가기 (시작 화면 쪽). 처리했으면 true
function screenBack() {
    if (MODE) return false;
    if (briefOp) { closeBrief(); return true; }
    if (document.querySelector(".ops-wrap")) { showTitle(); return true; }
    return false;
}
