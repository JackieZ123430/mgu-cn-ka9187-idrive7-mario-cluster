'use strict';
/**
 * layout_mario_playful.js - "Mario Playful": a fun, decorative Mario-inspired cluster. A bright
 * yellow pixel sky with blocky clouds over a red panel, green pipes framing a huge speed, a gold
 * coin bar for the fuel, a star that lights up at the red line, and the gear in a gold block.
 * Loud, colourful, readable at a glance. An original design: no Nintendo art, sprites or character
 * images, only block shapes and text drawn by the engine.
 */
const C = require('./layout_common');

const BASE = {
    bg: '#e52521', sky: '#ffd400', cloud: '#35a7ff', cloudHi: '#ffffff', ground: '#1faa3d',
    pipeTop: '#2fd465', pipeBottom: '#0f7a28', pipeEdge: '#8ff0a0',
    text: '#ffffff', dim: '#ffd7d7', track: '#131a2e', red: '#e52521', blue: '#2b6bff',
    gold: '#ffd23e', goldDark: '#c78d05', gearBorder: '#fff3b0', ink: '#7a4a00',
    green: '#2fd465', yellow: '#ffc400', off: '#171a21', num: '#ffffff', tip: '#ffffff', ev: '#4ab4ff',
    starHot: '#ffd23e', starDim: '#5a5340',
};
const PALETTES = {
    comfort: { accent: '#e52521', glow: '#ff2a1f', mode: 'COMFORT' },
    sport: { accent: '#ff2a1f', glow: '#ff2a1f', sky: '#ffc400', mode: 'SPORT' },
    efficient: { accent: '#ffd23e', glow: '#ffd23e', sky: '#ffe066', mode: 'EFFICIENT' },
};
const pal = (lookId) => Object.assign({}, BASE, PALETTES[lookId] || PALETTES.comfort);

const white = (t) => ({ color: [t.text, 1], glow: [t.glow, 0.12] });
const lbl = (t) => ({ color: [t.dim, 1], glow: [t.glow, 0] });
const acc = (t) => ({ color: [t.accent, 1], glow: [t.glow, 0.35] });
const rpmColours = (t) => ({ track: t.track, fill0: t.gold, fill1: t.accent, redc: t.red, tip: t.accent, tick: t.dim, num: t.num });
const fuelColours = (t) => ({ track: t.track, fill0: t.gold, fill1: t.gold, redc: t.red, tip: t.gold, tick: t.dim, num: t.num });
const pipeColours = (t) => ({ top: t.pipeTop, bottom: t.pipeBottom, border: t.pipeEdge });
const gearCardColours = (t) => ({ top: t.gold, bottom: t.goldDark, border: t.gearBorder });
const gearC = (t) => ({ color: [t.red, 1], glow: ['#ffffff', 0.35] });
const gearQ = (t) => ({ color: [t.ink, 1], glow: [t.gold, 0] });
const titleC = (t) => ({ color: [t.red, 1], glow: [t.glow, 0.4] });
/* gold title for the stock centre, where the title sits on the red background instead of the yellow sky */
const titleGold = (t) => ({ color: [t.gold, 1], glow: ['#ffffff', 0.35] });
/* white text for the readings that sit on the green ground strip */
const groundTxt = (t) => ({ color: [t.text, 1], glow: [t.glow, 0] });

