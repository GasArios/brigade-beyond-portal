// ================================================================
//  data.js — 밸런스 수치표와 스토리 대사
//
//  이 파일의 숫자만 바꿔도 게임 밸런스를 조절할 수 있다.
//  전투 로직은 battle.js, 화면은 ui.js에 있다.
//
//  C와 다른 점:
//  - { 이름: 값, ... } 은 C의 구조체 초기화와 같다.
//  - [ a, b, c ] 는 배열이다.
// ================================================================

// ---------- 포대 ----------
// damage: 한 발 피해, rate: 초당 발사 수, range: 사거리(도트 단위)
// unlockSteel: 해금에 드는 강철, costBase/costGrow: 강화 비용 = costBase × costGrow^(레벨-1)
const TURRETS = {
    gatling: {
        name: "룬 각인 개틀링", short: "개틀링",
        desc: "룬을 새긴 총탄을 빠르게 연사한다. 8발마다 룬 탄환이 3배 피해. 공중 공격 가능.",
        damage: 5, rate: 6.0, range: 215, air: true,
        unlockSteel: 0, costBase: 12, costGrow: 1.17
    },
    mortar: {
        name: "연금 박격포", short: "박격포",
        desc: "연금 폭약 곡사탄으로 몰려오는 지상 적에게 범위 피해를 준다.",
        damage: 30, rate: 0.55, range: 255, splash: 22, air: false,
        unlockSteel: 20, costBase: 30, costGrow: 1.18
    },
    fieldgun: {
        name: "마도 야포", short: "야포",
        desc: "에테르로 압축한 포탄이 일직선의 지상 적을 모두 관통한다. 방어력 무시.",
        damage: 75, rate: 0.32, range: 295, air: false, pierce: true,
        unlockSteel: 60, costBase: 60, costGrow: 1.185
    },
    coil: {
        name: "에테르 코일", short: "코일",
        desc: "마력 번개가 적 사이를 튀며 연쇄 공격한다. 5레벨마다 연쇄 +1. 공중 공격 가능.",
        damage: 15, rate: 1.1, range: 160, air: true, chain: 3,
        unlockSteel: 100, costBase: 90, costGrow: 1.185
    }
};
const TURRET_ORDER = ["gatling", "mortar", "fieldgun", "coil"];

// 포대 레벨에 따른 피해 배율
function turretLevelMult(lv) {
    return (1 + 0.18 * (lv - 1)) * Math.pow(1.04, lv - 1);
}

// ---------- 마물 ----------
// hp: 체력, speed: 이동 속도(도트/초), dps: 요새에 주는 초당 피해, armor: 받는 피해에서 빼는 값
// gold: 처치 보상, air: 공중 유닛, regen: 초당 체력 회복 비율, heal: 주변 아군 회복 비율
const ENEMIES = {
    beast:   { name: "마수 무리",   hp: 18,   speed: 26, dps: 2,  armor: 0, gold: 2 },
    armored: { name: "갑각 마수",   hp: 42,   speed: 15, dps: 4,  armor: 3, gold: 5 },
    troll:   { name: "트롤",        hp: 150,  speed: 10, dps: 12, armor: 1, gold: 12, regen: 0.015 },
    wyvern:  { name: "와이번",      hp: 30,   speed: 22, dps: 5,  armor: 0, gold: 7,  air: true, ranged: 95 },
    shaman:  { name: "정령 주술사", hp: 38,   speed: 12, dps: 3,  armor: 0, gold: 9,  heal: 0.04, aura: 55 },
    queen:   { name: "와이번 여왕", hp: 1500, speed: 8,  dps: 28, armor: 2, gold: 260, steel: 25, air: true, ranged: 150, boss: true }
};

// 웨이브가 오를수록 강해지는 배율
function waveHpMult(w)    { return Math.pow(1.22, w - 1); }
function waveDpsMult(w)   { return Math.pow(1.10, w - 1); }
function waveGoldMult(w)  { return Math.pow(1.12, w - 1); }
function waveArmorMult(w) { return Math.pow(1.09, w - 1); }

