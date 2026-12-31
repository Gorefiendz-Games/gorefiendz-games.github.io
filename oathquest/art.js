'use strict';
// Where each picture sits in props.png: x, y, width, height, foot x, foot y
const PROPS = {"oak1": [0, 0, 81, 87, 42, 83], "oak2": [82, 0, 91, 99, 46, 95], "oak3": [174, 0, 100, 110, 52, 105], "stump": [275, 0, 18, 18, 9, 13], "dark1": [294, 0, 97, 108, 49, 104], "dark2": [392, 0, 111, 122, 56, 117], "ore1": [504, 0, 69, 43, 34, 28], "ore2": [574, 0, 68, 44, 33, 29], "dead1": [643, 0, 69, 43, 34, 28], "boulder": [713, 0, 88, 51, 44, 37], "bush1": [802, 0, 43, 26, 23, 18], "bush2": [846, 0, 48, 28, 25, 20], "shroom": [895, 0, 18, 25, 9, 15], "sign": [914, 0, 32, 36, 19, 34], "fence": [947, 0, 80, 65, 39, 44], "fence2": [1028, 0, 80, 65, 39, 44], "logs": [1109, 0, 68, 51, 34, 34], "crates": [1178, 0, 54, 46, 29, 32], "cart": [1233, 0, 72, 56, 36, 40], "gate": [1536, 0, 114, 126, 57, 97], "gate2": [1421, 0, 114, 126, 57, 97], "nest": [1651, 0, 40, 34, 20, 31], "tracks": [1692, 0, 43, 16, 21, 13], "herb": [1736, 0, 27, 30, 13, 27], "banner": [1764, 0, 25, 58, 12, 55]};
// Greenwood was drawn at half this size first: every place on the map is stretched by these
const BX = 1.5, BY = 4 / 3;
const TRAILS = [[[-60, 762], [280, 740], [700, 830], [1180, 640], [1700, 860], [2260, 650], [2860, 880], [3480, 640], [4080, 850], [4560, 740], [4760, 740]], [[1180, 640], [1330, 430], [1900, 330], [2080, 470], [2260, 650]], [[700, 830], [900, 1080], [1500, 1210], [2200, 1130], [2860, 880]], [[2260, 650], [2600, 400], [3150, 290], [3380, 470], [3480, 640]], [[2860, 880], [3180, 1170], [3800, 1240], [4080, 850]], [[280, 740], [420, 520], [760, 300], [1000, 290]], [[900, 1080], [620, 1230], [420, 1260]], [[1900, 330], [2300, 260]], [[2200, 1130], [2380, 1290]], [[3480, 640], [3800, 430], [3980, 300]], [[4080, 850], [4380, 1010], [4640, 1240]], [[4560, 740], [4640, 480], [4600, 330]]];
TRAILS.forEach((l) => l.forEach((q) => { q[0] *= BX; q[1] *= BY; })); // the main path, then the side trails
const HANDS = [[-4.8, -41.4], [8.6, -36.6], [11, -25.4]];

const GATE_SOCKETS = [[45, 68], [55, 73], [45, 80], [55, 85]];

// Armor you can see: one picture for each metal, with a row for each piece. Only the metals you wear are loaded
const WEAR_ROWS = ['Shield', 'Legs', 'Boots', 'Chest', 'Hands', 'Head'];
function wornLayers(side) { // [row, metal]. Seen from the side the shield is behind you, otherwise in front
  const l = WEAR_ROWS.map((s, i) => [i, S.look && (s !== 'Shield' || S.eq[s]) ? S.look : S.eq[s] ? (S.eq[s].endsWith(':g') ? 8 : S.eq[s].endsWith(':c') ? 12 : +S.eq[s].split(':')[1]) : NaN]).filter((q) => q[1] >= 0); return side ? l : l.filter((q) => q[0]).concat(l.filter((q) => !q[0]));
}
function wearImg(t) { const k = 'wear' + t; if (IMG[k] === undefined) { IMG[k] = null; const i = new Image(); i.onload = () => { IMG[k] = i; }; i.src = 'img/' + k + '.png'; } return IMG[k]; }

// The dungeon's own things, from dprops.png
const DPROPS = {"pillar": [0, 0, 56, 128, 28, 114], "pillar2": [57, 0, 56, 128, 28, 114], "bones": [114, 0, 56, 34, 28, 24], "rubble": [171, 0, 74, 48, 36, 32], "rubble2": [246, 0, 74, 48, 36, 32], "tomb": [321, 0, 100, 70, 50, 46], "tomb2": [422, 0, 100, 70, 50, 46], "throne": [523, 0, 96, 132, 48, 116], "urn": [620, 0, 34, 42, 17, 32], "bars": [655, 0, 30, 150, 15, 144], "exit": [686, 0, 84, 112, 42, 104], "exit2": [771, 0, 84, 112, 42, 104]};
