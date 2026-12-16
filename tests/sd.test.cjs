// node tests/sd.test.cjs — 외부 패키지 없이 도트 규격과 배치, 전투 좌표를 확인한다.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const game = path.join(__dirname, "../game");
const context = vm.createContext({ window: { addEventListener() {} } });
const html = fs.readFileSync(path.join(game, "index.html"), "utf8");
for (const [, src] of html.matchAll(/<script src="([^"]+)"/g)) {
    vm.runInContext(fs.readFileSync(path.join(game, src), "utf8"), context, { filename: src });
}

const { HERO_ORDER, SD_ART, SD_SIZE, SD_MARGIN, SD_COLORS, BAY_W, FLOOR_H, FORT_RIGHT } =
    vm.runInContext("({ HERO_ORDER, SD_ART, SD_SIZE, SD_MARGIN, SD_COLORS, BAY_W, FLOOR_H, FORT_RIGHT })", context);
assert.equal(SD_SIZE, 32);
assert.equal(FORT_RIGHT, 71);
assert.deepEqual(Object.keys(SD_ART).sort(), [...HERO_ORDER].sort());
vm.runInContext("SPR.unit = {}; S = newSave(); S.floors = 3; initBattle();", context);
for (const [i, id] of HERO_ORDER.entries()) {
    const art = SD_ART[id], palette = { ...SD_COLORS, ...art.colors };
    assert.equal(art.rows.length, SD_SIZE, id);
    const pixels = [];
    for (const [y, row] of art.rows.entries()) {
        assert.equal(row.length, SD_SIZE, id + " row " + y);
        for (const [x, ch] of [...row].entries()) {
            if (ch === ".") continue;
            assert.match(palette[ch], /^#[0-9a-f]{6}$/i, id + " color " + ch);
            pixels.push([x, y]);
        }
    }
    assert.ok(pixels.length > 0, id);
    context.id = id;
    vm.runInContext("SPR.unit[id] = id; S.heroes[id].joined = true", context);
    const hero = vm.runInContext("S.heroes[id]", context);
    const anim = vm.runInContext("B.heroAtkAnim", context);
    for (let f = 0; f < 3; f++) for (let slot = 0; slot < 2; slot++) {
        hero.floor = f;
        hero.slot = slot;
        const top = context.floorTop(f);
        const left = context.heroPos(f, slot).x + SD_MARGIN;
        const w = context.heroWorld(f, slot);
        assert.deepEqual([w.x, w.z, w.alt], [28 + slot * 26, 0.05, 29 + f * 30]);
        function dot(x, y, width, height) {
            assert.ok(Number.isInteger(x) && Number.isInteger(y));
            assert.ok(x >= left && x + width <= left + BAY_W, id + " x=" + x);
            assert.ok(y > top && y + height <= top + FLOOR_H - 2, id + " y=" + y);
        }
        const ctx = {
            drawImage(unit, x, y) {
                assert.equal(unit, id);
                for (const [dx, dy] of pixels) dot(x + dx, y + dy, 1, 1);
            },
            fillRect: dot
        };
        for (const attack of [0, 0.18]) {
            anim[id] = attack;
            for (const t of [0, 0.25, 0.5, 0.75]) context.drawHero(ctx, id, i, t);
        }
    }
}
console.log("SD OK · " + HERO_ORDER.length + " heroes · 6 slots · idle / attack");
