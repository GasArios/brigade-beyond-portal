// ================================================================
//  ui.js — 화면 UI (자원 줄, 전장 위 버튼, 관리 패널 탭, 팝업, 스토리)
//
//  HTML 문자열을 만들어 화면에 넣는 방식이다.
//  버튼에는 data-act="동작 이름" 을 붙여 두고, 눌리면 handleAction() 의 switch 문에서 처리한다.
// ================================================================

let EL = {};                 // 자주 쓰는 화면 요소 모음
let ILLUST = {};             // 영웅별 사용자 일러스트 (없으면 null)
let TICON = {};              // 포대 아이콘 이미지 주소
let lastTabHtml = "";
const SLOT_NAMES = ["앞", "뒤"];   // 층마다 포대 칸: 0번 = 앞쪽(가까운 줄), 1번 = 뒤쪽(먼 줄)
const HERO_SLOT_NAMES = ["왼쪽", "오른쪽"];   // 층마다 영웅 자리 (앞면 발코니)
let storyQueue = [];
let storyState = null;
let illustTarget = null;

function $(id) { return document.getElementById(id); }

function initUI() {
    const ids = ["app", "field", "cv", "v-gold", "v-steel", "v-ether", "v-ether-rate", "wave-label", "fort-fill", "fort-text",
                 "enemy-left", "btn-speed", "btn-auto", "btn-panel", "bossbar", "boss-name", "boss-fill", "banner",
                 "btn-start", "skills", "tab-body", "modal", "story", "toast", "file-input", "panel", "lock-note", "bulk-pop"];
    for (let i = 0; i < ids.length; i++) EL[ids[i]] = $(ids[i]);

    $("ico-gold").src = SPR.icon.gold;
    $("ico-steel").src = SPR.icon.steel;
    $("ico-ether").src = SPR.icon.ether;
    for (let i = 0; i < TURRET_ORDER.length; i++) TICON[TURRET_ORDER[i]] = turretIconUrl(TURRET_ORDER[i]);
    for (let i = 0; i < HERO_ORDER.length; i++) ILLUST[HERO_ORDER[i]] = loadIllust(HERO_ORDER[i]);

    // 작은 아이콘과 대화창에서 같은 원화를 쓴다. 로드 실패 시 기존 도트로 복구.
    document.addEventListener("error", function (ev) {
        let img = ev.target;
        if (img.tagName != "IMG" || !img.dataset.fallback) return;
        let id = img.dataset.fallback;
        let url = SPR.portrait[id] || SPR.icon[id];
        delete img.dataset.fallback;
        img.classList.remove("pixel-portrait");
        img.classList.add("px");
        img.src = url;
    }, true);

    // 영웅 스킬 버튼 (배치가 바뀌면 updateHUD 에서 다시 만든다)
    skillButtonsKey = "";
    EL["skills"].addEventListener("click", function (ev) {
        let b = ev.target.closest(".skill");
        if (!b) return;
        let id = b.getAttribute("data-skill");
        if (useSkill(id)) banner(heroShortName(id) + " · " + SKILLS[id].name, "teal", 900);
        else if (B.phase != "fight") toast("스킬은 전투 중에만 쓸 수 있어요");
        else if (B.skillCd[id] > 0) toast(SKILLS[id].name + " 재사용까지 " + Math.ceil(B.skillCd[id]) + "초");
    });

    EL["btn-speed"].addEventListener("click", function () {
        S.settings.speed = (S.settings.speed % 3) + 1;
        updateHUD();
    });
    EL["btn-auto"].addEventListener("click", function () {
        S.settings.auto = !S.settings.auto;
        if (S.settings.auto && B.phase == "prep") B.timer = PREP_AUTO_SEC;
        toast(S.settings.auto ? "자동 진행 켜짐: " + PREP_AUTO_SEC + "초 정비 뒤 다음 " + waveWord() + "로 넘어가요"
                              : "자동 진행 꺼짐: 정비가 끝나면 직접 시작해요");
        updateHUD();
    });
    EL["btn-panel"].addEventListener("click", function () { setCollapsed(!S.settings.collapsed); });
    EL["btn-start"].addEventListener("click", function () { B.startRequested = true; B.timer = 0; });

    let tabs = document.querySelectorAll("#tabs button");
    for (let i = 0; i < tabs.length; i++) {
        tabs[i].addEventListener("click", function () {
            S.settings.tab = this.getAttribute("data-tab");
            EL["tab-body"].scrollTop = 0;
            refreshTab(true);
        });
    }
    EL["tab-body"].addEventListener("click", onActionClick);
    // ×10 강화 버튼: 누르면 10단계 강화, 정비창을 굴리면 따라간다
    EL["bulk-pop"].addEventListener("click", function () { handleAction("bulk", EL["bulk-pop"]); });
    EL["tab-body"].addEventListener("scroll", updateBulk);
    EL["modal"].addEventListener("click", function (ev) {
        if (ev.target == EL["modal"]) { if (!EL["modal"].classList.contains("modal-lock")) closeModal(); return; }
        onActionClick(ev);
    });
    EL["story"].addEventListener("click", function (ev) {
        if (ev.target.closest("[data-act=story-skip]")) { finishStory(); return; }
        advanceStory();
    });
    EL["file-input"].addEventListener("change", onIllustFile);

    setCollapsed(S.settings.collapsed);
    refreshTab(true);
}

function setCollapsed(c) {
    S.settings.collapsed = c;
    if (c) EL["app"].classList.add("collapsed"); else EL["app"].classList.remove("collapsed");
    EL["btn-panel"].setAttribute("aria-expanded", String(!c));
    EL["btn-panel"].textContent = c ? "펼치기" : "접기";
}

function onActionClick(ev) {
    let el = ev.target.closest("[data-act]");
    if (!el) return;
    handleAction(el.getAttribute("data-act"), el);
}

