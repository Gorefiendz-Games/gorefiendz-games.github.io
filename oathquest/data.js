'use strict';
// ---------- Rules and numbers. Change the game's balance here. ----------
const METALS = ['Copper', 'Hardened Copper', 'Iron', 'Redsteel', 'Silver', 'Moonsteel', 'Obsidian', 'Nightsteel'];
const FORGE_REQ = [1, 2, 3, 4, 6, 7, 8, 9], METAL_LV = [1, 10, 13, 22, 25, 35, 38, 47]; // one list: Smithing to make it, and the matching skill to wear or use it
const WOODS = ['Oak', 'Pine', 'Frostwood', 'Emberwood'];
const ORES = ['Copper ore', 'Iron ore', 'Silver ore', 'Obsidian'];
const TOOL_SPEED = [1.2, 1.4, 1.6, 1.8, 2, 2.25, 2.5, 3];
const GATHER_BASE = [4, 12, 30, 70], GATHER_REQ = [1, 13, 25, 38], GATHER_XP = [10, 38, 105, 270];
const MAX_SKILL = 50, MAX_BUILDING = 10;
const NOTICE_PER_LEVEL = 0.05, NOTICE_MAX = 2; // each level a monster is above you: notices you 5% further away, up to double
const DEEP_LEVELS = 4; // monsters more than this many levels above you swarm and chase you down
const SAFE_LEVELS = 3; // monsters stop attacking you once you are this many levels above them
const LOAD_SECONDS = { game: 6, zone: 4.5, base: 3, dun: 4.5, iron: 4.5 };
// Minutes for one bar, and minutes of smithing for each bar an item uses, by metal
const SMELT_MIN = [3, 4, 6, 8, 10, 13, 16, 20], SMITH_MIN = [2, 2.5, 3, 3.5, 4, 4.5, 5, 6]; // minutes for one. A queue has no limit but your materials
const BUILD_SECONDS = { 2: 600, 3: 1800, 4: 3600, 5: 7200, 6: 14400, 7: 28800, 8: 43200, 9: 64800, 10: 86400 };

const SKILLS = [
  ['mine', 'Mining', 'Mine faster, get bonus ore and work harder rocks.', 'Mine rocks in any zone.'],
  ['wood', 'Woodcutting', 'Chop faster, get bonus logs and cut tougher trees.', 'Chop trees in any zone.'],
  ['smith', 'Smithing', 'Work better metals at the Forge.', 'Smelt and smith at the Forge.'],
  ['prec', 'Precision', 'How often you hit or miss. Unlocks better swords.', 'Train it, then defeat monsters.'],
  ['might', 'Might', 'How hard you hit with a sword.', 'Hold a sword, train it, then defeat monsters.'],
  ['guard', 'Guard', 'How hard you get hit. Higher is safer.', 'Train it, then defeat monsters.'],
  ['vit', 'Vitality', 'You have more health.', 'Grows a little from every monster, whatever you train.'],
  ['cook', 'Cooking', 'Cook better food and burn less of it.', 'Cook raw food at the Cookhouse.'],
  ['arch', 'Archery', 'How hard you hit with a bow.', 'Hold a bow, train it, then defeat monsters.'],
  ['sorc', 'Sorcery', 'How hard you hit with a staff.', 'Hold a staff, train it, then defeat monsters.'],
  ['craft', 'Crafting', 'Make better arrows and spells.', 'Make things at the Workshop.'],
  ['alch', 'Alchemy', 'Turn what monsters drop into potions.', 'Brew potions at the Alchemy House. Guild members only.']
];
const SCORED = SKILLS.filter(([k]) => k !== 'alch'); // Alchemy comes with the membership, so it stays out of achievements about every skill
const DAMAGE = ['might', 'arch', 'sorc'], COMBAT = ['prec', ...DAMAGE, 'guard', 'vit'], TRAIN = ['prec', ...DAMAGE, 'guard']; // only your best damage skill counts for the combat level
// The three ways to fight, by damage skill. range 0 = walk up to it. Magic is slow and heavy, bows are quick, swords leave a hand free for a shield
const STYLE = { might: { swing: 1.1, hit: 1, range: 0 }, arch: { swing: 1.1, hit: 1, range: 190, ammo: 'arr', weapon: 'bow', out: 'arrows' }, sorc: { swing: 1.6, hit: 1.45, range: 160, ammo: 'spl', weapon: 'staff', out: 'spells' } };
const ARROW_BACK = 0.5, AMMO_MAX = Infinity; // no limit on how many you can equip. Half the arrows can be picked up again. Spells are used up
// A monster's XP all goes to the skill you are training, and Vitality gets this share on top
const VIT_SHARE = 1 / 3;
// Combat XP for the next skill level. Set so Greenwood takes about 120 hours of fighting to combat level 25
// (measured: about 750 + 75 x combat level XP an hour), inside a plan of about 180 hours with gathering, crafting and quests.
const COMBAT_LATE = 0.07; // brings each combat skill to about SKILL_HOURS as well
function combatNeed(lv) {
  const s = Math.min(lv, 12), hours = 0.101 * (Math.pow(2 * s + 2, 2.2) - Math.pow(2 * s, 2.2)), soft = [0, 0.26, 0.55, 0.8, 1, 1, 0.92, 0.84, 0.76, 0.72][lv] || 1; // 6-9: still in copper gear, so fights are slower
  return Math.round((750 + 150 * s) * hours / 3 * soft * (1 + COMBAT_LATE * Math.max(0, lv - 12)) / 10) * 10;
}

