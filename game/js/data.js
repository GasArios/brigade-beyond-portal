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
// unlockSteel: 해금에 드는 강철, costBase: 강화 비용의 기본값 (비용 = costBase × curve(레벨, UPGRADE_COST_SLOPE))
const TURRETS = {
    gatling: {
        name: "룬 각인 개틀링", short: "개틀링",
        desc: "룬을 새긴 총탄을 빠르게 연사한다. 8발마다 룬 탄환이 3배 피해. 공중 공격 가능.",
        damage: 5, rate: 6.0, range: 215, air: true,
        unlockSteel: 0, costBase: 12
    },
    mortar: {
        name: "연금 박격포", short: "박격포",
        desc: "연금 폭약 곡사탄으로 몰려오는 지상 적에게 범위 피해를 준다.",
        damage: 30, rate: 0.55, range: 255, splash: 22, air: false,
        unlockSteel: 20, costBase: 30
    },
    fieldgun: {
        name: "마도 야포", short: "야포",
        desc: "에테르로 압축한 포탄이 일직선의 지상 적을 모두 관통한다. 방어력 무시.",
        damage: 75, rate: 0.32, range: 295, air: false, pierce: true,
        unlockSteel: 60, costBase: 60
    },
    coil: {
        name: "에테르 코일", short: "코일",
        desc: "마력 번개가 적 사이를 튀며 연쇄 공격한다. 5레벨마다 연쇄 +1. 공중 공격 가능.",
        damage: 15, rate: 1.1, range: 160, air: true, chain: 3,
        unlockSteel: 100, costBase: 90
    }
};
const TURRET_ORDER = ["gatling", "mortar", "fieldgun", "coil"];

// ---------- 성장 곡선 (밸런스 수식 탭의 "산술 + 티끌 지수") ----------
// 모든 연속 성장은 이 곡선 하나를 쓴다. x: 웨이브 또는 레벨, k: 기울기
// 앞의 괄호가 산술 성장, 뒤의 TINY_GROWTH^(x-1)은 10만 웨이브가 지나서야 드러나는 아주 작은 지수다.
const TINY_GROWTH = 1.00001;
function curve(x, k) {
    return (1 + k * (x - 1)) * Math.pow(TINY_GROWTH, x - 1);
}

// 강화 효과는 레벨마다 기본값의 10%씩, 비용은 레벨마다 기본 비용의 UPGRADE_COST_SLOPE 만큼씩 오른다
const UPGRADE_SLOPE = 0.1;
const UPGRADE_COST_SLOPE = 0.5;
function upgradeCost(base, lv) { return Math.floor(base * curve(lv, UPGRADE_COST_SLOPE)); }

// 포대 레벨에 따른 피해 배율
function turretLevelMult(lv) { return curve(lv, UPGRADE_SLOPE); }