/** The shift lights: chunky blocks, green, then gold, then red, all flashing red near the red line. */
function shiftLights(o, x, y, w, h, count) {
    const red = C.rpmScale(o).red * 1000, from = red - 2500, at = red - 300;
    return {
        key: 'shift', kind: 'leds', x, y, w, h, max: 1,
        value: (d) => (C.isNum(d.rpm) ? Math.max(0, Math.min(1, (d.rpm - from) / (at - from))) : 0),
        params: { u_count: [count], u_soft: [0], u_shape: [1] },
        dyn: (d) => ({ u_flash: [C.isNum(d.rpm) && d.rpm >= at ? 1 : 0] }),
        colors: (t) => ({ off: t.off, green: t.green, yellow: t.yellow, red: t.red }),
    };
}
/** The segmented rev bar, red from the red line. */
function rpmBar(o, x, y, w, h) {
    const r = C.rpmScale(o);
    return { key: 'rpmBar', kind: 'band', x, y, w, h,
        params: { u_geo: [4, h / 2, 0, Math.max(4, h - 6)], u_span: [0, 0, 32, 0.3], u_marks: [0, 0, 0, 0], u_red: [r.red / r.max], u_soft: [1] },
        colors: rpmColours, value: (d) => (C.isNum(d.rpm) ? d.rpm / 1000 / r.max : 0), max: 1, sweep: true };
}
/** The star at the red line: dim until the revs near it, then gold. */
function star(o, x, y, size) {
    return { key: 'star', kind: 'icon', x, y, w: size, h: size, params: { u_icon: [12], u_line: [0] },
        colors: (t, d) => ({ color: [C.isNum(d.rpm) && d.rpm >= (o.redline || 7000) - 300 ? t.starHot : t.starDim, 1] }) };
}
/** The gear in its gold block, with a ? in the corner. */
function gearBlock(x, y, w, h) {
    return [
        { key: 'gearCard', kind: 'panel', x, y, w, h, params: { u_box: [14, 2, 0.4, 1] }, colors: gearCardColours },
        C.text('gear', x, y + 12, w, h - 60, C.gearText, gearC),
        C.text('gearQ', x + 10, y + 8, 28, 28, '?', gearQ),
        C.text('gearLbl', x, y + h - 44, w, 24, 'GEAR', lbl, { tracking: 0.2 }),
    ];
}
/** A pixel cloud: a wide block with a bump on top. */
function cloud(n, x, y, w) {
    return [
        C.flat('cloud' + n + 'a', x, y + 20, w, 24, 'cloud'),
        C.flat('cloud' + n + 'b', x + Math.round(w * 0.3), y, Math.round(w * 0.4), 24, 'cloudHi'),
    ];
}
/** A green pipe: a lip over a column, framing the speed. */
function pipe(n, x, y, w, h) {
    return [
        { key: 'pipeLip' + n, kind: 'panel', x: x - 12, y, w: w + 24, h: 48, params: { u_box: [8, 2, 0.5, 1] }, colors: pipeColours },
        { key: 'pipe' + n, kind: 'panel', x, y: y + 48, w, h: h - 48, params: { u_box: [4, 2, 0.3, 1] }, colors: pipeColours },
    ];
}
/** Fuel: a gold coin block, the range in big digits over a gold segmented bar. */
function fuelBlock(o, x, y, w) {
    return [
        { key: 'coin', kind: 'panel', x, y, w: 36, h: 36, params: { u_box: [6, 2, 0.5, 1] }, colors: gearCardColours },
        C.text('fuelLbl', x + 48, y + 4, w - 48, 28, 'FUEL', lbl, { align: 0, tracking: 0.12 }),
        C.text('fuel', x, y + 44, w, 44, (d) => C.distText(o, d.frange), white, { align: 0 }),
        C.bar('fuelBar', x, y + 88, w, 20, (d) => (C.isNum(d.fuelPct) ? d.fuelPct / 100 : 0), fuelColours, 10),
    ];
}
/** A temperature: label over the value. */
function tempTile(key, label, x, y, w, value) {
    return [
        C.text(key + 'Lbl', x, y, w, 24, label, lbl, { align: 0, tracking: 0.12 }),
        C.text(key, x, y + 28, w, 44, value, white, { align: 0 }),
    ];
}
/** Boost on a petrol car, power on a plug-in hybrid. */
function boostTile(o, x, y, w) {
    const engine = C.engineFocus(o);
    return [
        C.text('boostLbl', x, y, w, 24, engine ? 'BOOST' : 'POWER', lbl, { align: 0, tracking: 0.12 }),
        C.text('boost', x, y + 28, w, 44, engine ? (d) => C.boostText(o, d) : (d) => C.kwText(d), white, { align: 0 }),
    ];
}

