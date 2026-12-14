// ================================================================
//  battle.js — 전투 시스템
//
//  S : 세이브 데이터 (자원, 레벨, 배치 등 저장되는 것)
//  B : 전투 상태 (지금 화면에 있는 적, 탄환, 이펙트 등. 저장 안 함)
//
//  웨이브 흐름: prep(준비) → fight(전투) → cleared(성공) 또는 failed(실패) → 다음 prep
// ================================================================

let S = null;
let B = null;

const ENGAGE_X = 300;      // 이보다 멀리 있는 적은 빠르게 다가온다 (화면 폭과 상관없이 난이도 유지)
const MAX_PARTICLES = 700;

function initBattle() {
    B = {
        phase: "prep", timer: 1.5, startRequested: false,
        enemies: [], spawnQueue: [], spawnTimer: 0, spawnInterval: 0.8,
        projectiles: [], particles: [], lines: [], texts: [],
        fortHp: 1, fortMax: 1,
        shake: 0, overdriveT: 0,
        skillCd: { barrage: 0, overdrive: 0, repair: 0 },
        turretState: [], heroCd: {}, heroAtkAnim: {},
        boss: null, waveTime: 0, goldThisWave: 0, nextId: 1,
        floorDmg: [0, 0, 0], floorRate: [0, 0, 0], allDmg: 0,
        paused: false
    };
    for (let f = 0; f < MAX_FLOORS; f++) {
        B.turretState.push([]);
        for (let s = 0; s < SLOTS_PER_FLOOR; s++) B.turretState[f].push({ cd: rand(0, 0.5), angle: -0.2, recoil: 0, shots: 0 });
    }
    for (let i = 0; i < HERO_ORDER.length; i++) { B.heroCd[HERO_ORDER[i]] = 0.5; B.heroAtkAnim[HERO_ORDER[i]] = 0; }
    prepareWave();
}

// ---------- 웨이브 준비 ----------
function prepareWave() {
    B.phase = "prep";
    B.timer = 1.6;
    B.startRequested = false;
    B.enemies = [];
    B.projectiles = [];
    B.fortMax = wallMaxHp(S.fac.wall);
    B.fortHp = B.fortMax;
    B.boss = null;
    B.waveTime = 0;
    B.goldThisWave = 0;
    B.overdriveT = 0;
    buildSpawnQueue(S.wave);
}

function buildSpawnQueue(w) {
    let comp = waveComposition(w);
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
    B.spawnQueue = units;
    B.spawnInterval = clamp(24 / Math.max(1, units.length), 0.22, 1.1);
    B.spawnTimer = 0.3;
}

function spawnEnemy(u) {
    const def = ENEMIES[u.type];
    const fr = SPR.enemy[u.type][0];
    const w = S.wave;
    let e = {
        id: B.nextId++, type: u.type, def: def, squad: u.squad,
        w: fr.w, h: fr.h,
        x: Math.max(VIEW.w + 6, ENGAGE_X + 10) + rand(0, 20),
        y: 0,
        maxHp: def.hp * waveHpMult(w) * u.squad,
        speed: def.speed * rand(0.9, 1.1),
        anim: rand(0, 2), flash: 0, flashCd: 0, slowT: 0, slowAmt: 0,
        atkT: rand(0, 1), healT: rand(0, 2),
        armor: def.armor * waveArmorMult(w)
    };
    e.hp = e.maxHp;
    if (def.air) {
        e.y = VIEW.ground - (def.boss ? rand(62, 72) : rand(48, 88));
        e.stopX = FORT_RIGHT + (def.ranged || 20) * rand(0.75, 1.0);
    } else {
        e.y = VIEW.ground + 1 + randInt(0, 3);
        e.stopX = FORT_RIGHT + 2 + rand(0, 10);
    }
    B.enemies.push(e);
    if (def.boss) {
        B.boss = e;
        B.shake = Math.max(B.shake, 3);
        if (typeof onBossSpawn == "function") onBossSpawn(e);
    }
}