// ---------- 마물 ----------
// hp: 체력, speed: 이동 속도(도트/초), dps: 요새에 주는 초당 피해, armor: 받는 피해에서 빼는 값
// gold: 처치 보상, air: 공중 유닛, regen: 초당 체력 회복 비율, heal: 주변 아군 회복 비율
// color: 처치될 때 흩어지는 파편 색
// 특수 행동 (battle.js 에서 처리)
//   charge:     요새 앞 dist 도트부터 mult 배로 돌진, 처음 부딪칠 때 dps × hit 초만큼 한 번에 피해 (둔화 중이면 절반)
//   split:      죽으면 splitInto 를 split 마리 낳는다
//   burrow:     땅속으로 와서 조준·범위 공격을 받지 않다가 요새 앞 burrow 도트에서 솟아난다
//   frontShell: 정면 사격(곡사가 아닌 공격)의 피해를 이 비율로 받는다. 박격포·포격 지원·시약병은 그대로
//   sting:      원거리 공격이 작은 독침
//   carry:      [종류, 마릿수] 를 싣고 와서 요새 앞에 떨군 뒤 날아간다. 떨구기 전에 격추하면 짐도 사라진다
const ENEMIES = {
    beast:     { name: "마수 무리",     hp: 18,   speed: 26, dps: 2,  armor: 0, gold: 2,  color: "#775091" },
    armored:   { name: "갑각 마수",     hp: 42,   speed: 15, dps: 4,  armor: 3, gold: 5,  color: "#94abbd" },
    troll:     { name: "트롤",          hp: 150,  speed: 10, dps: 12, armor: 1, gold: 12, color: "#6f8f5a", regen: 0.015 },
    wyvern:    { name: "와이번",        hp: 30,   speed: 22, dps: 5,  armor: 0, gold: 7,  color: "#8a3b2e", air: true, ranged: 95 },
    shaman:    { name: "정령 주술사",   hp: 38,   speed: 12, dps: 3,  armor: 0, gold: 9,  color: "#c77dff", heal: 0.04, aura: 55 },
    charger:   { name: "엄니 돌격수",   hp: 46,   speed: 18, dps: 5,  armor: 1, gold: 6,  color: "#b5573a", charge: { dist: 70, mult: 3.2, hit: 6 }, tip: "요새 앞에서 돌진해 크게 부딪쳐요. 둔화가 걸리면 반만 아파요" },
    slime:     { name: "산성 슬라임",   hp: 34,   speed: 13, dps: 3,  armor: 0, gold: 4,  color: "#9ad14b", split: 2, splitInto: "slimelet", tip: "죽으면 작은 슬라임 둘로 나뉘어요. 박격포가 잘 들어요" },
    slimelet:  { name: "작은 슬라임",   hp: 12,   speed: 17, dps: 1.5, armor: 0, gold: 1, color: "#9ad14b" },
    burrower:  { name: "땅굴 벌레",     hp: 64,   speed: 15, dps: 7,  armor: 1, gold: 7,  color: "#c2564f", burrow: 46, tip: "땅속으로 와서 요새 앞에서 솟아나요. 솟은 뒤에만 맞힐 수 있어요" },
    thornback: { name: "가시 껍질 거북", hp: 80,  speed: 10, dps: 5,  armor: 2, gold: 8,  color: "#7a6a4a", frontShell: 0.25, tip: "앞 껍질이 정면 사격을 막아요. 박격포·포격 지원·시약병은 그대로 들어가요" },
    razorbat:  { name: "칼날박쥐 떼",   hp: 13,   speed: 36, dps: 2,  armor: 0, gold: 2,  color: "#6a5aa0", air: true, tip: "빠른 비행 떼예요. 에테르 코일 연쇄가 잘 들어요" },
    hornet:    { name: "독침 말벌",     hp: 22,   speed: 24, dps: 4,  armor: 0, gold: 5,  color: "#f0b030", air: true, ranged: 115, sting: true, tip: "멀리서 독침을 쏘는 비행 적이에요. 개틀링으로 잡아요" },
    porter:    { name: "짐꾼 괴조",     hp: 44,   speed: 20, dps: 0,  armor: 0, gold: 6,  color: "#5a6989", air: true, carry: ["beast", 3], tip: "마수를 싣고 와서 요새 앞에 떨궈요. 날아오는 동안 격추하면 짐도 사라져요" },
    // 정예 (무한 방어 100웨이브부터). hp·dps·gold는 정예끼리의 상대값이다. 실제 체력·공격력·금은
    // 웨이브 체력 예산의 몫(ELITE_HP_SHARE)으로 정한다 → enemyScale() (battle.js)
    //   guardAura: 반경 r 안의 다른 마물이 받는 피해를 cut 만큼 줄인다
    //   burst:     원거리 공격을 한 번에 몇 발씩 쏘는지
    rockChief:  { name: "바위트롤 족장", short: "족장",   hp: 600, speed: 9,  dps: 14, armor: 2, gold: 72, steel: 3, color: "#7c9c5c", elite: true, regen: 0.01, guardAura: { r: 36, cut: 0.3 }, tip: "곁에 있는 마물이 받는 피해를 30% 줄여요. 족장부터 쓰러뜨려요" },
    swampHydra: { name: "늪 히드라",     short: "히드라", hp: 450, speed: 11, dps: 16, armor: 1, gold: 54, steel: 3, color: "#3f9a86", elite: true, ranged: 120, burst: 3, tip: "멀리 멈춰 서서 산성 침을 세 발씩 뱉어요. 사거리 긴 야포와 저격으로 잡아요" },
    griffin:    { name: "그리폰",        short: "그리폰", hp: 400, speed: 24, dps: 12, armor: 1, gold: 48, steel: 3, color: "#e8d6a8", elite: true, air: true, charge: { dist: 60, mult: 2.5, hit: 5 }, tip: "빠르게 날아와 요새에 급강하해요. 개틀링과 코일로 미리 떨어뜨려요" },
    ironRhino:  { name: "철갑 코뿔소",   short: "코뿔소", hp: 650, speed: 12, dps: 12, armor: 5, gold: 78, steel: 3, color: "#7a8496", elite: true, charge: { dist: 90, mult: 3, hit: 8 }, tip: "장갑이 두꺼워 개틀링이 잘 안 박혀요. 야포는 장갑을 무시해요" },
    queen:     { name: "와이번 왕",     hp: 1500, speed: 8,  dps: 28, armor: 2, gold: 260, steel: 25, color: "#8a3b2e", air: true, ranged: 150, boss: true }
};

