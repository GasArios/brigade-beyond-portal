// ================================================================
//  util.js — 숫자 표기, 세이브/불러오기 같은 공용 도구
// ================================================================

function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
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

function newSave() {
    return {
        version: 1,
        gold: 30, steel: 0, ether: 10,
        wave: 1, bestWave: 0,
        floors: 1,
        slots: [["gatling", null], [null, null], [null, null]],   // [층][칸] = 포대 종류
        turretLv: { gatling: 1, mortar: 0, fieldgun: 0, coil: 0 }, // 0 = 잠김
        heroes: {
            engineer:  { joined: false, lv: 1, floor: 0 },
            gunner:    { joined: false, lv: 1, floor: -1 },
            alchemist: { joined: false, lv: 1, floor: -1 }
        },
        fac: { wall: 1, engine: 1, factory: 0 },
        story: {},                       // 본 스토리 기록
        stats: { kills: 0, playSec: 0, fails: 0, bossKills: 0 },
        settings: { auto: true, speed: 1, autoSkill: false, shake: true, collapsed: false, tab: "turret" },
        lastSeen: Date.now(),
        lastWaveGoldPerSec: 0
    };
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

function loadSaveData() {
    try {
        let text = localStorage.getItem(SAVE_KEY);
        if (text) return mergeDefaults(JSON.parse(text), newSave());
    } catch (e) { console.warn("세이브 읽기 실패", e); }
    return newSave();
}

function storeSaveData(s) {
    try {
        s.lastSeen = Date.now();
        localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    } catch (e) { console.warn("세이브 쓰기 실패", e); }
}

// 세이브 코드: 세이브 데이터를 한 줄 문자열로 바꾼다 (한글이 섞여도 되게 인코딩)
function exportSaveCode(s) {
    let json = JSON.stringify(s);
    return "BBP1-" + btoa(unescape(encodeURIComponent(json)));
}
function importSaveCode(code) {
    code = code.trim();
    if (code.indexOf("BBP1-") != 0) return null;
    try {
        let json = decodeURIComponent(escape(atob(code.substring(5))));
        return mergeDefaults(JSON.parse(json), newSave());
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
