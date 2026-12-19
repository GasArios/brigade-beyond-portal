// ================================================================
//  battle.js — 전투 시스템
//
//  S : 세이브 데이터 (자원, 레벨, 배치 등 저장되는 것)
//  B : 전투 상태 (지금 화면에 있는 적, 탄환, 이펙트 등. 저장 안 함)
//
//  웨이브 흐름: prep(준비) → fight(전투) → cleared(성공) 또는 failed(실패) → 다음 prep
//
//  [좌표]
//  마물과 포대는 '세계 좌표'로 계산한다.
//    x   : 가로 위치 (요새에서 멀어질수록 큼)
//    z   : 깊이 (0 = 가장 앞, 1 = 가장 뒤)
//    alt : 땅에서의 높이 (지상 마물은 0)
//  화면에 그릴 때만 render.js 의 projX / projY 로 바꾼다.
//  이펙트(파티클, 선)와 날아가는 탄환의 모양은 화면 좌표(sx, sy)로 다룬다.
// ================================================================

let S = null;
let B = null;

const ENGAGE_X = 300;      // 화면이 좁아도 적은 최소 이 거리 밖에서 나온다 (포격 지원도 이 안쪽에 떨어진다)
const TARGET_MAX_X = 330;  // 이보다 먼 적은 포대·영웅이 노리지 않는다 (사거리 밖).
                           // 적은 늘 같은 속도로 오므로, 화면이 넓어도 사거리 안에 머무는 시간은 좁은 화면과 같다
const SPAWN_MAX_X = 440;   // 화면이 아주 넓어도 적은 이 안쪽에서 나온다 (너무 오래 걸어오지 않게)
const PREP_AUTO_SEC = 5;   // 자동 진행일 때 정비 시간 (이 동안 강화하고, 끝나면 다음 웨이브가 시작된다)
const MAX_PARTICLES = 700;
const LANE_HALF = 0.17;    // 마도 야포가 관통하는 줄의 폭 (깊이 기준, 앞뒤로)

function initBattle() {
    B = {
        phase: "prep", timer: PREP_AUTO_SEC, startRequested: false,
        enemies: [], auraSources: [], elites: [], spawnQueue: [], spawnTimer: 0, spawnInterval: 0.8,
        packZ: 0.5, packLeft: 0,
        projectiles: [], particles: [], lines: [], texts: [],
        fortHp: 1, fortMax: 1,
        shake: 0, overdriveT: 0, barrierT: 0,
        skillCd: {}, skillCdMax: {}, snipeQueue: [],      // 영웅 스킬 재사용 시간, 관통 저격 남은 탄
        turretState: [], heroCd: {}, heroAtkAnim: {},
        boss: null, waveTime: 0, goldThisWave: 0, nextId: 1,
        level: 1, bossWave: false,          // 이번 웨이브의 난이도 단계와 보스 여부 (mode.js 가 정한다)
        floorDmg: [0, 0, 0], floorRate: [0, 0, 0], floorRange: [0, 0, 0], allDmg: 0,
        fortGuard: 0, goldBonus: 0, skillCdr: 0,
        paused: false
    };
    for (let f = 0; f < MAX_FLOORS; f++) {
        B.turretState.push([]);
        for (let s = 0; s < SLOTS_PER_FLOOR; s++) B.turretState[f].push({ cd: rand(0, 0.5), angle: -0.2, recoil: 0, shots: 0 });
    }
    for (let i = 0; i < HERO_ORDER.length; i++) {
        const id = HERO_ORDER[i];
        B.heroCd[id] = 0.5; B.heroAtkAnim[id] = 0;
        B.skillCd[id] = 0; B.skillCdMax[id] = SKILLS[id].cooldown;
    }
    prepareWave();
}

// ---------- 웨이브 준비 ----------
function prepareWave() {
    // 정비 시간: 수동이면 시작 버튼을 누를 때까지, 자동이면 PREP_AUTO_SEC 동안 기다린다
    B.phase = "prep";
    B.timer = PREP_AUTO_SEC;
    B.startRequested = false;
    B.enemies = [];
    B.projectiles = [];
    B.fortMax = wallMaxHp(S.fac.wall);
    B.fortHp = B.fortMax;
    B.boss = null;
    B.waveTime = 0;
    B.goldThisWave = 0;
    B.overdriveT = 0;
    B.barrierT = 0;
    B.snipeQueue = [];
    B.packLeft = 0;
    B.level = waveLevel();
    B.bossWave = isBossWave();
    B.elites = [];                          // 이번 웨이브의 정예 (정비 시간에 미리 알려 준다)
    let ne = (MODE == "camp") ? 0 : eliteCount(S.wave);
    for (let k = 0; k < ne; k++) B.elites.push(ELITE_TYPES[randInt(0, ELITE_TYPES.length - 1)]);
    buildSpawnQueue(B.level, B.bossWave);
}

function buildSpawnQueue(w, boss) {
    let comp = waveComposition(MODE == "camp" ? w : countStage(w), boss);
    // 정예가 가져가는 몫만큼 잡몹 수를 줄인다
    let elites = B.elites || [];
    if (elites.length > 0) {
        let share = 0;
        for (let k = 0; k < elites.length; k++) share += ELITE_HP_SHARE * ENEMIES[elites[k]].hp / ELITE_REF_HP;
        for (let i = 0; i < comp.length; i++) if (comp[i][0] != "queen") comp[i][1] = Math.max(1, Math.round(comp[i][1] * (1 - share)));
    }
    let total = 0;
    for (let i = 0; i < comp.length; i++) if (comp[i][0] != "queen") total += comp[i][1];
    // 너무 많으면 부대 단위로 묶는다
    let squad = Math.max(1, Math.ceil(total / MAX_UNITS_PER_WAVE));
    let units = [];
    let bosses = [];
    for (let i = 0; i < comp.length; i++) {
        let type = comp[i][0], n = comp[i][1];
        if (n <= 0) continue;
        if (type == "queen") {
            for (let k = 0; k < n; k++) bosses.push({ type: type, squad: 1 });
            continue;
        }
        let count = Math.ceil(n / squad);
        let left = n;
        for (let k = 0; k < count; k++) {
            let sz = Math.min(squad, left);
            left -= sz;
            // 마수는 앞쪽에, 나머지는 골고루 섞이게 정렬 값을 준다
            let key = (type == "beast") ? rand(0, 0.7) : rand(0.15, 1.0);
            units.push({ type: type, squad: sz, key: key });
        }
    }
    units.sort(function (a, b) { return a.key - b.key; });
    // 보스는 웨이브 중간쯤 등장
    for (let k = 0; k < bosses.length; k++) {
        let at = Math.floor(units.length * (0.45 + 0.1 * k));
        units.splice(at, 0, bosses[k]);
    }
    // 정예는 앞쪽 1/3, 뒤쪽 2/3 지점에서 등장
    for (let k = 0; k < elites.length; k++) {
        let at = Math.floor(units.length * (k == 0 ? 0.3 : 0.65));
        units.splice(at, 0, { type: elites[k], squad: 1 });
    }
    B.spawnQueue = units;
    B.spawnInterval = clamp(24 / Math.max(1, units.length), 0.22, 1.1);
    B.spawnTimer = 0.3;
}

