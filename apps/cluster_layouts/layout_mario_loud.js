'use strict';
/**
 * layout_mario_loud.js - "Mario Loud": a maximum-bold, Mario-inspired cluster. A chunky pixel-block
 * strip across the top, blocky shift lights over a segmented rev bar, and a huge speed front and centre,
 * with the gear in a red block, a gold fuel bar and the temperatures down the left. Bright red and blue
 * throughout, high contrast, nothing delicate. An original design: no Nintendo art, sprites or character
 * images, only block shapes and text drawn by the engine.
 */
const C = require('./layout_common');

const BASE = {
    bg: '#000000', text: '#ffffff', dim: '#8a93a6', track: '#14161c', red: '#e52521', blue: '#1b5cff',
    gold: '#ffd23e', green: '#2fd465', yellow: '#ffc400', tileTop: '#101318', tileBottom: '#05060a',
    tileEdge: '#2c313c', off: '#171a21', num: '#ffffff', tip: '#ffffff', ev: '#4ab4ff',
    gearTop: '#e52521', gearBottom: '#7d0e0b', gearBorder: '#ffd23e',
};
const PALETTES = {
    comfort: { accent: '#e52521', glow: '#ff2a1f', mode: 'COMFORT' },
    sport: { accent: '#ff2a1f', glow: '#ff2a1f', blue: '#2b6bff', mode: 'SPORT' },
    efficient: { accent: '#2b6bff', glow: '#2b6bff', mode: 'EFFICIENT' },
};
const pal = (lookId) => Object.assign({}, BASE, PALETTES[lookId] || PALETTES.comfort);

const white = (t) => ({ color: [t.text, 1], glow: [t.glow, 0.12] });
const lbl = (t) => ({ color: [t.dim, 1], glow: [t.glow, 0] });
const acc = (t) => ({ color: [t.accent, 1], glow: [t.glow, 0.35] });
const stripColours = (t) => ({ track: t.track, fill0: t.red, fill1: t.blue, redc: t.red, tip: t.text, tick: t.dim, num: t.num });
const rpmColours = (t) => ({ track: t.track, fill0: t.blue, fill1: t.accent, redc: t.red, tip: t.accent, tick: t.dim, num: t.num });
const fuelColours = (t) => ({ track: t.track, fill0: t.gold, fill1: t.gold, redc: t.red, tip: t.gold, tick: t.dim, num: t.num });
const gearCardColours = (t) => ({ top: t.gearTop, bottom: t.gearBottom, border: t.gearBorder });
const gearC = (t) => ({ color: [t.text, 1], glow: [t.glow, 0.5] });
const titleC = (t) => ({ color: [t.red, 1], glow: [t.glow, 0.4] });

