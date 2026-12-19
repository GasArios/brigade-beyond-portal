// 정예 마물 4종의 이동 4프레임. 공통 그림 함수는 sprites.js에 있다.
// buildSprites()에서 Object.assign(SPR.enemy, buildEliteSprites())로 등록한다.
// 좌우 한 칸과 상하 한 줄은 외곽선용이다. 그림의 빈칸은 점으로 표시한다.
function buildEliteSprites() {
    const frames = {};
    const ink = "#1a1020";

    function sprite(id, w, h, palette, ...poses) {
        frames[id] = poses.map(pose => {
            const buf = makeBuf(w, h);
            const rows = pose.trim().split(/\s+/);
            for (let y = 0; y < rows.length; y++) {
                for (let x = 0; x < rows[y].length; x++) {
                    const key = rows[y][x];
                    if (key !== ".") bSet(buf, x + 1, y + 1, palette[key]);
                }
            }
            return makeFrame(bOutline(buf, ink));
        });
    }

    // 바위트롤 족장
    sprite("rockChief", 36, 33, {
        k: "#1a1020", g: "#7c9c5c", d: "#506c41", l: "#b2c872", v: "#303e36",
        e: "#ffd052", h: "#ffe6b2", r: "#ac4137", a: "#722730", b: "#80432c",
        c: "#ce8b46", s: "#62617a", w: "#b7b1ac", z: "#40394f", t: "#93af62"
    }, `
        .............ww
        ............wwws..ww
        ..........wswwss.swss
        .wwwwww..wwswssswwsss
        wwwwwwws..sssssssssszz.wwwww
        wwssssssz.zzcccccczzzwwwwwsss..w
        wsscccssz..ddgggggggwwssssssswss
        ssscecssz.vdddddgggwwsssssssssssz
        ssscccssz.keekgggggwssssssesssssz
        zsssssszz.ggggggggswsssssesessssz
        .zzzzzzz.ggggggghggssssseswsessszz
        ...cb....hggvvvvhggzsssssesesssszz
        ...cb....hggggghhgddzzssssesssszz
        ...cb.....gggggggddvdzzzzssssszz
        ...cb......ddddddvvdvggtzzzzzzgd
        ...cb....zbbkkvvvvddvgtttttttggd
        ...ttt..kcbbcktkkddvggtttlllgggd
        ..tttttgkcbbcktttkkvggttlllgggdd
        ..ggggggkcbcckttttttttgtttggggdd
        ...ttgggkcbbckggttttttgttggggdd
        ..gggggdkbbbbkggggggggggggggddd
        ...dddd..zzzzddddggggggggggddd
        ...cb......vvvvvddddddddddddv
        ...bb......bbccbcvvvvvbvvvv
        ...........bbccbcbbccbbccbb
        ..........bbrrraaarraaaabbd
        ..........barrarrarar.aaabd
        ...........aradvara..adgggdd
        ...........ddddv......dggggd
        ..........dddddv......ggggggd
        ..........hhdddv.....hhghgggd`, `
        .............ww
        ............wwws..ww
        ..........wswwss.swss
        .........wwswssswwsss..wwwww
        .wwwwww...sssssssssszwwwwwsss..w
        wwwwwwws..zzcccccczzwwssssssswss
        wwssssssz..ddggggggwwsssssssssssz
        wsscccssz.vdddddgggwssssssesssssz
        ssscecssz.keekggggswsssssesessssz
        ssscccssz.gggggggggssssseswsessszz
        zsssssszzggggggghggzsssssesesssszz
        .zzzzzzz.hggvvvvhggdzzssssesssszz
        ...cb....hggggghhgddvzzzzssssszz
        ...cb.....gggggggddvvggtzzzzzzgd
        ...cb......ddddddvvdvgtttttttggd
        ...cb......ddgdddddvggtttlllgggd
        ...cb....zbbkkkkdddvggttlllgggdd
        ...ttt..kcbbckllkkkggtttttggggdd
        ..tttttgkcbbcktttttttttttggggdd
        ..ggggggkcbcckttttttttggggggddd
        ...ttgggkcbbckgggggggggggggddd
        ..gggggdkbbbbkdggggggdddddddv
        ...dddd..zzzzkdddddddbbvvvv
        ...cb......bbccvvvvvcbbccbb
        ...bb.....bbrrraaarraaaabbd
        ..........barrarrarardaaabv
        ...........araggarad.addddv
        ..............ggggdd..ddddv
        ...............ggggd..ddddv
        ..............hhgggd.dddddv
        .....................hhdddv`, `
        .............ww
        ............wwws..ww
        ..........wswwss.swss
        .........wwswssswwsss
        ..........sssssssssszz.wwwww
        ..........zzcccccczzzwwwwwsss..w
        .wwwwww....ddgggggggwwssssssswss
        wwwwwwws..vdddddgggwwsssssssssssz
        wwssssssz.keekgggggwssssssesssssz
        wsscccssz.ggggggggswsssssesessssz
        ssscecsszggggggghggssssseswsessszz
        ssscccsszhggvvvvhggzsssssesesssszz
        zsssssszzhggggghhgddzzssssesssszz
        .zzzzzzz..gggggggddvdzzzzssssszz
        ...cb......ddddddvvdvggtzzzzzzgd
        ...cb......ddvvvvvddvgtttttttggd
        ...cb......ddgdddddvggtttlllgggd
        ...cb......dgggddddvggttlllgggdd
        ...cb....zbbkdddkkkggtttttggggdd
        ...ttt..kcbbckkllllttttttggggdd
        ..tttttgkcbbckttttttttggggggddd
        ..ggggggkcbcckttttgggggggggddd
        ...ttgggkcbbckgggggdddddddddv
        ..gggggdkbbbbkgddddvvbbvvvv
        ...dddd..zzzzddvvvbccbbccbb
        ...cb.....vvvvraaarraaaabbv
        ...bb.....barrarrarar.aaabv
        ...........araggara..a.dddv
        ............ggggd......ddddv
        ...........gggggd.....dddddv
        ...........hhghgd.....hhdddv`, `
        .............ww
        ............wwws..ww
        ..........wswwss.swss
        .........wwswssswwsss..wwwww
        .wwwwww...sssssssssszwwwwwsss..w
        wwwwwwws..zzcccccczzwwssssssswss
        wwssssssz..ddggggggwwsssssssssssz
        wsscccssz.vdddddgggwssssssesssssz
        ssscecssz.keekggggswsssssesessssz
        ssscccssz.gggggggggssssseswsessszz
        zsssssszzggggggghggzsssssesesssszz
        .zzzzzzz.hggvvvvhggdzzssssesssszz
        ...cb....hggggghhgddvzzzzssssszz
        ...cb.....gggggggddvvggtzzzzzzgd
        ...cb......ddddddvvdvgtttttttggd
        ...cb......ddgdddddvggtttlllgggd
        ...cb....zbbkkkddddvggttlllgggdd
        ...ttt..kcbbcklkkkvggtttttggggdd
        ..tttttgkcbbckttttkkgttttggggdd
        ..ggggggkcbcckttttttttggggggddd
        ...ttgggkcbbckgggttttggggggddd
        ..gggggdkbbbbkggggggggddddddv
        ...dddd..zzzzddddgggggbvvvv
        ...cb......bbccvddddddbccbb
        ...bb.....bbrrraavvvvaaabb
        ..........barrarrarargaaab
        ...........araddaraggagd
        ...........ddddv...ggggd
        ..........ddddd....ggggd
        ..........hhddv...gggggd
        ..................hhgggd`);

    // 늪 히드라
    sprite("swampHydra", 44, 30, {
        k: "#1a1020", t: "#429483", d: "#266262", z: "#233d50", b: "#a9d483",
        m: "#875592", r: "#cd76a3", e: "#ffe068", h: "#f6e2b6", f: "#368076",
        a: "#76b78d"
    }, `
        .........................mm
        .....................fffmm
        ....................ffffffmm
        ..................ffkeefffmm
        ................ffffffffffm
        ...........rr...fffhkkkhdfmffd
        .......tttrr........kkkkdfffffd
        ......ttttttmr....aaaaaaadaffffd
        ....ttkeetttmm...........aaffffd
        ..ttttttttttr............aaffffd
        ..ttttttttdtmttd.........aaffffd........tt
        ....hkkhkkdtttttd.......aaffffdz.......ttd
        .....bbbbbbdbtttttd.....aaffffdz.......td
        .............bbttttd...aaffffdz.......ttd
        ..............bbttttdaaffffdzm.......tttd
        ...............bbttttdffffdzrm..m....ttd
        .........rr.....bbttttdffdztttttm...tttd
        .....tttrr......bbttttdfdzttttttttttttd
        ....ttttttmr.....bbttttdztttttttttttdd
        ..ttkeetttmm....tbbtttttdttttttttttdz
        ttttttttttrttd.ttbbtttttdtttdttttttd
        ttttttttdtmttttddtbtttttddtdtttttttd
        ..hkkhkkdtttttttttddtttttdtdttttttd
        ...bbbbbbdbbttttttttdttttdbbdttttdd
        ..........bbbbbttttttdtttdbddtttdd
        .............bbbbbttttttttddttttd
        .............ddddz....ttttdttttd
        .............hhdz.....hhhtdhhhtd`, `
        .........................mm
        .....................fffmm
        ....................ffffffmm
        ..................ffkeefffmm
        ................ffffffffffm
        ..........rr....ffffffffdfmffd
        ......tttrr.......hkkhkkdfffffd
        .....ttttttmr......aaaaaadaffffd
        ...ttkeetttmm............aaffffd
        .ttttttttttr.............aaffffd
        .ttthkkkhdtmttd..........aaffffd
        .....kkkkdtttttd........aaffffdz.........t
        ...bbbbbbbdbtttttd......aaffffdz........tt
        ............bbttttd....aaffffdz........ttd
        .............bbttttd.aaffffdzm.........ttd
        ..............bbttttdaffffdzrm..m.....ttd
        ...............bbttttdfffdztttttm....tttd
        .........rr....bbttttdffdztttttttt.ttttd
        .....tttrr......bbttttddzttttttttttttdd
        ....ttttttmr....bbtttttdtttttttttttddz
        ..ttkeetttmm...tbbtttttdtttttdttttttz
        ttttttttttrttdtttbtttttddtttdttttttt
        ttttttttdtmttttddttttttdttttdttttttd
        ..hkkhkkdtttttttdtttttdtbbbbddttttdd
        ...bbbbbbdbbttttdttttdbbbbbddddtttd
        ..........bbbbbttttttddbbb..dddtttd
        .............bbbbbhhhtd.....hhttttd
        ..................hhdz........hhhtd`, `
        .........................mm
        .....................fffmm
        ....................ffffffmm
        ..................ffkeefffmm
        ................ffffffffffm
        ..........rr....ffffffffdfmffd
        ......tttrr.......hkkhkkdfffffd
        .....ttttttmr......aaaaaadaffffd
        ...ttkeetttmm............aaffffd
        .ttttttttttr.............aaffffd
        .ttttttttdtmttd..........aaffffd
        ...hkkhkkdtttttd........aaffffdz
        ....bbbbbbdbtttttd......aaffffdz.........t
        ............bbttttd....aaffffdz.........tt
        .............bbttttd.aaffffdzm.........ttd
        ..............bbttttdaffffdzrm..m.....tttd
        ...............bbttttdfffdztttttm....tttd
        .........rr....bbttttdffdztttttttt.ttttd
        .....tttrr......bbttttddzttttttttttttdd
        ....ttttttmr....bbtttttdttttttttttttdz
        ..ttkeetttmm...tbbtttttdttttttdtttttt
        ttttttttttrttdtttttttdttdttttdttttttt
        ttthkkkhdtmttttdtttttdtttttttdttttttdd
        ....kkkkdtttttttttttdtttbbbbdddtttttdd
        ..bbbbbbbdbbtttttttdttbbbbbdddz.ddtttd
        ..........bbbbttttdtttdbbb.......dtttd
        .............bttttdtttdddz.......ttttd
        ..............hhhtd..hhdz........hhhtd`, `
        .........................mm
        .....................fffmm
        ....................ffffffmm
        ..................ffkeefffmm
        ................ffffffffffm
        ...........rr...ffffffffdfmffd
        .......tttrr......hkkhkkdfffffd
        ......ttttttmr.....aaaaaadaffffd
        ....ttkeetttmm...........aaffffd
        ..ttttttttttr............aaffffd
        ..ttttttttdtmttd.........aaffffd
        ....hkkhkkdtttttd.......aaffffdz
        .....bbbbbbdbtttttd.....aaffffdz.........t
        .............bbttttd...aaffffdz.........tt
        ..............bbttttdaaffffdzm.........ttd
        ...............bbttttdffffdzrm..m.....tttd
        .........rr.....bbttttdffdztttttm....tttd
        .....tttrr......bbttttdfdztttttttt.ttttd
        ....ttttttmr.....bbttttdzttttttttttttdd
        ..ttkeetttmm....tbbtttttdttttttttttddz
        ttttttttttrttd.ttbbtttttdttttdttttttz
        ttthkkkhdtmttttddtbttttdtdttdttttttt
        ....kkkkdttttttttttttttdttttdttttttd
        ..bbbbbbbdbbttttttdttttdtbbbddtttttd
        ..........bbbbbtttdttttdbbbddddtttd
        .............bbbbbttttdbbb...ttttdz
        ...............dddttttd......hhhtd
        ...............hhhhhttd`);

    // 그리폰
    sprite("griffin", 42, 30, {
        k: "#1a1020", w: "#fff0d2", s: "#c5b9ac", g: "#f4ae42", l: "#ffdb75",
        b: "#b76932", d: "#713738", q: "#40314e", r: "#865149", a: "#dda050",
        e: "#ff7939", v: "#877477"
    }, `
        ...................rr............www
        ................brrqq.........wwwwss
        ..............brrqqqq......wwwwwwss
        .............bbrrqqqqq...wwwwwwsss
        ............bbrrqqqq...wwwwwwsssssww
        ...........bbrqqqq...wwwwwsssssssss
        ..........abwrqqqqqwwwwsssssss
        ..........bwwrqwqqwwwsssaaaabbbss
        ......wwwwwwswwq.wwssaaaaaabbbrrrrr
        .....wwwwwwwwsq.wwsaaaaaabbbrrrqq
        ....wwwwwwwwwr..wwsaaaaabbbrrq
        ...wwwkkwwssww.wwaaaabbbrrrrqqqqqq...bd
        ..llwkeekwwswwwwwaaaabrrrrqqqqqq....bbdd
        .llggkkwwwwwwbwwwaaabrrrqqqqq.......bd.d
        lggggbwwwwwwsswwwaaabrrrqqqq........b
        gggbbwwwwwwwsbbwssabrrqaaaaa.......bd
        gb...swwwwwwssbbssbraaaaaaaabb.....b
        b....swwwwwwwswwwssbbbaaaaaabb....bb
        .....swswwwwwwwwwwsbbbbaaaaabb...bb
        ......swsswwswwwwsbbbbbbaaaabbbbbb
        .......sswwvswwwssdddddbbbbabbb
        ......bavv.vsssss.......ddbbbbbb
        .....aab..gggsv........ddd...bbb
        ....abbb.llggb...............bb
        ....bkb.ggggb...............wsb
        ....k.k.gbgbg
        ........k.k.k
        .`, `
        .
        .
        ..........................rr
        ......................bbrrq
        ...................bbrrqq
        ............w...bbbrrqqqqqqq
        ...........ww.awbrrrqqqqq..........www
        ......wwwwwwswwrqqqqq..........wwwwsss
        .....wwwwwwwwsrrqqqqqq.....wwwwwwsss
        ....wwwwwwwwwrqqqqq.....wwwwwwssss
        ...wwwkkwwsswwqq.....wwwwwwsssssssssss
        ..llwkeekwwswwwddddwwwwssssaaaaaabss
        .llggkkwwwwwwbbbbwwwwwsaaaaaabbbrrr
        lggggbwwwwwwsswwwwwaaaaabbbrrrrqqqqqq
        gggbbwwwwwwwsbbwwsaaaabbbrrrqqqqqq...bbd
        gb...swwwwwwsswwwaaabrrrqqqqqqq.....bbdd
        b....swwwwwwwswwwsbbrrrqqqqqqqqq...bb.d
        .....swswwwwwwwwwssssqqqqaaabb....bb
        ......swsswwswwwwsbbbbbbaaaabb...bb
        .......sswwwswwwssdddddbbbbabbb.bb
        .......bavv.sssss.......ddbbbbbbb
        ......aab..gggsv.......dddbbbbbb
        .....abbb.llggb..............bb
        .....bkb.ggggb..............wsb
        .....k.k.gbgbg
        .........k.k.k
        .
        .`, `
        .
        .
        .
        .
        .
        ............w...........rrr
        ...........ww..w...bbbrrrqqq
        ......wwwwwwsww.abbbrrrqqqqqq
        .....wwwwwwwwsabbbbrrrqqqqqqqqqq
        ....wwwwwwwwwabbbrrrqqqqqqqqq
        ...wwwkkwwsswwrrqqqqqqqqq............bb
        ..llwkeekwwswwwddddqqqqqqq.........bbdd
        .llggkkwwwwwwbbwwwssssb............bd
        lggggbwwwwwwsswwwwwwwwssaaa.......bb
        gggbbwwwwwwwsbwwwwwwwwwwssaa.....bb
        gb...swwwwwwssbwswwwwwwwwssabb..bb
        b....swwwwwwwswwssaaaaaawwssbb.bb
        .....swswwwwwwwwwsaaaaaaawwsbbbb
        ......swsswwswwwwsaaaaaaabwsbb
        .......sswwwswwwssdabbbaabbsbbb
        ........bavv.sssss.abbrrbabbbbbb
        .......aab..gggsv...bbrrrbbbbbbb
        ......abbb.llggb.....rrqrrbbrbb
        ......bkb.ggggb......rrqqrrbrrb
        ......k.k.gbgbg.......rrqqqrrqr
        ..........k.k.k.......qrrq.qqqrr
        .......................qrq..qqqqr
        .......................qq....qq.q`, `
        .
        .
        ...............rrr
        .............bbrr
        ............bbrrrqq......wwww
        ............brrqqq.....wwwwwss
        ...........bwrqqq....wwwwwssssss
        ..........bwwqqwqq.wwwsssssssaaaaaa
        ......wwwwwwswwq..wwwssaaaaaaaaaabbbbb
        .....wwwwwwwwsq..wwssaaabbbaabbbbbrr
        ....wwwwwwwwwrqqwwsaaaabbrrrrrrqqqqqqq
        ...wwwkkwwsswwq.wsaaaabrrrrqqqqqqqq
        ..llwkeekwwswwwwwsaaabrrrqqqqqqqqqq..b
        .llggkkwwwwwwbwwwaaabrrrqqqqqqqq....bbdd
        lggggbwwwwwwsswwwssabrrrqqq.........bd.d
        gggbbwwwwwwwsbbwssbbbrrraaaa........b
        gb...swwwwwwssbbssrrraaaaaaabb.....bd
        b....swwwwwwwswwwssbbbaaaaaabb....bb
        .....swswwwwwwwwwwsbbbbaaaaabb...bb
        ......swsswwswwwwsbbbbbbaaaabb..bb
        .......sswwwswwwssdddddbbbbabbbbb
        .......bavv.sssss.......ddbbbbbb
        ......aab..gggsv.......ddd...bbb
        .....abbb.llggb..............bb
        .....bkb.ggggb..............wsb
        .....k.k.gbgbg
        .........k.k.k
        .`);

    // 철갑 코뿔소
    sprite("ironRhino", 40, 24, {
        k: "#1a1020", t: "#676480", s: "#3c3c59", m: "#858ba3", l: "#c1c9d1",
        h: "#ffe7b3", g: "#df984f", r: "#a44d3a", e: "#ff6237", b: "#513844",
        a: "#8a5249", x: "#9eacbd", i: "#29243f"
    }, `
        .................lll.lllllll
        ................lxmlmllslmsllllll
        h..............llmmmmmmtmmsmmmtmm
        hh...........bllmllgmmmmmmtsggtsml
        hh.......h..lablllmrmmmlmmtsrrtsmmm
        hhh......h.laabllmmsmmtsmmtstttsmmm
        .hhh.....hhhhllmmmmmsstmmtsssssmmmlt
        .hhhh....hggllmmmmgmstmtmttstsmmmmts
        ..hhhh..hggllmmlsmrmsmmmmttstsmmmttss
        ..hhhhhgaallmmlstmmtsmttttsssttttttsbb
        ...hhhhhggllmmsmmmttsstttssrittgttsssb
        ....hhggggmmttttttssttttssgrissrsss..b
        ...agggggsskkekkssssttttttssississs.bb
        ...aabbbabkeekksssggttttsssiibbbbbssbb
        ...bbbbabbbkkkssssggssssiiiibbbbbbb
        ....aaaaaaabbbbsssrrssbbbbbbbbbbbtts
        .....bbbbbbbbbsittbbbbbbbbbbttttttis
        ...........bbbbbsssst......ssssssbbbb
        ...........bbbbb.abbab....aabaab.bbbbb
        ..........bbbbb...aaabb...aaabb..bbbbb
        ..........xxxbb...aabab..aaabb..xxxbbb
        .................hhhbbb..hhhbb`, `
        .....................lll..ll
        .................lllmmsllllllllll
        ...............llxmlmllslmsmmmtmm
        ..............lllmmmmmmtmmsmggtsml
        h...........lbllmllgmmmmmmtsrrtsmmm
        hh.......h.llablllmrmmmlmmtstttsmmm
        hh.......hllaabllmmsmmtsmmtssssmmmlt
        .hh......hhhhllmmmmmsstmmtsstsmmmmtt
        .hhh.....hggllmmmmgmstmtmttstsmmmttss
        ..hhhh..hggllmmlsmrmsmmmmttssttttttss
        ..hhhhhgaallmmlstmmtsmttttsssttgttssbb
        ...hhhhhggllmmsmmmttsstttssrissrsss.sb
        ....hhggggmmttttttssttttssgrississs..b
        ...aaggggsskkekkssssttttttssibbbbbssbb
        ...aabbbabkeekksssggttttsssiibbbbbbtbb
        ...bbbbabbbkkkssssggssssiiiibbbbbtttt
        ....aaaaaaabbbbsssrrssbbbbbbiiitttttt
        .....bbbbbbbbbsssssbbbbbbbbbbb.ssssss
        .............aaabb.bbbbbbbbbb..aaaabb
        ............aaabb.bbbbbbxxxbb..aaaabb
        ............hhhbb.xxxbbb......aaaabb
        ..............................hhhbbb`, `
        .................lll.lllllll
        ................lxmlmllslmsllllll
        ...............llmmmmmmtmmsmmmtmm
        ..............llmmmgmmmmmmtsggtsml
        ............lllmmmmrmmmlmmtsrrtsmmm
        ...........llbmmmllmmmtsmmtstttsmmm
        .........hllmablllmmtstmmtsssssmmmlt
        h........hmmaabllmmsstmtmttstsmmmmtt
        hh.......hhhhllmmmmmsmmmmttstsmmmttts
        .hh......hggllmmmmgmsmttttsssttttttss
        .hhh....hggllmmlsmrmsttttssrittgttsss
        ..hhhh.aaallmmlstmmtstttssgrissrsss.bb
        ...hhhhhglllmmsmmmttssttttssississs.sb
        ...hhhhhggmmttttttssttttsssiibbbbbss.b
        ...ahhhgggskkekkssssssssiiiibbbbbbb.bb
        ...aabgggbkeekksssrrssbbbbbbbbbbbt..bb
        ...bbbbabbbkkkssstbbbbbbbbbbiittttt
        ....aaaaaaabbbbsssbbbbb..bbbbbsssst
        .....bbbbbbbbbsab..bbbbb.bbbbb.abbab
        ...........aaabb...bbbbbbbbbb...aaabb
        ..........aaabb...xxxbbbxxxbb...aabab
        ..........hhhbb................hhhbbb`, `
        .....................lll..ll
        .................lllmmsllllllllll
        ...............llxmlmllslmsmmmtmm
        ..............lllmmmmmmtmmsmggtsml
        h...........lbllmllgmmmmmmtsrrtsmmm
        hh.......h.llablllmrmmmlmmtstttsmmm
        hhh......hllaabllmmsmmtsmmtssssmmmlt
        .hh......hhhhllmmmmmsstmmtsstsmmmmtt
        .hhh.....hggllmmmmgmstmtmttstsmmmttss
        ..hhhh..hggllmmlsmrmsmmmmttssttttttss
        ..hhhhhgaallmmlstmmtsmttttsssttgttssbb
        ...hhhhhggllmmsmmmttsstttssrissrsss.sb
        ....hhggggmmttttttssttttssgrississs..b
        ...aaggggsskkekkssssttttttssibbbbbssbb
        ...aabbbabkeekksssggttttsssiibbbbbbsbb
        ...bbbbabbbkkkssssggssssiiiibbbbbsssss
        ....aaaaaaabbbbsssrrssbbbbbbttttiiiiii
        .....bbbbbbbbbsb.ssssss....sssssbbbbbb
        ..........bbbbb..aaaabb...aaabb.bbbbbb
        ..........xxxbb..aaaabb..aaabb.bbbbbb
        ................aaaabb...hhhbb.xxxbbb
        ................hhhbbb`);
    return frames;
}