// ---------- 능력치 계산 ----------
function computeBonuses() {
    for (let f = 0; f < MAX_FLOORS; f++) { B.floorDmg[f] = 0; B.floorRate[f] = 0; }
    B.allDmg = 0;
    let eng = S.heroes.engineer, gun = S.heroes.gunner;
    if (eng.joined && eng.floor >= 0) B.floorRate[eng.floor] += HEROES.engineer.floorRate + HEROES.engineer.floorRatePerLv * (eng.lv - 1);
    if (gun.joined && gun.floor >= 0) B.floorDmg[gun.floor] += HEROES.gunner.floorDmg + HEROES.gunner.floorDmgPerLv * (gun.lv - 1);
    if (gun.joined) B.allDmg += HEROES.gunner.allDmgPerLv * gun.lv;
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
    B.shake *= Math.pow(0.02, dt);
    for (let k in B.heroAtkAnim) if (B.heroAtkAnim[k] > 0) B.heroAtkAnim[k] -= dt;

    if (B.phase == "prep") {
        B.timer -= dt;
        if (B.timer <= 0 && (S.settings.auto || B.startRequested)) {
            B.phase = "fight";
            if (typeof onWaveStart == "function") onWaveStart(S.wave);
        }
    } else if (B.phase == "fight") {
        B.waveTime += dt;
        updateSpawning(dt);
        updateEnemies(dt);
        updateTurrets(dt);
        updateHeroes(dt);
        if (S.settings.autoSkill) autoSkills();
        if (B.fortHp <= 0) waveFailed();
        else if (B.spawnQueue.length == 0 && B.enemies.length == 0) waveCleared();
    } else if (B.phase == "cleared") {
        B.timer -= dt;
        if (B.timer <= 0) {
            S.wave++;
            if (typeof onWaveAdvance == "function") onWaveAdvance(S.wave);
            prepareWave();
        }
    } else if (B.phase == "failed") {
        B.timer -= dt;
        updateEnemies(dt * 0.3);
        if (B.timer <= 0) prepareWave();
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

function enemyCenter(e) { return { x: e.x + e.w / 2, y: e.y - e.h / 2 }; }

function updateEnemies(dt) {
    const w = S.wave;
    for (let i = 0; i < B.enemies.length; i++) {
        let e = B.enemies[i];
        if (e.flash > 0) e.flash -= dt;
        if (e.flashCd > 0) e.flashCd -= dt;
        let slow = 1;
        if (e.slowT > 0) { e.slowT -= dt; slow = 1 - e.slowAmt; }
        if (e.def.regen) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * e.def.regen * dt);

        if (e.x > e.stopX) {
            let sp = e.speed * slow * (e.x > ENGAGE_X ? 3 : 1);
            e.x -= sp * dt;
            if (e.x < e.stopX) e.x = e.stopX;
            e.anim += dt * (e.def.air ? 5 : sp / 7);
        } else {
            // 공격
            e.anim += dt * (e.def.air ? 5 : 2);
            let dps = e.def.dps * waveDpsMult(w) * e.squad;
            if (e.def.ranged) {
                e.atkT -= dt;
                if (e.atkT <= 0) {
                    e.atkT = e.def.boss ? 2.2 : 1.8;
                    let c = enemyCenter(e);
                    let tx = FORT_X + 40 + rand(-6, 10), ty = VIEW.ground - rand(10, 20 + S.floors * 20);
                    let d = Math.hypot(tx - c.x, ty - c.y);
                    let sp = e.def.boss ? 130 : 160;
                    B.projectiles.push({ kind: "fireball", x: c.x - e.w / 2 + 2, y: c.y, vx: (tx - c.x) / d * sp, vy: (ty - c.y) / d * sp,
                                         dmg: dps * e.atkT, big: !!e.def.boss, life: 4 });
                }
            } else {
                B.fortHp -= dps * dt;
                e.atkT -= dt;
                if (e.atkT <= 0) {
                    e.atkT = rand(0.5, 0.9);
                    addParticle(FORT_RIGHT + rand(-2, 1), e.y - rand(2, e.h - 2), rand(-30, -10), rand(-30, 0), 0.25, "#ffd27a", 1, 80, "spark");
                }
            }
        }
        // 주술사: 주변 아군 회복
        if (e.def.heal) {
            e.healT -= dt;
            if (e.healT <= 0) {
                e.healT = 2.0;
                let c = enemyCenter(e);
                for (let k = 0; k < B.enemies.length; k++) {
                    let o = B.enemies[k];
                    if (o == e || o.def.boss) continue;
                    let oc = enemyCenter(o);
                    if (Math.abs(oc.x - c.x) < e.def.aura && Math.abs(oc.y - c.y) < e.def.aura) {
                        o.hp = Math.min(o.maxHp, o.hp + o.maxHp * e.def.heal);
                        addParticle(oc.x, oc.y - o.h / 2, 0, -18, 0.5, "#c77dff", 1, 0, "spark");
                    }
                }
                addParticle(c.x, c.y, 0, 0, 0.4, "#c77dff", e.def.aura * 0.5, 0, "ring");
            }
        }
    }
}

// ---------- 표적 찾기 ----------
function findTarget(px, py, range, airOK, groundOK) {
    let best = null, bestX = 1e9;
    for (let i = 0; i < B.enemies.length; i++) {
        let e = B.enemies[i];
        if (e.hp <= 0) continue;
        if (e.def.air && !airOK) continue;
        if (!e.def.air && !groundOK) continue;
        let c = enemyCenter(e);
        let dx = c.x - px, dy = c.y - py;
        if (dx * dx + dy * dy > range * range) continue;
        if (e.x < bestX) { bestX = e.x; best = e; }
    }
    return best;
}

// ---------- 피해와 처치 ----------
function dealDamage(e, dmg, pierce, showText, color) {
    if (e.hp <= 0) return;
    let eff = pierce ? dmg : Math.max(dmg * 0.2, dmg - e.armor);
    e.hp -= eff;
    // 피격 번쩍임은 잠깐만 (연사에 맞아도 계속 하얗게 보이지 않게)
    if (e.flashCd <= 0) { e.flash = 0.05; e.flashCd = 0.22; }
    if (showText) addText(e.x + e.w / 2 + rand(-3, 3), e.y - e.h - 4, shortNum(eff), color || "#fff3c4");
    if (e.hp <= 0) killEnemy(e);
}

function killEnemy(e) {
    const w = S.wave;
    let gold = e.def.gold * waveGoldMult(w) * e.squad;
    S.gold += gold;
    B.goldThisWave += gold;
    S.stats.kills += e.squad;
    let c = enemyCenter(e);
    let col = (e.type == "beast") ? "#6d4c8c" : (e.type == "armored") ? "#8ea4b3" : (e.type == "troll") ? "#6f8f5a"
            : (e.type == "shaman") ? "#c77dff" : "#8a3b2e";
    for (let k = 0; k < 8; k++) addParticle(c.x, c.y, rand(-40, 40), rand(-60, -10), rand(0.3, 0.6), col, 1, 160, "debris");
    for (let k = 0; k < 4; k++) addParticle(c.x + rand(-4, 4), c.y + rand(-3, 3), rand(-8, 8), rand(-14, -4), rand(0.5, 0.9), "#6a5a6a", 2, 0, "smoke");
    addParticle(c.x, c.y - 4, rand(-10, 10), -40, 0.7, "#ffd23a", 1, 60, "spark");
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
}

function splashDamage(x, y, radius, dmg, airToo, pierce, slow) {
    for (let i = B.enemies.length - 1; i >= 0; i--) {
        let e = B.enemies[i];
        if (e.def.air && !airToo) continue;
        let c = enemyCenter(e);
        let dx = c.x - x, dy = (c.y - y) * 0.7;
        let r = radius + e.w * 0.3;
        if (dx * dx + dy * dy <= r * r) {
            if (slow) { e.slowT = 2.5; e.slowAmt = slow; }
            dealDamage(e, dmg, pierce, true, slow ? "#b8f5c4" : "#ffcf8a");
        }
    }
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
            let target = findTarget(p.x, p.y, T.range, T.air, true);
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
            fireTurret(type, f, s, st, p, target);
        }
    }
}

