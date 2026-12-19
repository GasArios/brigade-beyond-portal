// ================================================================
//  util.js — 숫자 표기, 세이브/불러오기 같은 공용 도구
// ================================================================

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

// 화면에 보여 줄 버전 (예: v0.0.18). 로컬에서 열면 "로컬"
function gameVersionText() {
    if (typeof GAME_VERSION == "undefined" || GAME_VERSION == "로컬") return "로컬 실행";
    return "v" + GAME_VERSION;
}
function rand(a, b) { return a + Math.random() * (b - a); }
function randInt(a, b) { return Math.floor(rand(a, b + 1)); }

// 큰 숫자를 한국식 단위로 줄인다. 12345 → "1.2만", 340000000 → "3.4억"
function fmt(n) {
    n = Math.floor(n);
    if (n < 0) return "-" + fmt(-n);
    if (n < 10000) return n.toLocaleString("ko-KR");
    const units = [[1e16, "경"], [1e12, "조"], [1e8, "억"], [1e4, "만"]];
    for (let i = 0; i < units.length; i++) {
        if (n >= units[i][0]) {
            let v = n / units[i][0];
            let s = v >= 100 ? Math.floor(v).toString() : (Math.floor(v * 10) / 10).toString();
            return s + units[i][1];
        }
    }
    return n.toString();
}

// 소수점 한 자리 표기 (생산 속도용)
function fmt1(n) {
    if (n >= 100) return fmt(n);
    return (Math.round(n * 10) / 10).toString();
}

function fmtTime(sec) {
    sec = Math.floor(sec);
    let h = Math.floor(sec / 3600);
    let m = Math.floor((sec % 3600) / 60);
    let s = sec % 60;
    if (h > 0) return h + "시간 " + m + "분";
    if (m > 0) return m + "분 " + s + "초";
    return s + "초";
}

// ---------- 세이브 ----------
const SAVE_KEY = "brigade_save_v1";
const ILLUST_KEY_PREFIX = "brigade_illust_";

// 밸런스 판. 2 = 산술 성장 (v0.0.29부터). 예전 판의 레벨은 새 공식에서 너무 세서 이어 쓸 수 없다.
const BALANCE_VERSION = 2;

function newSave() {
    return {
        version: 1, balance: BALANCE_VERSION,
        gold: 30, steel: 0, ether: 10,
        wave: 1, bestWave: 0,
        floors: 1,
        slots: [["gatling", null], [null, null], [null, null]],   // [층][칸] = 포대 종류
        turretLv: { gatling: 1, mortar: 0, fieldgun: 0, coil: 0 }, // 0 = 잠김
        fortress: 0,                       // 쓰는 요새 (FORTRESS_META 번호, 0 = 교두보 요새)
        heroes: newHeroStates(),           // 영웅별 { 합류 여부, 레벨, 층(-1 = 대기), 자리(0 왼쪽, 1 오른쪽) }
        fac: { wall: 1, engine: 1, factory: 0 },
        story: {},                       // 본 스토리 기록
        stats: { kills: 0, playSec: 0, fails: 0, bossKills: 0 },
        settings: { auto: false, prepV: 1, hideInFight: true, speed: 1, autoSkill: false, shake: true, collapsed: false, tab: "turret" },
        lastSeen: Date.now(),
        lastWaveGoldPerSec: 0
    };
}

function newHeroStates() {
    let h = {};
    for (let i = 0; i < HERO_ORDER.length; i++) h[HERO_ORDER[i]] = { joined: false, lv: 1, floor: -1, slot: 0 };
    return h;
}

// 예전 세이브는 층마다 영웅이 한 명이었다. 자리 번호가 없으면 그 층의 빈 자리에 앉힌다
function fixHeroSlots(s) {
    let used = {};
    for (let i = 0; i < HERO_ORDER.length; i++) {
        let h = s.heroes[HERO_ORDER[i]];
        if (h.floor < 0) continue;
        if (h.slot == undefined || used[h.floor + "," + h.slot]) {
            h.slot = used[h.floor + ",0"] ? 1 : 0;
            if (used[h.floor + "," + h.slot]) h.floor = -1;   // 두 자리가 다 찼으면 대기
        }
        if (h.floor >= 0) used[h.floor + "," + h.slot] = true;
    }
    return s;
}

// 예전 세이브에 새 항목이 없으면 기본값으로 채운다
function mergeDefaults(target, def) {
    for (let k in def) {
        if (!(k in target)) target[k] = def[k];
        else if (def[k] && typeof def[k] == "object" && !Array.isArray(def[k]) && typeof target[k] == "object") {
            mergeDefaults(target[k], def[k]);
        }
    }
    return target;
}