module.exports = {
    id: 'mario_playful',
    title: 'Mario Playful',
    palette: pal,
    gearText: C.gearText,

    pieces(o) {
        const centre = o.centre || 'info';
        const speedC = (t) => ({ color: [t.text, 1], glow: [t.glow, 0.45] });

        if (centre === 'map') {
            // the map in the middle: the speed left of it, the gear right, the rev bar and star under it
            const bot = C.MAP.y + C.MAP.h;
            return C.aroundMap().map((r, i) => C.flat('bg' + i, r.x, r.y, r.w, r.h, 'bg')).concat(
                [
                    C.flat('bgGround', 0, 600, 1920, 52, 'ground'),
                    C.text('speedDigits', 30, 210, 370, 150, (d) => C.speedText(o, d), speedC),
                    C.text('speedUnit', 30, 362, 370, 26, C.speedUnit(o), lbl, { tracking: 0.1 }),
                    star(o, 1370, bot + 6, 44),
                ],
                gearBlock(1670, 280, 220, 180),
                [rpmBar(o, 560, bot + 10, 800, 28)],
                fuelBlock(o, 1670, 480, 220),
                tempTile('oil', 'OIL', 30, 420, 180, (d) => C.tempText(o, d.oil)),
                tempTile('coolant', 'COOLANT', 30, 520, 180, (d) => C.tempText(o, d.coolant)),
                [
                    C.text('clock', 30, bot + 10, 150, 30, C.clock, white, { align: 0 }),
                    C.text('outside', 190, bot + 10, 150, 30, (d) => C.outsideText(o, d.outside), groundTxt, { align: 0 }),
                    C.text('mode', 1670, bot, 220, 26, C.modeText, groundTxt, { align: 0, tracking: 0.2 }),
                ],
            );
        }
        if (centre === 'stock') {
            // the stock centre (x 566-1104) left alone: the speed left of it, the gear and readings right
            return [C.flat('bgL', 0, 0, 566, 720, 'bg'), C.flat('bgR', 1104, 0, 816, 720, 'bg')].concat(
                [
                    shiftLights(o, 130, 160, 390, 36, 10),
                    rpmBar(o, 60, 200, 460, 28),
                    star(o, 520, 196, 40),
                    C.text('marioTitle', 60, 240, 280, 34, 'MARIO', titleGold, { align: 0, tracking: 0.25 }),
                    C.text('speedDigits', 60, 330, 460, 170, (d) => C.speedText(o, d), speedC),
                    C.text('speedUnit', 60, 502, 460, 26, C.speedUnit(o), lbl, { tracking: 0.1 }),
                    C.text('clock', 60, 560, 180, 30, C.clock, white, { align: 0 }),
                    C.text('outside', 260, 560, 180, 30, (d) => C.outsideText(o, d.outside), groundTxt, { align: 0 }),
                    C.text('mode', 60, 610, 300, 26, C.modeText, groundTxt, { align: 0, tracking: 0.2 }),
                ],
                gearBlock(1670, 280, 220, 180),
                fuelBlock(o, 1120, 200, 260),
                tempTile('oil', 'OIL', 1120, 470, 130, (d) => C.tempText(o, d.oil)),
                tempTile('coolant', 'COOLANT', 1260, 470, 130, (d) => C.tempText(o, d.coolant)),
                boostTile(o, 1120, 560, 260),
            );
        }

        // full screen: the pixel sky and clouds, the pipes round the huge speed, the ground below
        return [C.flat('bg', 0, 0, 1920, 720, 'bg'), C.flat('bgSky', 0, 128, 1920, 172, 'sky'),
            C.flat('bgGroundL', 0, 600, 560, 52, 'ground'), C.flat('bgGroundR', 1360, 600, 560, 52, 'ground')].concat(
            cloud(1, 420, 150, 200),
            cloud(2, 1520, 150, 220),
            pipe('L', 576, 430, 96, 222),
            pipe('R', 1248, 430, 96, 222),
            [
                shiftLights(o, 560, 196, 800, 36, 12),
                rpmBar(o, 520, 240, 880, 30),
                star(o, 1430, 196, 56),
                C.text('marioTitle', 40, 205, 300, 36, 'MARIO', titleC, { align: 0, tracking: 0.25 }),
                C.text('speedDigits', 680, 430, 560, 190, (d) => C.speedText(o, d), speedC),
                C.text('speedUnit', 680, 622, 560, 26, C.speedUnit(o), lbl, { tracking: 0.1 }),
                C.text('clock', 40, 612, 130, 28, C.clock, white, { align: 0 }),
                C.text('outside', 180, 612, 150, 28, (d) => C.outsideText(o, d.outside), groundTxt, { align: 0 }),
                C.text('mode', 1560, 612, 330, 28, C.modeText, groundTxt, { align: 1, tracking: 0.2 }),
            ],
            gearBlock(1670, 280, 220, 180),
            fuelBlock(o, 40, 280, 280),
            tempTile('oil', 'OIL', 40, 430, 200, (d) => C.tempText(o, d.oil)),
            tempTile('coolant', 'COOLANT', 40, 520, 200, (d) => C.tempText(o, d.coolant)),
            boostTile(o, 1670, 480, 220),
        );
    },
};