// ================================================================
//  상단 정보 갱신 (초당 10번 정도)
// ================================================================
function updateHUD() {
    updateBulk();
    EL["v-gold"].textContent = fmt(S.gold);
    EL["v-steel"].textContent = fmt(S.steel);
    EL["v-ether"].textContent = fmt(S.ether);
    EL["v-ether-rate"].textContent = "+" + fmt1(engineEtherRate(S.fac.engine)) + "/s";
    EL["wave-label"].textContent = modeLabel();

    let ratio = clamp(B.fortHp / B.fortMax, 0, 1);
    EL["fort-fill"].style.width = (ratio * 100).toFixed(1) + "%";
    if (ratio < 0.3) EL["fort-fill"].classList.add("low"); else EL["fort-fill"].classList.remove("low");
    EL["fort-text"].textContent = "요새 " + fmt(Math.max(0, B.fortHp)) + " / " + fmt(B.fortMax);

    let left = B.spawnQueue.length;
    let squads = 0;
    for (let i = 0; i < B.spawnQueue.length; i++) squads += B.spawnQueue[i].squad;
    for (let i = 0; i < B.enemies.length; i++) squads += B.enemies[i].squad;
    if (B.phase == "fight") EL["enemy-left"].textContent = "남은 적 " + fmt(squads);
    else if (B.phase == "prep") EL["enemy-left"].textContent = "정비 시간";
    else if (B.phase == "done") EL["enemy-left"].textContent = "작전 종료";
    else EL["enemy-left"].textContent = "";

    if (B.boss) {
        EL["bossbar"].classList.remove("hidden");
        EL["boss-name"].textContent = B.boss.def.name;
        EL["boss-fill"].style.width = (clamp(B.boss.hp / B.boss.maxHp, 0, 1) * 100).toFixed(1) + "%";
    } else EL["bossbar"].classList.add("hidden");

    let speedLabel = "×" + S.settings.speed;
    if (EL["btn-speed"].textContent != speedLabel) {
        EL["btn-speed"].textContent = speedLabel;
        EL["btn-speed"].setAttribute("aria-label", "전투 속도 " + S.settings.speed + "배");
    }
    if (S.settings.speed > 1) EL["btn-speed"].classList.add("on"); else EL["btn-speed"].classList.remove("on");
    let autoLabel = S.settings.auto ? "자동" : "수동";
    if (EL["btn-auto"].textContent != autoLabel || EL["btn-auto"].getAttribute("aria-pressed") != String(S.settings.auto)) {
        EL["btn-auto"].textContent = autoLabel;
        EL["btn-auto"].setAttribute("aria-pressed", String(S.settings.auto));
    }
    if (S.settings.auto) EL["btn-auto"].classList.add("on"); else EL["btn-auto"].classList.remove("on");

    // 정비 시간에는 시작 버튼이 늘 보인다. 자동 진행이면 남은 초를 함께 보여 준다
    let showStart = (B.phase == "prep");
    if (showStart) {
        EL["btn-start"].classList.remove("hidden");
        let label = waveWord() + " " + S.wave + (MODE == "camp" ? "/" + OP.rounds : "") + " 시작";
        // 이번 웨이브에 나올 정예를 미리 알려 준다
        if (B.elites && B.elites.length > 0) label += " · 정예 " + B.elites.map(function (t) { return ENEMIES[t].short; }).join("·");
        if (S.settings.auto) label = Math.max(1, Math.ceil(B.timer)) + "초 뒤 " + label;
        if (EL["btn-start"].textContent != label) EL["btn-start"].textContent = label;
    } else EL["btn-start"].classList.add("hidden");

    // 전투 중에는 정비창을 숨겨 전장만 보이게 한다 (설정에서 끌 수 있음)
    EL["app"].classList.toggle("fight-hide", B.phase == "fight" && S.settings.hideInFight);

    // 전투 중에는 강화·배치를 잠근다
    let lock = (B.phase == "fight");
    EL["panel"].classList.toggle("fight-lock", lock);
    EL["lock-note"].classList.toggle("hidden", !lock);

    updateSkillButtons();
}

// ---------- 영웅 스킬 버튼 ----------
// 오른쪽 위에 배치된 영웅의 SD 흉상을 두 줄로 놓는다. 한 열이 한 층이다.
// 쓰면 초상화가 까맣게 덮이고, 검은 막이 위로 걷히면서 밝아진다.
let skillButtonsKey = "";
const SKILL_BUST = { x: 3, y: 0, size: 20 };    // 26×26 SD 에서 잘라 쓰는 흉상 영역

function heroShortName(id) { return HEROES[id].name.split(" ")[0]; }

function deployedSkillHeroes() {
    let list = [];
    for (let i = 0; i < HERO_ORDER.length; i++) if (heroDeployed(HERO_ORDER[i])) list.push(HERO_ORDER[i]);
    list.sort(function (a, b) {
        let ha = S.heroes[a], hb = S.heroes[b];
        return (ha.floor - hb.floor) || (ha.slot - hb.slot);
    });
    return list;
}

function buildSkillButtons(list) {
    let html = "";
    for (let i = 0; i < list.length; i++) {
        let id = list[i];
        html += '<button class="skill ' + id + '" data-skill="' + id + '" aria-label="' + heroShortName(id) + " " + SKILLS[id].name + '">' +
                '<canvas width="' + SKILL_BUST.size + '" height="' + SKILL_BUST.size + '"></canvas><span class="cdv"></span></button>';
    }
    EL["skills"].innerHTML = html;
}

// 로딩 중의 대체 도트가 실제 SD로 바뀌면 버튼도 한 번 다시 그린다.
function paintSkillBust(btn, id) {
    let src = SPR.unit[id];
    if (!src || btn.bustSource === src) return;
    let cv = btn.querySelector("canvas");
    let g = cv.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, cv.width, cv.height);
    g.drawImage(src, SKILL_BUST.x, SKILL_BUST.y, SKILL_BUST.size, SKILL_BUST.size, 0, 0, SKILL_BUST.size, SKILL_BUST.size);
    btn.bustSource = src;
}

function updateSkillButtons() {
    let list = deployedSkillHeroes();
    let key = list.join(",") + "|" + list.map(function (id) { return S.heroes[id].floor + "" + S.heroes[id].slot; }).join("");
    if (key != skillButtonsKey) { skillButtonsKey = key; buildSkillButtons(list); }

    let btns = EL["skills"].children;
    for (let i = 0; i < btns.length; i++) {
        let b = btns[i];
        let id = b.getAttribute("data-skill");
        paintSkillBust(b, id);
        let cd = Math.max(0, B.skillCd[id]);
        let p = B.skillCdMax[id] > 0 ? clamp(cd / B.skillCdMax[id], 0, 1) : 0;
        b.querySelector(".cdv").style.height = (p * 100).toFixed(1) + "%";
        // 걷힌 부분도 처음엔 어둡다가 다 차면 원래 밝기가 된다
        b.querySelector("canvas").style.filter = p > 0 ? "brightness(" + (0.25 + 0.6 * (1 - p)).toFixed(2) + ")" : "";
        let ready = canUseSkill(id);
        if (p == 0 && b.dataset.cool == "1") {          // 막 다 찼을 때 한 번 반짝
            b.classList.remove("flash"); void b.offsetWidth; b.classList.add("flash");
        }
        b.dataset.cool = p > 0 ? "1" : "0";
        b.classList.toggle("ready", ready);
        b.classList.toggle("cooling", p > 0);
        let left = p > 0 ? String(Math.ceil(cd)) : "";
        if (b.dataset.left !== left) b.dataset.left = left;
    }
}

function modeLabel() {
    if (MODE == "camp") {
        let res = C.run ? " · 예비대 " + C.run.reserves : "";
        return "작전 " + OP.id + " · 라운드 " + Math.min(S.wave, OP.rounds) + "/" + OP.rounds + res;
    }
    return "무한 방어 · 웨이브 " + S.wave;
}

// ================================================================
//  관리 패널 탭
// ================================================================
function refreshTab(force) {
    let tab = S.settings.tab;
    let btns = document.querySelectorAll("#tabs button");
    for (let i = 0; i < btns.length; i++) {
        let selected = btns[i].getAttribute("data-tab") == tab;
        btns[i].classList.toggle("on", selected);
        if (btns[i].getAttribute("aria-pressed") != String(selected)) btns[i].setAttribute("aria-pressed", String(selected));
    }
    let html = "";
    if (tab == "turret") html = turretTabHtml();
    else if (tab == "hero") html = heroTabHtml();
    else if (tab == "base") html = baseTabHtml();
    else html = logTabHtml();
    if (force || html != lastTabHtml) {
        let st = EL["tab-body"].scrollTop;
        EL["tab-body"].innerHTML = html;
        EL["tab-body"].scrollTop = st;
        lastTabHtml = html;
    }
}

function costHtml(cost) {
    let s = "";
    if (cost.gold)  s += '<span class="cost"><img class="px" alt="금" src="' + SPR.icon.gold + '"> ' + fmt(cost.gold) + "</span> ";
    if (cost.steel) s += '<span class="cost"><img class="px" alt="강철" src="' + SPR.icon.steel + '"> ' + fmt(cost.steel) + "</span> ";
    if (cost.ether) s += '<span class="cost"><img class="px" alt="에테르" src="' + SPR.icon.ether + '"> ' + fmt(cost.ether) + "</span> ";
    return s;
}
function canPay(cost) {
    return (!cost.gold || S.gold >= cost.gold) && (!cost.steel || S.steel >= cost.steel) && (!cost.ether || S.ether >= cost.ether);
}
function pay(cost) {
    if (!canPay(cost)) return false;
    if (cost.gold) S.gold -= cost.gold;
    if (cost.steel) S.steel -= cost.steel;
    if (cost.ether) S.ether -= cost.ether;
    return true;
}
function buyBtn(act, arg, label, cost) {
    let ok = canPay(cost);
    return '<button class="buy' + (ok ? "" : " no") + '" data-act="' + act + '" data-arg="' + arg + '">' + label + "<br>" + costHtml(cost) + "</button>";
}