function fireTurret(type, f, s, st, p, target) {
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
        launchArc("mortar", p.x + 3, p.y - 6, Math.max(FORT_RIGHT + 6, c.x - lead), VIEW.ground - 3, 1.0, dmg, TURRETS.mortar.splash);
        for (let k = 0; k < 4; k++) addParticle(p.x + 3, p.y - 7, rand(-10, 10), rand(-30, -10), 0.5, "#8a8090", 2, 0, "smoke");
        addParticle(p.x + 3, p.y - 7, 0, 0, 0.06, "#ffb347", 2, 0, "flash");
        st.recoil = 0.5;
    } else if (type == "fieldgun") {
        let y = Math.min(VIEW.ground - 4, c.y);
        B.projectiles.push({ kind: "shell", x: mx, y: my, vx: 430, vy: (y - my) * 4, ty: y, dmg: dmg, hit: {}, maxX: p.x + TURRETS.fieldgun.range + 30 });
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
            // 다음 표적: 가장 가까운 다른 적
            let next = null, bd = 48 * 48;
            for (let i = 0; i < B.enemies.length; i++) {
                let o = B.enemies[i];
                if (hitIds[o.id] || o.hp <= 0) continue;
                let oc = enemyCenter(o);
                let d = (oc.x - px) * (oc.x - px) + (oc.y - py) * (oc.y - py);
                if (d < bd) { bd = d; next = o; }
            }
            cur = next;
        }
        addParticle(ox, oy, 0, 0, 0.1, "#c8faf4", 2, 0, "flash");
    }
}