// Every skill takes about this many hours to reach 50. Skill level 13 comes after about 15 hours, 25 after 69, 38 after 178.
const SKILL_HOURS = 330, hoursTo = (lv) => SKILL_HOURS * Math.pow((lv - 1) / 49, 2.197); // 49 stays as it is, even if the max level goes up later: old levels must keep their price
const bestOf = (list, lv) => list.reduce((a, r, i) => (lv >= r ? i : a), 0);
// XP an hour with the best tool and tree or rock for that level (0.55 s for each piece is walking and trips home; measured in play)
const gatherRate = (lv) => { const t = bestOf(GATHER_REQ, lv), v = lv < 3 ? 1 : TOOL_SPEED[bestOf(METAL_LV, lv)]; return 3600 * GATHER_XP[t] / (GATHER_BASE[t] / (v * (1 + 0.02 * (lv - 1))) + 0.55); };
const smithRate = (lv) => (lv < 13 ? 400 : lv < 25 ? 480 : 900); // XP an hour with the Forge kept busy, two jobs at once later on
const cookRate = (lv) => { const f = FOODS[bestOf(METAL_LV, lv)]; return 3600 / f[3] * f[4] * 0.9; }; // XP an hour with one fire kept busy, less a little for burning
// The Workshop makes everything 100 at a time, from 1 bar or 1 log: seconds for 100 and Crafting XP for each minute of work, by metal
const PACK = 100, CRAFT_SEC = [60, 70, 80, 95, 110, 130, 150, 180], CRAFT_XP = [8, 11, 14, 18, 23, 29, 36, 45];
const craftRate = (lv) => 60 * CRAFT_XP[bestOf(METAL_LV, lv)] * 1.4; // XP an hour with one bench always busy and the other some of the time
const SPELLS = ['Copper Spark', 'Thorn Bolt', 'Iron Shock', 'Red Flame', 'Silver Frost', 'Moon Beam', 'Shadow Blast', 'Night Storm'];
const BENCH = { arrow: ['tip', 'sha', 'arr'], spell: ['dus', 'pap', 'spl'] };
const craftNeed = (lv, k) => Math.max(20, Math.round((hoursTo(lv + 1) - hoursTo(lv)) * (k === 'smith' ? smithRate(lv) : k === 'cook' ? cookRate(lv) : k === 'craft' ? craftRate(lv) : k === 'alch' ? alchRate(lv) : gatherRate(lv)) / 10) * 10);

// ---------- Alchemy: one glass vial and some monster drops make a few potions ----------
const VIAL_RATE = 0.02, BREW_XP_VIALS = 4; // chance for any monster to drop a vial, and about how many that is an hour
// Two potions for every land: one that heals and one that does something else. Each opens at its land's combat level, like in the Shop
// [potion, Alchemy level, what goes in besides the vial, how many it makes, seconds, XP, land]. The last two lands get their ingredients when they are built
const RECIPES = [
  ['potion', 1, [['bones', 6]], 5, 120, 60, 0], ['power', 10, [['fang', 4]], 3, 150, 100, 0],
  ['big', 13, [['trinket', 3], ['bones', 3]], 5, 180, 135, 1], ['skin', 22, [['tusk', 2], ['core', 2]], 3, 180, 195, 1],
  ['great', 25, [], 5, 240, 250, 2], ['fortune', 35, [], 3, 240, 320, 2], ['supreme', 38, [], 5, 300, 380, 3], ['champ', 47, [], 3, 300, 480, 3]
];
const POT_LAND = (id) => { const q = RECIPES.find((r) => r[0] === id); return q ? q[6] : 0; };
const potWhy = (id) => { const z = POT_LAND(id); return z >= LANDS.length ? 'Comes with ' + ZONES[z][0] + '.' : combatLevel(S) < ZONES[z][1] ? 'Needs combat level ' + ZONES[z][1] + '.' : ''; }; // for the Shop and the Alchemy House
// What the brewed potions do: [seconds, which effects]
const BREWS = { power: [300, ['power']], skin: [300, ['skin']], fortune: [600, ['fortune']], champ: [300, ['power', 'skin']] };
const BREW_HIT = 1.1, BREW_GUARD = 0.9, BREW_GOLD = 1.25; // damage you deal, damage you take, gold from monsters
const alchRate = (lv) => BREW_XP_VIALS * RECIPES.reduce((a, q) => (lv >= q[1] ? Math.max(a, q[5]) : a), 0);

// slot: [name for gear, stat, base value, bars, logs, column in the metal sheet]
const GEAR = {
  Head: ['helmet', 'Defense', 4, 3, 0, 1], Chest: ['chestplate', 'Defense', 6, 5, 0, 2], Legs: ['leg armor', 'Defense', 5, 4, 0, 3],
  Hands: ['gloves', 'Defense', 3, 2, 0, 4], Boots: ['boots', 'Defense', 3, 2, 0, 5], Weapon: ['sword', 'Damage', 5, 3, 2, 6],
  Bow: ['bow', 'Damage', 5, 3, 2, 0], Staff: ['staff', 'Damage', 5, 3, 2, 1], // these two go in the Weapon slot and need both hands
  Shield: ['shield', 'Block', 6, 2, 15, 10], Pickaxe: ['pickaxe', 'Mining speed', 0, 2, 4, 7], Axe: ['axe', 'Chopping speed', 0, 2, 4, 8]
};
// Skill level needed to wear each metal. Armor and shields use Guard, swords use Precision, bows Archery, staffs Sorcery, tools use their own skill
const SMITH_ORDER = ['Head', 'Chest', 'Legs', 'Hands', 'Boots', 'Weapon', 'Bow', 'Staff', 'Shield', 'Pickaxe', 'Axe'];
const gearShop = () => GEAR_PRICE.flatMap((p, m) => SMITH_ORDER.map((s) => [s + ':' + m, p * GEAR[s][3], GEAR_NEED[m]]));
const BAG_START = 20, BAG_SIZES = { 2: 25, 4: 30, 6: 35 }, bankSlots = (L) => 40 + 20 * L; // bag slots at the start and by metal, Bank slots by level