// 지상 마물은 3~6마리씩 비슷한 깊이로 몰려온다 (무리 느낌 + 범위 공격의 재미)
function nextSpawnZ() {
    if (B.packLeft <= 0) {
        B.packZ = rand(0.12, 0.88);
        B.packLeft = randInt(3, 6);
    }
    B.packLeft--;
    return clamp(B.packZ + rand(-0.12, 0.12), 0.03, 0.97);
}

// 무한 방어의 보스와 정예는 그 웨이브 일반 구성 체력의 몫을 체력으로 갖는다.
// 돌려주는 값은 def.hp 에 곱하는 배율이고, 공격력(보스·정예)과 처치 금(정예)에도 같은 배율을 곱한다.
// (마릿수 단계가 바뀌어도 보스·정예가 늘 웨이브의 같은 비율만큼 세게)
function enemyScale(def) {
    if (MODE == "camp" || !(def.boss || def.elite)) return 1;
    let waveHp = compositionHp(waveComposition(countStage(B.level), false));
    if (def.boss) return BOSS_HP_SHARE * waveHp / def.hp;
    return ELITE_HP_SHARE * waveHp / ELITE_REF_HP;
}

function spawnEnemy(u) {
    const def = ENEMIES[u.type];
    const fr = SPR.enemy[u.type][0];
    const w = B.level;
    let e = {
        id: B.nextId++, type: u.type, def: def, squad: u.squad,
        w: fr.w, h: fr.h,
        x: Math.min(Math.max(VIEW.w + 6, ENGAGE_X + 10), SPAWN_MAX_X) + rand(0, 20),
        bornT: B.waveTime,                  // 화면 안에서 나와도 0.4초 동안 서서히 나타난다
        z: 0.5, alt: 0,
        maxHp: def.hp * enemyScale(def) * waveHpMult(w) * u.squad * ((def.boss && MODE == "camp") ? CAMP_BOSS_HP : 1),
        dpsMult: (def.boss && MODE == "camp") ? CAMP_BOSS_DPS : enemyScale(def),   // 보스·정예는 공격력도 체력과 같은 비율로
        goldMult: def.elite ? enemyScale(def) : 1,
        speed: def.speed * rand(0.9, 1.1),
        anim: rand(0, 2), flash: 0, flashCd: 0, slowT: 0, slowAmt: 0,
        atkT: rand(0, 1), healT: rand(0, 2),
        armor: def.armor * waveArmorMult(w)
    };
    e.hp = e.maxHp;
    if (def.burrow) e.under = true;         // 땅굴 벌레: 요새 앞까지 땅속으로 온다
    if (def.air) {
        e.z = def.boss ? 0.5 : rand(0.1, 0.9);
        e.alt = def.boss ? rand(50, 58) : rand(38, 70);
        e.stopX = FORT_RIGHT + (def.ranged || 20) * rand(0.75, 1.0);
        if (def.carry) e.stopX = FORT_RIGHT + rand(45, 75);   // 짐꾼: 짐을 떨굴 곳
    } else {
        e.z = nextSpawnZ();
        e.stopX = FORT_RIGHT + 2 + rand(0, 10);
        if (def.ranged) e.stopX = FORT_RIGHT + def.ranged * rand(0.75, 1.0);   // 늪 히드라: 멀리 멈춰 서서 쏜다
    }
    B.enemies.push(e);
    // 처음 보는 새 잡몹이면 한 번 알려 준다
    if (def.tip) {
        if (!S.seenEnemies) S.seenEnemies = {};
        if (!S.seenEnemies[u.type]) {
            S.seenEnemies[u.type] = 1;
            if (typeof toast == "function") toast("새로운 적 · " + def.name + ": " + def.tip);
        }
    }
    if (def.boss) {
        B.boss = e;
        B.shake = Math.max(B.shake, 3);
        if (typeof onBossSpawn == "function") onBossSpawn(e);
    }
}

// 정해진 자리에 마물을 바로 만든다 (슬라임이 나뉠 때, 짐꾼이 짐을 떨굴 때)
function spawnEnemyAt(type, squad, x, z, alt) {
    spawnEnemy({ type: type, squad: squad });
    let e = B.enemies[B.enemies.length - 1];
    e.x = x; e.z = clamp(z, 0.03, 0.97);
    e.bornT = B.waveTime - 1;               // 서서히 나타나기 없이 바로 보인다
    if (alt > 0) { e.alt = alt; e.fallV = 0; e.falling = true; }
    return e;
}

// 조준할 수 있는 적인가 (땅속에 있는 땅굴 벌레는 안 됨)
function targetable(e) { return e.hp > 0 && !e.under; }

// ---------- 좌표 도우미 ----------
// 화면에서 마물의 가운데 (이펙트를 그릴 자리)
function enemyCenter(e) {
    return { x: projX(e.x, e.z) + e.w / 2, y: projY(e.z, e.alt) - e.h / 2 };
}
// 세계 좌표에서의 거리 제곱. 깊이 차이는 DEPTH_WORLD 를 곱해 실제 거리로 바꾼다
function worldDist2(ax, az, aalt, bx, bz, balt) {
    let dx = ax - bx, dz = (az - bz) * DEPTH_WORLD, da = aalt - balt;
    return dx * dx + dz * dz + da * da;
}
function enemyWorldCenter(e) { return { x: e.x + e.w / 2, z: e.z, alt: e.alt + e.h / 2 }; }

// ---------- 능력치 계산 ----------
// 영웅은 요새에 배치되어 있어야 효과를 준다
function heroDeployed(id) {
    let hs = S.heroes[id];
    return hs.joined && hs.floor >= 0 && hs.floor < S.floors;
}

function computeBonuses() {
    for (let f = 0; f < MAX_FLOORS; f++) { B.floorDmg[f] = 0; B.floorRate[f] = 0; B.floorRange[f] = 0; }
    B.allDmg = 0; B.fortGuard = 0; B.goldBonus = 0; B.skillCdr = 0;
    let hs;
    if (heroDeployed("engineer")) {
        hs = S.heroes.engineer;
        const H = HEROES.engineer;
        B.floorRate[hs.floor] += heroBuff(H.floorRate, H.floorRatePerLv, hs.lv, H.floorRateMax);
    }
    if (heroDeployed("gunner")) {
        hs = S.heroes.gunner;
        const H = HEROES.gunner;
        B.floorDmg[hs.floor] += heroBuff(H.floorDmg, H.floorDmgPerLv, hs.lv, H.floorDmgMax);
        B.allDmg += heroBuff(H.allDmgPerLv, H.allDmgPerLv, hs.lv, H.allDmgMax);
    }
    if (heroDeployed("marksman")) {
        hs = S.heroes.marksman;
        const H = HEROES.marksman;
        B.floorRange[hs.floor] += heroBuff(H.floorRange, H.floorRangePerLv, hs.lv, H.floorRangeMax);
    }
    if (heroDeployed("warden")) {
        const H = HEROES.warden;
        hs = S.heroes.warden;
        B.fortGuard = heroBuff(H.fortGuard, H.fortGuardPerLv, hs.lv, H.fortGuardMax);
    }
    if (heroDeployed("quartermaster")) {
        const H = HEROES.quartermaster;
        hs = S.heroes.quartermaster;
        B.goldBonus = heroBuff(H.goldBonus, H.goldBonusPerLv, hs.lv, H.goldBonusMax);
        B.skillCdr = H.skillCdr;
    }
}