// 새 잡몹이 처음 나오는 단계와 마릿수. 기존 다섯 종과 체력 총량을 나눠 갖는다 (웨이브가 더 세지지 않게)
// [종류, 처음 나오는 단계, 그 단계의 마릿수, 이후 몇 단계마다 1마리씩 늘어나는지]
const GRUNT_INTRO = [
    ["charger",   6,  1, 4],
    ["razorbat",  9,  3, 2],
    ["slime",    13,  1, 3],
    ["hornet",   17,  1, 4],
    ["thornback", 21, 1, 4],
    ["burrower", 25,  1, 4],
    ["porter",   29,  1, 6]
];

// 웨이브가 오를수록 강해지는 적 개체 배율. 체력·공격력·장갑·처치 금에 똑같이 곱해서
// 장갑이 깎는 비율, 체력 1당 금 같은 비율이 웨이브가 지나도 변하지 않게 한다.
const UNIT_SLOPE = 0.1;
function unitMult(w)      { return curve(w, UNIT_SLOPE); }
const ENEMY_HP_SCALE = 2;       // 적 체력만 따로 곱하는 난이도 배율 (최적 플레이 마진이 약 1.6~2.2가 되게)
const CAMP_HP_SCALE = 2.75;     // 캠페인 작전용 (보스 작전에서 요새가 30% 안팎까지 몰리는 정도)
function waveHpMult(w)    { return (MODE == "camp" ? CAMP_HP_SCALE : ENEMY_HP_SCALE) * unitMult(w); }
function waveDpsMult(w)   { return unitMult(w); }
function waveGoldMult(w)  { return unitMult(w); }
function waveArmorMult(w) { return unitMult(w); }

// ---------- 정예 출현 (무한 방어만) ----------
// 55웨이브에 한 번 미리 보여 주고, 100웨이브부터 매판 1마리, 500웨이브부터 2마리 (종류는 무작위)
// 정예 한 마리는 웨이브 체력의 약 20%를 가져가고, 그만큼 잡몹 수를 줄인다 (웨이브가 더 세지지 않게)
const ELITE_TYPES = ["rockChief", "swampHydra", "griffin", "ironRhino"];
const ELITE_PREVIEW_WAVE = 55;
const ELITE_START_WAVE = 100;
const ELITE_TWO_WAVE = 500;
const ELITE_HP_SHARE = 0.2;     // 기준 체력(ELITE_REF_HP)인 정예 한 마리가 가져가는 웨이브 체력 비율
const ELITE_REF_HP = 500;
function eliteCount(w) {
    if (w >= ELITE_TWO_WAVE) return 2;
    if (w >= ELITE_START_WAVE || w == ELITE_PREVIEW_WAVE) return 1;
    return 0;
}

// 무한 방어의 마릿수 단계. 웨이브 COUNT_STAGE_WAVE 에서 단계 COUNT_STAGE_MAX 에 닿고 그 뒤로는 멈춘다.
// 마릿수가 멈춘 뒤에는 개체 배율만 오른다. (캠페인은 작전이 정한 난이도를 그대로 단계로 쓴다)
const COUNT_STAGE_MAX = 30;
const BOSS_HP_SHARE = 0.25;     // 무한 방어 보스 체력 = 일반 웨이브 체력 × 0.25. 보스는 공중이라 맞힐 수 있는 포대가 적어서 이 정도가 국소 벽 ×1.3~1.5
const COUNT_STAGE_WAVE = 60;
function countStage(w) {
    return Math.min(COUNT_STAGE_MAX, 1 + (COUNT_STAGE_MAX - 1) * (w - 1) / (COUNT_STAGE_WAVE - 1));
}