// materials (m = metal bars, w = logs), gold
const COST = {
  2: [['m0', 30], ['w0', 75], 100], 3: [['m1', 30], ['w0', 130], 250], 4: [['m2', 45], ['m0', 30], ['w1', 60], 500],
  5: [['m3', 45], ['w1', 105], 1000], 6: [['m3', 60], ['m2', 60], ['w1', 150], 2000], 7: [['m4', 60], ['w2', 90], 4000],
  8: [['m5', 60], ['m4', 45], ['w2', 110], 7000], 9: [['m6', 75], ['m5', 30], ['w3', 105], 12000], 10: [['m7', 75], ['m6', 60], ['w3', 105], ['w2', 90], 20000]
};
const BUILDINGS = [['town', 'Town Hall'], ['forge', 'Forge'], ['bank', 'Bank'], ['hall', 'Training Hall'], ['cook', 'Cookhouse'], ['work', 'Workshop']];
// The Traders Hall is not open yet. It has no levels: this is what its window says
const TRADERS = '<p style="width:250px;margin:6px auto 0;font-size:15px;line-height:19px;font-weight:500">Buy and sell with other players. Put up the things you do not need, name your price in gold, and see what others have for sale.</p><div class="f" style="margin-top:9px;padding:9px 6px;background:#2b2030;color:#f6d56b;font-size:20px;line-height:20px">Coming soon</div>';
const WORK_GETS = { 2: 'Hardened Copper arrows and Thorn Bolt', 3: 'Iron arrows and Iron Shock', 4: 'Redsteel arrows and Red Flame', 5: 'Crafting goes much faster', 6: 'Silver arrows and Silver Frost', 7: 'Moonsteel arrows and Moon Beam', 8: 'Obsidian arrows and Shadow Blast', 9: 'Nightsteel arrows and Night Storm', 10: 'Crafting goes even faster' };
const COOK_GETS = { 2: 'Grilled steak', 3: 'Crispy bat wing', 4: 'Mushroom stew', 5: 'a 2nd fire', 6: 'Glazed ribs', 7: 'Smoked frostfin', 8: 'Stuffed pepper', 9: 'Lava roast', 10: 'Food cooks in half the time' };
const FORGE_GETS = { 2: 'Hardened Copper', 3: 'Iron and the 25-slot bag', 4: 'Redsteel', 5: '2nd smelting job and 2nd smithing job', 6: 'Silver and the 30-slot bag', 7: 'Moonsteel', 8: 'Obsidian and the 35-slot bag', 9: 'Nightsteel', 10: 'Jobs take half the time' };

const ZONES = [
  ['Greenwood', 1, 'Copper, oak', 'Boars, wolves, spiders, bears'], ['Iron Hills', 25, 'Iron, pine', 'Bats, goblins, trolls, golems'],
  ['Frostpeak', 50, 'Silver, frostwood', 'Ice wolves, frost giants'], ['Ashlands', 75, 'Obsidian, emberwood', 'Fire imps, lava beasts']
];

const TAL_MAX = [5, 3, 5, 3, 5, 3, 4, 3, 2];
const BRANCHES = [
  ['Fury', '#8c2a3a', [['Sharp Edge', '+4% damage per point.'], ['Power Strike', 'One heavy hit. Each point makes it stronger.', 6], ['Keen Eye', '+3% critical chance per point.'], ['Spin Slash', 'Hits everything close to you.', 8], ['Heavy Blows', 'Critical hits do 12% more per point.'], ['Ground Slam', 'Stuns nearby enemies.', 14], ['Bloodlust', 'Attack 8% faster per point after a kill.'], ['Swift Blades', 'Attack 5% faster per point.'], ['Finisher', '+25% damage per point to badly hurt enemies.']]],
  ['Iron', '#2f5b87', [['Tough Skin', 'Take 3% less damage per point.'], ['Shield Bash', 'A hit that interrupts and stuns one enemy.', 9], ['Steady Block', 'Your shield blocks 4% more often per point.'], ['Iron Stance', 'Take far less damage for a few seconds.', 18], ['Thick Armor', '+6% defense per point.'], ['Thorns', 'Enemies that hit you get hurt.', 18], ['Last Stand', 'Take 8% less damage per point at low health.'], ['Unbreakable', 'Heal 2% of your health per point after every kill.'], ['Stone Wall', 'A block stops 25% more damage per point.']]],
  ['Spirit', '#356341', [['Hardy', '+4% health per point.'], ['Second Wind', 'Heals you.', 25], ['Quick Feet', '4% chance to dodge a hit per point.'], ['Life Drain', 'Steals health from one enemy.', 12], ['Potion Master', 'Potions and food heal 12% more per point.'], ['Rally', 'Move and attack faster for a while.', 22], ['Focus', 'Specials are ready 6% sooner per point.'], ['Regrowth', 'Slowly heal all the time.'], ['Lucky Find', 'More gold and loot.']]]
];
const TALENTS = [];
BRANCHES.forEach(([b, color, list], bi) => list.forEach(([name, text, cd], i) => TALENTS.push({ id: bi * 9 + i, b, bi, color, name, text, cd: cd || 0, col: i, max: TAL_MAX[i] })));
TALENTS.push({ id: 27, b: 'Champion', bi: 1, color: '#b0702e', name: 'Champion', text: 'Once per trip, get back up when you would have been defeated.', cd: 0, col: 9, max: 1 });