function turretDamage(type, f) {
    return TURRETS[type].damage * turretLevelMult(S.turretLv[type]) * (1 + B.floorDmg[f] + B.allDmg);
}
function turretRate(type, f) {
    return TURRETS[type].rate * (1 + B.floorRate[f]) * (B.overdriveT > 0 ? 2 : 1);
}
function coilChain() { return TURRETS.coil.chain + Math.floor((S.turretLv.coil - 1) / 5); }

// 현재 포대 전체의 초당 피해 (포격 지원 위력 계산용)
function totalTurretDps() {
    let sum = 0;
    for (let f = 0; f < S.floors; f++) {
        for (let s = 0; s < SLOTS_PER_FLOOR; s++) {
            let type = S.slots[f][s];
            if (!type) continue;
            let mult = (type == "coil") ? 2 : (type == "mortar" ? 2 : 1);
            sum += turretDamage(type, f) * TURRETS[type].rate * (1 + B.floorRate[f]) * mult;
        }
    }
    return sum;
}

// ---------- 매 프레임 갱신 ----------
function updateBattle(dt) {
    computeBonuses();
    for (let k in B.skillCd) if (B.skillCd[k] > 0) B.skillCd[k] -= dt;
    if (B.overdriveT > 0) B.overdriveT -= dt;
    if (B.barrierT > 0) B.barrierT -= dt;
    B.shake *= Math.pow(0.02, dt);
    for (let k in B.heroAtkAnim) if (B.heroAtkAnim[k] > 0) B.heroAtkAnim[k] -= dt;

    if (B.phase == "prep") {
        if (S.settings.auto) B.timer -= dt;
        if (B.startRequested || (S.settings.auto && B.timer <= 0)) {
            B.phase = "fight";
            if (typeof onWaveStart == "function") onWaveStart(S.wave);
        }
    } else if (B.phase == "fight") {
        B.waveTime += dt;
        updateSpawning(dt);
        updateEnemies(dt);
        updateTurrets(dt);
        updateHeroes(dt);
        updateSnipeQueue(dt);
        if (S.settings.autoSkill) autoSkills();
        if (B.fortHp <= 0) waveFailed();
        else if (B.spawnQueue.length == 0 && B.enemies.length == 0) waveCleared();
    } else if (B.phase == "cleared") {
        B.timer -= dt;
        if (B.timer <= 0) {
            // 캠페인 마지막 라운드면 작전 끝 (B.phase 가 "done" 으로 바뀐다)
            if (afterWaveCleared()) {
                S.wave++;
                if (typeof onWaveAdvance == "function") onWaveAdvance(S.wave);
                prepareWave();
            }
        }
    } else if (B.phase == "failed") {
        B.timer -= dt;
        updateEnemies(dt * 0.3);
        if (B.timer <= 0) {
            if (afterWaveFailed()) prepareWave();
        }
    }

    updateProjectiles(dt);
    updateEffects(dt);
    ambientEffects(dt);
}

function updateSpawning(dt) {
    if (B.spawnQueue.length == 0) return;
    B.spawnTimer -= dt;
    if (B.spawnTimer <= 0) {
        spawnEnemy(B.spawnQueue.shift());
        B.spawnTimer = B.spawnInterval * rand(0.6, 1.4);
    }
}

function updateEnemies(dt) {
    const w = B.level;
    // 피해 감소 오라를 가진 마물 (바위트롤 족장) 목록. dealDamage 가 본다
    B.auraSources.length = 0;
    for (let i = 0; i < B.enemies.length; i++) if (B.enemies[i].def.guardAura && B.enemies[i].hp > 0) B.auraSources.push(B.enemies[i]);
    const guard = fortDamageMult();         // 세레스의 결계: 요새가 받는 피해 감소 (스킬 중에는 0)
    for (let i = 0; i < B.enemies.length; i++) {
        let e = B.enemies[i];
        if (e.flash > 0) e.flash -= dt;
        if (e.flashCd > 0) e.flashCd -= dt;
        let slow = 1;
        if (e.slowT > 0) { e.slowT -= dt; slow = 1 - e.slowAmt; }
        if (e.def.regen) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * e.def.regen * dt);

        // 짐꾼이 떨군 짐: 땅에 닿을 때까지 떨어진다
        if (e.falling) {
            e.fallV += 260 * dt;
            e.alt -= e.fallV * dt;
            if (e.alt <= 0) {
                e.alt = 0; e.falling = false;
                let gx = projX(e.x + e.w / 2, e.z), gy = projY(e.z, 0);
                for (let k = 0; k < 5; k++) addParticle(gx + rand(-5, 5), gy, rand(-12, 12), rand(-14, -4), rand(0.3, 0.5), "#7a6a58", 1, 0, "smoke");
            }
            continue;
        }
        // 짐을 떨군 짐꾼: 오른쪽 위로 날아가 사라진다 (처치 보상 없음)
        if (e.leaving) {
            e.x += e.speed * 1.6 * dt;
            e.alt += 14 * dt;
            e.anim += dt * 5;
            if (e.x > Math.max(VIEW.w, ENGAGE_X) + 40) { B.enemies.splice(i, 1); i--; }
            continue;
        }
        // 땅굴 벌레: 요새 앞에서 솟아난다
        if (e.under && e.x <= FORT_RIGHT + e.def.burrow) {
            e.under = false;
            let gx = projX(e.x + e.w / 2, e.z), gy = projY(e.z, 0);
            for (let k = 0; k < 10; k++) addParticle(gx + rand(-6, 6), gy, rand(-25, 25), rand(-45, -15), rand(0.4, 0.7), "#6b5440", 1, 140, "debris", null, gy);
            B.shake = Math.max(B.shake, 1.2);
        }

        if (e.under && Math.random() < 0.35) {
            let gx = projX(e.x + e.w / 2, e.z), gy = projY(e.z, 0);
            addParticle(gx + rand(2, 8), gy - 1, rand(4, 14), rand(-10, -3), 0.4, "#9a8468", 1, 0, "smoke");
        }
        // 멈출 곳. 멀리서 쏘는 적(와이번 왕, 늪 히드라 등)이 좁은 화면 밖에 서 있지 않게
        // 몸 전체가 화면 안에 들어오는 곳까지 당겨 온다. 요새에 붙는 적은 그대로.
        let stop = Math.max(FORT_RIGHT + 2, Math.min(e.stopX, VIEW.w - e.w - e.z * DEPTH_DX - 6));
        if (e.x > stop) {
            let sp = e.speed * slow;                // 요새까지 늘 같은 속도로 다가온다
            // 엄니 돌격수: 요새 앞 일정 거리부터 돌진
            if (e.def.charge && !e.charged && e.x - stop < e.def.charge.dist) {
                sp *= e.def.charge.mult;
                if (!e.def.air && Math.random() < 0.5) {
                    let gx = projX(e.x + e.w, e.z), gy = projY(e.z, 0);
                    addParticle(gx, gy - 1, rand(5, 20), rand(-8, -2), 0.35, "#8a7860", 1, 0, "smoke");
                }
            }
            e.x -= sp * dt;
            if (e.x < stop) e.x = stop;
            e.anim += dt * (e.def.air ? 5 : sp / 7);
        } else {
            // 공격
            e.anim += dt * (e.def.air ? 5 : 2);
            let rawDps = e.def.dps * waveDpsMult(w) * e.squad * e.dpsMult;
            let dps = rawDps * guard;
            // 짐꾼: 짐을 떨구고 떠난다
            if (e.def.carry) {
                let c = e.def.carry;
                for (let k = 0; k < c[1]; k++) spawnEnemyAt(c[0], e.squad, e.x + rand(-6, 6), e.z + rand(-0.08, 0.08), Math.max(4, e.alt - 6));
                e.leaving = true;
                continue;
            }
            // 엄니 돌격수: 처음 부딪칠 때 큰 피해 (둔화 중이면 절반)
            if (e.def.charge && !e.charged) {
                e.charged = true;
                let burst = rawDps * e.def.charge.hit * (e.slowT > 0 ? 0.5 : 1);
                if (B.phase == "fight") B.fortHp -= burst * guard;
                B.shake = Math.max(B.shake, 2);
                let sx = projX(FORT_RIGHT - 1, e.z), sy = projY(e.z, 6);
                for (let k = 0; k < 8; k++) addParticle(sx, sy, rand(-40, -5), rand(-40, 0), 0.4, "#ffd27a", 1, 80, "spark");
            }
            if (e.def.ranged) {
                e.atkT -= dt;
                if (e.atkT <= 0) {
                    // 한 번에 burst 발씩 (늪 히드라는 3연사). 피해 합은 초당 피해 × 공격 간격
                    e.atkT = e.def.boss ? 2.2 : (e.def.burst ? 2.4 : 1.8);
                    e.shotsLeft = e.def.burst || 1;
                    e.shotT = 0;
                    e.shotDmg = rawDps * e.atkT / e.shotsLeft;
                }
                if (e.shotsLeft > 0) {
                    e.shotT -= dt;
                    if (e.shotT <= 0) {
                        e.shotsLeft--;
                        e.shotT = 0.18;
                        let c = enemyCenter(e);
                        // 요새 옆면의 같은 깊이 지점을 노린다
                        let tx = projX(FORT_X + FRONT_X1 - 3, e.z);
                        let ty = projY(e.z, rand(10, FOUND_H + S.floors * FLOOR_H - 6));
                        let sx0 = c.x - e.w / 2 + 2;
                        let d = Math.hypot(tx - sx0, ty - c.y);
                        let sp = e.def.boss ? 130 : (e.def.sting ? 210 : 160);
                        B.projectiles.push({ kind: "fireball", sx: sx0, sy: c.y, vx: (tx - sx0) / d * sp, vy: (ty - c.y) / d * sp,
                                             tx: tx, dmg: e.shotDmg, big: !!e.def.boss, sting: !!e.def.sting, acid: !!e.def.burst, life: 4 });
                    }
                }
            } else {
                B.fortHp -= dps * dt;
                e.atkT -= dt;
                if (e.atkT <= 0) {
                    e.atkT = rand(0.5, 0.9);
                    let sx = projX(FORT_RIGHT - 1, e.z), sy = projY(e.z, rand(2, e.h - 2));
                    addParticle(sx, sy, rand(-30, -10), rand(-30, 0), 0.25, "#ffd27a", 1, 80, "spark");
                }
            }
        }
        // 주술사: 주변 아군 회복
        if (e.def.heal) {
            e.healT -= dt;
            if (e.healT <= 0) {
                e.healT = 2.0;
                let wc = enemyWorldCenter(e);
                let r2 = e.def.aura * e.def.aura;
                for (let k = 0; k < B.enemies.length; k++) {
                    let o = B.enemies[k];
                    if (o == e || o.def.boss) continue;
                    let oc = enemyWorldCenter(o);
                    if (worldDist2(oc.x, oc.z, 0, wc.x, wc.z, 0) < r2) {
                        o.hp = Math.min(o.maxHp, o.hp + o.maxHp * e.def.heal);
                        let sc = enemyCenter(o);
                        addParticle(sc.x, sc.y - o.h / 2, 0, -18, 0.5, "#c77dff", 1, 0, "spark");
                    }
                }
                let gc = { x: projX(e.x + e.w / 2, e.z), y: projY(e.z, 0) };
                addParticle(gc.x, gc.y, 0, 0, 0.4, "#c77dff", e.def.aura * 0.5, 0, "ring");
            }
        }
    }
}