function turretCost(type) {
    const T = TURRETS[type];
    return { gold: upgradeCost(T.costBase, S.turretLv[type]) };
}

// f층 s번 자리(0 왼쪽, 1 오른쪽)에 있는 영웅. 없으면 null
function heroAt(f, s) {
    for (let i = 0; i < HERO_ORDER.length; i++) {
        let h = S.heroes[HERO_ORDER[i]];
        if (h.joined && h.floor == f && h.slot == s) return HERO_ORDER[i];
    }
    return null;
}
function heroPlaceText(hs) {
    if (hs.floor < 0) return "대기";
    return (hs.floor + 1) + "층 " + HERO_SLOT_NAMES[hs.slot];
}

// 대기 중인 영웅을 빈 자리에 앉힌다 (아래층 왼쪽부터)
function autoPlaceHeroes() {
    for (let i = 0; i < HERO_ORDER.length; i++) {
        let hs = S.heroes[HERO_ORDER[i]];
        if (!hs.joined || (hs.floor >= 0 && hs.floor < S.floors)) continue;
        hs.floor = -1;
        for (let f = 0; f < S.floors && hs.floor < 0; f++) {
            for (let k = 0; k < HERO_SLOTS_PER_FLOOR; k++) {
                if (!heroAt(f, k)) { hs.floor = f; hs.slot = k; break; }
            }
        }
    }
}

// 사용자가 고른 일러스트 > 기본 원화 > 도트 초상화 순서로 쓴다. 원화는 세이브에 넣지 않는다.
function heroImage(id, cls) {
    if (!ILLUST[id] && !HEROES[id].art) {
        return '<img class="portrait px ' + cls + '" alt="' + HEROES[id].name + '" src="' + SPR.portrait[id] + '">';
    }
    const src = ILLUST[id] || "art/portraits/" + id + ".png";
    const style = ILLUST[id] ? " custom" : " px pixel-portrait";
    return '<img class="portrait ' + cls + style + '" data-fallback="' + id +
           '" alt="' + HEROES[id].name + '" src="' + src + '">';
}

function turretTabHtml() {
    let h = '<div class="sec">배치 <small>층마다 앞쪽 포대는 가까운 줄, 뒤쪽 포대는 먼 줄을 맡아요</small></div>';
    for (let f = S.floors - 1; f >= 0; f--) {
        h += '<div class="floor-row"><span class="floor-name">' + (f + 1) + "층</span>";
        for (let s = 0; s < SLOTS_PER_FLOOR; s++) {
            let type = S.slots[f][s];
            if (type) {
                h += '<button class="slot filled" data-act="slot" data-arg="' + f + "," + s + '"><img class="px" src="' + TICON[type] + '"><span class="st">' +
                     '<span class="sp">' + SLOT_NAMES[s] + "</span>" + TURRETS[type].short + '<br><span class="sl">Lv' + S.turretLv[type] + "</span></span></button>";
            } else {
                h += '<button class="slot" data-act="slot" data-arg="' + f + "," + s + '"><span class="st" style="color:var(--muted)"><span class="sp">' + SLOT_NAMES[s] + "</span>비어 있음<br>+ 설치</span></button>";
            }
        }
        h += '<span class="hpair">';
        for (let k = 0; k < HERO_SLOTS_PER_FLOOR; k++) {
            let hid = heroAt(f, k);
            h += '<button class="hchip" data-act="hspot" data-arg="' + f + "," + k + '" aria-label="' + (f + 1) + "층 " + HERO_SLOT_NAMES[k] + ' 영웅">' +
                 (hid ? heroImage(hid, "chip-art") : '<span class="hplus">+</span>') + "</button>";
        }
        h += "</span></div>";
    }
    if (S.floors < floorCap()) h += '<div class="hint">기지 탭에서 증축하면 포대 칸 2개와 영웅 자리 2개가 늘어나요.</div>';

    h += '<div class="sec">포대 연구 <small>같은 종류는 레벨을 함께 써요</small></div>';
    for (let i = 0; i < TURRET_ORDER.length; i++) {
        let type = TURRET_ORDER[i];
        const T = TURRETS[type];
        let lv = S.turretLv[type];
        if (!turretAllowed(type)) {
            h += '<div class="card locked"><img class="ticon px" src="' + TICON[type] + '"><div class="info"><span class="name">' + T.name +
                 '</span><div class="desc">이 작전에서는 쓸 수 없어요.</div></div></div>';
            continue;
        }
        h += '<div class="card' + (lv == 0 ? " locked" : "") + '"><img class="ticon px" src="' + TICON[type] + '"><div class="info">';
        h += '<span class="name">' + T.name + "</span>" + (lv > 0 ? '<span class="lv">Lv' + lv + "</span>" : "");
        if (lv > 0) {
            let d0 = T.damage * turretLevelMult(lv), d1 = T.damage * turretLevelMult(lv + 1);
            let extra = (type == "coil") ? " · 연쇄 " + coilChain() : (type == "mortar" ? " · 범위" : (type == "fieldgun" ? " · 관통" : ""));
            h += '<div class="stat">피해 ' + fmt1(d0) + " → " + fmt1(d1) + " · 초당 " + fmt1(T.rate) + "발" + extra + " · " + (T.air ? "대공 O" : "대공 X") + "</div>";
        }
        h += '<div class="desc">' + T.desc + "</div></div>";
        if (lv > 0) h += buyBtn("tup", type, "강화", turretCost(type));
        else h += buyBtn("tunlock", type, "해금", { steel: T.unlockSteel });
        h += "</div>";
    }
    return h;
}

function heroTabHtml() {
    let h = '<div class="sec">영웅 <small>초상화를 누르면 상세 정보</small></div>';
    for (let i = 0; i < HERO_ORDER.length; i++) {
        let id = HERO_ORDER[i];
        const H = HEROES[id];
        let hs = S.heroes[id];
        if (!hs.joined) {
            let when = (MODE == "camp") ? "캠페인 작전에서 " + H.role + "가 합류해요." : H.joinWave + "웨이브에 " + H.role + "가 합류해요.";
            h += '<div class="card locked"><img class="portrait-thumb unknown" alt="" src="art/ui/insignia.svg">' +
                 '<div class="info"><span class="name">???</span><div class="desc">' + when + "</div></div></div>";
            continue;
        }
        let dmg = H.attack.damage * heroAttackMult(hs.lv);
        h += '<div class="card hero-card ' + id + '"><button class="portrait-thumb" data-act="hdetail" data-arg="' + id +
             '" aria-label="' + H.name + ' 상세 정보">' + heroImage(id, "thumb-art") + '</button>';
        h += '<div class="info"><span class="name">' + H.name + '</span><span class="lv">Lv' + hs.lv + "</span>";
        h += '<div class="stat">' + H.role + " · 공격 " + fmt1(dmg) + " · " + (heroDeployed(id) ? heroPlaceText(hs) : '<span style="color:var(--red)">대기 중 (효과 없음)</span>') + "</div>";
        h += '<div class="desc">' + heroEffectText(id) + "</div></div>";
        h += '<div class="hero-btns">' + buyBtn("hup", id, "강화", heroUpgradeCost(hs.lv)) +
             '<button class="buy" data-act="hfloor" data-arg="' + id + '">배치 변경</button></div></div>';
    }
    return h;
}