// 포물선 탄 (박격포, 플라스크)
function launchArc(kind, x, y, tx, ty, T, dmg, splash, slow) {
    const g = 260;
    B.projectiles.push({
        kind: kind, x: x, y: y, vx: (tx - x) / T, vy: (ty - y - 0.5 * g * T * T) / T, g: g,
        life: T, dmg: dmg, splash: splash, slow: slow || 0
    });
}

// ---------- 영웅 ----------
function updateHeroes(dt) {
    for (let i = 0; i < HERO_ORDER.length; i++) {
        let id = HERO_ORDER[i];
        let hs = S.heroes[id];
        if (!hs.joined || hs.floor < 0 || hs.floor >= S.floors) continue;
        const H = HEROES[id];
        if (id == "engineer") {
            B.fortHp = Math.min(B.fortMax, B.fortHp + B.fortMax * H.repairPerLv * hs.lv * dt);
        }
        B.heroCd[id] -= dt;
        if (B.heroCd[id] > 0) continue;
        let p = heroPos(hs.floor);
        let hx = p.x + 14, hy = p.y - 12;
        const A = H.attack;
        let target = findTarget(hx, hy, A.range, true, true);
        if (!target) continue;
        B.heroCd[id] = 1 / A.rate;
        B.heroAtkAnim[id] = 0.18;
        let dmg = A.damage * heroAttackMult(hs.lv) * waveHpMult(Math.max(1, S.wave - 2)) ** 0.5;
        let c = enemyCenter(target);
        if (A.kind == "bolt") {
            addLine(hx, hy, c.x, c.y, "#ffd27a", 0.06);
            dealDamage(target, dmg, false, false);
        } else if (A.kind == "rifle") {
            addLine(hx, hy, c.x, c.y, "#ffffff", 0.07);
            addParticle(hx + 2, hy, 0, 0, 0.06, "#fff3c4", 2, 0, "flash");
            dealDamage(target, dmg, true, true, "#ffffff");
        } else if (A.kind == "flask") {
            launchArc("flask", hx, hy - 2, c.x - (target.def.air ? 0 : target.speed * 0.8), target.def.air ? c.y : VIEW.ground - 3, 0.8, dmg, A.splash, A.slow);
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
            p.x += p.vx * dt; p.y += p.vy * dt;
            p.life -= dt;
            if (p.kind == "mortar" && Math.random() < 0.6) addParticle(p.x, p.y, 0, -5, 0.3, "#7a7080", 1, 0, "smoke");
            if (p.life <= 0) {
                remove = true;
                if (p.kind == "mortar") {
                    explosion(p.x, p.y, p.splash, 0);
                    splashDamage(p.x, p.y, p.splash, p.dmg, false, false, 0);
                    B.shake = Math.max(B.shake, 0.8);
                } else {
                    for (let k = 0; k < 10; k++) addParticle(p.x + rand(-p.splash, p.splash) * 0.6, p.y - rand(0, 6), rand(-6, 6), rand(-12, -2), rand(0.5, 1.0), "#7bd389", 2, 0, "smoke");
                    addParticle(p.x, p.y, 0, 0, 0.3, "#b8f5c4", p.splash, 0, "ring");
                    splashDamage(p.x, p.y, p.splash, p.dmg, true, false, p.slow);
                }
            }
        } else if (p.kind == "shell") {
            p.x += p.vx * dt;
            if (Math.abs(p.y - p.ty) > 0.5) p.y += clamp(p.vy * dt, -Math.abs(p.ty - p.y), Math.abs(p.ty - p.y));
            for (let k = 0; k < B.enemies.length; k++) {
                let e = B.enemies[k];
                if (e.def.air || p.hit[e.id]) continue;
                if (p.x >= e.x && p.x <= e.x + e.w + 4 && Math.abs((e.y - e.h / 2) - p.y) < e.h / 2 + 4) {
                    p.hit[e.id] = true;
                    addParticle(p.x, p.y, 0, 0, 0.08, "#e0fffb", 3, 0, "flash");
                    dealDamage(e, p.dmg, true, true, "#7fe6dc");
                    k--;   // 처치되어 배열이 줄었을 수 있음 (같은 칸 다시 검사, hit 표시로 중복 방지)
                    if (k < -1) k = -1;
                }
            }
            if (Math.random() < 0.5) addParticle(p.x - 4, p.y, 0, 0, 0.15, "#4fd1c5", 1, 0, "spark");
            if (p.x > p.maxX || p.x > VIEW.w + 40) remove = true;
        } else if (p.kind == "fireball") {
            p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
            if (Math.random() < 0.8) addParticle(p.x, p.y, rand(-5, 5), rand(-5, 5), 0.25, "#ff7a3c", 1, 0, "spark", "#7a2a1a");
            if (p.x <= FORT_X + 52 || p.life <= 0) {
                remove = true;
                if (B.phase == "fight") B.fortHp -= p.dmg;
                explosion(p.x, p.y, p.big ? 14 : 8, 0);
            }
        } else if (p.kind == "barrage") {
            if (p.delay > 0) { p.delay -= dt; continue; }
            p.y += p.vy * dt;
            addParticle(p.x, p.y - 4, rand(-3, 3), -10, 0.3, "#ff9a3c", 1, 0, "spark", "#6a5a6a");
            if (p.y >= p.ty) {
                remove = true;
                explosion(p.x, p.ty, 26, 0);
                splashDamage(p.x, p.ty - 20, 30, p.dmg, true, false, 0);
                B.shake = Math.max(B.shake, 2);
            }
        }
        if (remove) B.projectiles.splice(i, 1);
    }
}