// ---------- 표적 찾기 ----------
// (px, pz, palt) 세계 좌표에서 사거리 안의 적 중 요새에 가장 가까운 적
function findTarget(px, pz, palt, range, airOK, groundOK) {
    let best = null, bestX = 1e9;
    let r2 = range * range;
    for (let i = 0; i < B.enemies.length; i++) {
        let e = B.enemies[i];
        if (!targetable(e)) continue;
        if (e.def.air && !airOK) continue;
        if (!e.def.air && !groundOK) continue;
        if (e.x > TARGET_MAX_X) continue;
        let c = enemyWorldCenter(e);
        if (worldDist2(c.x, c.z, c.alt, px, pz, palt) > r2) continue;
        if (e.x < bestX) { bestX = e.x; best = e; }
    }
    return best;
}

// ---------- 피해와 처치 ----------
// 곡사(박격포·포격 지원·시약병) 범위 피해를 처리하는 중이면 true. 가시 껍질 거북의 정면 껍질을 넘는다
let ARC_HIT = false;

function dealDamage(e, dmg, pierce, showText, color) {
    if (e.hp <= 0) return;
    let eff = pierce ? dmg : Math.max(dmg * 0.2, dmg - e.armor);
    // 바위트롤 족장 곁의 마물: 받는 피해 감소
    for (let k = 0; k < B.auraSources.length; k++) {
        let src = B.auraSources[k];
        if (src == e || src.hp <= 0) continue;
        let a = src.def.guardAura;
        if (Math.abs(src.x - e.x) < a.r && worldDist2(src.x, src.z, 0, e.x, e.z, 0) < a.r * a.r) { eff *= 1 - a.cut; break; }
    }
    if (e.def.frontShell && !ARC_HIT) {
        eff = Math.max(dmg * 0.2, eff * e.def.frontShell);
        if (e.flashCd <= 0) {
            let c = enemyCenter(e);
            addParticle(c.x - e.w / 2, c.y, rand(-20, -5), rand(-15, 5), 0.2, "#e8e0c8", 1, 0, "spark");
        }
    }
    e.hp -= eff;
    // 피격 번쩍임은 잠깐만 (연사에 맞아도 계속 하얗게 보이지 않게)
    if (e.flashCd <= 0) { e.flash = 0.05; e.flashCd = 0.22; }
    if (showText) {
        let c = enemyCenter(e);
        addText(c.x + rand(-3, 3), c.y - e.h / 2 - 4, shortNum(eff), color || "#fff3c4");
    }
    if (e.hp <= 0) killEnemy(e);
}