function heroEffectText(id) {
    const H = HEROES[id];
    let hs = S.heroes[id];
    if (id == "engineer") return "요새 초당 " + (heroBuff(H.repairPerLv, H.repairPerLv, hs.lv, H.repairMax) * 100).toFixed(2) + "% 수리 · 같은 층 포대 연사 +" + Math.round(heroBuff(H.floorRate, H.floorRatePerLv, hs.lv, H.floorRateMax) * 100) + "%";
    if (id == "gunner") return "같은 층 포대 피해 +" + Math.round(heroBuff(H.floorDmg, H.floorDmgPerLv, hs.lv, H.floorDmgMax) * 100) + "% · 모든 포대 피해 +" + Math.round(heroBuff(H.allDmgPerLv, H.allDmgPerLv, hs.lv, H.allDmgMax) * 100) + "%";
    if (id == "quartermaster") return "얻는 금 +" + Math.round(heroBuff(H.goldBonus, H.goldBonusPerLv, hs.lv, H.goldBonusMax) * 100) + "% · 스킬 재사용 시간 -" + Math.round(H.skillCdr * 100) + "%";
    if (id == "marksman") return "가장 강한 적을 저격 (방어 무시) · 같은 층 포대 사거리 +" + Math.round(heroBuff(H.floorRange, H.floorRangePerLv, hs.lv, H.floorRangeMax) * 100) + "%";
    if (id == "warden") return "요새가 받는 피해 -" + Math.round(heroBuff(H.fortGuard, H.fortGuardPerLv, hs.lv, H.fortGuardMax) * 100) + "% · 마력 구체는 공중 적도 맞힘";
    return "독 플라스크: 범위 피해 + 2.5초 동안 " + Math.round(H.attack.slow * 100) + "% 둔화 · 공중 적도 맞힘";
}

function baseTabHtml() {
    let h = '<div class="sec">기지 시설</div>';
    let lv = S.fac.wall;
    h += '<div class="card"><div class="info"><span class="name">성벽</span><span class="lv">Lv' + lv + "</span>" +
         '<div class="stat">요새 최대 체력 ' + fmt(wallMaxHp(lv)) + " → " + fmt(wallMaxHp(lv + 1)) + "</div></div>" + buyBtn("wall", "", "강화", wallCost(lv)) + "</div>";
    lv = S.fac.engine;
    h += '<div class="card"><div class="info"><span class="name">증기 엔진</span><span class="lv">Lv' + lv + "</span>" +
         '<div class="stat">에테르 초당 ' + fmt1(engineEtherRate(lv)) + " → " + fmt1(engineEtherRate(lv + 1)) + '</div><div class="desc">' + (MODE == "camp" ? "광맥의 에테르를 끌어올린다. 전투 중에만 돌아간다." : "광맥의 에테르를 끌어올린다. 꺼둔 동안에도 돌아간다.") + "</div></div>" +
         buyBtn("engine", "", "강화", engineCost(lv)) + "</div>";
    lv = S.fac.factory;
    let fm = (MODE == "camp") ? CAMP_FACTORY_MULT : 1;
    if (!factoryAllowed()) {
        let when = (MODE == "camp") ? "2장 작전부터 지을 수 있어요." : "16웨이브부터 지을 수 있어요.";
        h += '<div class="card locked"><div class="info"><span class="name">공장</span><div class="desc">' + when + " 강철을 직접 생산한다.</div></div></div>";
    } else {
        h += '<div class="card"><div class="info"><span class="name">공장</span>' + (lv > 0 ? '<span class="lv">Lv' + lv + "</span>" : "") +
             '<div class="stat">강철 분당 ' + fmt1(factorySteelRate(lv) * 60 * fm) + " → " + fmt1(factorySteelRate(lv + 1) * 60 * fm) + '</div><div class="desc">' + (MODE == "camp" ? "보급이 끊긴 교두보의 생명줄. 전투 중에만 돌아간다." : "보급이 끊긴 교두보의 생명줄. 꺼둔 동안에도 돌아간다.") + "</div></div>" +
             buyBtn("factory", "", lv > 0 ? "강화" : "건설", factoryCost(lv)) + "</div>";
    }
    h += '<div class="sec">요새 증축</div>';
    if (S.floors < floorCap()) {
        h += '<div class="card"><div class="info"><span class="name">' + S.floors + "층 → " + (S.floors + 1) + '층</span><div class="desc">포대 칸 2개와 영웅 자리 2개가 늘어난다.</div></div>' +
             buyBtn("floor", "", "증축", floorCost(S.floors + 1)) + "</div>";
    } else if (floorCap() < MAX_FLOORS) {
        h += '<div class="card"><div class="info"><span class="name">' + S.floors + '층 요새</span><div class="desc">이 작전의 증축 한도예요.</div></div><button class="buy max" disabled>한도</button></div>';
    } else {
        h += '<div class="card"><div class="info"><span class="name">3층 요새</span><div class="desc">지금 버전의 최대 높이예요. 더 높은 증축은 3장에서.</div></div><button class="buy max" disabled>최대</button></div>';
    }
    let sup = supplyBonus();
    h += '<div class="sec">본국 보급</div><div class="hint">' +
         (sup > 0 ? "본국 보급 중: " + (MODE == "camp" ? "라운드" : "웨이브") + " 클리어 보상 +" + Math.round(sup * 100) + "%" +
                    (MODE == "camp" ? "" : " (" + INFINITE_SUPPLY_UNTIL + "웨이브까지)")
                  : "보급 중단: 공장과 증기 엔진으로 자립해야 해요.") + "</div>";
    return h;
}

function logTabHtml() {
    let h = "";
    if (MODE == "camp") {
        h += '<div class="sec">작전 ' + OP.id + " " + OP.name + "</div>";
        h += '<div class="hint">' + OP.brief + "</div>";
        h += row("라운드", Math.min(S.wave, OP.rounds) + " / " + OP.rounds + (OP.boss ? " (마지막 라운드 보스)" : ""));
        if (C.run) h += row("예비대", C.run.reserves + "번 남음 · 지금까지 " + C.run.fails + "번 투입");
        h += row("최고 기록", C.stars[OP.id] ? starText(C.stars[OP.id]) : "아직 없음");
        h += row("처치한 마물", fmt(S.stats.kills));
        h += '<div class="btnrow"><button class="wbtn" data-act="op-list">작전 목록 (진행 저장)</button>' +
             (C.run ? '<button class="wbtn danger" data-act="op-abandon">작전 포기</button>' : "") + "</div>";
    } else {
        h += '<div class="sec">무한 방어</div>';
        h += row("현재", "웨이브 " + S.wave);
        h += row("최고 기록", "웨이브 " + S.bestWave);
        h += row("처치한 마물", fmt(S.stats.kills));
        h += row("쓰러뜨린 보스", S.stats.bossKills + "마리");
        h += row("방어 실패", S.stats.fails + "번");
        h += row("플레이 시간", fmtTime(S.stats.playSec));
    }
    h += '<div class="btnrow"><button class="wbtn" data-act="to-title">처음 화면으로</button></div>';
    h += '<div class="sec" style="margin-top:12px">설정</div><div class="btnrow">';
    h += tog("auto", "자동 진행", S.settings.auto) + tog("hideInFight", "전투 중 정비창 숨기기", S.settings.hideInFight) + tog("autoSkill", "스킬 자동 사용", S.settings.autoSkill) + tog("shake", "화면 흔들림", S.settings.shake);
    h += "</div>";
    if (MODE == "camp") {
        let seen = [];
        for (let k in STORY) if (C.story[k]) seen.push(k);
        if (seen.length > 0) {
            h += '<div class="sec">스토리 다시 보기</div><div class="btnrow">';
            for (let i = 0; i < seen.length; i++) h += '<button class="wbtn" data-act="replay" data-arg="' + seen[i] + '">' + STORY[seen[i]].title + "</button>";
            h += "</div>";
        }
    }
    let what = (MODE == "camp") ? "캠페인" : "무한 방어";
    h += '<div class="sec">세이브 (' + what + ')</div><div class="hint">앱 안에 자동 저장돼요. 두 모드는 세이브가 따로예요. 폰을 바꾸거나 앱을 지우기 전에는 세이브 코드를 따로 보관하세요.</div>';
    h += '<div class="btnrow"><button class="wbtn" data-act="export">세이브 코드 만들기</button><button class="wbtn" data-act="import">세이브 코드 불러오기</button></div>';
    h += '<div class="btnrow"><button class="wbtn danger" data-act="reset">' + what + " 처음부터 다시</button></div>";
    h += '<div class="hint">버전 ' + gameVersionText() + "</div>";
    return h;
}
function row(a, b) { return '<div class="row"><span>' + a + "</span><span>" + b + "</span></div>"; }
function tog(key, label, on) { return '<button class="tog' + (on ? " on" : "") + '" data-act="toggle" aria-pressed="' + on + '" data-arg="' + key + '">' + label + " " + (on ? "켜짐" : "꺼짐") + "</button>"; }