// 한 웨이브에 나오는 마물 구성. [종류, 마릿수] 목록을 돌려준다.
// w: 난이도 단계 (무한 방어에서는 웨이브 번호, 캠페인에서는 작전이 정한 값), boss: 보스가 나오는지
function waveComposition(w, boss) {
    let list = [];
    w = Math.floor(w);
    let beasts = 6 + w * 2;
    if (boss) beasts = Math.floor(beasts / 2);
    list.push(["beast", beasts]);
    if (w >= 3)  list.push(["armored", Math.floor((w - 1) / 2)]);
    if (w >= 4)  list.push(["wyvern",  Math.floor(w / 3)]);
    if (w >= 6)  list.push(["troll",   Math.floor((w - 3) / 3)]);
    if (w >= 8)  list.push(["shaman",  Math.floor((w - 4) / 4)]);

    // 새 잡몹을 넣고, 전체 체력이 넣기 전과 같아지도록 마릿수를 줄인다
    let budget = compositionHp(list);
    for (let i = 0; i < GRUNT_INTRO.length; i++) {
        let g = GRUNT_INTRO[i];
        if (w < g[1]) continue;
        list.push([g[0], g[2] + Math.floor((w - g[1]) / g[3])]);
    }
    let after = compositionHp(list);
    if (after > budget) {
        let f = budget / after;
        for (let i = 0; i < list.length; i++) list[i][1] = Math.max(1, Math.round(list[i][1] * f));
        // 반올림으로 생긴 차이는 마수 무리(맨 앞 항목) 수로 맞춘다
        let diff = compositionHp(list) - budget;
        list[0][1] = Math.max(1, list[0][1] - Math.round(diff / ENEMIES.beast.hp));
    }

    if (boss)    list.push(["queen",   1 + Math.floor((w - 10) / 30)]);
    return list;
}