// aggro = how close you must be before it notices you and attacks (your hero is about 50 tall, the screen is 844 wide)
const MONSTERS = {
  boar: { name: 'Wild boar', row: 0, r: 17, aggro: 70, speed: 62, loot: [['raw0', 0.9], ['bones', 0.65], ['pelt', 0.4]] },
  wolf: { name: 'Wolf', row: 1, r: 17, aggro: 105, speed: 92, loot: [['raw0', 0.9], ['pelt', 0.6], ['fang', 0.4], ['bones', 0.45]] },
  spider: { name: 'Giant spider', row: 2, r: 20, aggro: 85, speed: 58, loot: [['raw1', 0.85], ['raw0', 0.3], ['fang', 0.75], ['bones', 0.2]] },
  bear: { name: 'Forest bear', row: 3, r: 25, aggro: 90, speed: 66, loot: [['raw1', 1], ['raw1', 0.3], ['pelt', 0.95], ['bones', 0.8], ['bones', 0.6]] },
  stag: { name: 'Great stag', row: 4, r: 19, aggro: 115, speed: 100, loot: [['charm', 0.4], ['raw1', 1], ['raw1', 1], ['pelt', 1], ['bones', 1]] },
  // the dungeon. range = attacks from that far away, hit / hp / xp = times a normal monster of its level, cd = seconds between attacks
  skel: { name: 'Skeleton', row: 5, r: 16, aggro: 170, speed: 82, loot: [['bones', 0.5], ['eat1', 0.2]] },
  bowm: { name: 'Skeleton archer', row: 6, r: 15, aggro: 190, speed: 70, range: 200, hit: 0.75, hp: 0.8, cd: 2.1, shot: 6, loot: [['bones', 0.4], ['eat1', 0.2]] },
  mage: { name: 'Skeleton mage', row: 7, r: 15, aggro: 190, speed: 60, range: 180, hit: 1, hp: 0.7, cd: 2.6, shot: 7, loot: [['bones', 0.3], ['eat1', 0.2]] },
  gate: { name: 'Fallen Gatekeeper', boss: 0, r: 24, aggro: 210, speed: 72, hit: 1.15, hp: 4.5, xp: 6, cd: 2, block: 0.22, loot: [['potion', 1]] },
  bowb: { name: 'Hollow Archer', boss: 1, r: 22, aggro: 240, speed: 74, range: 250, hit: 0.85, hp: 4.5, xp: 6, cd: 1.7, volley: 4, shot: 6, loot: [['potion', 1]] },
  mage2: { name: 'Lost Mage', boss: 2, r: 22, aggro: 240, speed: 60, range: 220, hit: 1.1, hp: 4.2, xp: 6, cd: 2.3, calls: [0.7, 0.35], shot: 7, loot: [['potion', 1]] },
  oath: { name: 'The Oathbreaker', boss: 3, r: 27, aggro: 260, speed: 80, hit: 1.25, hp: 6.5, xp: 10, cd: 2, rage: 0.5, loot: [['big', 1]] }
};
// The Gatehall, the dungeon under Greenwood: four areas, each with three groups and a boss. Every piece a boss can drop is rolled on its own
const GATE_ROOMS = [
  { name: 'The Guardroom', boss: 'gate', lv: [22, 23, 24], groups: [['skel', 'skel'], ['skel', 'bowm', 'skel'], ['skel', 'skel', 'bowm']], drops: ['Weapon', 'Head', 'Hands'], rate: 0.03 },
  { name: 'The Mossy Hall', boss: 'bowb', lv: [23, 24, 25], groups: [['bowm', 'skel', 'skel'], ['bowm', 'bowm', 'skel'], ['skel', 'skel', 'bowm']], drops: ['Bow', 'Chest', 'Boots'], rate: 0.03 },
  { name: 'The Dark Study', boss: 'mage2', lv: [24, 25, 26], groups: [['mage', 'skel', 'skel'], ['mage', 'skel', 'bowm'], ['mage', 'mage', 'skel']], drops: ['Staff', 'Legs', 'Shield'], rate: 0.03 },
  { name: 'The Broken Throne', boss: 'oath', lv: [25, 25, 27], groups: [['skel', 'mage', 'skel'], ['bowm', 'skel', 'mage']], drops: ['Weapon', 'Bow', 'Staff', 'Head', 'Chest', 'Hands', 'Legs', 'Boots', 'Shield'], rate: 0.05 }
];
const DUN_SIZE = { room: 1266, w: 5064, h: 560, door: [316, 398], mid: 357 }; // both dungeons are laid out the same way
// how hard everything down there hits, and how long it lasts: full Hardened Copper with plenty of food wins most runs, plain copper does not
// pay: XP and gold down there, so an hour in the dungeon is worth about the same as an hour in deep Greenwood
// The Sealed Shaft, under Iron Hills
Object.assign(MONSTERS, {
  guard: { name: 'Stone guard', sheet: 'mon3', row: 0, r: 17, tall: 84, aggro: 170, speed: 66, hit: 0.62, hp: 1, block: 0.22, cd: 2, loot: [['core', 0.25], ['eat3', 0.12]] },
  spit: { name: 'Crystal spitter', sheet: 'mon3', row: 1, r: 19, tall: 66, aggro: 190, speed: 62, range: 185, hit: 0.5, hp: 0.8, cd: 2.2, shot: 7, bolt: 4, loot: [['raw3', 0.5], ['eat3', 0.12]] },
  crawl: { name: 'Cave crawler', sheet: 'mon3', row: 2, r: 19, tall: 66, aggro: 180, speed: 118, hit: 0.42, hp: 0.75, cd: 1.25, loot: [['fang', 0.5], ['eat3', 0.1]] },
  pup: { name: 'Vesper\'s bat', sheet: 'mon2', row: 0, r: 15, tall: 66, aggro: 200, speed: 112, hit: 0.3, hp: 0.3, xp: 0.4, cd: 1.3, loot: [['raw2', 0.6]] },
  grind: { name: 'Old Grinder', boss: 4, pic: 0, r: 36, tall: 162, aggro: 230, speed: 58, hit: 1.1, hp: 4.6, xp: 6, cd: 2.2, slam: 4, loot: [['big', 1]] },
  vesper: { name: 'Vesper', boss: 5, pic: 1, r: 32, tall: 168, aggro: 250, speed: 128, hit: 0.6, hp: 4.4, xp: 6, cd: 1.25, calls: [0.75, 0.5, 0.25], call: 'pup', shout: 'Vesper calls her bats!', loot: [['big', 1]] },
  cantor: { name: 'The Cantor', boss: 6, pic: 2, r: 30, tall: 150, aggro: 250, speed: 56, range: 230, hit: 0.95, hp: 4.2, xp: 6, cd: 1.9, volley: 4, shot: 7, bolt: 5, wards: [0.75, 0.45, 0.2], loot: [['big', 1]] },
  sleeper: { name: 'The Sleeper', boss: 7, pic: 3, r: 48, tall: 170, aggro: 270, speed: 62, hit: 1.15, hp: 7, xp: 10, cd: 2.3, slam: 5, stages: [0.66, 0.33], loot: [['great', 1]] }
});
const BIG = { w: 200, h: 178, x: 92, y: 168 }; // one picture of a shaft boss, and where its feet are
const SHAFT_ROOMS = [
  { name: 'The Broken Lift', boss: 'grind', lv: [47, 48, 49], groups: [['guard', 'crawl'], ['guard', 'spit', 'crawl'], ['guard', 'guard', 'spit']], drops: ['Weapon', 'Head', 'Hands'], rate: 0.03 },
  { name: 'The Roost', boss: 'vesper', lv: [48, 49, 50], groups: [['crawl', 'crawl', 'pup'], ['pup', 'pup', 'crawl'], ['crawl', 'spit', 'crawl']], drops: ['Bow', 'Chest', 'Boots'], rate: 0.03 },
  { name: 'The Choir', boss: 'cantor', lv: [49, 50, 51], groups: [['spit', 'guard'], ['spit', 'spit', 'guard'], ['guard', 'spit', 'guard']], drops: ['Staff', 'Legs', 'Shield'], rate: 0.03 },
  { name: 'The Cradle', boss: 'sleeper', lv: [50, 51, 53], groups: [['guard', 'spit', 'crawl'], ['guard', 'crawl', 'spit']], drops: ['Weapon', 'Bow', 'Staff', 'Head', 'Chest', 'Hands', 'Legs', 'Boots', 'Shield'], rate: 0.05 }
];
// key: where a save keeps its runs. mark: the ending of a plated piece's id. hit, hp: how hard everything hits and how long it lasts. pay: XP and gold
const DUNGEONS = [
  { ...DUN_SIZE, key: 'dun', zone: 0, name: 'The Gatehall', tile: 'd', rooms: GATE_ROOMS, mark: 'g', plate: 'Gold Plated', wear: 'full Hardened Copper', opens: 'Iron Hills', load: 'load_dun.png', sub: 'Greenwood dungeon', tips: 'dun', hit: 0.46, hp: 0.74, pay: 0.42, chest: 25, foes: 'skeleton' },
  { ...DUN_SIZE, key: 'dun2', zone: 1, name: 'The Sealed Shaft', tile: 's', rooms: SHAFT_ROOMS, mark: 'c', plate: 'Crystal Plated', wear: 'full Redsteel', opens: 'Frostpeak', load: 'load_shaft.png', sub: 'Iron Hills dungeon', tips: 'shaft', hit: 3.7, hp: 0.74, pay: 0.42, chest: 50, foes: 'enemy' }
];
let DUN = DUNGEONS[0], DUN_ROOMS = GATE_ROOMS; const pickDun = (i) => { DUN = DUNGEONS[i]; DUN_ROOMS = DUN.rooms; }, dunNow = () => S[DUN.key]; // the dungeon you are looking at or in
const CRYSTAL_TIER = 3.5; // between Redsteel and Silver. The full set does for Zone 3 what Gold Plated does for Zone 2
const GOLD_TIER = 1.5, GOLD_GUARD = 0.4; // between Hardened Copper and Iron. The full set takes this share off every hit from a Zone 2 monster