// 한 웨이브에 나오는 마물 구성. [종류, 마릿수] 목록을 돌려준다.
function waveComposition(w) {
    let list = [];
    let boss = (w % 10 == 0);
    let beasts = 6 + w * 2;
    if (boss) beasts = Math.floor(beasts / 2);
    list.push(["beast", beasts]);
    if (w >= 3)  list.push(["armored", Math.floor((w - 1) / 2)]);
    if (w >= 4)  list.push(["wyvern",  Math.floor(w / 3)]);
    if (w >= 6)  list.push(["troll",   Math.floor((w - 3) / 3)]);
    if (w >= 8)  list.push(["shaman",  Math.floor((w - 4) / 4)]);
    if (boss)    list.push(["queen",   1 + Math.floor((w - 10) / 30)]);
    return list;
}

// 화면에 한 번에 그리는 마물 수 상한. 넘으면 부대 단위(×N)로 묶는다.
const MAX_UNITS_PER_WAVE = 70;

// ---------- 영웅 ----------
const HEROES = {
    engineer: {
        name: "엘라 브라스웰", role: "마도기술자", unit: "여단 공병대",
        joinWave: 1,
        bio: "여단 공병대의 마도기술자. 증기와 에테르를 섞어 쓰는 데는 천재지만, 기계를 사람보다 좋아한다는 평을 듣는다. 이마의 고글은 잘 때도 안 벗는다고.",
        effect: "요새를 계속 수리한다. 배치된 층의 포대 연사 속도 증가.",
        attack: { damage: 7, rate: 1.2, range: 150, kind: "bolt" },
        repairPerLv: 0.0025,      // 초당 최대 체력의 0.25% × 레벨
        floorRate: 0.12, floorRatePerLv: 0.02,
        colors: { hair: "#e0782e", hairDark: "#a64e1c", eye: "#e8a23a", outfit: "#6b4a2b", outfitDark: "#4a321d", accent: "#c9a227", trim: "#f1e6cf" }
    },
    gunner: {
        name: "카트린 폰 하겐", role: "포병장", unit: "여단 포병대",
        joinWave: 5,
        bio: "본국 명문 포병 가문 출신. 원칙과 탄도 계산을 사랑한다. 무뚝뚝해 보여도 부하들의 이름은 전부 외우고 있다.",
        effect: "배치된 층의 포대 피해 크게 증가. 모든 포대 피해 소폭 증가.",
        attack: { damage: 32, rate: 0.55, range: 270, kind: "rifle" },
        floorDmg: 0.30, floorDmgPerLv: 0.04, allDmgPerLv: 0.02,
        colors: { hair: "#e4e7ef", hairDark: "#a7aec0", eye: "#d0413a", outfit: "#2c3b5e", outfitDark: "#1c2640", accent: "#c9a227", trim: "#e4e7ef" }
    },
    alchemist: {
        name: "루미에 엘", role: "연금술사", unit: "왕립 연금원 파견",
        joinWave: 12,
        bio: "왕립 연금원에서 '연구 목적'으로 파견된 연금술사. 웃는 얼굴로 위험한 플라스크를 던진다. 진짜 목적은 아무도 모른다.",
        effect: "독 플라스크로 범위 피해를 주고 적을 느리게 만든다.",
        attack: { damage: 18, rate: 0.6, range: 200, kind: "flask", splash: 20, slow: 0.45 },
        colors: { hair: "#5fd3c0", hairDark: "#2e9586", eye: "#a777e0", outfit: "#4b3568", outfitDark: "#30213f", accent: "#7bd389", trim: "#d8c9f0" }
    }
};
const HERO_ORDER = ["engineer", "gunner", "alchemist"];

function heroUpgradeCost(lv) {
    return { gold: Math.floor(80 * Math.pow(1.28, lv - 1)), ether: Math.floor(15 * Math.pow(lv, 1.35)) };
}
function heroAttackMult(lv) { return 1 + 0.3 * (lv - 1); }