// 구성 목록의 기본 체력 합 (짐꾼이 싣고 오는 짐과 슬라임이 나뉘는 몫까지 셈)
function compositionHp(list) {
    let sum = 0;
    for (let i = 0; i < list.length; i++) {
        let d = ENEMIES[list[i][0]];
        let hp = d.hp;
        if (d.split) hp += d.split * ENEMIES[d.splitInto].hp;
        if (d.carry) hp += d.carry[1] * ENEMIES[d.carry[0]].hp;
        sum += hp * list[i][1];
    }
    return sum;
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
        repairPerLv: 0.0025, repairMax: 0.03,   // 초당 최대 체력의 0.25% × 레벨 (최대 3%)
        floorRate: 0.12, floorRatePerLv: 0.02, floorRateMax: 0.6,
        colors: { hair: "#e0782e", hairDark: "#a64e1c", eye: "#e8a23a", outfit: "#6b4a2b", outfitDark: "#4a321d", accent: "#c9a227", trim: "#f1e6cf" },
        art: true
    },
    gunner: {
        name: "카트린 폰 하겐", role: "포병장", unit: "여단 포병대",
        joinWave: 5,
        bio: "본국 명문 포병 가문 출신. 원칙과 탄도 계산을 사랑한다. 무뚝뚝해 보여도 부하들의 이름은 전부 외우고 있다.",
        effect: "배치된 층의 포대 피해 크게 증가. 모든 포대 피해 소폭 증가.",
        attack: { damage: 32, rate: 0.55, range: 270, kind: "rifle" },
        floorDmg: 0.30, floorDmgPerLv: 0.04, floorDmgMax: 1.0, allDmgPerLv: 0.02, allDmgMax: 0.5,
        colors: { hair: "#e4e7ef", hairDark: "#a7aec0", eye: "#d0413a", outfit: "#2c3b5e", outfitDark: "#1c2640", accent: "#c9a227", trim: "#e4e7ef" },
        art: true
    },
    alchemist: {
        name: "루미에 엘", role: "연금술사", unit: "왕립 연금원 파견",
        joinWave: 12,
        bio: "왕립 연금원에서 '연구 목적'으로 파견된 연금술사. 웃는 얼굴로 위험한 플라스크를 던진다. 진짜 목적은 아무도 모른다.",
        effect: "독 플라스크로 범위 피해를 주고 적을 느리게 만든다.",
        attack: { damage: 18, rate: 0.6, range: 200, kind: "flask", splash: 20, slow: 0.45 },
        colors: { hair: "#5fd3c0", hairDark: "#2e9586", eye: "#a777e0", outfit: "#4b3568", outfitDark: "#30213f", accent: "#7bd389", trim: "#d8c9f0" },
        art: true
    },
    quartermaster: {
        name: "한나 크로이츠", role: "보급장교", unit: "여단 보급대",
        joinWave: 18,
        bio: "여단의 금고와 창고를 쥔 보급장교. 마물 사체에서 나온 마정석 한 알까지 장부에 적는다. 동그란 안경 너머로 모든 예산 청구서를 의심한다.",
        effect: "처치와 웨이브 보상으로 얻는 금 증가. 스킬 재사용 시간 감소.",
        attack: { damage: 9, rate: 1.0, range: 170, kind: "pistol" },
        goldBonus: 0.08, goldBonusPerLv: 0.02, goldBonusMax: 0.5, skillCdr: 0.10,
        colors: { hair: "#f08cb0", hairDark: "#b8507a", eye: "#3fae6a", outfit: "#6b6a3e", outfitDark: "#4a4a2a", accent: "#e8b84a", trim: "#c94a3a" },
        art: true
    },
    marksman: {
        name: "시엘 그레이", role: "저격수", unit: "여단 정찰대",
        joinWave: 25,
        bio: "여단 정찰대의 유일한 대원. 말수가 적고, 조준경에 들어온 것은 놓치지 않는다. 혼자 숲에서 사흘을 버티고 돌아온 적도 있다.",
        effect: "사거리 안에서 가장 강한 적을 노려 방어를 무시하고 쏜다. 배치된 층의 포대 사거리 증가.",
        attack: { damage: 55, rate: 0.35, range: 340, kind: "snipe" },
        floorRange: 0.10, floorRangePerLv: 0.01, floorRangeMax: 0.4,
        colors: { hair: "#2f3a63", hairDark: "#1f2647", eye: "#5aa8e0", outfit: "#3e5d48", outfitDark: "#29402f", accent: "#e0aa4a", trim: "#6c9a72" },
        art: true
    },
    warden: {
        name: "세레스 아르덴", role: "결계술사", unit: "왕립 마도원 파견",
        joinWave: 35,
        bio: "에테르 광맥을 지키라는 명령으로 파견된 마도원 결계술사. 차분하고 상냥하지만, 본국이 광맥을 왜 그렇게 아끼는지는 말해 주지 않는다.",
        effect: "결계로 요새가 받는 피해를 줄인다. 마력 구체는 공중 적도 맞히고 방어를 무시한다.",
        attack: { damage: 14, rate: 0.9, range: 190, kind: "orb" },
        fortGuard: 0.10, fortGuardPerLv: 0.015, fortGuardMax: 0.45,
        colors: { hair: "#f3d88a", hairDark: "#c9a35a", eye: "#8f6be0", outfit: "#e9e6f5", outfitDark: "#b8b2d6", accent: "#3e6fd0", trim: "#58f1d8" },
        art: true
    }
};
const HERO_ORDER = ["engineer", "gunner", "alchemist", "quartermaster", "marksman", "warden"];
const HERO_SLOTS_PER_FLOOR = 2;     // 층마다 영웅 자리 2개 (왼쪽, 오른쪽)

function heroUpgradeCost(lv) {
    return { gold: upgradeCost(80, lv), ether: Math.floor(15 * curve(lv, HERO_ETHER_SLOPE)) };
}
const HERO_ETHER_SLOPE = 0.25;
function heroAttackMult(lv) { return curve(lv, UPGRADE_SLOPE); }

// 레벨마다 오르는 영웅 % 버프. 포대 피해와 곱해지므로 상한을 둔다 (넘으면 영웅 자체 공격력만 오름)
function heroBuff(base, perLv, lv, max) { return Math.min(max, base + perLv * (lv - 1)); }