// Two foods for each zone, unlocked at the same levels as the metals: [raw, cooked, health it gives back, seconds to cook, Cooking XP, where it comes from]
const FOODS = [
  ['Raw meat', 'Roast meat', 20, 12, 12, 'boars and wolves'], ['Raw steak', 'Grilled steak', 32, 14, 18, 'spiders and bears'],
  ['Raw bat wing', 'Crispy bat wing', 42, 16, 25, 'cave bats'], ['Cave mushrooms', 'Mushroom stew', 54, 18, 34, 'rock golems'],
  ['Raw ribs', 'Glazed ribs', 68, 20, 45, 'ice wolves'], ['Raw frostfin', 'Smoked frostfin', 82, 23, 60, 'frost giants'],
  ['Fire pepper', 'Stuffed pepper', 98, 26, 76, 'fire imps'], ['Raw lava haunch', 'Lava roast', 115, 30, 98, 'lava beasts']
];
const SELL_RAW = [2, 4, 7, 10, 14, 19, 25, 32], SELL_FOOD = [4, 8, 13, 19, 26, 35, 46, 60], COOK_REQ = [1, 2, 3, 4, 6, 7, 8, 9];
const FOOD_PER_LOG = 5, HEAL_WAIT = 4; // seconds between two bites or drinks: food and potions share it, so a big potion is what saves you
// One potion for each zone: [item, health it gives back, price, combat level to buy it]
const POTIONS = [['potion', 40, 15, 0], ['big', 75, 45, 25], ['great', 120, 100, 50], ['supreme', 180, 200, 75]];
const potHeal = (id) => (POTIONS.find((p) => p[0] === id) || [0, 0])[1];

// Chests: [name, chance of 100, how many different finds, gold multiplier]
const CHESTS_PER_VISIT = 8;
const CHESTS = [['Wooden chest', 72, 2, 1], ['Bronze chest', 21.5, 3, 3], ['Silver chest', 6, 4, 9], ['Gold chest', 0.5, 5, 60]];
// What can be inside: [item, fewest, most, how likely, from which level of Greenwood]. Every find in one chest is different
const CHEST_LOOT = [
  [['log0', 8, 20, 5, 0], ['ore0', 8, 20, 5, 0], ['raw0', 3, 6, 4, 0], ['eat0', 2, 4, 4, 0], ['potion', 1, 2, 4, 0], ['arr0', 20, 50, 3, 0], ['spl0', 15, 40, 3, 0], ['bones', 3, 8, 3, 0], ['bar0', 1, 3, 3, 0], ['raw1', 2, 5, 3, 13], ['pelt', 1, 3, 2, 7]],
  [['bar0', 4, 9, 5, 0], ['potion', 2, 4, 5, 0], ['eat0', 5, 10, 3, 0], ['eat1', 3, 6, 4, 10], ['fang', 3, 6, 3, 7], ['pelt', 3, 7, 3, 0], ['bones', 10, 20, 3, 0], ['bar1', 1, 3, 3, 13], ['arr0', 60, 120, 2, 0], ['spl0', 50, 100, 2, 0], ['gear0', 1, 1, 2, 0]],
  [['bar0', 12, 20, 4, 0], ['bar1', 4, 8, 5, 10], ['big', 1, 3, 5, 0], ['potion', 5, 5, 3, 0], ['eat1', 8, 15, 4, 0], ['arr1', 80, 150, 3, 10], ['spl1', 70, 130, 3, 10], ['gear0', 1, 1, 6, 0], ['charm', 1, 1, 1.5, 0]],
  [['bar1', 15, 20, 5, 0], ['big', 4, 5, 5, 0], ['eat1', 20, 20, 3, 0], ['bar0', 20, 20, 3, 0], ['charm', 1, 1, 3, 0]]
];