/** The shift lights: chunky blocks (u_shape 1), green, then gold, then red, all flashing red near the red line. */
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
/** The gear in its block: a red card, the gear big in white, GEAR under it. */
function gearBlock(x, y, w, h) {
    return [
        { key: 'gearCard', kind: 'panel', x, y, w, h, params: { u_box: [14, 2, 0.4, 1] }, colors: gearCardColours },
        C.text('gear', x, y + 12, w, h - 60, C.gearText, gearC),
        C.text('gearLbl', x, y + h - 44, w, 24, 'GEAR', lbl, { tracking: 0.2 }),
    ];
}
/** Fuel: the range in big digits over a gold segmented bar. */
function fuelBlock(o, x, y, w) {
    return [
        C.text('fuelLbl', x, y, w, 24, 'FUEL', lbl, { align: 0, tracking: 0.12 }),
        C.text('fuel', x, y + 28, w, 44, (d) => C.distText(o, d.frange), white, { align: 0 }),
        C.bar('fuelBar', x, y + 80, w, 22, (d) => (C.isNum(d.fuelPct) ? d.fuelPct / 100 : 0), fuelColours, 10),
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
    id: 'mario_loud',
    title: 'Mario Loud',
    palette: pal,
    gearText: C.gearText,

    pieces(o) {
        const centre = o.centre || 'info';
        const speedC = (t) => ({ color: [t.text, 1], glow: [t.glow, 0.45] });

        if (centre === 'map') {
            // the map in the middle: the speed left of it, the gear right, the rev bar in the strip under it
            const bot = C.MAP.y + C.MAP.h;
            return C.aroundMap().map((r, i) => C.flat('bg' + i, r.x, r.y, r.w, r.h, 'bg')).concat(
                [
                    C.bar('decoStripL', 140, 150, 260, 30, () => 1, stripColours, 8),
                    C.bar('decoStripR', 1520, 150, 240, 30, () => 1, stripColours, 8),
                    C.text('speedDigits', 30, 210, 370, 150, (d) => C.speedText(o, d), speedC),
                    C.text('speedUnit', 30, 362, 370, 26, C.speedUnit(o), lbl, { tracking: 0.1 }),
                ],
                gearBlock(1670, 280, 220, 180),
                [rpmBar(o, 560, bot + 10, 800, 28)],
                fuelBlock(o, 1670, 480, 220),
                tempTile('oil', 'OIL', 30, 420, 180, (d) => C.tempText(o, d.oil)),
                tempTile('coolant', 'COOLANT', 30, 520, 180, (d) => C.tempText(o, d.coolant)),
                [
                    C.text('clock', 30, bot + 10, 150, 30, C.clock, white, { align: 0 }),
                    C.text('outside', 190, bot + 10, 150, 30, (d) => C.outsideText(o, d.outside), lbl, { align: 0 }),
                    C.text('mode', 1670, bot, 220, 26, C.modeText, acc, { align: 0, tracking: 0.2 }),
                ],
            );
        }
        if (centre === 'stock') {
            // the stock centre (x 566-1104) left alone: the speed left of it, the gear and readings right
            return [C.flat('bgL', 0, 0, 566, 720, 'bg'), C.flat('bgR', 1104, 0, 816, 720, 'bg')].concat(
                [
                    shiftLights(o, 130, 160, 390, 36, 10),
                    rpmBar(o, 60, 200, 460, 28),
                    C.text('marioTitle', 60, 240, 280, 34, 'MARIO', titleC, { align: 0, tracking: 0.25 }),
                    C.text('speedDigits', 60, 330, 460, 170, (d) => C.speedText(o, d), speedC),
                    C.text('speedUnit', 60, 502, 460, 26, C.speedUnit(o), lbl, { tracking: 0.1 }),
                    C.text('clock', 60, 560, 180, 30, C.clock, white, { align: 0 }),
                    C.text('outside', 260, 560, 180, 30, (d) => C.outsideText(o, d.outside), lbl, { align: 0 }),
                    C.text('mode', 60, 610, 300, 26, C.modeText, acc, { align: 0, tracking: 0.2 }),
                ],
                gearBlock(1670, 280, 220, 180),
                fuelBlock(o, 1120, 200, 260),
                tempTile('oil', 'OIL', 1120, 470, 130, (d) => C.tempText(o, d.oil)),
                tempTile('coolant', 'COOLANT', 1260, 470, 130, (d) => C.tempText(o, d.coolant)),
                boostTile(o, 1120, 560, 260),
            );
        }

        // full screen: the pixel strip over the shift lights and rev bar, the huge speed in the middle
        return [C.flat('bg', 0, 0, 1920, 720, 'bg')].concat(
            [
                C.bar('decoStrip', 160, 142, 1600, 34, () => 1, stripColours, 40),
                shiftLights(o, 560, 196, 800, 36, 12),
                rpmBar(o, 520, 240, 880, 30),
                C.text('marioTitle', 40, 205, 300, 36, 'MARIO', titleC, { align: 0, tracking: 0.25 }),
                C.text('speedDigits', 560, 300, 800, 190, (d) => C.speedText(o, d), speedC),
                C.text('speedUnit', 560, 492, 800, 28, C.speedUnit(o), lbl, { tracking: 0.1 }),
                C.text('clock', 40, 620, 130, 30, C.clock, white, { align: 0 }),
                C.text('outside', 180, 620, 150, 30, (d) => C.outsideText(o, d.outside), lbl, { align: 0 }),
            ],
            gearBlock(1670, 280, 220, 180),
            fuelBlock(o, 40, 280, 280),
            tempTile('oil', 'OIL', 40, 420, 200, (d) => C.tempText(o, d.oil)),
            tempTile('coolant', 'COOLANT', 40, 520, 200, (d) => C.tempText(o, d.coolant)),
            boostTile(o, 1670, 480, 220),
            [C.text('mode', 1670, 580, 220, 26, C.modeText, acc, { align: 0, tracking: 0.2 })],
        );
    },
};