// ---------- 기지 시설 ----------
const FACILITIES = {
    wall:    { name: "성벽",      desc: "요새 최대 체력" },
    engine:  { name: "증기 엔진", desc: "에테르 생산 (꺼둔 동안에도)" },
    factory: { name: "공장",      desc: "강철 생산 (꺼둔 동안에도)", unlockWave: 16 }
};
function wallMaxHp(lv)        { return Math.floor(240 * curve(lv, UPGRADE_SLOPE)); }
function wallCost(lv)         { return { gold: upgradeCost(40, lv) }; }
function engineEtherRate(lv)  { return 0.35 + 0.15 * (lv - 1); }               // 초당 에테르
function engineCost(lv)       { return { gold: upgradeCost(60, lv) }; }
function factorySteelRate(lv) { return lv <= 0 ? 0 : (2 + 1.5 * (lv - 1)) / 60; } // 초당 강철
function factoryCost(lv)      { return { gold: upgradeCost(500, lv + 1), steel: 15 + 10 * lv }; }

// 층 증축 비용. FLOOR_COST[n] = n층으로 올리는 비용
const FLOOR_COST = [null, null, { gold: 220, steel: 25 }, { gold: 2600, steel: 110 }];
const MAX_FLOORS = 3;
const SLOTS_PER_FLOOR = 2;

// ---------- 영웅 스킬 ----------
// 배치된 영웅만 쓸 수 있다. 자원은 들지 않고 재사용 시간(초)만 있다.
const SKILLS = {
    engineer:      { name: "긴급 수리",   cooldown: 50, heal: 0.35,
                     desc: "요새 체력을 35% 회복한다." },
    gunner:        { name: "포격 지원",   cooldown: 30, shells: 12, power: 0.9,
                     desc: "적이 모인 곳에 포탄 12발을 쏟아붓는다." },
    alchemist:     { name: "부식 시약",   cooldown: 35, flasks: 6, power: 0.6, splash: 34, slow: 0.5,
                     desc: "시약병 6개를 넓게 던져 피해를 주고 적을 50% 느리게 한다." },
    quartermaster: { name: "탄약 보급",   cooldown: 35, duration: 8,
                     desc: "8초 동안 모든 포대의 연사 속도가 2배가 된다." },
    marksman:      { name: "관통 저격",   cooldown: 35, shots: 3, power: 2.0,
                     desc: "가장 강한 적을 세 번 연달아 저격한다. 방어 무시." },
    warden:        { name: "수호 결계",   cooldown: 50, duration: 6,
                     desc: "6초 동안 요새가 받는 피해를 모두 막는다." }
};

// ---------- 무한 방어 초반 보급 ----------
// 15웨이브까지는 본국 보급으로 웨이브 클리어 보상이 늘어난다
const INFINITE_SUPPLY_UNTIL = 15;
const INFINITE_SUPPLY = 0.5;