const GOODS = {
  bones: ['Bones', 9, 'Loot', 3, 'Two of these turn a copper bar into Hardened Copper.'], pelt: ['Pelt', 10, 'Loot', 8, 'Sell it at the Shop.'], fang: ['Fang', 11, 'Loot', 12, 'Sell it at the Shop.'],
  potion: ['Health potion', 0, 'Potion', 3, 'Heals 40 health at once.'], big: ['Strong health potion', 1, 'Potion', 10, 'Heals 75 health at once.'], great: ['Great health potion', 2, 'Potion', 22, 'Heals 120 health at once.'], supreme: ['Supreme health potion', 3, 'Potion', 45, 'Heals 180 health at once.'],
  vial: ['Glass vial', 17, 'Loot', 60, 'A rare find. Guild members brew potions with it at the Alchemy House.'],
  power: ['Power potion', 18, 'Potion', 30, 'Deal 10% more damage for 5 minutes. Dungeon runs with it do not count for best time.'], skin: ['Stoneskin potion', 19, 'Potion', 30, 'Take 10% less damage for 5 minutes. Dungeon runs with it do not count for best time.'],
  fortune: ['Fortune potion', 21, 'Potion', 45, 'Monsters drop 25% more gold for 10 minutes. Dungeon runs with it do not count for best time.'], champ: ['Champion potion', 22, 'Potion', 60, 'Power and Stoneskin together for 5 minutes. Dungeon runs with it do not count for best time.'],
  charm: ['Traveller charm', 8, 'Necklace', 120, ''],
  pendant: ['Guardian pendant', 12, 'Necklace', 900, '']
};
const SHOP = [...POTIONS.map(([id, , p, lv]) => [id, p, lv]), ['bones', 12, 0], ['charm', 500, 0]];
// What the Shop pays: raw goods are cheap, bars are better, finished gear pays double its bars
const SELL_ORE = [1, 4, 8, 15], SELL_LOG = [1, 3, 6, 11], SELL_BAR = [8, 18, 30, 48, 75, 110, 160, 230];
// Finished gear to buy, priced per bar it would take to make. Making it is always far cheaper
const GEAR_PRICE = [130, 1900], GEAR_NEED = [0, 10];