// ---------- 기지 시설 ----------
const FACILITIES = {
    wall:    { name: "성벽",      desc: "요새 최대 체력" },
    engine:  { name: "증기 엔진", desc: "에테르 생산 (꺼둔 동안에도)" },
    factory: { name: "공장",      desc: "강철 생산 (꺼둔 동안에도)", unlockWave: 16 }
};
function wallMaxHp(lv)        { return Math.floor(240 * Math.pow(1.21, lv - 1)); }
function wallCost(lv)         { return { gold: Math.floor(40 * Math.pow(1.3, lv - 1)) }; }
function engineEtherRate(lv)  { return 0.35 + 0.15 * (lv - 1); }               // 초당 에테르
function engineCost(lv)       { return { gold: Math.floor(60 * Math.pow(1.36, lv - 1)) }; }
function factorySteelRate(lv) { return lv <= 0 ? 0 : (2 + 1.5 * (lv - 1)) / 60; } // 초당 강철
function factoryCost(lv)      { return { gold: Math.floor(500 * Math.pow(1.42, lv)), steel: 15 + 10 * lv }; }

// 층 증축 비용. FLOOR_COST[n] = n층으로 올리는 비용
const FLOOR_COST = [null, null, { gold: 220, steel: 25 }, { gold: 2600, steel: 110 }];
const MAX_FLOORS = 3;
const SLOTS_PER_FLOOR = 2;

// ---------- 스킬 ----------
const SKILLS = {
    barrage:   { name: "포격 지원", ether: 20, cooldown: 25, desc: "전장에 포탄 12발을 쏟아붓는다." },
    overdrive: { name: "과압 연사", ether: 15, cooldown: 30, duration: 8, desc: "8초 동안 모든 포대 연사 속도 2배." },
    repair:    { name: "긴급 수리", ether: 25, cooldown: 40, heal: 0.35, desc: "요새 체력을 35% 회복한다." }
};
const SKILL_ORDER = ["barrage", "overdrive", "repair"];

// ---------- 장 구성 ----------
const CHAPTERS = [
    { name: "1장 교두보", from: 1,  to: 15, supply: 0.5 },
    { name: "2장 자립",   from: 16, to: 30, supply: 0 },
    { name: "무한 방어",  from: 31, to: 1e9, supply: 0 }
];
function chapterOf(w) {
    for (let i = 0; i < CHAPTERS.length; i++) {
        if (w >= CHAPTERS[i].from && w <= CHAPTERS[i].to) return CHAPTERS[i];
    }
    return CHAPTERS[CHAPTERS.length - 1];
}

// 웨이브 클리어 보상
function waveClearGold(w)  { return Math.floor(18 * waveGoldMult(w) * (1 + chapterOf(w).supply)); }
function waveClearSteel(w) { return 2 + Math.floor(w / 2) + (w % 10 == 0 ? 15 : 0); }

// 꺼둔 동안 보상: 최대 12시간, 금은 최근 웨이브 수입의 일부
const OFFLINE_MAX_SEC = 12 * 3600;
const OFFLINE_GOLD_EFFICIENCY = 0.35;

