// 32×32 원본 도트. 한 문자가 한 픽셀이고 점은 투명하다.
// 그림은 0부터 센 x=2~28에 넣고, 공격 시 오른쪽으로 한 칸 움직일 공간을 비운다.
// 발은 아래쪽에 맞춘다. 손에 든 소품은 render.js에서 그린다.
// 시작 화면, 작전 브리핑, 전장에서 아래 원본을 함께 쓴다.
const SD_SIZE = 32;
const SD_MARGIN = 2;
const SD_COLORS = {
    K: "#261527", k: "#402033", l: "#733946", m: "#a64d5e", S: "#ffead5",
    s: "#f7c7b4", r: "#df8f86", p: "#ff9794", W: "#fff9ed", t: "#ffd6bc",
    g: "#ad6139", G: "#f2aa50", Y: "#ffe092", B: "#402439", b: "#73403c",
    o: "#ab6951", u: "#193144", v: "#315b6d", w: "#529a9f", x: "#85ebd9",
    z: "#d5fff4"
};

const SD_ART = {
    // 엘라 · 구리색 포니테일, 황동 고글, 청록색 스카프
    engineer: {
        colors: {
            a: "#71303b", A: "#ae4946", H: "#d56350", L: "#f58a61", C: "#ffb979",
            e: "#85382b", E: "#d3652c", f: "#ffbe4b", D: "#ac7973", d: "#e8c2ac",
            j: "#f7e5ce", V: "#4a7681"
        },
        rows: [
            "................................",
            ".........KKKKK........KKKK......",
            ".......KKaAAaaKKKKKKKKggggK.....",
            "......KaHHLLHaAAHHHHagYGYYgK....",
            ".....KaHHHHaHgggggHHgYuvvvGK....",
            "....KHLCLaAHgYGGGGgAgGvzxvgK....",
            "...KaLLHAHLgYwwvvvGgGgvvxugK....",
            "..KaAHAkHLagGzVvwvgBagggggHaK...",
            "...KaAkAHabgGuVxvugAaAHHHLAAK...",
            "...KALkHabbagguuugAaHHAaAHaaK...",
            "...KHKkAAaaHLggggaAHHAaraAHK....",
            "...KakakaALLHHaarAHHarSSrAAaK...",
            "....KaAkaHHHaakkSaArSSkkSrAaK...",
            "....KaHkHHArKKKKKrSSSKKKkSHaK...",
            "...KHHLkaAHsWWKWKSSSSKWKSSaK....",
            "...KHLAkaAAWsWKeESSSSKeEKSaK....",
            "...KLHakaHapWsEfGsSSSEEeKsK.....",
            "...KHAakaHHWppssSSmmmSSppsK.....",
            "...KAaaAKHHarssSSSSpSSSsrKK.....",
            "...KaKaaKaHAaKrsstSSSSsrKK......",
            "....KKALaKaAuuKKrrrrrrKKK.......",
            ".....KAaKKKjvVwwvvvuuKdjKK......",
            "......KaKKjjjbgvVVwuwvGdjKK.....",
            ".......KKKjdjDbbbuvuvVgKdKK.....",
            ".......KKjjdDDBgGGgbvubKsrKK....",
            ".......KKjdDKDbgYWGbbbbKssKK....",
            "........KDrsKKbgYGgbbbbKrrK.....",
            "........KKsrKkbbggbbbbbbKK......",
            ".........KKKBrsKKKKBsrKKK.......",
            "..........KKbGGKKKKbGGKK........",
            "..........KKbobKKKKbboKK........",
            "...........KKKKK..KKKKK........."
        ]
    },
    // 카트린 · 은발 옆땋기, 버건디색 터틀넥, 금색 장식
    gunner: {
        colors: {
            a: "#674459", A: "#96728c", H: "#c5a9bc", L: "#e2ced5", C: "#fbf1f1",
            e: "#8d233b", E: "#d8374d", f: "#ff8471", q: "#24203a", D: "#393452",
            d: "#4e4764", R: "#61243e", T: "#873653", P: "#b8526b"
        },
        rows: [
            "................................",
            "............KKKKKKK.............",
            ".........KKKaaHHHaaKKKK.........",
            "........KaaLLHHHHaLHaaaK........",
            ".......KaaHLCCHHAaaaLHHaK.......",
            "......KaaHCCCLHaaAHaHHHHaK......",
            ".....KaaHCLHHaAAHaAHALLHHaK.....",
            ".....KHHHLCLLHaHAaaAHHCCLHK.....",
            "....KaLHLCCHHAHAarraAHHCLLHK....",
            "....KLHLCLHHAHAaSSssrAHHLLHK....",
            "...KaHLLHHAaaHarSSSsraAaHHHAK...",
            "...KHLHHAaHArarSSSSSSrasrHHAK...",
            "...KaaHAaLHrslllSSSSllsrraHaK...",
            "...KAaaaHHakklSSSSSSslkkSaHHK...",
            "...KAAaHLHssKKKKSSSSKKKkSaKaK...",
            "...KaaHLHassWKWeSSSSKWeSSHKAK...",
            "...KaaLHAarsWEefSSSSEefSsHHAK...",
            "....KaaaHAHssppsSSSSsppssaHHK...",
            "....KaaaLCAassSSSlmSSSsrKAAAK...",
            ".....KaALCHArssssSSSssrKAHaAK...",
            ".....KaaaHLHaaKKrrrrrKKaHaaHK...",
            "....KaaHLAHAaRPTTTRRRKKKaKKaK...",
            "....KaLCLHAAaKRPPTRKGGRTK..K....",
            "....KaaAHLHAaDKRTRKDGYRPRK......",
            "....KaAHLCLaDDdKRKDDgGTRTK......",
            ".....KaaLaaKDDDDGDKgGgTsSrK.....",
            "....KaHaaAaKDDDDgDgGDDKrrKK.....",
            ".....KaggaaKddDDGDDDdddKKK......",
            "......KaHAaqKKKKKKKKdKKKK.......",
            ".....KaLHaKDGDKKKKDGDKKK........",
            ".....KaHaKKqDdKKKKqDdKK.........",
            "......KKK.KKKKK..KKKKK.........."
        ]
    },
    // 루미에 · 올리브색 단발과 시약병 머리핀
    alchemist: {
        colors: {
            a: "#364041", A: "#555b54", H: "#7a8375", L: "#a8b095", C: "#d2d9ad",
            e: "#832e59", E: "#c34583", f: "#fd82b7", q: "#502939", D: "#724a67",
            d: "#ad7393", j: "#c289a5", R: "#702d48", T: "#9c4762", P: "#e2a0bc"
        },
        rows: [
            "................................",
            "............KKKKKKKK............",
            ".........KKKaHHHHHAaKK..........",
            "........KaHHHHLLHHHHHAKK........",
            ".......KaHLHHHHLLLLHHHAAK.......",
            "......KaLHHHAaHHHHHHLLHAKK......",
            ".....KaLLLHAAHHAHHHHHHAHGYK.....",
            "....KaLLHCHaAHHHLLLHHHHGYGgK....",
            "....KLLLLLHaAHLHHHHHHAGGggKK....",
            "...KaHLCLHHHaHLCHLLHHHggWuKK....",
            "...KaHLHHHHHaaHHHHHHAAaKzxvK....",
            "...KaHHHAHHHHaaHHHHHHHAKzxvHK...",
            "..KaaHHAHHAaarkkAHHHkkaKwxvAK...",
            "..KaaHAHHAakkKKKraHHKKKkuvuAK...",
            "..KHHAHHAassWKWesraAKWeSHaLaK...",
            "..KHHLHAarssWKeESSraKeKKaAHAK...",
            "..KHAHAHarsssEfWSSSSEfsSsaLHK...",
            "..KaAHAHaHspppsSSSSmSppssaAAK...",
            "..KaHAHAHaKrssSSSlmSSSsrHLAHK...",
            "..KaHaHAHLaKKrsstSSSSsraAAHaK...",
            "...KAHAAHHLajKKrrrrrrKKaagGaK...",
            "...KaHAaaAHAaDPjjddqDqjKAHAK....",
            "....KaHHaKaagGGjdPdPgGqjKaAK....",
            ".....KaHKjjdDYgDjjdjGYdKKKK.....",
            "......KKjPdDqRRTTTTRTRdjKK......",
            "......KKjjdKqTRgTTgTRRsrrKK.....",
            ".......KDrsKqTRRTTRRTqKKKK......",
            ".......KKsrKqggGYGgggqKK........",
            "........KKKsrKqqqKsrKdKK........",
            ".........KKbGGKKKKbGGKK.........",
            ".........KKBboKKKKBboKK.........",
            "..........KKKKK..KKKKK.........."
        ]
    },
    // 한나 · 분홍색 옆머리, 금테 안경, 가방끈
    quartermaster: {
        colors: {
            a: "#903654", A: "#c45278", H: "#f284ab", L: "#ffa9bc", C: "#ffd3d7",
            e: "#1a5e57", E: "#2caa74", f: "#8af39d", q: "#363327", D: "#4d492e",
            d: "#737341", j: "#a1a15c", R: "#b13744", T: "#f25855", P: "#fcdb94"
        },
        rows: [
            "................................",
            "............KKKKKKKK............",
            "..........KKbbbbbbooK...........",
            ".........KboooooobbboK..........",
            "........KbobbboobGboobKKK.......",
            ".......KbobbbbbgGYGgbbAaaK......",
            "....KKKKKbbbbbbbgGgbbbHHHaK.....",
            "...KaHYGKgggggggggggggKLLHHK....",
            "..KaLCggaaaHHHHHHaHHHAaCLHHAK...",
            "..KLHaKaaLLCCHLLLHAHHLLCLHHAK...",
            "..KHHaKaHHHHHHAaHAHAHHHAHAHAK...",
            "..KHHaKAHHHaHHarHAraHHaaHAHHK...",
            "..KHHaKAHHAgYYYYgSSSgYYYYgaaK...",
            "..KHHaKAHHgYkKKKKGGGGKKKkGgaK...",
            "..KHHaKaHHgsWKWKsgSgSKWKSsgKK...",
            "..KHHAaAHHgsWKeKsgSgSKeKSsgK....",
            "..KLHAaaHHgGWEfESgSgSEEfSGgK....",
            "..KLHHaaHAHgGGGGgSSSgGGGggaK....",
            "..KHHHHaHapppsppsSmSSsppsKaK....",
            "..KHLHHAaAaaKKssSSpSSssrKAAK....",
            "..KaHHAHHaAajdKKrrrrrrKKaKK.....",
            "...KaHAHaKKjbjjKWRTWKdjKK.......",
            "....KaHHaKjjdobKWRYWKGdjK.......",
            ".....KaHHjdjdboDRTDDGRRTK.......",
            "......KaajjdDjboDdDdDPddKK......",
            ".......KKjdDqddboojjddDsrrK.....",
            "........KssKqggYggbbggDsrK......",
            ".........KKKqddddddddjdKK.......",
            "..........KKDKDqqqqDsDKK........",
            "..........KKbGGKKKKboGKK........",
            "..........KKBboKKKKbbGKK........",
            "...........KKKKK..KKKKK........."
        ]
    },
    // 시엘 · 남색 머리, 녹색 두건, 청록색 렌즈
    marksman: {
        colors: {
            a: "#20203f", A: "#303665", H: "#445483", L: "#6578b8", C: "#a7bcec",
            e: "#243d8d", E: "#4399dc", f: "#79ecff", q: "#12272d", D: "#223d3a",
            d: "#31564a", j: "#457459", R: "#76a16b"
        },
        rows: [
            "................................",
            "...........KKKKKKKKK............",
            ".........KKDdddjjdDDKK..........",
            ".......KKDdjRRRjjjjdDDK.........",
            "......KDdjjjjjjdddddjjdK........",
            ".....KdjjjdddddddDDDdjddK.......",
            "....KdjjddDDDqqqqqqqDDddDK......",
            "...KDjjddDqqAHHHHLHHHqDddK......",
            "...KdjddDqaAAHHLLHHAHAqDddK.....",
            "...KdjdDqAAHHHHAHHHAHHAqDdK.....",
            "..KdjddqAALLLHAHHAaAHAAaqDjK....",
            "..KdjdDqALCLAaHHAaSAHAAaqqDK....",
            "..KdjdDqAHHkaAAarssagGYGgqDK....",
            "..KdjdDqAHAakKKKSsrgGxzzxGDK....",
            "..KdjdDqaHHaWKWKSSSGwxWzxGdK....",
            "..KDjdDqaHHAWKeKSSSGvzxwvGdK....",
            "..KDddDqaHHaWEEfSSSGvvvuGgdK....",
            "...KdddDqHrsppsSSSssgGGGgdK.....",
            "...KDddDqAHrsSSSmlSSsrgrKdK.....",
            "....KDddDDDqrssSSssrDDdjDK......",
            "....KdDdDDqdrssssrDDddjddDK.....",
            "...KDjddDDDdddjjjRjjdddDjdK.....",
            "...KdjddqDDDddjjjddDDqDDdjK.....",
            "...KddDdqbbDddddddDqqDddjdK.....",
            "...KdDddDqboDDDgGDqDDdddDDK.....",
            "...KDDddDDqbooDGYgDDqdDsrsK.....",
            "...KDqddsrDqbboDqDddDDKKKK......",
            "...KqDqqKrDDqboDqDdDDqKKK.......",
            "...KqqqDqKddKKKKKddKKKK.........",
            "....KKKKKKooGKKKKboGKKK.........",
            "........KKBboKKKKbboKKK.........",
            ".........KKKKKK.KKKKKK.........."
        ]
    },
    // 세레스 · 금발과 결계 고리, 푸른 결정
    warden: {
        colors: {
            a: "#97504b", A: "#c7834e", H: "#f3bc68", L: "#f8db89", C: "#fff2bd",
            e: "#632a90", E: "#9866d7", f: "#d4a3ff", q: "#484579", D: "#8179ad",
            d: "#c2bde3", j: "#eee8ff", R: "#26479c", T: "#4e7de2", P: "#76b3fe"
        },
        rows: [
            "........KKKKKKKKKKKKK...........",
            "......KKvwwxxzzxxxwwvKK.........",
            ".....KwwxvvvKKKKKKKvvxwK........",
            "....KwxvvKKKKKKKKKKKKvxwK.......",
            ".....KvvvwwxxzzxxwwwvvvK........",
            "......KKKHHLCLLLLHHHHHK.........",
            ".......KHLLCLLLLLCLLLLLK........",
            "......KHLLLLLLLLLLLHHCLLK.......",
            ".....KHLLLgGGGGGxGGGGGgLHK......",
            ".....KHLCCHLggvvxvvggCCCLHK.....",
            "....KHLLLHHLLHLwxwLHHLLHLLK.....",
            "....KHLLHHLHHLHAAAAHHHHLHLK.....",
            "....KHLLHLAAArArSSSrAaAHAHK.....",
            "....KHLLHAasKKKKsSsSKKKkaAK.....",
            "....KHLCLAaSWKWKSSSSKWKSHAK.....",
            "....KHLLHAaSWKeKSSSSKeKSHHK.....",
            "....KLLLHAasSEEfSSSSEfsSHLK.....",
            "...KHLLLHAasppsSSSSSsppsHHK.....",
            "...KHLLLHHarsSSSSlmSSssAHHHK....",
            "...KHLLHLHaKKrsstSSSSsrAHHHaK...",
            "..KHLLHHLHAdWKKrrrrrrKKAHHHAK...",
            "..KHLLHALHAjRTjzzzRTjWjAHHHAK...",
            "..KHLHHALHAjRTWTPTRjWjDAHLLHK...",
            "..KLHHALHHAWjRTzzRTjWjdjAALHK...",
            "..KHHHLdjWDjWdTxxTdWjssrAAHLK...",
            "..KHAHHDsrdjWjdTTdjWjrssKaAaK...",
            "..KaHHAjrsdWjdWPTWdjWjKjddAaK...",
            "..KaAAdjDKdjdWPTTPWdjdddDsKaK...",
            "...KKKKdRRTTPPTPTPTTRRddKK.K....",
            ".......KKKKdDqKKKKqDdKKK........",
            ".........KKdTDKKKKdTDKK.........",
            "..........KKKKK..KKKKK.........."
        ]
    }
};