// Achievements only give points. Points do nothing but show off, and are meant for a leaderboard later.
// [id, group, name, what to do, points, how much is needed, how much is done]
const FEAT_GROUPS = ['Combat', 'Skills', 'Gathering', 'Crafting', 'Adventure'];
const FEATS = (() => {
  const L = [], add = (g, rows) => rows.forEach((r) => L.push({ id: r[0], g, name: r[1], text: r[2], pts: r[3], need: r[4], has: r[5] }));
  const dun = (k) => (s) => s.dun[k], golds = (s) => Object.keys(s.dun.got).length;
  const kills = (s) => s.stat.kills, kind = (k) => (s) => s.stat.k[k] || 0, sk = (k) => (s) => s.sk[k][0], st = (k) => (s) => s.stat[k] || 0;
  add(0, [
    ['k1', 'First Blood', 'Defeat a monster', 5, 1, kills], ['k100', 'Monster Hunter', 'Defeat 100 monsters', 10, 100, kills], ['k1000', 'Monster Slayer', 'Defeat 1,000 monsters', 25, 1000, kills], ['k10000', 'Terror of Greenwood', 'Defeat 10,000 monsters', 100, 10000, kills],
    ['boar', 'Boar Trouble', 'Defeat 250 wild boars', 10, 250, kind('boar')], ['wolf', 'Leader of the Pack', 'Defeat 250 wolves', 20, 250, kind('wolf')], ['spider', 'Web Cutter', 'Defeat 250 giant spiders', 25, 250, kind('spider')], ['bear', 'Bear With Me', 'Defeat 250 forest bears', 50, 250, kind('bear')],
    ['bat', 'Lights Out', 'Defeat 250 cave bats', 20, 250, kind('bat')], ['gob', 'Unwelcome Guest', 'Defeat 250 goblins', 25, 250, (s) => kind('gob')(s) + kind('spear')(s)], ['troll', 'Troll Toll', 'Defeat 250 cave trolls', 50, 250, kind('troll')], ['golem', 'Between a Rock', 'Defeat 250 rock golems', 75, 250, kind('golem')],
    ['stag', 'A Rare Sight', 'Defeat a great stag', 25, 1, kind('stag')], ['under', 'Punching Up', 'Defeat a monster 5 levels above you', 25, 5, st('above')], ['bow100', 'Straight Shooter', 'Defeat 100 monsters with a bow', 10, 100, st('arch')], ['bow1000', 'Eagle Eye', 'Defeat 1,000 monsters with a bow', 50, 1000, st('arch')], ['mag100', 'Apprentice', 'Defeat 100 monsters with magic', 10, 100, st('sorc')], ['mag1000', 'Archmage', 'Defeat 1,000 monsters with magic', 50, 1000, st('sorc')], ['close', 'Too Close', 'Win a fight with under 10% health left', 10, 1, st('close')], ['down', 'It Happens', 'Be defeated for the first time', 5, 1, st('falls')]
  ]);
  add(1, [
    ['c5', 'Getting Started', 'Reach combat level 5', 5, 5, (s) => combatLevel(s)], ['c10', 'Adventurer', 'Reach combat level 10', 10, 10, (s) => combatLevel(s)], ['c15', 'Veteran', 'Reach combat level 15', 25, 15, (s) => combatLevel(s)], ['c20', 'Hardened', 'Reach combat level 20', 50, 20, (s) => combatLevel(s)], ['c25', 'Ready for the Hills', 'Reach combat level 25', 100, 25, (s) => combatLevel(s)], ['c35', 'Deep Roots', 'Reach combat level 35', 100, 35, (s) => combatLevel(s)], ['c50', 'Halfway There', 'Reach combat level 50', 150, 50, (s) => combatLevel(s)],
    ['mine10', 'Rock Breaker', 'Reach Mining 10', 10, 10, sk('mine')], ['mine25', 'Master Miner', 'Reach Mining 25', 50, 25, sk('mine')], ['wood10', 'Woodcutter', 'Reach Woodcutting 10', 10, 10, sk('wood')], ['wood25', 'Master Woodcutter', 'Reach Woodcutting 25', 50, 25, sk('wood')], ['smith10', 'Smith', 'Reach Smithing 10', 10, 10, sk('smith')], ['smith25', 'Master Smith', 'Reach Smithing 25', 50, 25, sk('smith')],
    ['cook10', 'Cook', 'Reach Cooking 10', 10, 10, sk('cook')], ['cook25', 'Master Cook', 'Reach Cooking 25', 50, 25, sk('cook')], ['craft10', 'Handy', 'Reach Crafting 10', 10, 10, sk('craft')], ['craft25', 'Master Crafter', 'Reach Crafting 25', 50, 25, sk('craft')], ['all10', 'Jack of All Trades', 'Reach level 10 in all 11 skills', 50, 11, (s) => SCORED.filter(([k]) => s.sk[k][0] >= 10).length], ['tal1', 'Quick Learner', 'Spend a talent point', 5, 1, (s) => Object.values(s.tal).reduce((a, b) => a + b, 0)], ['tal20', 'Well Trained', 'Spend 20 talent points', 25, 20, (s) => Object.values(s.tal).reduce((a, b) => a + b, 0)]
  ]);
  add(2, [
    ['log100', 'Timber!', 'Chop 100 oak logs', 5, 100, st('log0')], ['log2500', 'Lumberjack', 'Chop 2,500 oak logs', 25, 2500, st('log0')], ['log10000', 'Where Did the Forest Go?', 'Chop 10,000 oak logs', 100, 10000, st('log0')],
    ['ore100', 'Dig In', 'Mine 100 copper ore', 5, 100, st('ore0')], ['ore2500', 'Deep Pockets', 'Mine 2,500 copper ore', 25, 2500, st('ore0')], ['ore10000', 'Bottomless', 'Mine 10,000 copper ore', 100, 10000, st('ore0')],
    ['log1k', 'Pine Fresh', 'Chop 1,000 pine logs', 25, 1000, st('log1')], ['ore1k', 'Iron Will', 'Mine 1,000 iron ore', 25, 1000, st('ore1')],
    ['g1000', 'Pocket Money', 'Earn 1,000 gold', 5, 1000, st('gold')], ['g25000', 'Well Off', 'Earn 25,000 gold', 25, 25000, st('gold')], ['g100000', 'Filthy Rich', 'Earn 100,000 gold', 100, 100000, st('gold')], ['rare', 'Lucky Find', 'Find a piece of gear on a monster', 25, 1, st('rare')]
  ]);
  const made = (m) => (s) => s.stat.made.filter((x) => x.endsWith(':' + m) && WEAR_SET.includes(x.split(':')[0])).length, low = (n) => (s) => Object.values(s.b).filter((l) => l >= n).length;
  add(3, [
    ['bar1', 'Fire It Up', 'Smelt your first bar', 5, 1, st('bars')], ['bar250', 'Bar None', 'Smelt 250 bars', 25, 250, st('bars')], ['bar2500', 'Furnace Heart', 'Smelt 2,500 bars', 100, 2500, st('bars')],
    ['make1', 'Handmade', 'Make a piece of gear', 5, 1, (s) => s.stat.made.length], ['set0', 'Copper Clad', 'Make all 7 pieces of copper armor and weapons', 25, 7, made(0)], ['set2', 'Iron Clad', 'Make all 7 pieces of iron armor and weapons', 100, 7, made(2)], ['set3', 'Seeing Red', 'Make all 7 pieces of Redsteel armor and weapons', 150, 7, made(3)], ['set1', 'Hard as Nails', 'Make all 7 pieces of Hardened Copper armor and weapons', 100, 7, made(1)],
    ['food1', 'First Supper', 'Cook a piece of food', 5, 1, st('cooked')], ['food500', 'Well Fed', 'Cook 500 pieces of food', 25, 500, st('cooked')], ['food5000', 'Feast for an Army', 'Cook 5,000 pieces of food', 100, 5000, st('cooked')], ['burnt', 'Extra Crispy', 'Burn 10 pieces of food', 5, 10, st('burnt')],
    ['ammo1', 'Well Supplied', 'Make 100 arrows or spells', 5, 100, st('ammo')], ['ammo10000', 'Arms Dealer', 'Make 10,000 arrows or spells', 50, 10000, st('ammo')],
    ['town2', 'Home Improvement', 'Upgrade the Town Hall to level 2', 10, 2, (s) => s.b.town], ['all2', 'A Proper Village', 'Get all 6 buildings to level 2', 25, 6, low(2)]
  ]);
  const boss = (s) => ['tusker', 'greyfang', 'web', 'last', 'guardian'].filter((q) => s.q.done.includes(q)).length, qs = (s) => s.q.done.filter((q) => !(quest(q) || {}).z).length, hq = (s) => s.q.done.filter((q) => (quest(q) || {}).z === 1).length, hb = (s) => ['dusk', 'tools', 'peace', 'bridge', 'kept'].filter((q) => s.q.done.includes(q)).length;
  add(4, [
    ['enter', 'Into the Woods', 'Enter Greenwood', 5, 1, st('trips')], ['chest1', 'Finders Keepers', 'Open a chest', 5, 1, st('chests')], ['chest100', 'Treasure Hunter', 'Open 100 chests', 50, 100, st('chests')], ['chestgold', 'Struck Gold', 'Find and open a gold chest', 100, 1, st('goldChests')],
    ['gate', 'End of the Road', 'Find the sealed gate at the far edge', 25, 7050, st('far')],
    ['q1', 'Helping Hand', 'Finish a quest', 5, 1, qs], ['q10', 'Dependable', 'Finish 10 quests', 25, 10, qs], ['q25', 'Hero of Greenwood', 'Finish all 25 Greenwood quests', 100, 25, qs],
    ['dun1', 'Oath Kept', 'Finish the Gatehall', 50, 1, dun('clears')], ['dun10', 'Regular Visitor', 'Finish the Gatehall 10 times', 50, 10, dun('clears')], ['dun50', 'King of the Gatehall', 'Finish the Gatehall 50 times', 100, 50, dun('clears')], ['gold1', 'Something Shiny', 'Get a Gold Plated drop', 25, 1, golds], ['gold9', 'Solid Gold', 'Get all 9 Gold Plated pieces', 100, 9, golds],
    ['sh1', 'Lights On', 'Finish the Sealed Shaft', 100, 1, (s) => s.dun2.clears], ['sh10', 'Let It Sleep', 'Finish the Sealed Shaft 10 times', 100, 10, (s) => s.dun2.clears], ['crys1', 'Clear as Crystal', 'Get a Crystal Plated drop', 50, 1, (s) => Object.keys(s.dun2.got).length], ['crys9', 'Crystal Clear', 'Get all 9 Crystal Plated pieces', 150, 9, (s) => Object.keys(s.dun2.got).length],
    ['seal', 'Sealed With Copper', 'Collect all 4 seal pieces', 50, 4, (s) => s.q.seal], ['boss1', 'Bigger They Are', 'Beat your first boss', 10, 1, boss], ['boss5', 'Harder They Fall', 'Beat all 5 Greenwood bosses', 100, 5, boss],
    ['oath1', 'I Swear', 'Swear the oath in Iron Hills', 10, 1, hq], ['hills5', 'Boss of the Mine', 'Beat all 5 Iron Hills bosses', 150, 5, hb], ['hills20', 'Friend of the Hills', 'Finish all 20 Iron Hills quests', 150, 20, hq], ['kept', 'Oathkeeper', 'Bring the crew home', 150, 1, (s) => +s.q.done.includes('kept')]
  ]);
  return L;
})();