// ---------- 스토리 ----------
// who: engineer / gunner / alchemist / narrator(해설) / hq(본국 전문)
// 키 이름은 "before_웨이브번호" 또는 "after_웨이브번호"
const STORY = {
    before_1: { title: "프롤로그", lines: [
        ["narrator", "본국이 이세계 포탈을 연 지 3년. 포탈 너머에는 정말로 또 하나의 세계가 있었다."],
        ["narrator", "본국은 사민정책을 내걸고 군단을 보냈다. 땅을 넓히고, 자원을 캐고, 개척하라는 명령과 함께."],
        ["narrator", "당신은 제2군단 예하 여단의 여단장으로, 포탈 바로 앞 교두보 요새에 부임했다."],
        ["engineer", "여단장님 맞으시죠? 마도기술자 엘라 브라스웰입니다! 요새 보일러는 제 담당이에요."],
        ["engineer", "이 요새 밑에는 엄청난 에테르 광맥이 흘러요. 그래서 마물들이 매일같이 쳐들어오죠."],
        ["engineer", "앗, 벌써 왔네요! 개틀링 준비 완료. 첫 방어전, 지휘 부탁드려요!"]
    ]},
    before_5: { title: "포병장 부임", lines: [
        ["hq", "[본국 전문] 교두보 요새에 포병대 증원. 지휘관 카트린 폰 하겐 포병장."],
        ["gunner", "포병장 카트린 폰 하겐, 부임 신고합니다. 오늘부터 여단장님의 포대를 맡겠습니다."],
        ["gunner", "포대 배치가… 엉망이군요. 제가 선 층의 포대는 확실히 다르다는 걸 보여드리죠."],
        ["engineer", "저기요, 포병장님. 그 개틀링 제가 밤새 조인 건데요…"],
        ["narrator", "영웅 탭에서 카트린을 원하는 층에 배치할 수 있다."]
    ]},
    before_10: { title: "하늘의 그림자", lines: [
        ["engineer", "여단장님! 에테르 계측기가 미쳐 날뛰고 있어요!"],
        ["gunner", "하늘입니다. 와이번… 아니, 저 크기는 여왕급입니다."],
        ["gunner", "전 포대 대공 준비. 하늘을 칠 수 있는 건 개틀링과 코일뿐이라는 걸 잊지 마십시오."]
    ]},
    before_12: { title: "수상한 연금술사", lines: [
        ["hq", "[본국 전문] 왕립 연금원 연구원 1명을 교두보에 배속함. 협조 바람."],
        ["alchemist", "안녕하세요오. 연금술사 루미에예요. 여기 광맥 에테르, 순도가 장난 아니던데요?"],
        ["alchemist", "마물한테 플라스크 몇 개 던져 봐도 되죠? 실험… 아니, 방어 지원이요."],
        ["gunner", "…여단장님, 저 사람 정말 아군 맞습니까?"]
    ]},
    after_15: { title: "2장 자립", lines: [
        ["hq", "[본국 전문] 전선 확대로 교두보 보급을 감축한다. 필요한 물자는 현지에서 조달할 것."],
        ["gunner", "보급 감축이라니. 알아서 살아남으라는 뜻이군요."],
        ["engineer", "그럼 만들면 되죠! 광맥 에테르로 공장을 돌리면 강철은 직접 뽑을 수 있어요."],
        ["alchemist", "본국은 우리를 신경 쓸 여유가 없나 봐요. 그 말은… 여기선 여단장님 말이 곧 법이라는 거네요?"],
        ["narrator", "2장 자립. 본국 보급이 끊겼다. 이제 기지 탭에서 공장을 세울 수 있다."]
    ]},
    before_20: { title: "여왕의 짝", lines: [
        ["engineer", "또 여왕이에요! 이번엔 더 커요!"],
        ["gunner", "지난번 여왕의 짝인가 봅니다. 복수하러 왔군요."],
        ["alchemist", "와이번 여왕의 비늘… 실험 재료로 딱인데. 여단장님, 최대한 예쁘게 잡아 주세요."]
    ]},
    before_30: { title: "교두보 최후의 시험", lines: [
        ["gunner", "정찰 보고입니다. 이 일대 마물이 전부 모이고 있습니다."],
        ["engineer", "보일러 압력 최대! 오늘만 버티면 돼요!"],
        ["alchemist", "후후, 남은 플라스크 전부 꺼내 올게요."]
    ]},
    after_30: { title: "편제상 여단", lines: [
        ["narrator", "교두보 요새는 무너지지 않았다. 주변 마물의 영역이 하나둘 여단의 손에 들어왔다."],
        ["gunner", "보고드립니다. 현재 병력과 시설은… 편제상 여단이지만, 실제로는 사단급입니다."],
        ["engineer", "본국에서 감찰관을 보낸다는 소문도 있어요. 괜찮을까요?"],
        ["alchemist", "괜찮을 리가요. 그래도 재밌어지겠네요."],
        ["narrator", "1차 버전의 이야기는 여기까지. 3장 '군벌'은 다음 업데이트에서 이어진다. 그동안 무한 방어로 요새를 계속 키울 수 있다."]
    ]}
};

const SPEAKERS = {
    narrator: { name: "", },
    hq: { name: "본국 사령부" },
    engineer: { name: "엘라" },
    gunner: { name: "카트린" },
    alchemist: { name: "루미에" }
};