// 웨이브 클리어 기본 보상 (w: 난이도 단계)
function waveClearGold(w)  { return Math.floor(18 * waveGoldMult(w)); }
function waveClearSteel(w) { return 2 + Math.floor(w / 2); }
const BOSS_CLEAR_STEEL = 15;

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
        ["gunner", "하늘입니다. 와이번… 아니, 저 크기는 왕급입니다."],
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
    before_20: { title: "새로운 왕", lines: [
        ["engineer", "또 와이번 왕이에요! 이번엔 더 커요!"],
        ["gunner", "지난번 왕이 쓰러지자 무리가 새 왕을 세운 모양입니다. 복수하러 왔군요."],
        ["alchemist", "와이번 왕의 비늘… 실험 재료로 딱인데. 여단장님, 최대한 예쁘게 잡아 주세요."]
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
        ["narrator", "캠페인의 이야기는 여기까지. 3장 '군벌'은 다음 업데이트에서 이어진다."]
    ]},
    quartermaster_join: { title: "현지 조달", lines: [
        ["hq", "[본국 전문] 교두보는 여단 자체 보급 체계를 편성할 것. 이상."],
        ["quartermaster", "여단 보급장교 한나 크로이츠입니다! 오늘부터 금고와 창고는 제가 관리할게요."],
        ["quartermaster", "마물이 떨어뜨리는 마정석, 이거 전부 돈이에요. 한 알도 허투루 안 씁니다."],
        ["engineer", "저… 한나 씨, 제 부품 예산은요?"],
        ["quartermaster", "엘라 씨 예산은 지난달에 이미 다 쓰셨어요."],
        ["narrator", "한나가 배치되어 있으면 금을 더 벌고, 스킬을 더 자주 쓸 수 있다."]
    ]},
    marksman_join: { title: "단 한 명의 정찰대", lines: [
        ["narrator", "포탈 북쪽 숲으로 나갔던 정찰대가 돌아왔다. 대원은 단 한 명이었다."],
        ["marksman", "정찰대 시엘 그레이. 보고합니다. 북쪽 능선에 왕급 둥지."],
        ["gunner", "혼자 살아 돌아왔나? 나머지 대원은?"],
        ["marksman", "제가 정찰대입니다. 처음부터 한 명이었어요."],
        ["marksman", "제일 큰 놈은 제가 맡겠습니다. 조준경에 들어온 건 놓치지 않아요."]
    ]},
    warden_join: { title: "결계술사", lines: [
        ["hq", "[본국 전문] 왕립 마도원 결계술사 1명 파견. 교두보 에테르 광맥 보호를 최우선으로 할 것."],
        ["warden", "마도원 결계술사 세레스 아르덴이에요. 이 광맥, 본국은 생각보다 훨씬 중요하게 보고 있어요."],
        ["alchemist", "어머, 감시하러 오신 거죠?"],
        ["warden", "…지키러 온 거예요. 요새도, 여러분도."],
        ["narrator", "세레스의 결계는 요새가 받는 피해를 줄여 준다."]
    ]}
};

const SPEAKERS = {
    narrator: { name: "", },
    hq: { name: "본국 사령부" },
    engineer: { name: "엘라" },
    gunner: { name: "카트린" },
    alchemist: { name: "루미에" },
    quartermaster: { name: "한나" },
    marksman: { name: "시엘" },
    warden: { name: "세레스" }
};

// ================================================================
//  작전 캠페인
//
//  작전마다 금, 포대 레벨, 증축을 0부터 다시 쌓는다. 무한 방어와는 세이브가 완전히 따로다.
//  rounds: 라운드 수, lv0/step: 라운드 r의 난이도 = lv0 + (r-1) × step
//  boss: 마지막 라운드에 보스, floors: 증축 한도, turrets: 쓸 수 있는 포대, unlocked: 처음부터 풀린 포대
//  start: 시작 자원, supply: 라운드 보상 추가 비율(본국 보급), factory: 공장 건설 가능
//  join: 이 작전에서 합류하는 영웅, before/after: 작전 앞뒤 스토리
// ================================================================
const CAMPAIGN_RESERVES = 2;      // 작전마다 다시 도전할 수 있는 횟수 (예비대)
// 작전은 짧아서 증축이 더 싸고, 공장은 전투 중에만 돌아서 더 빨리 돈다
const CAMP_FLOOR_COST = [null, null, { gold: 150, steel: 20 }, { gold: 900, steel: 60 }];
const CAMP_FACTORY_MULT = 6;
const CAMP_STEEL_MULT = 2;          // 라운드 클리어 강철 배율
const CAMP_BOSS_HP = 0.6;           // 작전의 보스 체력·공격력 배율 (재도전 횟수가 정해져 있어서 조금 약하게)
const CAMP_BOSS_DPS = 0.75;

const CAMPAIGN_CHAPTERS = [
    { id: 1, name: "1장 교두보", desc: "포탈 앞 교두보 요새에 부임한 여단장. 본국 보급을 받으며 첫 방어선을 세운다." },
    { id: 2, name: "2장 자립",   desc: "본국 보급이 끊겼다. 현지에서 자원을 조달해 살아남아야 한다." }
];