// 정비 시간이 생기기 전 세이브는 자동 진행이 기본으로 켜져 있었다. 한 번만 꺼 준다.
function fixPrepSetting(obj) {
    if (obj && obj.settings && obj.settings.prepV == undefined) { obj.settings.auto = false; obj.settings.prepV = 1; }
    return obj;
}

// 예전 밸런스 판의 무한 방어 세이브: 통째로 백업 키에 복사해 두고 새로 시작한다.
// 설정, 본 스토리, 누적 통계는 이어 간다.
function resetForNewBalance(old) {
    if (old.balance >= BALANCE_VERSION) return old;
    try { localStorage.setItem(SAVE_KEY + "_backup_b" + (old.balance || 1), JSON.stringify(old)); } catch (e) {}
    let s = newSave();
    if (old.settings) s.settings = old.settings;
    if (old.story) s.story = old.story;
    if (old.stats) s.stats = old.stats;
    s.balanceReset = true;          // 시작할 때 한 번 알려 준다
    return s;
}

function loadSaveData() {
    try {
        let text = localStorage.getItem(SAVE_KEY);
        if (text) return fixHeroSlots(mergeDefaults(resetForNewBalance(fixPrepSetting(JSON.parse(text))), newSave()));
    } catch (e) { console.warn("세이브 읽기 실패", e); }
    return newSave();
}

function storeSaveData(s) {
    try {
        s.lastSeen = Date.now();
        localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    } catch (e) { console.warn("세이브 쓰기 실패", e); }
}

// ---------- 캠페인 세이브 (무한 방어와 완전히 따로) ----------
const CAMP_KEY = "brigade_campaign_v1";

function newCampaign() {
    return {
        version: 1,
        stars: {},                 // 작전 번호 → 받은 별 (1~3)
        joined: {},                // 캠페인에서 합류한 영웅
        story: {},                 // 본 스토리 기록
        run: null,                 // 진행 중인 작전 { op, reserves, fails, state }
        stats: { clears: 0, fails: 0, playSec: 0 },
        settings: { auto: false, prepV: 1, hideInFight: true, speed: 1, autoSkill: false, shake: true, collapsed: false, tab: "turret" }
    };
}

function loadCampaign() {
    try {
        let text = localStorage.getItem(CAMP_KEY);
        if (text) {
            let c = mergeDefaults(fixPrepSetting(JSON.parse(text)), newCampaign());
            if (c.run && !findOperation(c.run.op)) c.run = null;
            // 예전 밸런스 판에서 하던 작전은 처음부터 다시 한다 (받은 별은 그대로)
            if (c.run && !(c.run.state.balance >= BALANCE_VERSION)) c.run = null;
            if (c.run) {
                c.run.state = fixHeroSlots(mergeDefaults(c.run.state, newSave()));
                c.run.state.settings = c.settings;     // 설정은 캠페인 전체가 함께 쓴다
            }
            return c;
        }
    } catch (e) { console.warn("캠페인 세이브 읽기 실패", e); }
    return newCampaign();
}

function storeCampaign(c) {
    try { localStorage.setItem(CAMP_KEY, JSON.stringify(c)); }
    catch (e) { console.warn("캠페인 세이브 쓰기 실패", e); }
}

// 세이브 코드: 세이브 데이터를 한 줄 문자열로 바꾼다 (한글이 섞여도 되게 인코딩)
// BBP1- = 무한 방어, BBC1- = 작전 캠페인
function exportSaveCode(s, prefix) {
    let json = JSON.stringify(s);
    return prefix + btoa(unescape(encodeURIComponent(json)));
}
// 돌려주는 값: { kind: "inf" 또는 "camp", data: 세이브 } 또는 null
function importSaveCode(code) {
    code = code.trim();
    let kind = null;
    if (code.indexOf("BBP1-") == 0) kind = "inf";
    else if (code.indexOf("BBC1-") == 0) kind = "camp";
    else return null;
    try {
        let json = decodeURIComponent(escape(atob(code.substring(5))));
        let data = fixPrepSetting(JSON.parse(json));
        if (kind == "inf") data = fixHeroSlots(mergeDefaults(data, newSave()));
        else data = mergeDefaults(data, newCampaign());
        return { kind: kind, data: data };
    } catch (e) { return null; }
}

// 영웅 일러스트 (갤러리에서 고른 그림)
function loadIllust(heroId) {
    try { return localStorage.getItem(ILLUST_KEY_PREFIX + heroId); } catch (e) { return null; }
}
function storeIllust(heroId, dataUrl) {
    try {
        if (dataUrl) localStorage.setItem(ILLUST_KEY_PREFIX + heroId, dataUrl);
        else localStorage.removeItem(ILLUST_KEY_PREFIX + heroId);
        return true;
    } catch (e) { return false; }
}