function killEnemy(e) {
    const w = B.level;
    let gold = e.def.gold * waveGoldMult(w) * e.squad * (e.goldMult || 1) * (1 + B.goldBonus);
    S.gold += gold;
    B.goldThisWave += gold;
    S.stats.kills += e.squad;
    let c = enemyCenter(e);
    let col = e.def.color || "#8a3b2e";
    let floorY = projY(e.z, 0);
    for (let k = 0; k < 8; k++) addParticle(c.x, c.y, rand(-40, 40), rand(-60, -10), rand(0.3, 0.6), col, 1, 160, "debris", null, floorY);
    for (let k = 0; k < 4; k++) addParticle(c.x + rand(-4, 4), c.y + rand(-3, 3), rand(-8, 8), rand(-14, -4), rand(0.5, 0.9), "#6a5a6a", 2, 0, "smoke");
    addParticle(c.x, c.y - 4, rand(-10, 10), -40, 0.7, "#ffd23a", 1, 60, "spark");
    if (e.def.elite) {
        S.steel += e.def.steel;
        B.shake = Math.max(B.shake, 2.5);
        explosion(c.x, c.y, 14, 0);
    }
    if (e.def.boss) {
        S.steel += e.def.steel;
        S.stats.bossKills++;
        B.shake = 5;
        for (let k = 0; k < 6; k++) explosion(c.x + rand(-14, 14), c.y + rand(-10, 10), 22, k * 0.08);
        addText(c.x, c.y - 20, "+" + shortNum(gold), "#ffd23a");
        if (B.boss == e) B.boss = null;
        if (typeof onBossKilled == "function") onBossKilled(e);
    }
    let idx = B.enemies.indexOf(e);
    if (idx >= 0) B.enemies.splice(idx, 1);
    // 산성 슬라임: 작은 슬라임으로 나뉜다
    if (e.def.split) {
        for (let k = 0; k < e.def.split; k++) spawnEnemyAt(e.def.splitInto, e.squad, e.x + rand(-5, 5), e.z + rand(-0.07, 0.07), 0);
    }
}

// 범위 피해: (wx, wz) 세계 좌표 땅 위 한 점 기준. airToo 면 공중 적도 (높이는 무시)
function splashDamage(wx, wz, radius, dmg, airToo, pierce, slow) {
    ARC_HIT = true;
    for (let i = B.enemies.length - 1; i >= 0; i--) {
        let e = B.enemies[i];
        if (i >= B.enemies.length) continue;          // 분열로 배열이 바뀌었을 수 있다
        if (e.def.air && !airToo) continue;
        if (e.under) continue;
        let c = enemyWorldCenter(e);
        let r = radius + e.w * 0.3;
        if (worldDist2(c.x, c.z, 0, wx, wz, 0) <= r * r) {
            if (slow) { e.slowT = 2.5; e.slowAmt = slow; }
            dealDamage(e, dmg, pierce, true, slow ? "#b8f5c4" : "#ffcf8a");
        }
    }
    ARC_HIT = false;
}

// ---------- 포대 ----------
function updateTurrets(dt) {
    for (let f = 0; f < S.floors; f++) {
        for (let s = 0; s < SLOTS_PER_FLOOR; s++) {
            let type = S.slots[f][s];
            let st = B.turretState[f][s];
            if (st.recoil > 0) st.recoil -= dt * 4;
            if (!type || S.turretLv[type] <= 0) continue;
            const T = TURRETS[type];
            let p = turretPivot(f, s);
            let tw = turretWorld(f, s);
            let target = findTarget(tw.x, tw.z, tw.alt, T.range * (1 + B.floorRange[f]), T.air, true);
            if (target) {
                let c = enemyCenter(target);
                let want = Math.atan2(c.y - p.y, c.x - p.x);
                st.angle += (want - st.angle) * Math.min(1, dt * 14);
            } else {
                st.angle += (-0.2 - st.angle) * Math.min(1, dt * 3);
            }
            st.cd -= dt;
            if (st.cd > 0 || !target) continue;
            st.cd = 1 / turretRate(type, f);
            fireTurret(type, f, s, st, p, tw, target);
        }
    }
}

function fireTurret(type, f, s, st, p, tw, target) {
    let dmg = turretDamage(type, f);
    let c = enemyCenter(target);
    let mx = p.x + Math.cos(st.angle) * 9, my = p.y + Math.sin(st.angle) * 9;
    if (type == "gatling") {
        st.shots++;
        let rune = (st.shots % 8 == 0);
        let tx = c.x + rand(-2, 2), ty = c.y + rand(-2, 2);
        addLine(mx, my, tx, ty, rune ? "#4fd1c5" : "#ffe9a8", 0.05);
        addParticle(mx, my, 0, 0, 0.05, "#fff3c4", 1, 0, "flash");
        dealDamage(target, rune ? dmg * 3 : dmg, false, rune, rune ? "#7fe6dc" : null);
        st.recoil = 0.3;
    } else if (type == "mortar") {
        let lead = target.def.air ? 0 : target.speed * 1.0;
        let wx = Math.max(FORT_RIGHT + 6, target.x + target.w / 2 - lead);
        launchArc("mortar", p.x + 3, p.y - 6, wx, target.z, 1.0, dmg, TURRETS.mortar.splash, 0);
        for (let k = 0; k < 4; k++) addParticle(p.x + 3, p.y - 7, rand(-10, 10), rand(-30, -10), 0.5, "#8a8090", 2, 0, "smoke");
        addParticle(p.x + 3, p.y - 7, 0, 0, 0.06, "#ffb347", 2, 0, "flash");
        st.recoil = 0.5;
    } else if (type == "fieldgun") {
        // 표적이 있는 '줄'(깊이)을 따라 관통하는 포탄
        B.projectiles.push({ kind: "shell", x: tw.x + 9, x0: tw.x + 9, z0: tw.z, zt: target.z, z: tw.z,
                             alt0: tw.alt, alt: tw.alt, dmg: dmg, hit: {}, maxX: tw.x + TURRETS.fieldgun.range + 30, sx: mx, sy: my });
        addParticle(mx, my, 0, 0, 0.08, "#e0fffb", 3, 0, "flash");
        for (let k = 0; k < 5; k++) addParticle(mx, my, rand(10, 40), rand(-15, 15), 0.4, "#9aa6b2", 2, 0, "smoke");
        B.shake = Math.max(B.shake, 1.2);
        st.recoil = 1;
    } else if (type == "coil") {
        let ox = p.x, oy = p.y - 9;
        let hitIds = {};
        let cur = target, px = ox, py = oy, mult = 1;
        let n = coilChain();
        for (let k = 0; k < n && cur; k++) {
            let cc = enemyCenter(cur);
            addLine(px, py, cc.x, cc.y, "#4fd1c5", 0.12, true);
            addLine(px, py, cc.x, cc.y, "#e0fffb", 0.06, true);
            hitIds[cur.id] = true;
            dealDamage(cur, dmg * mult, false, k == 0, "#7fe6dc");
            px = cc.x; py = cc.y; mult *= 0.85;
            // 다음 표적: 세계 좌표로 가장 가까운 다른 적
            let wc = enemyWorldCenter(cur);
            let next = null, bd = 50 * 50;
            for (let i = 0; i < B.enemies.length; i++) {
                let o = B.enemies[i];
                if (hitIds[o.id] || !targetable(o)) continue;
                let oc = enemyWorldCenter(o);
                let d = worldDist2(oc.x, oc.z, oc.alt, wc.x, wc.z, wc.alt);
                if (d < bd) { bd = d; next = o; }
            }
            cur = next;
        }
        addParticle(ox, oy, 0, 0, 0.1, "#c8faf4", 2, 0, "flash");
    }
}

// 포물선 탄 (박격포, 플라스크). 화면에서 (sx, sy) 에서 출발해 세계 좌표 (wx, wz) 땅에 떨어진다
// alt 를 주면 그 높이(공중 적)에서 터진다
function launchArc(kind, sx, sy, wx, wz, T, dmg, splash, slow, alt) {
    const g = 260;
    let tx = projX(wx, wz), ty = projY(wz, alt || 3);
    B.projectiles.push({
        kind: kind, sx: sx, sy: sy, vx: (tx - sx) / T, vy: (ty - sy - 0.5 * g * T * T) / T, g: g,
        life: T, wx: wx, wz: wz, dmg: dmg, splash: splash, slow: slow || 0
    });
}