// ================================================================
//  버튼 동작
// ================================================================
// 전투 중에는 쓸 수 없는 정비 동작 (강화, 해금, 배치, 증축)
const FIGHT_LOCKED_ACTS = ["tup", "tunlock", "slot", "setslot", "hup", "hfloor", "hspot", "sethpos", "clearspot",
                           "wall", "engine", "factory", "floor"];

function waveWord() { return MODE == "camp" ? "라운드" : "웨이브"; }

function handleAction(act, el) {
    let arg = el.getAttribute("data-arg");
    if (B.phase == "fight" && FIGHT_LOCKED_ACTS.indexOf(act) >= 0) {
        toast("전투 중에는 정비할 수 없어요. " + waveWord() + "가 끝나면 강화하세요");
        return;
    }
    switch (act) {
    case "tup": {
        if (buyLevel(act, arg)) { afterBuy(); noteRepeat(act, arg); }
        else toast("금이 부족해요");
        break;
    }
    case "bulk": doBulk(); break;
    case "tunlock": {
        if (pay({ steel: TURRETS[arg].unlockSteel })) {
            S.turretLv[arg] = 1;
            toast(TURRETS[arg].name + " 해금! 배치 칸을 눌러 설치하세요");
            afterBuy();
        } else toast("강철이 부족해요. 웨이브를 깨면 강철을 얻어요");
        break;
    }
    case "slot": {
        let p = arg.split(",");
        openSlotPicker(parseInt(p[0]), parseInt(p[1]));
        break;
    }
    case "setslot": {
        let p = arg.split(",");
        S.slots[parseInt(p[0])][parseInt(p[1])] = (p[2] == "none") ? null : p[2];
        closeModal(); afterBuy();
        break;
    }
    case "hup": {
        if (buyLevel(act, arg)) { afterBuy(); if (EL["modal"].getAttribute("data-hero") == arg) openHeroDetail(arg); noteRepeat(act, arg); }
        else toast("금이나 에테르가 부족해요");
        break;
    }
    case "hfloor": openHeroPlacePicker(arg); break;
    case "hspot": {
        let p = arg.split(",");
        openHeroSpotPicker(parseInt(p[0]), parseInt(p[1]));
        break;
    }
    case "sethpos": {
        // 값: "영웅,층,자리" (층 -1 = 대기). 그 자리에 다른 영웅이 있으면 맞바꾼다
        let p = arg.split(",");
        let id = p[0], f = parseInt(p[1]), k = parseInt(p[2]);
        let me = S.heroes[id];
        let other = (f >= 0) ? heroAt(f, k) : null;
        if (other && other != id) { S.heroes[other].floor = me.floor; S.heroes[other].slot = me.slot; }
        me.floor = f; me.slot = (f >= 0) ? k : 0;
        closeModal(); afterBuy();
        break;
    }
    case "clearspot": {
        let p = arg.split(",");
        let other = heroAt(parseInt(p[0]), parseInt(p[1]));
        if (other) S.heroes[other].floor = -1;
        closeModal(); afterBuy();
        break;
    }
    case "hdetail": openHeroDetail(arg); break;
    case "art-view": openArtwork(arg); break;
    case "illust": illustTarget = arg; EL["file-input"].value = ""; EL["file-input"].click(); break;
    case "illust-reset": storeIllust(arg, null); ILLUST[arg] = null; openHeroDetail(arg); refreshTab(true); break;
    case "wall":    if (buyLevel(act, arg)) { afterBuy(); noteRepeat(act, arg); } else toast("금이 부족해요"); break;
    case "engine":  if (buyLevel(act, arg)) { afterBuy(); noteRepeat(act, arg); } else toast("금이 부족해요"); break;
    case "factory": if (buyLevel(act, arg)) { if (S.fac.factory == 1) toast("공장 건설 완료! 강철 생산 시작"); afterBuy(); noteRepeat(act, arg); } else toast("자원이 부족해요"); break;
    case "floor": {
        if (S.floors < floorCap() && pay(floorCost(S.floors + 1))) {
            S.floors++;
            autoPlaceHeroes();
            toast(S.floors + "층 증축 완료! 포대 칸과 영웅 자리가 늘었어요");
            banner(S.floors + "층 증축", "teal", 1400);
            afterBuy();
        } else toast("자원이 부족해요");
        break;
    }
    case "toggle": S.settings[arg] = !S.settings[arg]; refreshTab(true); updateHUD(); break;
    case "replay": queueStory(arg, true); break;
    case "export": openExport(); break;
    case "import": openImport(); break;
    case "do-import": {
        let got = importSaveCode($("import-text").value);
        if (!got) { toast("세이브 코드가 올바르지 않아요"); break; }
        // 세이브 코드 종류에 맞는 모드로 들어간다. 지금 모드는 저장하지 않는다 (덮어쓰기)
        let target = got.kind;
        if (got.kind == "inf") storeSaveData(got.data); else storeCampaign(got.data);
        MODE = "";
        try { sessionStorage.setItem(BOOT_KEY, target); } catch (e) { }
        location.reload();
        break;
    }
    case "copy": {
        let ta = $("export-text");
        ta.select();
        if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(function () { toast("복사했어요"); }, function () { toast("길게 눌러 직접 복사하세요"); });
        else { document.execCommand("copy"); toast("복사했어요"); }
        break;
    }
    case "reset": openConfirm((MODE == "camp" ? "캠페인을" : "무한 방어를") + " 처음부터 다시 시작할까요?", "이 모드의 진행이 모두 사라져요. 다른 모드는 그대로예요. 세이브 코드를 먼저 만들어 두면 되돌릴 수 있어요.", "reset2"); break;
    case "reset2": {
        localStorage.removeItem(MODE == "camp" ? CAMP_KEY : SAVE_KEY);
        let target = MODE;
        MODE = "";
        try { sessionStorage.setItem(BOOT_KEY, target); } catch (e) { }
        location.reload();
        break;
    }
    case "to-title": rebootTo(""); break;
    case "op-list": rebootTo("camp-list"); break;
    case "op-go": rebootTo("op:" + arg); break;
    case "op-abandon": openConfirm("작전을 포기할까요?", "이번 작전의 진행이 사라지고 작전 목록으로 돌아가요. 받은 별은 그대로예요.", "op-abandon2"); break;
    case "op-abandon2": C.run = null; storeCampaign(C); rebootTo("camp-list"); break;
    case "close": closeModal(); break;
    }
}

function afterBuy() { refreshTab(true); updateHUD(); saveGame(); }