const TIPS = {
  shaft: ['Each boss has three Crystal Plated pieces of its own. The Sleeper can drop all nine.', 'When Old Grinder winds up, step away from him. The slam only reaches so far.', 'Vesper calls her bats three times. Clear them before the next ones come.', 'The Cantor hides behind a shield of crystal. Break it, and it is stunned for a moment.', 'The Sleeper wakes in three stages. Save your potions for the last one.', 'If you leave or lose, the next run starts from the beginning.', 'You keep every drop, even if you lose later in the run.'],
  iron: ['Goblins fight in small gangs. Attack one and the others join in.', 'Spearmen throw from a distance. Take them out first.', 'A full Gold Plated set takes 40% off every hit in Iron Hills.', 'Pine only grows on the Pine Slopes. Bring some home before you go deeper.', 'Two iron ore and one pine log make an iron bar.', 'One iron bar and one copper bar make Redsteel.', 'Bats are quick but weak. Trolls are slow, but do not stand there and count.', 'Rock veins hold more iron the deeper you go.', 'Bat wings and cave mushrooms heal more than anything from Greenwood.', 'Monsters more than 4 levels above you swarm and chase you down.'],
  dun: ['Each boss has three Gold Plated pieces of its own. The last one can drop all nine.', 'Archers and mages stand back and shoot. Take them out early.', 'If you leave or lose, the next run starts from the beginning.', 'The Lost Mage calls for help. Clear his skeletons before they pile up.', 'You keep every drop, even if you lose later in the run.'],
  game: ['Every bar needs 2 ore and 1 log, so chop as much as you mine.', 'The further you walk from your camp, the tougher the monsters get.', 'A red level means that monster attacks on sight. Green ones leave you alone.', 'Mixed metals are stronger than the ones they are made from.'],
  zone: ['Tap a tree, rock or monster and your hero walks over and starts.', 'Losing a fight? Run. Monsters give up if you get far enough away.', 'You heal very slowly, even at home. Bring food and potions.', 'Tap food or potions in the corner to heal. Potions heal more, so save them for trouble.', 'Get 3 combat levels above a monster and it leaves you alone.', 'Monsters far above your level notice you from further away.', 'Tap Skills to pick which skill your fights level up.', 'Better armor needs more Guard. Better swords need more Precision.', 'Bows and staffs hit from far away, but leave no hand for a shield.', 'About half your arrows come back after a fight. Spells are used up.', 'Tap a loot pile to see what is in it. Most piles are gone after two minutes.', 'You can switch between sword, bow and staff whenever you like.', 'Rocks and trees hold more the deeper you go.', 'When your bag is full, gathering stops. Tap Camp to go home.', 'Bones turn copper bars into Hardened Copper.'],
  base: ['Nothing goes in the Bank by itself. Tap Deposit all resources.', 'Smelting and smithing can run at the same time.', 'With Guild Membership, your buildings keep working while the game is closed.', 'Any monster can drop a glass vial. They are rare, so hold on to them.', 'Collect each bar as soon as it is done, or let them pile up.', 'Sell pelts and fangs at the Shop for gold.', 'The higher your Cooking, the less food you burn.', 'One log cooks five pieces of food.', 'One bar makes 100 arrow tips, and one log makes 100 shafts.', 'The Workshop can make arrows and spells at the same time.', 'You get one talent point every combat level.']
};