// ---------- 영웅 ----------
// 가장 강한 적 (최대 체력이 가장 큰 적. 보스가 있으면 보스)
function findStrongest(px, pz, palt, range) {
    let best = null, bestHp = -1;
    let r2 = range * range;
    for (let i = 0; i < B.enemies.length; i++) {
        let e = B.enemies[i];
        if (!targetable(e) || e.x > TARGET_MAX_X) continue;
        let c = enemyWorldCenter(e);
        if (worldDist2(c.x, c.z, c.alt, px, pz, palt) > r2) continue;
        let score = e.maxHp + (e.def.boss ? 1e12 : 0);
        if (score > bestHp) { bestHp = score; best = e; }
    }
    return best;
}

function updateHeroes(dt) {
    for (let i = 0; i < HERO_ORDER.length; i++) {
        let id = HERO_ORDER[i];
        if (!heroDeployed(id)) continue;
        let hs = S.heroes[id];
        const H = HEROES[id];
        if (id == "engineer") {
            B.fortHp = Math.min(B.fortMax, B.fortHp + B.fortMax * heroBuff(H.repairPerLv, H.repairPerLv, hs.lv, H.repairMax) * dt);
        }
        B.heroCd[id] -= dt;
        if (B.heroCd[id] > 0) continue;
        let p = heroPos(hs.floor, hs.slot);
        let hx = p.x + 20, hy = p.y - 12;                       // 화면 위치 (발코니, 손 높이)
        let hwx = hx, hwz = 0.05, hwalt = VIEW.ground - hy;      // 세계 위치 (앞면이라 깊이 0 근처)
        const A = H.attack;
        let target = (A.kind == "snipe") ? findStrongest(hwx, hwz, hwalt, A.range) : findTarget(hwx, hwz, hwalt, A.range, true, true);
        if (!target) continue;
        B.heroCd[id] = 1 / A.rate;
        B.heroAtkAnim[id] = 0.18;
        let dmg = A.damage * heroAttackMult(hs.lv);
        let c = enemyCenter(target);
        // 사거리와 표적 판정은 위의 기존 좌표를 유지하고, 그림만 공격 자세에 맞춘다.
        const { x: ox, y: oy } = heroCastPoint(id, p);
        const behindHeroes = hs.slot === 0;
        if (A.kind == "bolt") {
            addLine(ox, oy, c.x, c.y, "#ffd27a", 0.06, false, behindHeroes);
            dealDamage(target, dmg, false, false);
        } else if (A.kind == "rifle") {
            addLine(ox, oy, c.x, c.y, "#ffffff", 0.07, false, behindHeroes);
            addParticle(ox, oy, 0, 0, 0.06, "#fff3c4", 1, 0, "flash");
            dealDamage(target, dmg, true, true, "#ffffff");
        } else if (A.kind == "snipe") {
            addLine(ox, oy, c.x, c.y, "#9fe0ff", 0.12, false, behindHeroes);
            addLine(ox, oy, c.x, c.y, "#ffffff", 0.05, false, behindHeroes);
            addParticle(ox, oy, 0, 0, 0.08, "#e0fffb", 1, 0, "flash");
            addParticle(c.x, c.y, 0, 0, 0.12, "#9fe0ff", 4, 0, "ring");
            dealDamage(target, dmg, true, true, "#9fe0ff");
        } else if (A.kind == "orb") {
            addLine(ox, oy, c.x, c.y, "#58f1d8", 0.1, true, behindHeroes);
            addParticle(c.x, c.y, 0, 0, 0.25, "#9cc4ff", 5, 0, "ring");
            dealDamage(target, dmg, true, false);
        } else if (A.kind == "pistol") {
            addLine(ox, oy, c.x, c.y, "#ffe9a8", 0.05, false, behindHeroes);
            addParticle(ox, oy, 0, 0, 0.05, "#fff3c4", 1, 0, "flash");
            dealDamage(target, dmg, false, false);
        } else if (A.kind == "flask") {
            let lead = target.def.air ? 0 : target.speed * 0.8;
            let alt = target.def.air ? target.alt + target.h / 2 : 3;
            launchArc("flask", ox, oy, target.x + target.w / 2 - lead, target.z, 0.8, dmg, A.splash, A.slow, alt);
        }
    }
}

// ---------- 탄환 ----------
function updateProjectiles(dt) {
    for (let i = B.projectiles.length - 1; i >= 0; i--) {
        let p = B.projectiles[i];
        let remove = false;
        if (p.kind == "mortar" || p.kind == "flask") {
            p.vy += p.g * dt;
            p.sx += p.vx * dt; p.sy += p.vy * dt;
            p.life -= dt;
            if (p.kind == "mortar" && Math.random() < 0.6) addParticle(p.sx, p.sy, 0, -5, 0.3, "#7a7080", 1, 0, "smoke");
            if (p.life <= 0) {
                remove = true;
                if (p.kind == "mortar") {
                    explosion(p.sx, p.sy, p.splash, 0);
                    splashDamage(p.wx, p.wz, p.splash, p.dmg, false, false, 0);
                    B.shake = Math.max(B.shake, 0.8);
                } else {
                    for (let k = 0; k < 10; k++) addParticle(p.sx + rand(-p.splash, p.splash) * 0.6, p.sy - rand(0, 6), rand(-6, 6), rand(-12, -2), rand(0.5, 1.0), "#7bd389", 2, 0, "smoke");
                    addParticle(p.sx, p.sy, 0, 0, 0.3, "#b8f5c4", p.splash, 0, "ring");
                    splashDamage(p.wx, p.wz, p.splash, p.dmg, true, false, p.slow);
                }
            }
        } else if (p.kind == "shell") {
            // 거치대에서 나와 표적의 줄(깊이)과 땅 높이로 서서히 내려앉은 뒤 그 줄을 따라 날아간다
            p.x += 430 * dt;
            let blend = clamp((p.x - p.x0) / 36, 0, 1);
            p.z = p.z0 + (p.zt - p.z0) * blend;
            p.alt = p.alt0 + (4 - p.alt0) * blend;
            p.sx = projX(p.x, p.z); p.sy = projY(p.z, p.alt);
            if (blend > 0.5) {
                for (let k = 0; k < B.enemies.length; k++) {
                    let e = B.enemies[k];
                    if (e.def.air || p.hit[e.id] || e.under) continue;
                    if (Math.abs(e.z - p.z) > LANE_HALF) continue;
                    if (p.x >= e.x && p.x <= e.x + e.w + 4) {
                        p.hit[e.id] = true;
                        let c = enemyCenter(e);
                        addParticle(c.x, c.y, 0, 0, 0.08, "#e0fffb", 3, 0, "flash");
                        dealDamage(e, p.dmg, true, true, "#7fe6dc");
                        k--;   // 처치되어 배열이 줄었을 수 있음 (같은 칸 다시 검사, hit 표시로 중복 방지)
                        if (k < -1) k = -1;
                    }
                }
            }
            if (Math.random() < 0.5) addParticle(p.sx - 4, p.sy, 0, 0, 0.15, "#4fd1c5", 1, 0, "spark");
            if (p.x > p.maxX || p.sx > VIEW.w + 40) remove = true;
        } else if (p.kind == "fireball") {
            p.sx += p.vx * dt; p.sy += p.vy * dt; p.life -= dt;
            if (p.sting) { if (Math.random() < 0.3) addParticle(p.sx + 2, p.sy, 0, 0, 0.15, "#c8e060", 1, 0, "spark"); }
            else if (Math.random() < 0.8) addParticle(p.sx, p.sy, rand(-5, 5), rand(-5, 5), 0.25, "#ff7a3c", 1, 0, "spark", "#7a2a1a");
            if (p.sx <= p.tx || p.life <= 0) {
                remove = true;
                // 피해 감소는 맞는 순간에 한 번만 적용한다 (결계가 켜져 있으면 막힌다)
                if (B.phase == "fight") B.fortHp -= p.dmg * fortDamageMult();
                if (B.barrierT > 0) addParticle(p.sx, p.sy, 0, 0, 0.3, "#9cf5ea", 6, 0, "ring");
                explosion(p.sx, p.sy, p.big ? 14 : (p.sting ? 4 : 8), 0);
            }
        } else if (p.kind == "barrage") {
            if (p.delay > 0) { p.delay -= dt; continue; }
            p.sy += p.vy * dt;
            addParticle(p.sx, p.sy - 4, rand(-3, 3), -10, 0.3, "#ff9a3c", 1, 0, "spark", "#6a5a6a");
            if (p.sy >= p.sty) {
                remove = true;
                explosion(p.sx, p.sty, 26, 0);
                splashDamage(p.wx, p.wz, 30, p.dmg, true, false, 0);
                B.shake = Math.max(B.shake, 2);
            }
        }
        if (remove) B.projectiles.splice(i, 1);
    }
}