// ================================================================
//  강화 한 단계 (포대, 영웅, 성벽, 엔진, 공장)
// ================================================================
// ahead 단계 뒤의 강화 비용
function levelCost(act, arg, ahead) {
    if (act == "tup")    return { gold: upgradeCost(TURRETS[arg].costBase, S.turretLv[arg] + ahead) };
    if (act == "hup")    return heroUpgradeCost(S.heroes[arg].lv + ahead);
    if (act == "wall")   return wallCost(S.fac.wall + ahead);
    if (act == "engine") return engineCost(S.fac.engine + ahead);
    return factoryCost(S.fac.factory + ahead);
}
// 한 단계 강화. 돈이 모자라면 false
function buyLevel(act, arg) {
    if (!pay(levelCost(act, arg, 0))) return false;
    if (act == "tup") S.turretLv[arg]++;
    else if (act == "hup") S.heroes[arg].lv++;
    else if (act == "wall") { S.fac.wall++; B.fortMax = wallMaxHp(S.fac.wall); B.fortHp = Math.min(B.fortMax, B.fortHp + B.fortMax * 0.1); }
    else if (act == "engine") S.fac.engine++;
    else S.fac.factory++;
    return true;
}

// ================================================================
//  ×10 강화: 같은 강화를 빠르게 5번 넘게 누르고, 10단계 값을 낼 수 있으면 그 버튼 옆에 뜬다
// ================================================================
const BULK_N = 10;
const BULK_TAPS = 5;          // 이만큼 연속으로 누르면 뜬다
const BULK_GAP_MS = 1500;     // 이 간격 안에 다시 누른 것만 연속으로 친다
const BULK_SHOW_MS = 4000;    // 아무것도 안 누르면 이만큼 뒤에 사라진다
let bulk = { act: "", arg: "", count: 0, lastT: 0, hideAt: 0, on: false };

function bulkCost(act, arg) {
    let sum = { gold: 0, steel: 0, ether: 0 };
    for (let i = 0; i < BULK_N; i++) {
        let c = levelCost(act, arg, i);
        sum.gold += c.gold || 0; sum.steel += c.steel || 0; sum.ether += c.ether || 0;
    }
    return sum;
}
function noteRepeat(act, arg) {
    let now = performance.now();
    if (act == bulk.act && arg == bulk.arg && now - bulk.lastT < BULK_GAP_MS) bulk.count++;
    else { bulk.act = act; bulk.arg = arg; bulk.count = 1; }
    bulk.lastT = now;
    if (bulk.count >= BULK_TAPS && canPay(bulkCost(act, arg))) { bulk.on = true; bulk.hideAt = now + BULK_SHOW_MS; }
    updateBulk();
}
function doBulk() {
    if (!bulk.on || B.phase == "fight" || !canPay(bulkCost(bulk.act, bulk.arg))) { hideBulk(); return; }
    for (let i = 0; i < BULK_N; i++) buyLevel(bulk.act, bulk.arg);
    toast("×" + BULK_N + " 강화!");
    afterBuy();
    if (bulk.act == "hup" && EL["modal"].getAttribute("data-hero") == bulk.arg) openHeroDetail(bulk.arg);
    bulk.lastT = performance.now();
    bulk.hideAt = bulk.lastT + BULK_SHOW_MS;
    updateBulk();
}
function hideBulk() {
    bulk.on = false; bulk.count = 0;
    if (EL["bulk-pop"]) EL["bulk-pop"].classList.add("hidden");
}
// 보이는 동안 계속 불러서 위치와 비용을 맞춘다 (updateHUD에서 초당 10번)
function updateBulk() {
    if (!bulk.on) return;
    let cost = bulkCost(bulk.act, bulk.arg);
    if (performance.now() > bulk.hideAt || B.phase == "fight" || !canPay(cost)) { hideBulk(); return; }
    // 같은 강화 버튼을 찾는다. 영웅 상세 창이 열려 있으면 그 안의 버튼 먼저
    let sel = '[data-act="' + bulk.act + '"][data-arg="' + bulk.arg + '"]';
    let btn = (!EL["modal"].classList.contains("hidden") && EL["modal"].querySelector(sel)) || EL["tab-body"].querySelector(sel);
    if (!btn) { hideBulk(); return; }
    let r = btn.getBoundingClientRect();
    if (r.width == 0) { hideBulk(); return; }
    let pop = EL["bulk-pop"];
    let html = "×" + BULK_N + "<br>" + costHtml(cost);
    if (pop.getAttribute("data-html") != html) { pop.innerHTML = html; pop.setAttribute("data-html", html); }
    pop.classList.remove("hidden");
    let pw = pop.offsetWidth, ph = pop.offsetHeight;
    let x = r.left - pw - 6, y = r.top + (r.height - ph) / 2;
    if (x < 4) { x = r.left + (r.width - pw) / 2; y = r.top - ph - 6; }   // 왼쪽에 자리가 없으면 위로
    pop.style.left = Math.round(x) + "px";
    pop.style.top = Math.round(Math.max(4, y)) + "px";
}

// ================================================================
//  팝업
// ================================================================
function openModal(html, center, heroId, locked) {
    EL["modal"].innerHTML = '<div class="sheet">' + html + "</div>";
    EL["modal"].classList.remove("hidden");
    EL["modal"].classList.toggle("center", !!center);
    EL["modal"].classList.toggle("modal-lock", !!locked);
    EL["modal"].setAttribute("data-hero", heroId || "");
}
function closeModal() {
    EL["modal"].classList.remove("modal-lock");
    EL["modal"].classList.add("hidden");
    EL["modal"].innerHTML = "";
    EL["modal"].setAttribute("data-hero", "");
}
function isModalOpen() { return !EL["modal"].classList.contains("hidden"); }

function openSlotPicker(f, s) {
    let cur = S.slots[f][s];
    let h = "<h3>" + (f + 1) + "층 " + SLOT_NAMES[s] + " 포대 <small style=\"color:var(--muted);font-weight:400\">(" + (s == 0 ? "가까운 줄을 주로 맡아요" : "먼 줄을 주로 맡아요") + ")</small></h3>";
    for (let i = 0; i < TURRET_ORDER.length; i++) {
        let type = TURRET_ORDER[i];
        if (S.turretLv[type] <= 0) continue;
        h += '<button class="pick' + (cur == type ? " cur" : "") + '" data-act="setslot" data-arg="' + f + "," + s + "," + type + '"><img class="px" src="' + TICON[type] + '">' +
             "<div><b>" + TURRETS[type].name + "</b> Lv" + S.turretLv[type] + '<div class="desc" style="color:var(--muted);font-size:11px">' + TURRETS[type].desc + "</div></div></button>";
    }
    h += '<button class="pick" data-act="setslot" data-arg="' + f + "," + s + ',none"><div>비우기</div></button>';
    let locked = 0;
    for (let i = 0; i < TURRET_ORDER.length; i++) if (S.turretLv[TURRET_ORDER[i]] <= 0) locked++;
    if (locked > 0) h += '<div class="hint">잠긴 포대는 포대 연구에서 강철로 해금해요.</div>';
    openModal(h);
}