const OPERATIONS = [
    { id: "1-1", chapter: 1, name: "포탈 너머", rounds: 5, lv0: 1, step: 1, boss: false, floors: 1,
      turrets: ["gatling"], unlocked: ["gatling"], start: { gold: 30, steel: 0, ether: 10 }, supply: 0.5, factory: false,
      join: ["engineer"], before: ["before_1"], after: [],
      brief: "교두보 요새 첫 방어전. 개틀링 한 문으로 마수 무리를 막아라." },
    { id: "1-2", chapter: 1, name: "포병장 부임", rounds: 7, lv0: 2, step: 1.4, boss: false, floors: 2,
      turrets: ["gatling", "mortar"], unlocked: ["gatling"], start: { gold: 50, steel: 15, ether: 15 }, supply: 0.5, factory: false,
      join: ["gunner"], before: ["before_5"], after: [],
      brief: "포병대가 도착했다. 강철을 모아 연금 박격포를 해금하고 2층으로 증축하라." },
    { id: "1-3", chapter: 1, name: "하늘의 그림자", rounds: 8, lv0: 3, step: 1, boss: true, floors: 2,
      turrets: ["gatling", "mortar"], unlocked: ["gatling"], start: { gold: 60, steel: 20, ether: 20 }, supply: 0.5, factory: false,
      join: [], before: ["before_10"], after: [],
      brief: "마지막 라운드에 와이번 왕이 온다. 하늘을 칠 수 있는 건 개틀링뿐이다." },
    { id: "1-4", chapter: 1, name: "수상한 연금술사", rounds: 9, lv0: 4, step: 1.8, boss: false, floors: 3,
      turrets: ["gatling", "mortar", "fieldgun"], unlocked: ["gatling"], start: { gold: 80, steel: 60, ether: 25 }, supply: 0.5, factory: false,
      join: ["alchemist"], before: ["before_12"], after: ["after_15"],
      brief: "왕립 연금원에서 연구원이 왔다. 마도 야포까지 동원해 1장의 마지막 방어전을 버텨라." },
    { id: "2-1", chapter: 2, name: "현지 조달", rounds: 9, lv0: 5, step: 1.9, boss: false, floors: 3,
      turrets: ["gatling", "mortar", "fieldgun"], unlocked: ["gatling"], start: { gold: 100, steel: 70, ether: 25 }, supply: 0, factory: true,
      join: ["quartermaster"], before: ["quartermaster_join"], after: [],
      brief: "보급이 끊겼다. 보급장교 한나와 함께 공장을 세우고 스스로 버텨라." },
    { id: "2-2", chapter: 2, name: "새로운 왕", rounds: 10, lv0: 6, step: 1.3, boss: true, floors: 3,
      turrets: ["gatling", "mortar", "fieldgun", "coil"], unlocked: ["gatling"], start: { gold: 120, steel: 80, ether: 30 }, supply: 0, factory: true,
      join: ["marksman"], before: ["marksman_join", "before_20"], after: [],
      brief: "정찰대가 왕급 둥지를 찾았다. 에테르 코일까지 써서 더 큰 새 왕을 잡아라." },
    { id: "2-3", chapter: 2, name: "결계", rounds: 10, lv0: 7, step: 1.5, boss: false, floors: 3,
      turrets: ["gatling", "mortar", "fieldgun", "coil"], unlocked: ["gatling"], start: { gold: 140, steel: 90, ether: 30 }, supply: 0, factory: true,
      join: ["warden"], before: ["warden_join"], after: [],
      brief: "마도원 결계술사가 합류했다. 결계로 요새를 지키며 점점 거세지는 공세를 막아라." },
    { id: "2-4", chapter: 2, name: "교두보 최후의 시험", rounds: 12, lv0: 6, step: 1.15, boss: true, floors: 3,
      turrets: ["gatling", "mortar", "fieldgun", "coil"], unlocked: ["gatling"], start: { gold: 160, steel: 100, ether: 35 }, supply: 0, factory: true,
      join: [], before: ["before_30"], after: ["after_30"],
      brief: "이 일대의 마물이 전부 모이고 있다. 여섯 영웅을 모두 배치해 교두보를 지켜라." }
];

function findOperation(id) {
    for (let i = 0; i < OPERATIONS.length; i++) if (OPERATIONS[i].id == id) return OPERATIONS[i];
    return null;
}
function operationIndex(id) {
    for (let i = 0; i < OPERATIONS.length; i++) if (OPERATIONS[i].id == id) return i;
    return -1;
}