// ---------- 이펙트 (모두 화면 좌표) ----------
// floorY: 파편이 튕기는 땅 높이 (주지 않으면 맨 앞 땅)
function addParticle(x, y, vx, vy, life, color, size, grav, kind, color2, floorY) {
    if (B.particles.length >= MAX_PARTICLES) B.particles.shift();
    B.particles.push({ x: x, y: y, vx: vx, vy: vy, life: life, max: life, color: color, size: size, grav: grav || 0,
                       kind: kind || "spark", color2: color2, floorY: floorY });
}
function addLine(x0, y0, x1, y1, color, life, jag, behindHeroes = false) {
    let L = { x0: x0, y0: y0, x1: x1, y1: y1, color: color, life: life, behindHeroes };
    if (jag) { L.jag = []; for (let k = 0; k < 8; k++) L.jag.push(randInt(-3, 3)); }
    B.lines.push(L);
}
function addText(x, y, s, color) {
    if (B.texts.length > 18) B.texts.shift();
    B.texts.push({ x: x, y: y, s: s, color: color, life: 0.7 });
}
function explosion(x, y, r, delay) {
    addParticle(x, y, 0, 0, 0.09 + delay, "#fff3c4", Math.max(2, Math.floor(r / 4)), 0, "flash");
    addParticle(x, y, 0, 0, 0.28 + delay, "#ffb347", r, 0, "ring");
    for (let k = 0; k < 10; k++) addParticle(x, y - 2, rand(-r * 3, r * 3), rand(-r * 4, -r), rand(0.3, 0.6) + delay, k % 2 ? "#ffd23a" : "#ff7a3c", 1, 220, "debris", "#7a3a1a", y + 2);
    for (let k = 0; k < 6; k++) addParticle(x + rand(-r / 2, r / 2), y - rand(0, r / 2), rand(-6, 6), rand(-16, -6), rand(0.6, 1.1) + delay, "#5e5262", 2, 0, "smoke");
}

function updateEffects(dt) {
    for (let i = B.particles.length - 1; i >= 0; i--) {
        let p = B.particles[i];
        p.life -= dt;
        if (p.life <= 0) { B.particles.splice(i, 1); continue; }
        p.vy += p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.kind == "debris") {
            let fy = (p.floorY != undefined) ? p.floorY : VIEW.ground + 2;
            if (p.y > fy) { p.y = fy; p.vy *= -0.3; p.vx *= 0.5; }
        }
    }
    for (let i = B.lines.length - 1; i >= 0; i--) {
        B.lines[i].life -= dt;
        if (B.lines[i].life <= 0) B.lines.splice(i, 1);
    }
    for (let i = B.texts.length - 1; i >= 0; i--) {
        let t = B.texts[i];
        t.life -= dt; t.y -= 14 * dt;
        if (t.life <= 0) B.texts.splice(i, 1);
    }
}

// 굴뚝 증기, 포탈 불꽃, 피해 연기
function ambientEffects(dt) {
    // 도트 그림 요새면 지붕 아래쪽, 예전 성이면 옥상에서 피해 연기가 오른다
    let roof = fortArtReady() ? fortTopY() + 18 : roofTop();
    let steamRate = B.overdriveT > 0 ? 18 : 4;
    if (!fortArtReady()) {
        // 굴뚝 증기는 굴뚝이 있는 예전 성에만 (교두보 요새 그림에는 굴뚝이 없다)
        let c0 = chimneyTop(0), c1 = chimneyTop(1);
        if (Math.random() < dt * steamRate) addParticle(c0.x + rand(-1, 1), c0.y, rand(-3, 3), rand(-14, -8), rand(1.0, 1.6), "#cfc8d8", 2, -2, "smoke", "#8a8296");
        if (Math.random() < dt * steamRate * 0.7) addParticle(c1.x + rand(-1, 1), c1.y, rand(-3, 3), rand(-12, -6), rand(0.9, 1.4), "#cfc8d8", 2, -2, "smoke", "#8a8296");
    }
    let pc = portalCenter();
    if (Math.random() < dt * 5) addParticle(pc.x + rand(-26, 26), pc.y + rand(-40, 40), rand(-4, 4), rand(-8, -2), rand(0.6, 1.2), "#7fe6dc", 1, 0, "spark", "#2e9a8f");
    let ratio = B.fortHp / B.fortMax;
    if (ratio < 0.5 && Math.random() < dt * 8) addParticle(FORT_X + rand(10, 60), roof - rand(4, 20), rand(-3, 3), rand(-16, -8), rand(0.8, 1.4), "#3a3238", 3, 0, "smoke");
    if (ratio < 0.25 && Math.random() < dt * 10) addParticle(FORT_X + rand(14, 56), roof - rand(0, 10), rand(-4, 4), rand(-24, -10), rand(0.3, 0.6), "#ff7a3c", 1, 0, "spark", "#ffd23a");
    if (B.overdriveT > 0) {
        for (let f = 0; f < S.floors; f++) {
            if (Math.random() < dt * 6) {
                let m = mountPos(f, randInt(0, 1));
                addParticle(m.x + 2, m.y, rand(-4, 4), rand(-14, -6), 0.6, "#e8e2d4", 1, 0, "smoke");
            }
        }
    }
}