// ---------- 이펙트 ----------
function addParticle(x, y, vx, vy, life, color, size, grav, kind, color2) {
    if (B.particles.length >= MAX_PARTICLES) B.particles.shift();
    B.particles.push({ x: x, y: y, vx: vx, vy: vy, life: life, max: life, color: color, size: size, grav: grav || 0, kind: kind || "spark", color2: color2 });
}
function addLine(x0, y0, x1, y1, color, life, jag) {
    let L = { x0: x0, y0: y0, x1: x1, y1: y1, color: color, life: life };
    if (jag) { L.jag = []; for (let k = 0; k < 8; k++) L.jag.push(randInt(-3, 3)); }
    B.lines.push(L);
}
function addText(x, y, s, color) {
    if (B.texts.length > 40) B.texts.shift();
    B.texts.push({ x: x, y: y, s: s, color: color, life: 0.7 });
}
function explosion(x, y, r, delay) {
    addParticle(x, y, 0, 0, 0.09 + delay, "#fff3c4", Math.max(2, Math.floor(r / 4)), 0, "flash");
    addParticle(x, y, 0, 0, 0.28 + delay, "#ffb347", r, 0, "ring");
    for (let k = 0; k < 10; k++) addParticle(x, y - 2, rand(-r * 3, r * 3), rand(-r * 4, -r), rand(0.3, 0.6) + delay, k % 2 ? "#ffd23a" : "#ff7a3c", 1, 220, "debris", "#7a3a1a");
    for (let k = 0; k < 6; k++) addParticle(x + rand(-r / 2, r / 2), y - rand(0, r / 2), rand(-6, 6), rand(-16, -6), rand(0.6, 1.1) + delay, "#5e5262", 2, 0, "smoke");
}