// 영웅 한 명을 어디에 둘지 고른다 (영웅 탭의 '배치 변경')
function openHeroPlacePicker(id) {
    let me = S.heroes[id];
    let h = "<h3>" + HEROES[id].name + ' 배치 <small style="color:var(--muted);font-weight:400">(같은 층 포대에 효과를 줘요)</small></h3><div class="spot-grid">';
    for (let f = S.floors - 1; f >= 0; f--) {
        h += '<div class="spot-row"><span class="floor-name">' + (f + 1) + "층</span>";
        for (let k = 0; k < HERO_SLOTS_PER_FLOOR; k++) {
            let other = heroAt(f, k);
            let cur = (me.floor == f && me.slot == k);
            h += '<button class="spot' + (cur ? " cur" : "") + '" data-act="sethpos" data-arg="' + id + "," + f + "," + k + '">' +
                 (other ? heroImage(other, "spot-art") : "") + "<span>" + HERO_SLOT_NAMES[k] + "<br>" +
                 (cur ? "지금 자리" : (other ? HEROES[other].name.split(" ")[0] + "와 교대" : "비어 있음")) + "</span></button>";
        }
        h += "</div>";
    }
    h += '</div><button class="pick" data-act="sethpos" data-arg="' + id + ',-1,0"><div>대기 (배치 안 함, 효과 없음)</div></button>';
    openModal(h);
}

// 자리 하나에 누구를 앉힐지 고른다 (포대 탭의 영웅 칸)
function openHeroSpotPicker(f, k) {
    let cur = heroAt(f, k);
    let h = "<h3>" + (f + 1) + "층 " + HERO_SLOT_NAMES[k] + ' 자리 <small style="color:var(--muted);font-weight:400">(이 층 포대에 효과)</small></h3>';
    let n = 0;
    for (let i = 0; i < HERO_ORDER.length; i++) {
        let id = HERO_ORDER[i];
        let hs = S.heroes[id];
        if (!hs.joined) continue;
        n++;
        h += '<button class="pick' + (cur == id ? " cur" : "") + '" data-act="sethpos" data-arg="' + id + "," + f + "," + k + '">' + heroImage(id, "pick-art") +
             "<div><b>" + HEROES[id].name + "</b> Lv" + hs.lv + ' <span style="color:var(--muted)">' + (heroDeployed(id) ? heroPlaceText(hs) : "대기") + "</span>" +
             '<div class="desc" style="color:var(--muted);font-size:11px">' + heroEffectText(id) + "</div></div></button>";
    }
    if (n == 0) h += '<div class="hint">아직 합류한 영웅이 없어요.</div>';
    if (cur) h += '<button class="pick" data-act="clearspot" data-arg="' + f + "," + k + '"><div>비우기 (대기로 보내기)</div></button>';
    openModal(h);
}

function openHeroDetail(id) {
    const H = HEROES[id];
    let hs = S.heroes[id];
    let h = '<div class="hero-detail ' + id + '"><button class="art-cover" data-act="art-view" data-arg="' + id +
            '" aria-label="일러스트 크게 보기">' + heroImage(id, "big") + '<span>크게 보기</span></button><div class="dossier">';
    h += '<h3><img class="insignia" alt="" src="art/ui/insignia.svg">' + H.name + '</h3>';
    h += row("직책", H.role) + row("소속", H.unit) + row("레벨", "Lv" + hs.lv) + row("배치", heroDeployed(id) ? heroPlaceText(hs) : "대기");
    h += '<p style="margin-top:8px">' + H.bio + "</p>";
    h += '<p style="color:var(--teal);font-size:12px">' + heroEffectText(id) + "</p>";
    const K = SKILLS[id];
    h += '<p style="font-size:12px"><b style="color:var(--brass)">스킬 · ' + K.name + "</b> (재사용 " + K.cooldown + "초)<br>" + K.desc + "</p></div></div>";
    h += '<div class="btnrow">' + buyBtn("hup", id, "강화", heroUpgradeCost(hs.lv)) +
         '<button class="wbtn" data-act="illust" data-arg="' + id + '">일러스트 바꾸기</button>' +
         (ILLUST[id] ? '<button class="wbtn" data-act="illust-reset" data-arg="' + id + '">' + (H.art ? "기본 원화로" : "기본 그림으로") + "</button>" : "") +
         '<button class="wbtn" data-act="close">닫기</button></div>';
    h += '<div class="hint">' + (H.art ? "갤러리에서 고른 그림은 이 기기에만 저장돼요. 언제든 기본 원화로 되돌릴 수 있어요."
                                      : "아직 원화가 없어서 임시 도트 초상화를 보여줘요. 갤러리에서 그림을 골라 넣을 수 있어요.") + "</div>";
    openModal(h, false, id);
}

function openArtwork(id) {
    openModal('<button class="art-view" aria-label="영웅 정보로 돌아가기" data-act="hdetail" data-arg="' + id + '">' +
              heroImage(id, "full-art") + '<span>×</span></button>', true, id);
    EL["modal"].querySelector(".sheet").classList.add("art-sheet");
}

// 갤러리에서 고른 그림을 줄여서 저장한다 (용량을 아끼려고 긴 변 720픽셀, JPEG)
function onIllustFile() {
    let file = EL["file-input"].files[0];
    let id = illustTarget;
    if (!file || !id) return;
    let reader = new FileReader();
    reader.onload = function () {
        let img = new Image();
        img.onload = function () {
            const MAX = 720;
            let k = Math.min(1, MAX / Math.max(img.width, img.height));
            let cv = document.createElement("canvas");
            cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
            cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
            let url = cv.toDataURL("image/jpeg", 0.86);
            if (storeIllust(id, url)) {
                ILLUST[id] = url;
                toast("일러스트를 바꿨어요");
                openHeroDetail(id);
                refreshTab(true);
            } else toast("저장 공간이 부족해서 일러스트를 저장하지 못했어요");
        };
        img.onerror = function () { toast("이미지를 읽지 못했어요"); };
        img.src = reader.result;
    };
    reader.readAsDataURL(file);
}

function openExport() {
    let code = (MODE == "camp") ? exportSaveCode(C, "BBC1-") : exportSaveCode(S, "BBP1-");
    openModal("<h3>세이브 코드</h3><p>이 코드를 메모장 등에 보관하면 나중에 그대로 불러올 수 있어요. (일러스트는 포함되지 않아요)</p>" +
              '<textarea id="export-text" readonly>' + code + "</textarea>" +
              '<div class="btnrow"><button class="wbtn" data-act="copy">복사</button><button class="wbtn" data-act="close">닫기</button></div>', true);
}
function openImport() {
    openModal("<h3>세이브 코드 불러오기</h3><p>코드 종류에 맞는 모드의 진행 상황이 덮어써져요. (BBP1- 무한 방어, BBC1- 캠페인)</p>" +
              '<textarea id="import-text" placeholder="BBP1- 또는 BBC1-로 시작하는 코드"></textarea>' +
              '<div class="btnrow"><button class="wbtn" data-act="do-import">불러오기</button><button class="wbtn" data-act="close">취소</button></div>', true);
}
function openConfirm(title, text, act) {
    openModal("<h3>" + title + "</h3><p>" + text + '</p><div class="btnrow"><button class="wbtn danger" data-act="' + act + '">확인</button><button class="wbtn" data-act="close">취소</button></div>', true);
}

function showOfflinePopup(sec, gains) {
    let h = "<h3>꺼둔 동안 " + fmtTime(sec) + "이 지났어요</h3><p>증기 엔진과 여단이 쉬지 않고 일했어요.</p>";
    if (gains.gold > 0) h += row('<img class="px" style="width:13px" src="' + SPR.icon.gold + '"> 금', "+" + fmt(gains.gold));
    if (gains.steel > 0) h += row('<img class="px" style="width:13px" src="' + SPR.icon.steel + '"> 강철', "+" + fmt(gains.steel));
    if (gains.ether > 0) h += row('<img class="px" style="width:13px" src="' + SPR.icon.ether + '"> 에테르', "+" + fmt(gains.ether));
    if (sec >= OFFLINE_MAX_SEC) h += '<div class="hint" style="margin-top:6px">최대 12시간까지만 쌓여요.</div>';
    h += '<div class="btnrow"><button class="wbtn" data-act="close">좋아</button></div>';
    openModal(h, true);
}