// ---------- 웨이브 결과 ----------
function waveCleared() {
    const w = B.level;
    let gold = Math.floor(waveClearGold(w) * (1 + supplyBonus() + B.goldBonus));
    let steel = waveClearSteel(w) * (MODE == "camp" ? CAMP_STEEL_MULT : 1) + (B.bossWave ? BOSS_CLEAR_STEEL : 0);
    S.gold += gold; S.steel += steel;
    B.goldThisWave += gold;
    S.bestWave = Math.max(S.bestWave, S.wave);
    S.lastWaveGoldPerSec = B.goldThisWave / Math.max(15, B.waveTime + 4);
    B.phase = "cleared";
    B.timer = 2.0;
    if (typeof onWaveCleared == "function") onWaveCleared(S.wave, gold, steel);
}

function waveFailed() {
    B.fortHp = 0;
    B.phase = "failed";
    B.timer = 3.0;
    S.stats.fails++;
    noteWaveFailed();
    B.shake = 4;
    for (let k = 0; k < 5; k++) explosion(FORT_X + rand(10, 60), VIEW.ground - rand(10, 20 + S.floors * 25), 16, k * 0.1);
    if (typeof onWaveFailed == "function") onWaveFailed(S.wave);
}

// ---------- 영웅 스킬 ----------
// 배치된 영웅만 쓸 수 있고, 자원 없이 재사용 시간만 있다.
function fortDamageMult() {
    return B.barrierT > 0 ? 0 : 1 - B.fortGuard;
}

function canUseSkill(id) {
    return B.phase == "fight" && heroDeployed(id) && B.skillCd[id] <= 0;
}

// 기본 공격과 스킬이 같은 무기 끝에서 출발한다. 사격 자세는 오른쪽으로 한 칸 이동한다.
function heroCastPoint(id, p) {
    const hs = S.heroes[id];
    if (!p) p = heroPos(hs.floor, hs.slot);
    const origin = HERO_SHOT_ORIGIN[id];
    if (origin) return { x: p.x + 1 + origin.x, y: p.y - 26 + origin.y };
    return { x: p.x + 20, y: p.y - 12 };
}

function useSkill(id) {
    if (!canUseSkill(id)) return false;
    const K = SKILLS[id];
    B.skillCdMax[id] = K.cooldown * (1 - B.skillCdr);
    B.skillCd[id] = B.skillCdMax[id];
    B.heroAtkAnim[id] = 0.4;

    if (id == "engineer") {
        B.fortHp = Math.min(B.fortMax, B.fortHp + B.fortMax * K.heal);
        for (let k = 0; k < 24; k++) addParticle(FORT_X + rand(6, 60), VIEW.ground - rand(4, 14 + S.floors * 30), rand(-6, 6), rand(-20, -8), rand(0.5, 0.9), "#7fe6dc", 1, 0, "spark", "#e0fffb");
    } else if (id == "gunner") {
        // 적이 많이 모인 곳(가로 위치와 깊이의 평균)에 포탄을 쏟아붓는다
        let c = enemyCluster();
        let dmg = Math.max(25, totalTurretDps() * K.power);
        let maxX = Math.min(ENGAGE_X, VIEW.w) - 8;
        for (let k = 0; k < K.shells; k++) {
            let wx = clamp(c.x + rand(-50, 50), FORT_RIGHT + 8, maxX);
            let wz = clamp(c.z + rand(-0.35, 0.35), 0.03, 0.97);
            B.projectiles.push({ kind: "barrage", wx: wx, wz: wz, sx: projX(wx, wz), sy: -10, vy: 240, sty: projY(wz, 0),
                                 delay: k * 0.11 + rand(0, 0.08), dmg: dmg });
        }
    } else if (id == "alchemist") {
        // 무리 주변에 시약병을 흩뿌린다. 맞은 적은 느려진다.
        const hp = heroCastPoint(id);
        let c = enemyCluster();
        let dmg = Math.max(15, totalTurretDps() * K.power);
        let maxX = Math.min(ENGAGE_X, VIEW.w) - 8;
        for (let k = 0; k < K.flasks; k++) {
            let wx = clamp(c.x + rand(-55, 55), FORT_RIGHT + 8, maxX);
            let wz = clamp(c.z + rand(-0.4, 0.4), 0.03, 0.97);
            launchArc("flask", hp.x, hp.y, wx, wz, 0.6 + k * 0.07, dmg, K.splash, K.slow, 3);
        }
    } else if (id == "quartermaster") {
        B.overdriveT = K.duration;
    } else if (id == "marksman") {
        // 0.3초 간격으로 그때그때 가장 강한 적을 쏜다
        let dmg = Math.max(60, totalTurretDps() * K.power);
        for (let k = 0; k < K.shots; k++) B.snipeQueue.push({ t: k * 0.3, dmg: dmg });
    } else if (id == "warden") {
        B.barrierT = K.duration;
        for (let k = 0; k < 20; k++) addParticle(FORT_X + rand(0, 70), VIEW.ground - rand(4, 14 + S.floors * 30), 0, rand(-14, -6), rand(0.5, 0.9), "#9cf5ea", 1, 0, "spark", "#e0fffb");
    }
    return true;
}

// 적 무리의 중심 (없으면 요새 앞)
function enemyCluster() {
    let sx = 0, sz = 0, n = 0;
    for (let i = 0; i < B.enemies.length; i++) {
        if (B.enemies[i].x > TARGET_MAX_X || B.enemies[i].under) continue;
        sx += B.enemies[i].x; sz += B.enemies[i].z; n++;
    }
    if (n == 0) return { x: FORT_RIGHT + 90, z: 0.5 };
    return { x: sx / n, z: sz / n };
}

// 관통 저격의 남은 탄을 차례로 쏜다
function updateSnipeQueue(dt) {
    if (B.snipeQueue.length == 0) return;
    for (let i = B.snipeQueue.length - 1; i >= 0; i--) {
        let q = B.snipeQueue[i];
        q.t -= dt;
        if (q.t > 0) continue;
        B.snipeQueue.splice(i, 1);
        let target = findStrongest(0, 0.5, 0, 1e9);
        if (!target || !heroDeployed("marksman")) continue;
        const { x: mx, y: my } = heroCastPoint("marksman");
        const behindHeroes = S.heroes.marksman.slot === 0;
        let c = enemyCenter(target);
        B.heroAtkAnim.marksman = 0.18;
        addLine(mx, my, c.x, c.y, "#ffe08a", 0.18, false, behindHeroes);
        addLine(mx, my, c.x, c.y, "#ffffff", 0.08, false, behindHeroes);
        addParticle(mx, my, 0, 0, 0.1, "#fff3c4", behindHeroes ? 1 : 2, 0, "flash");
        addParticle(c.x, c.y, 0, 0, 0.2, "#ffe08a", 7, 0, "ring");
        dealDamage(target, q.dmg, true, true, "#ffe08a");
    }
}

// "스킬 자동 사용"을 켜면 영웅마다 알맞은 때에 쓴다
function autoSkills() {
    let ratio = B.fortHp / B.fortMax;
    let many = B.enemies.length;
    let boss = !!B.boss;
    if (ratio < 0.4 && canUseSkill("engineer")) useSkill("engineer");
    if (ratio < 0.55 && many >= 6 && canUseSkill("warden")) useSkill("warden");
    if ((many >= 10 || boss) && canUseSkill("gunner")) useSkill("gunner");
    if ((many >= 8 || boss) && canUseSkill("alchemist")) useSkill("alchemist");
    if ((many >= 14 || boss) && canUseSkill("quartermaster")) useSkill("quartermaster");
    if ((boss || many >= 12) && canUseSkill("marksman")) useSkill("marksman");
}