function updateEffects(dt) {
    for (let i = B.particles.length - 1; i >= 0; i--) {
        let p = B.particles[i];
        p.life -= dt;
        if (p.life <= 0) { B.particles.splice(i, 1); continue; }
        p.vy += p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.kind == "debris" && p.y > VIEW.ground + 2) { p.y = VIEW.ground + 2; p.vy *= -0.3; p.vx *= 0.5; }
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
    let roof = floorTop(S.floors - 1);
    let steamRate = B.overdriveT > 0 ? 18 : 4;
    if (Math.random() < dt * steamRate) addParticle(FORT_X + 13 + rand(-1, 1), roof - 18, rand(-3, 3), rand(-14, -8), rand(1.0, 1.6), "#cfc8d8", 2, -2, "smoke", "#8a8296");
    if (Math.random() < dt * steamRate * 0.7) addParticle(FORT_X + 44 + rand(-1, 1), roof - 15, rand(-3, 3), rand(-12, -6), rand(0.9, 1.4), "#cfc8d8", 2, -2, "smoke", "#8a8296");
    let pc = portalCenter();
    if (Math.random() < dt * 5) addParticle(pc.x + rand(-26, 26), pc.y + rand(-40, 40), rand(-4, 4), rand(-8, -2), rand(0.6, 1.2), "#7fe6dc", 1, 0, "spark", "#2e9a8f");
    let ratio = B.fortHp / B.fortMax;
    if (ratio < 0.5 && Math.random() < dt * 8) addParticle(FORT_X + rand(10, 50), roof - 4, rand(-3, 3), rand(-16, -8), rand(0.8, 1.4), "#3a3238", 3, 0, "smoke");
    if (ratio < 0.25 && Math.random() < dt * 10) addParticle(FORT_X + rand(14, 46), roof - rand(0, 4), rand(-4, 4), rand(-24, -10), rand(0.3, 0.6), "#ff7a3c", 1, 0, "spark", "#ffd23a");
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
    const w = S.wave;
    let gold = waveClearGold(w), steel = waveClearSteel(w);
    S.gold += gold; S.steel += steel;
    B.goldThisWave += gold;
    S.bestWave = Math.max(S.bestWave, w);
    S.lastWaveGoldPerSec = B.goldThisWave / Math.max(15, B.waveTime + 4);
    B.phase = "cleared";
    B.timer = 2.0;
    if (typeof onWaveCleared == "function") onWaveCleared(w, gold, steel);
}

function waveFailed() {
    B.fortHp = 0;
    B.phase = "failed";
    B.timer = 3.0;
    S.stats.fails++;
    B.shake = 4;
    for (let k = 0; k < 5; k++) explosion(FORT_X + rand(10, 55), VIEW.ground - rand(10, 20 + S.floors * 25), 16, k * 0.1);
    if (typeof onWaveFailed == "function") onWaveFailed(S.wave);
}

// ---------- 스킬 ----------
function canUseSkill(id) {
    return B.phase == "fight" && B.skillCd[id] <= 0 && S.ether >= SKILLS[id].ether;
}

function useSkill(id) {
    if (!canUseSkill(id)) return false;
    const K = SKILLS[id];
    S.ether -= K.ether;
    B.skillCd[id] = K.cooldown;
    if (id == "barrage") {
        let sx = 0, n = 0;
        for (let i = 0; i < B.enemies.length; i++) { sx += B.enemies[i].x; n++; }
        let center = n > 0 ? sx / n : FORT_RIGHT + 90;
        let dmg = Math.max(25, totalTurretDps() * 0.9);
        let maxX = Math.min(ENGAGE_X, VIEW.w) - 8;
        for (let k = 0; k < 12; k++) {
            let x = clamp(center + rand(-50, 50), FORT_RIGHT + 8, maxX);
            B.projectiles.push({ kind: "barrage", x: x, y: -10, vy: 240, ty: VIEW.ground - 2, delay: k * 0.11 + rand(0, 0.08), dmg: dmg });
        }
    } else if (id == "overdrive") {
        B.overdriveT = K.duration;
    } else if (id == "repair") {
        B.fortHp = Math.min(B.fortMax, B.fortHp + B.fortMax * K.heal);
        for (let k = 0; k < 24; k++) addParticle(FORT_X + rand(6, 56), VIEW.ground - rand(4, 14 + S.floors * 30), rand(-6, 6), rand(-20, -8), rand(0.5, 0.9), "#7fe6dc", 1, 0, "spark", "#e0fffb");
    }
    return true;
}

function autoSkills() {
    let ratio = B.fortHp / B.fortMax;
    let many = B.enemies.length;
    if (ratio < 0.4 && canUseSkill("repair")) useSkill("repair");
    if ((many >= 10 || B.boss) && canUseSkill("barrage")) useSkill("barrage");
    if ((many >= 14 || B.boss) && canUseSkill("overdrive")) useSkill("overdrive");
}