// ================================================================
//  배너와 알림
// ================================================================
let bannerTimer = null;
function banner(text, cls, ms, sub) {
    let b = EL["banner"];
    b.className = "";
    b.innerHTML = text + (sub ? "<small>" + sub + "</small>" : "");
    if (cls) b.classList.add(cls);
    void b.offsetWidth;
    b.classList.add("show");
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { b.classList.remove("show"); }, ms || 1500);
}

function toast(msg) {
    let t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    EL["toast"].appendChild(t);
    while (EL["toast"].children.length > 3) EL["toast"].removeChild(EL["toast"].firstChild);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2400);
}

// ================================================================
//  전투에서 불리는 함수들 (battle.js → 화면)
// ================================================================
function onWaveStart(w) {
    if (B.bossWave) return;     // 보스 웨이브는 보스 등장 경고로 대신한다
    if (MODE == "camp") banner(w == OP.rounds ? "마지막 라운드" : "라운드 " + w + " / " + OP.rounds, "", 1000);
    else banner("웨이브 " + w, "", 1000);
}
function onWaveCleared(w, gold, steel) {
    if (MODE == "camp" && w >= OP.rounds) return;    // 작전 결과 창이 대신 뜬다
    banner("방어 성공", "", 1700, "금 +" + fmt(gold) + " · 강철 +" + fmt(steel));
}
function onWaveFailed(w) {
    if (MODE == "camp") {
        if (C.run && C.run.lost) banner("방어 실패", "red", 2800, "예비대가 모두 소진됐어요");
        else banner("방어 실패", "red", 2400, "예비대 투입 · 남은 예비대 " + (C.run ? C.run.reserves : 0));
        return;
    }
    banner("방어 실패", "red", 2400, "요새를 재정비하고 다시 도전해요");
    if (S.stats.fails <= 3) setTimeout(function () { toast("포대를 강화하거나 성벽을 올려 보세요"); }, 1200);
}
function onBossSpawn(e) { banner("경고: " + e.def.name + " 접근", "red", 2200, "개틀링과 코일, 일부 영웅만 하늘을 칠 수 있어요"); }
function onBossKilled(e) { banner(e.def.name + " 격파!", "teal", 2200, "강철 +" + e.def.steel); }

// 새 웨이브로 넘어갈 때: 영웅 합류, 시설 해금, 처음 하는 사람을 위한 짧은 안내
function onWaveAdvance(w) {
    if (MODE == "camp") {
        if (OP.id == "1-1" && w == 2) toast("금으로 개틀링을 강화해 보세요 (포대 탭)");
        if (OP.id == "1-1" && w == 4) toast("기지 탭에서 성벽과 증기 엔진도 키울 수 있어요");
        if (OP.id == "1-2" && w == 2 && S.turretLv.mortar == 0) toast("강철 20이면 연금 박격포를 해금할 수 있어요");
        if (OP.boss && w == OP.rounds) toast("다음은 보스! 오른쪽 위 영웅 스킬을 아껴 두세요");
    } else {
        checkHeroJoins(false);
        if (w == FACILITIES.factory.unlockWave) toast("공장을 지을 수 있어요 (기지 탭)");
        if (w == 2) toast("금으로 개틀링을 강화해 보세요 (포대 탭)");
        if (w == 4 && S.turretLv.mortar == 0) toast("강철 20이면 연금 박격포를 해금할 수 있어요");
        if (w == 7) toast("기지 탭에서 성벽과 증기 엔진도 키울 수 있어요");
        if (w == 9) toast("다음은 보스! 오른쪽 위 영웅 스킬을 아껴 두세요");
    }
    saveGame();
    refreshTab(true);
}

// 무한 방어: 정해진 웨이브에 영웅이 합류한다 (캠페인은 작전을 시작할 때 합류)
function checkHeroJoins(silent) {
    if (MODE != "inf") return;
    for (let i = 0; i < HERO_ORDER.length; i++) {
        let id = HERO_ORDER[i];
        let hs = S.heroes[id];
        if (hs.joined || S.wave < HEROES[id].joinWave) continue;
        hs.joined = true;
        hs.floor = -1;
        autoPlaceHeroes();
        if (!silent) {
            toast(HEROES[id].name + " 합류! (" + (hs.floor >= 0 ? heroPlaceText(hs) + " 배치" : "빈 자리가 없어 대기 중") + ")");
            banner(HEROES[id].role + " 합류", "teal", 1800, HEROES[id].name);
        }
    }
}

// ================================================================
//  스토리 대화
// ================================================================
function queueStory(key, replay) {
    storyQueue.push({ key: key, replay: !!replay });
    if (!storyState) playNextStory();
}

function playNextStory() {
    if (storyQueue.length == 0) { storyState = null; B.paused = false; EL["story"].classList.add("hidden"); return; }
    let item = storyQueue.shift();
    storyFlags()[item.key] = true;
    saveGame();
    storyState = { key: item.key, line: 0, shown: 0, timer: 0 };
    B.paused = true;
    EL["story"].classList.remove("hidden");
    renderStoryLine();
}

function renderStoryLine() {
    let st = storyState;
    let data = STORY[st.key];
    let ln = data.lines[st.line];
    let who = ln[0];
    let isNarr = (who == "narrator" || who == "hq");
    // 글자가 늘어날 때마다 원화까지 다시 만들지 않는다.
    if (st.renderedLine == st.line) {
        st.textNode.textContent = ln[1].substring(0, Math.floor(st.shown));
        return;
    }
    let img = HEROES[who] ? heroImage(who, "speaker") : "";
    let name = SPEAKERS[who] ? SPEAKERS[who].name : "";
    let text = ln[1].substring(0, Math.floor(st.shown));
    EL["story"].innerHTML = '<div class="dlg ' + who + '">' + img + '<div class="speech">' +
        (st.line == 0 ? '<div class="ttl">' + data.title + "</div>" : "") +
        (name ? '<div class="who">' + name + "</div>" : "") +
        '<div class="txt' + (isNarr ? " narr" : "") + '">' + text + "</div>" +
        '<div class="nav"><button data-act="story-skip">건너뛰기</button><span>' + (st.line + 1) + "/" + data.lines.length + " 눌러서 계속 ▶</span></div></div></div>";
    st.renderedLine = st.line;
    st.textNode = EL["story"].querySelector(".txt");
}

function updateStory(dt) {
    if (!storyState) return;
    let ln = STORY[storyState.key].lines[storyState.line];
    if (storyState.shown < ln[1].length) {
        storyState.shown = Math.min(ln[1].length, storyState.shown + dt * 38);
        renderStoryLine();
    }
}

function advanceStory() {
    if (!storyState) return;
    let lines = STORY[storyState.key].lines;
    let ln = lines[storyState.line];
    if (storyState.shown < ln[1].length) { storyState.shown = ln[1].length; renderStoryLine(); return; }
    storyState.line++;
    storyState.shown = 0;
    if (storyState.line >= lines.length) { storyState = null; playNextStory(); return; }
    renderStoryLine();
}

function finishStory() { storyState = null; playNextStory(); }

// 안드로이드 뒤로 가기: 팝업이나 스토리가 열려 있으면 닫고 true 를 돌려준다
// 아무것도 안 열려 있으면 처음 화면으로. 처음 화면에서는 false (앱을 뒤로 보낸다)
window.onAndroidBack = function () {
    if (!MODE) return screenBack();
    if (storyState) { finishStory(); return true; }
    if (isModalOpen()) {
        if (EL["modal"].classList.contains("modal-lock")) { rebootTo("camp-list"); return true; }
        if (EL["modal"].querySelector(".art-view")) openHeroDetail(EL["modal"].getAttribute("data-hero"));
        else closeModal();
        return true;
    }
    rebootTo("");
    return true;
};
