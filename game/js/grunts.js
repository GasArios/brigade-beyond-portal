// 일반 마물 12종의 이동 동작. 한 글자가 한 도트이고 점은 투명한 칸이다.
// 기존 다섯 종은 적 중심과 사거리에 사용하는 캔버스 크기를 그대로 쓴다.
// 새 마물 일곱 종은 그림만 등록한다. 실제 등장은 data.js와 battle.js에서 정한다.
function buildGruntSprites() {
    const frames = {};
    const ink = "#1a1020";

    // 두 자세를 같은 칸에 맞춘다. 지상은 발밑을, 공중은 몸의 중심을 고정한다.
    function sprite(id, w, h, air, palette, poseA, poseB) {
        const poses = [poseA.trim().split(/\s+/), poseB.trim().split(/\s+/)];
        let width = 0;
        for (const pose of poses) {
            for (const line of pose) width = Math.max(width, line.length);
        }
        const x0 = Math.floor((w - width) / 2);
        const y0 = air ? Math.floor((h - poses[0].length) / 2) : h - poses[0].length - 1;
        frames[id] = [];
        for (const pose of poses) {
            const buf = makeBuf(w, h);
            for (let y = 0; y < pose.length; y++) {
                for (let x = 0; x < pose[y].length; x++) {
                    const key = pose[y][x];
                    if (key !== ".") bSet(buf, x0 + x, y0 + y, palette[key]);
                }
            }
            // 외곽선과 원거리·피격 그림은 전투 시작 전에 한 번만 만든다.
            frames[id].push(makeFrame(bOutline(buf, ink)));
        }
    }

    // 마수 무리
    sprite("beast", 19, 13, false,
        { p: "#775091", d: "#482d64", l: "#a67bc0", e: "#ff7251", h: "#f5dfb0" }, `
        .....h
        ...hh..p.p
        ..pppplllll..p
        .pepppppppppp
        ppppppppdppp
        .h.dppddddpp
        ...dp....d.p
        ..pp......pp`, `
        .....h
        ...hh..p.p
        ..pppplllll
        .peppppppppppp
        ppppppppdpppp
        .h.dppddddpp
        ..dd.pp.dp.d
        .....pp.pp`);

    // 갑각 마수
    sprite("armored", 23, 15, false,
        { m: "#94abbd", l: "#c8dbe0", s: "#52627a", b: "#665654", e: "#ffd052" }, `
        ........llll
        ......lllslll
        .....lmmmsmmml
        .b..bmmmmsmmmmm
        .bbbbsmmmsmmmms
        ..ebbbssssssss
        .bbbbbbbbbbbbb
        .....bb....bb
        ....bb.....bb`, `
        ........llll
        ......lllslll
        .....lmmmsmmml
        .b..bmmmmsmmmmm
        .bbbbsmmmsmmmms
        ..ebbbssssssss
        .bbbbbbbbbbbbb
        ....bb.bb.bb.bb
        ......bb....bb`);

    // 트롤
    sprite("troll", 20, 27, false,
        { g: "#7c9c5c", d: "#506c41", e: "#ffd052", c: "#95613a", w: "#68402f" }, `
        .....gggg
        .cc.gggggg
        ccc.gegggd
        ccw.ggggddg
        .ww..dddgggg
        ..c...gggggg
        ..c..gggggggg
        ..c..ggdggggg
        ..gggggdggggd
        ..gggddggggdd
        ..c..gggggddd
        ..c..ddddddd
        .....ccccccc
        ....ccwwwwww
        .....dd..gg
        .....dd..gg
        ....ddd..ggg`, `
        .....gggg
        ....gggggg
        ....gegggd
        ....ggggddg
        .cc..dddgggg
        ccc...gggggg
        ccw..gggggggg
        .ww..ggdggggg
        ..c..ggdggggd
        ..gggggdgggdd
        ..gggddgggddd
        ...c.ddddddd
        ...c.ccccccc
        ....ccwwwwww
        .....dd..gg
        .....dd.gg
        ......ddgg`);

    // 정령 주술사
    sprite("shaman", 15, 22, false,
        { r: "#704373", d: "#482a51", b: "#f5dfb0", e: "#f35a45", a: "#df93fa" }, `
        .......a
        .a...rrr
        aaa.rrrrr
        .a..bbbrr
        .d..eberr
        .d..bbbrr
        .d...drr
        .d..rrrr
        .brrrdrr
        .d..rdrrr
        .d..rdrrr
        .d.rrdrrr
        .d.rddddrr
        .d..d..d`, `
        .a.....a
        aaa..rrr
        .a..rrrrr
        .d..bbbrr
        .d..eberr
        .d..bbbrr
        .d...drr
        .brrrrrr
        .d..rdrr
        .d..rdrr
        .d..rdrrr
        .d..rdrrrr
        .d..rdddd
        .....d..d`);

    // 엄니 돌격수
    sprite("charger", 17, 11, false,
        { r: "#b65639", d: "#77313a", m: "#db8050", h: "#f5dfb0", e: "#ffd052" }, `
        ......m.m
        .....mmmmmm
        ....mrrrrrrr..r
        ...rrdrrrrrrrr
        h..rrrerrrrrrr
        hrrrhrrrrdrrrr
        .hhhhrrdddddrr
        ....rrd....dr
        ...rr......rrr`, `
        .....m.m
        ....mmmmmmm
        ...mmrrrrrrr
        ..rrdrrrrrrrrrr
        ..rrrrerrrrrrr
        hrrrhrrrrdrrrr
        .hhhhrrdddddrr
        ..rr..d..dd..r
        .rr.......d..rr`);

    // 산성 슬라임
    sprite("slime", 11, 8, false,
        { s: "#93bf49", l: "#dcf675", d: "#568740", e: ink }, `
        ...lll
        ..llsss
        .ssssss
        .sesesss
        ssssssssd
        .ssddddss`, `
        .
        .
        ..lllll
        .llsssss
        ssesessss
        ssddddsss`);

    // 땅굴 벌레
    sprite("burrower", 14, 11, false,
        { r: "#c95b52", d: "#85344a", h: "#f5dfb0", e: "#ffd052", s: "#8d6043" }, `
        .hhrrr
        h.rrerr
        ...rrrdr
        hhrrddrr
        ...drrrdd
        .....ddrr
        .....rrrr
        ...ss.ddsss
        .sssssssssss`, `
        .
        ..hhrrr
        .hrrrerr
        .hhhrrrdr
        ....ddrrd
        .....drrr
        ......ddr
        ..ss.rrrss
        .sssssssssss`);

    // 가시 껍질 거북
    sprite("thornback", 18, 12, false,
        { s: "#926244", d: "#614039", h: "#f5dfb0", g: "#468274", e: "#ffd052" }, `
        .........h
        ....h...hh...h
        ....hhsssssshh
        .h..ssssssssss
        .hsssssddddssss
        ..ssdgggggddddss
        .hssgegggggggg
        ..sdggggggggggg
        .hd...gg....gg
        .....gg.....gg`, `
        .........h
        ....h...hh...h
        ....hhsssssshh
        .h..ssssssssss
        .hsssssddddssss
        ..ssdgggggddddss
        .hssdgggggggggg
        ..sdggegggggggg
        .hd....gg..gg
        .......gg.gg`);

    // 와이번
    sprite("wyvern", 28, 18, true,
        { r: "#a54938", w: "#cf6946", d: "#722b30", b: "#efaa60", e: "#ffd052" }, `
        .............w
        ...........www
        .....b....wwwwd
        ...bb....wwwdd
        ..rrrr..wwwdd
        .rerrr.rrwd
        rrrr.rrrrrdd......r
        ......rbrrrrr....rr
        .......rbbbrrrrrr
        .........ddrr
        .........d..d`, `
        .
        .
        .....b
        ...bb
        ..rrrr
        .rerrr.rrr........r
        rrrr.rrrrrrrr....rr
        ......rbwwwwwrrrr
        .......rbbwwwwdd
        .........ddwwwwd
        .........d..dwww`);

    // 칼날박쥐 떼
    sprite("razorbat", 15, 9, true,
        { b: "#74629a", w: "#b2d5f5", d: "#48396e", e: "#ffd052" }, `
        .ww.......ww
        wwbb.....bbww
        wbbb.b.b.bbbw
        .bbbbbbbbbbb
        ..ddbebebdd
        .....bbb
        ......d`, `
        .
        .
        .....b.b
        ...bbbbbbb
        ..bbbebebbb
        .wbbdbbbdbbw
        ww....d....ww`);

    // 독침 말벌
    sprite("hornet", 14, 10, true,
        { b: "#50304c", g: "#f4b640", w: "#c1e1e7", e: "#9c3130" }, `
        ......w...ww
        ......wwwww
        ..gg.bbww
        .gggbggbbgg
        .gegbggbbggg
        ..bb.ggbbgg
        .w.....bb
        w`, `
        .
        .
        ..gg.bb
        .gggbggbbgg
        .gegbwwbbggg
        ..bb.gwwbgg
        .w....www
        w.....w`);

    // 짐꾼 괴조
    sprite("porter", 18, 16, true,
        { v: "#5a6989", d: "#30334f", g: "#ffb341", h: "#d8a864", s: "#825035" }, `
        ..........vvvvv
        ........vvvvvv
        .......vvvvvv
        ...vvvvvvvddd
        ..vgvvvvd......v
        gggvvvvvvvvddvvv
        g...ddvvvvvddd
        ......dddd
        ......g..g
        .......ss
        ......hshh
        .....hhshhh
        .....shshhs
        ......ssss`, `
        .
        .
        .
        ...vvvvv
        ..vgvvvvvd
        gggvvvvvvvvddvvv
        g...ddvvvvvddddv
        ......ddvvvvv
        ......g..gvvvv
        .......ss...vvv
        .......hshh
        ......hhshhh
        ......shshhs
        .......ssss`);
    return frames;
}
