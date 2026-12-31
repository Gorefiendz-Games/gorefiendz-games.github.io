'use strict';
// ---------- Iron Hills, zone 2: the land, its monsters, its people and the oath ----------
const IPROPS = {"pine1": [0, 0, 76, 99, 37, 95], "pine2": [77, 0, 86, 114, 42, 109], "pine3": [164, 0, 100, 129, 49, 124], "pinef": [265, 0, 84, 111, 42, 106], "iron1": [350, 0, 69, 44, 34, 29], "iron2": [420, 0, 68, 44, 33, 29], "ideadd": [489, 0, 69, 44, 34, 29], "crag1": [559, 0, 118, 80, 57, 57], "crag2": [678, 0, 86, 73, 52, 51], "dst1": [765, 0, 118, 80, 57, 57], "dst2": [884, 0, 86, 73, 52, 51], "mush": [971, 0, 41, 37, 27, 24], "beams": [1013, 0, 114, 100, 57, 95], "lamp": [1128, 0, 26, 64, 4, 61], "icart": [1155, 0, 80, 60, 40, 53], "bcart": [1236, 0, 79, 54, 39, 45], "cry1": [1316, 0, 86, 86, 43, 77], "cry2": [1403, 0, 86, 86, 43, 77], "cry3": [1490, 0, 86, 86, 43, 77], "spike1": [1577, 0, 55, 63, 27, 54], "spike2": [1633, 0, 55, 63, 27, 54], "tent": [1689, 0, 92, 77, 45, 70], "totem": [1782, 0, 29, 78, 14, 73], "shaft": [1812, 0, 136, 126, 68, 121], "rubble": [1949, 0, 61, 41, 32, 30]};
const SPROPS = {"shaft2": [0, 0, 136, 133, 68, 121], "lift": [137, 0, 142, 127, 72, 112], "perch": [280, 0, 122, 145, 59, 133], "cradle": [403, 0, 220, 113, 110, 96]}; // the opened shaft and what stands inside it
const IRON_TRAILS = [[[-60, 980], [420, 1010], [1000, 1180], [1700, 900], [2400, 1010], [3100, 1240], [3700, 1040], [4200, 900], [4900, 1120], [5500, 1240], [5900, 1010], [6500, 860], [7100, 980], [7596, 980]],
  [[1000, 1180], [1300, 1480], [2000, 1600], [2400, 1010]], [[1700, 900], [1500, 560], [900, 420]], [[1700, 900], [2050, 480], [2200, 360]], [[2700, 1100], [2800, 600], [3300, 380], [3900, 520], [4200, 900]], [[3100, 1240], [3400, 1620], [4000, 1700]], [[4900, 1120], [4800, 560], [5200, 340]], [[4900, 1120], [5000, 1600], [5500, 1720]], [[6500, 860], [6300, 440], [6800, 300]], [[5900, 1010], [6300, 1500], [6900, 1640]]];
const IRON_PONDS = [[1150, 760, 120, 58], [620, 1560, 110, 54], [4650, 1500, 150, 70], [5350, 760, 130, 60], [3500, 900, 90, 42]];

Object.assign(MONSTERS, {
  bat: { name: 'Cave bat', sheet: 'mon2', zone: 1, row: 0, r: 15, tall: 66, aggro: 110, speed: 104, hit: 1.38, hp: 1.02, xp: 0.95, cd: 1.35, loot: [['raw2', 0.9], ['raw2', 0.35], ['fang', 0.35]] },
  gob: { name: 'Goblin', sheet: 'mon2', zone: 1, row: 1, r: 16, tall: 58, aggro: 105, speed: 84, hit: 1.12, hp: 1.28, xp: 0.95, cd: 1.7, loot: [['trinket', 0.5], ['eat2', 0.35], ['bones', 0.3]] },
  spear: { name: 'Goblin spearman', sheet: 'mon2', zone: 1, row: 2, r: 15, tall: 58, aggro: 135, speed: 74, range: 170, hit: 1.12, hp: 1.1, xp: 0.95, cd: 2.2, shot: 6, loot: [['trinket', 0.55], ['eat2', 0.35], ['arr2', 0.3]] },
  troll: { name: 'Cave troll', sheet: 'mon2', zone: 1, row: 3, r: 26, tall: 88, aggro: 95, speed: 58, hit: 2.4, hp: 1.85, xp: 1.3, cd: 2.5, loot: [['tusk', 0.65], ['pelt', 0.7], ['bones', 0.9], ['raw1', 0.6]] },
  golem: { name: 'Rock golem', sheet: 'mon2', zone: 1, row: 4, r: 27, tall: 88, aggro: 90, speed: 48, hit: 2.6, hp: 2.1, xp: 1.4, cd: 2.3, block: 0.12, loot: [['raw3', 1], ['raw3', 0.5], ['core', 0.35]] }
});
Object.assign(GOODS, {
  trinket: ['Goblin trinket', 13, 'Loot', 12, 'Shiny, bent and probably stolen. Sell it at the Shop.'], tusk: ['Troll tusk', 14, 'Loot', 22, 'Sell it at the Shop.'], core: ['Golem core', 15, 'Loot', 40, 'Still warm. Sell it at the Shop.'],
  oathmark: ['Mark of the oath', 16, 'Necklace', 3000, '']
});
// [item, fewest, most, how likely, from which level]
const IRON_LOOT = [
  [['log1', 8, 20, 5, 0], ['ore1', 8, 20, 5, 0], ['raw2', 3, 6, 4, 0], ['eat2', 2, 5, 4, 0], ['big', 1, 2, 4, 0], ['arr2', 20, 50, 3, 0], ['spl2', 15, 40, 3, 0], ['bones', 4, 10, 3, 0], ['bar2', 1, 3, 3, 0], ['raw3', 2, 5, 3, 42], ['trinket', 1, 3, 2, 30]],
  [['bar2', 4, 9, 5, 0], ['big', 2, 4, 5, 0], ['eat2', 5, 10, 3, 0], ['eat3', 3, 6, 4, 38], ['trinket', 3, 6, 3, 30], ['tusk', 2, 4, 3, 37], ['tonic', 1, 2, 3, 0], ['bar3', 1, 3, 3, 35], ['arr2', 60, 120, 2, 0], ['spl2', 50, 100, 2, 0], ['gear2', 1, 1, 2, 0]],
  [['bar2', 12, 20, 4, 0], ['bar3', 4, 8, 5, 30], ['big', 4, 5, 5, 0], ['eat3', 8, 15, 4, 0], ['tonic', 2, 4, 2, 0], ['arr3', 80, 150, 3, 32], ['spl3', 70, 130, 3, 32], ['gear2', 1, 1, 6, 0], ['core', 2, 4, 3, 43]],
  [['bar3', 15, 20, 5, 0], ['great', 3, 5, 5, 0], ['eat3', 20, 20, 3, 0], ['bar2', 20, 20, 3, 0], ['core', 5, 8, 3, 0], ['tonic', 5, 5, 2, 0]]
];

Object.assign(NPCS, {
  brenna: { z: 1, name: 'Brenna', job: 'Mine boss', x: 570, y: 912, pic: 5, where: 'at her camp near the entrance', hi: 'If you are here about work, there is none. If you are here to help, sit down.', idle: 'I count them every night. I will stop when I run out of names to worry about.' },
  pip: { z: 1, name: 'Pip', job: 'Mine scout', x: 2290, y: 1130, pic: 6, where: 'at the mine mouth', when: () => qOn('lost') || qDone('lost'), hi: 'Shh! Oh. You are not a goblin. You are much too tall.', idle: 'I am not hiding. I am scouting while sitting very still.' },
  snik: { z: 1, name: 'Snik', job: 'Goblin elder', x: 3560, y: 1545, pic: 7, where: 'by the southern tents in the Old Workings', when: () => qDone('tools'), hi: 'No hitting! Snik has empty hands. Look. Two of them.', idle: 'Not all goblins listen to Snik. The ones who throw spears, mostly.' },
  maelis: { z: 1, name: 'Maelis', job: 'Scholar', x: 4590, y: 890, pic: 8, where: 'at the edge of the Crystal Galleries', hi: 'Do not touch that one. Or that one. In fact, keep your hands in your pockets.', idle: 'Listen. The crystals are a little quieter today. That is you, I think.' },
  corwin: { z: 1, name: 'Corwin', job: 'Last miner', x: 6190, y: 1060, pic: 9, where: 'by his lantern in The Deep', when: () => qOn('light') || qDone('light'), hi: 'Is that a real person? Say something only a real person would say.', idle: 'As long as this lantern burns, they know which way is home.' }
});

QUESTS.push(
  // ----- Brenna -----
  { id: 'oath', z: 1, npc: 'brenna', main: 1, lv: 25, name: 'The Oath',
    say: 'Twenty miners went down my mine in the spring. We dug too deep, something woke, and the shaft went quiet. Everyone who went looking for them came back alone, or not at all. I do not want a hero. I want somebody who keeps their word. Swear you will bring them home, and then help me hold this camp.',
    done: 'You said it out loud, so the hills heard it. That is how oaths work up here. Now let us make sure you live long enough to keep it.',
    need: [{ t: 'give', id: 'log1', n: 50 }, { t: 'kill', k: 'bat', n: 15 }], pick: 2500, gold: 2000, items: [['big', 3]] },
  { id: 'dusk', z: 1, npc: 'brenna', main: 2, lv: 27, after: 'oath', name: 'Wings at Dusk',
    say: 'Every evening they pour out of the mine like smoke, and the biggest one leads them. The miners called her Duskwing. While she rules the slopes, nobody can walk down to the mine and nobody can walk out of it.',
    done: 'First quiet sunset since spring. If anyone is still down there, the way home is open now.',
    need: [{ t: 'kill', k: 'bat', n: 40 }, { t: 'elite', k: 'duskwing', n: 1 }], pick: 3000, gold: 2400 },
  { id: 'lost', z: 1, npc: 'brenna', main: 3, lv: 30, after: 'dusk', name: 'The Lost Scout',
    say: 'I sent Pip to look at the mine mouth and he never came back. He is quick and he is clever and he is far too young for this. Goblins have camped all around it. Please find him.',
    done: 'He is alive? Ha! He is alive! That is one of mine back, and twenty to go. He knows that mine mouth better than anyone, so talk to him.',
    need: [{ t: 'find', x: 2290, y: 1130, r: 95, text: 'Find Pip near the mine mouth' }, { t: 'kill', k: 'gob', n: 20 }], pick: 3200, gold: 2700 },
  { id: 'props', z: 1, npc: 'brenna', lv: 25, after: 'oath', name: 'Shoring Up',
    say: 'A mine is only as good as the wood holding it up. Mountain pine bends before it breaks, and it creaks first, so you get a warning. Oak just falls on you.',
    done: 'Hear that? No creaking. I will sleep tonight.',
    need: [{ t: 'give', id: 'log1', n: 80 }, { t: 'gather', id: 'log1', n: 120 }], xp: { wood: 9000 }, gold: 1800 },
  { id: 'good', z: 1, npc: 'brenna', lv: 26, after: 'oath', name: 'Good Iron',
    say: 'Copper is for pots. These hills are iron all the way down. Bring me a proper load and I will show you which rocks are worth your sweat.',
    done: 'Heavy, dark, no cracks. You have an eye for it now.',
    need: [{ t: 'gather', id: 'ore1', n: 120 }, { t: 'give', id: 'ore1', n: 80 }], xp: { mine: 9000 }, gold: 1800 },

  // ----- Pip -----
  { id: 'tools', z: 1, npc: 'pip', main: 4, lv: 32, after: 'lost', name: 'Stolen Tools',
    say: 'The goblins took everything. Picks, ropes, even the lunch pails. Their chief, Grubnik, sleeps on the pile. If the crew is alive down there, they will need those tools to dig their way out. I would get them myself, but, well. I am scouting.',
    done: 'My pail! It even has my name on it! Listen, something is odd. The goblins kept looking behind them the whole time. I think they are scared of something too.',
    need: [{ t: 'kill', k: 'gob', n: 35 }, { t: 'kill', k: 'spear', n: 15 }, { t: 'elite', k: 'grubnik', n: 1 }], pick: 3600, gold: 3000 },
  { id: 'wings', z: 1, npc: 'pip', lv: 31, after: 'lost', name: 'Wings for Breakfast',
    say: 'I have eaten nothing but cold beans for nine days. Do you know what is worse than bat? Beans. Could you bring me some bat? Crispy, please.',
    done: 'It tastes like a chicken that made bad choices. I love it.',
    need: [{ t: 'give', id: 'eat2', n: 20 }], xp: { cook: 2000 }, gold: 1500 },
  { id: 'camps', z: 1, npc: 'pip', lv: 33, after: 'tools', name: 'Breaking Camp',
    say: 'They have tents all through the Old Workings now. If the crew comes up that way, they will walk right into them. Can you make some room?',
    done: 'I counted from up here. You are terrifying. In a good way.',
    need: [{ t: 'kill', k: 'gob', n: 50 }, { t: 'kill', k: 'spear', n: 25 }], pick: 2000, gold: 2600 },

  // ----- Snik -----
  { id: 'peace', z: 1, npc: 'snik', main: 5, lv: 35, after: 'tools', name: 'The Goblin Who Asked',
    say: 'Goblins did not want your mine. Goblins lived below, long time, quiet time. Then the stones woke and walked, and we ran up, and up was full of miners. Snik wants to stop fighting. But the little ones are hungry, and Krag wants only war. Feed them. Stop Krag. Then Snik tells you what is down there.',
    done: 'You asked for nothing first. Nobody does that. So here is truth. Miners opened a door that was shut for a reason, and stone things came out. Your crew ran down, not up. The scholar in the singing caves knows more.',
    need: [{ t: 'give', id: 'eat2', n: 30 }, { t: 'elite', k: 'krag', n: 1 }], pick: 4000, gold: 3200 },
  { id: 'pots', z: 1, npc: 'snik', lv: 36, after: 'peace', name: 'Goblin Pots',
    say: 'Goblins are very good at taking metal and very bad at making it. We want to make pots. Our own pots! Nobody can be angry about our own pots.',
    done: 'This is going to be the best pot. It will have two handles. Maybe three.',
    need: [{ t: 'give', id: 'bar2', n: 30 }], xp: { smith: 450 }, gold: 3200 },
  { id: 'soup', z: 1, npc: 'snik', lv: 45, after: 'peace', name: 'Taste of Home',
    say: 'Down below, before the stones walked, we ate mushroom stew every day. The little ones have never tasted it. Will you bring some up?',
    done: 'They are quiet. Goblins are never quiet. That is how you know it is good.',
    need: [{ t: 'give', id: 'eat3', n: 30 }], xp: { cook: 3000 }, gold: 3600 },

  // ----- Maelis -----
  { id: 'stones', z: 1, npc: 'maelis', main: 6, lv: 37, after: 'peace', name: 'Singing Stones',
    say: 'These crystals have hummed one note for a thousand years. In the spring they changed key. I need to hear three of them up close, a blue one, a violet one and a gold one, but there are trolls, and I am told they do not care for music.',
    done: 'Oh no. It is not a song at all. It is a lock. Three notes that held something asleep, and your miners cracked the middle one. We have to get deeper.',
    need: [{ t: 'find', x: 4830, y: 500, r: 90, pic: 'cry1', text: 'Listen to the blue crystal in the north' }, { t: 'find', x: 5080, y: 1690, r: 90, pic: 'cry2', text: 'Listen to the violet crystal in the south' }, { t: 'find', x: 5640, y: 1080, r: 90, pic: 'cry3', text: 'Listen to the gold crystal in the east' }, { t: 'kill', k: 'troll', n: 15 }], pick: 4400, gold: 3500 },
  { id: 'bridge', z: 1, npc: 'maelis', main: 7, lv: 40, after: 'stones', name: 'Bridge Breaker',
    say: 'The way to The Deep belongs to the troll king. The miners built three bridges down there, and he broke all three for fun. You will want Redsteel for this. I have watched him hit iron. It folds.',
    done: 'He is really gone? Then listen. No, not to me. Below us. Do you hear tapping? Three, then a pause, then three. That is not a crystal. That is a person.',
    need: [{ t: 'wear', m: 3 }, { t: 'kill', k: 'troll', n: 30 }, { t: 'elite', k: 'gorm', n: 1 }], pick: 5000, gold: 4000 },
  { id: 'light', z: 1, npc: 'maelis', main: 8, lv: 43, after: 'bridge', name: 'Last Light',
    say: 'Somebody has been hanging lanterns in The Deep, one after another, like a trail. Nobody wastes oil in the dark unless they want to be found. Follow them.',
    done: 'Corwin! He taught half of that crew how to hold a pick. If he is alive, the others may be too. Go back to him. He should not have to wait alone again.',
    need: [{ t: 'find', x: 5960, y: 860, r: 85, pic: 'lamp', text: 'Find the first lantern' }, { t: 'find', x: 6330, y: 520, r: 85, pic: 'lamp', text: 'Find the lantern in the north' }, { t: 'find', x: 6240, y: 1400, r: 85, pic: 'lamp', text: 'Find the lantern in the south' }, { t: 'find', x: 6190, y: 1060, r: 95, text: 'Find who hung them' }], pick: 4500, gold: 4200 },
  { id: 'notes', z: 1, npc: 'maelis', lv: 38, after: 'stones', name: 'Field Research',
    say: 'I would like to know what iron does to a crystal, at speed, from very far away. Arrows and spells, please. A lot of them. For science.',
    done: 'Fascinating. It turns out crystals do not like it at all.',
    need: [{ t: 'give', id: 'arr2', n: 150 }, { t: 'give', id: 'spl2', n: 150 }], xp: { craft: 700 }, gold: 3000 },
  { id: 'noise', z: 1, npc: 'maelis', lv: 39, after: 'stones', name: 'Quiet, Please',
    say: 'Trolls snore. You would not believe how much. I cannot hear my own crystals. I have asked them nicely, twice.',
    done: 'Bliss. I can hear my own pencil.',
    need: [{ t: 'kill', k: 'troll', n: 45 }], pick: 2600, gold: 3400 },

  // ----- Corwin -----
  { id: 'dug', z: 1, npc: 'corwin', main: 9, lv: 47, after: 'light', name: 'What They Dug Up',
    say: 'All twenty of us are still breathing, walled up in a side tunnel behind me. The golems cannot fit in, and we cannot get out. We broke a door we should have left alone, and they have been guarding the hole ever since. Thin them out, and bring us something hot. I will not leave until the last of them does.',
    done: 'They cried when they smelled that stew. Grown miners. I might have too. There is one golem left that matters. It sits in front of the shaft and it never sleeps.',
    need: [{ t: 'kill', k: 'golem', n: 40 }, { t: 'give', id: 'eat3', n: 20 }], pick: 6000, gold: 5000 },
  { id: 'kept', z: 1, npc: 'corwin', main: 10, lv: 50, after: 'dug', name: 'The Oath Kept',
    say: 'Do you know who sealed that shaft, long ago? A knight. He swore to stand guard here for as long as he lived. Then he got tired of the dark, and he walked away. They say he went to Greenwood and broke another oath there. You have met him, I think. Now it is your turn. The Shaft Warden is all that stands between my crew and the sky.',
    done: 'Go on, all of you. Up. Follow the lanterns. Listen to them, laughing like that. He made the same promise you did, and he left. You came all the way down. Brenna will want to count them herself. That door is open now. Whatever is asleep in there, we woke it, so it is ours to deal with. Go down when you are ready, and wear every bit of Redsteel you own.',
    need: [{ t: 'elite', k: 'warden', n: 1 }], pick: 12000, gold: 12000, items: [['oathmark', 1]] },
  { id: 'vein', z: 1, npc: 'corwin', lv: 44, after: 'light', name: 'The Last Vein',
    say: 'We were three days from the richest vein in these hills when it all went wrong. It is still there. I would hate for a golem to be the only one who ever saw it.',
    done: 'Look at the size of it. That is what we came down here for. It was worth seeing. It was not worth the price.',
    need: [{ t: 'gather', id: 'ore1', n: 250 }, { t: 'give', id: 'ore1', n: 120 }], xp: { mine: 16000 }, gold: 4000 },
  { id: 'crew', z: 1, npc: 'corwin', lv: 46, after: 'light', name: 'Steel for the Crew',
    say: 'If something gets into that tunnel, twenty people have one bent shovel between them. Make us a Redsteel sword. We will take turns.',
    done: 'Nobody here knows how to use it. But everybody sat up straighter when I showed them.',
    need: [{ t: 'give', id: 'Weapon:3', n: 1 }], xp: { smith: 600 }, gold: 5000 }
);
Object.assign(ELITES, {
  duskwing: { z: 1, k: 'bat', name: 'Duskwing', lv: 29, x: 1330, y: 470, hp: 3, pow: 1.7, size: 1.6, quest: 'dusk', where: 'on the northern trail of the Pine Slopes' },
  grubnik: { z: 1, k: 'gob', name: 'Chief Grubnik', lv: 34, x: 3290, y: 430, hp: 3.6, pow: 2.1, size: 1.45, quest: 'tools', where: 'on the northern trail in the Old Workings' },
  krag: { z: 1, k: 'spear', name: 'Krag', lv: 36, x: 3950, y: 1640, hp: 4.4, pow: 3.6, size: 1.45, quest: 'peace', where: 'east of Snik' },
  gorm: { z: 1, k: 'troll', name: 'King Gorm', lv: 42, x: 5560, y: 1390, hp: 2.8, pow: 2.1, size: 1.35, quest: 'bridge', where: 'where the rails end, south of the path' },
  warden: { z: 1, k: 'golem', name: 'The Shaft Warden', lv: 50, x: 7180, y: 900, hp: 3, pow: 2.1, size: 1.4, quest: 'kept', where: 'in front of the sealed shaft' }
});

// Everything the walking part needs to know about each land
const LANDS = [
  { name: 'Greenwood', tile: 'g', size: LAND, ways: TRAILS, ponds: PONDS, regions: REGIONS, levels: [0, 7, 13, 20], gate: GATE, dark: 0.2 },
  { name: 'Iron Hills', tile: 'i', size: [7596, 2016, 36, 7517, 128, 1908, 992], ways: IRON_TRAILS, ponds: IRON_PONDS, regions: [[0, 'Pine Slopes'], [2400, 'Old Workings'], [4150, 'Crystal Galleries'], [5850, 'The Deep']], levels: [25, 31, 37, 44], gate: [7330, 912], dark: 0 }
];
const ironAt = (x) => x < 2400 ? 0 : x < 4150 ? 1 : x < 5850 ? 2 : 3; // which of the four areas

Z.buildIron = function () {
  const r = rng(4127), far = (l, x, y, d) => l.every((q) => Math.hypot(q.x - x, (q.y - y) * 1.5) > d), dec = (pic, x, y, rad = 0) => this.deco.push({ pic, x, y, r: rad }), pick = (...a) => a[Math.floor(r() * a.length)];
  this.nodes = []; this.deco = []; this.drops = []; this.mobs = [];
  const finds = QUESTS.filter((q) => q.z).flatMap((q) => q.need.filter((n) => n.t === 'find')), people = Object.values(NPCS).filter((n) => n.z === 1), bosses = Object.values(ELITES).filter((e) => e.z === 1);
  const camp = (x, y, d) => people.some((n) => Math.hypot(n.x - x, (n.y - y) * 1.3) < d) || finds.some((n) => Math.hypot(n.x - x, (n.y - y) * 1.3) < Math.min(d, 110) * 0.75 || (Math.abs(n.x - x) < 66 && y > n.y && y < n.y + 115)), gate = (x, y, d) => Math.hypot(x - GATE[0], (y - GATE[1]) * 0.8) < d;
  const place = (type, x, y) => { const lo = 3 + Math.floor(x / WW * 5), n = lo + Math.floor(r() * 4); this.nodes.push({ type, x, y, kind: type === 'ore' ? 'ore' : 'log', tier: 1, left: n, full: n, back: 0, pic: type === 'ore' ? pick('iron1', 'iron2') : pick('pine1', 'pine2', 'pine3', 'pine2', 'pinef'), r: type === 'ore' ? 27 : 13, shake: 0 }); };
  // goblin camps: a tent, a banner and a small gang that fights together: [x, y, level, goblins, spearmen]
  const CAMPS = [[1480, 1330, 27, 2, 0], [2080, 640, 29, 2, 0], [1920, 1390, 29, 2, 0], [2560, 640, 31, 2, 0], [2700, 1480, 31, 1, 1], [3010, 860, 32, 2, 0], [2640, 1760, 32, 1, 1], [3080, 1760, 33, 2, 1], [2540, 280, 33, 2, 0], [2960, 270, 34, 1, 1], [3420, 640, 34, 2, 1], [3330, 1370, 34, 1, 1], [3700, 1290, 35, 2, 1], [3640, 320, 35, 1, 2], [3900, 760, 36, 2, 1], [4060, 1290, 36, 1, 1]];
  const inCamp = (x, y, d) => CAMPS.some((c) => Math.hypot(c[0] - x, (c[1] - y) * 1.3) < d);
  // the first ones, close to Brenna, so there is something to do right away
  for (const [t, x, y] of [['log', 300, 860], ['log', 420, 1120], ['log', 210, 1100], ['ore', 760, 850], ['ore', 840, 930], ['log', 560, 1170], ['ore', 690, 1210]]) place(t, x, y);
  for (const [t, gx, gy] of [['log', 820, 330], ['log', 330, 1420], ['ore', 1960, 330], ['ore', 1700, 1740], ['log', 1180, 1700], ['ore', 3400, 1770], ['ore', 3060, 520], ['ore', 5060, 240], ['ore', 5560, 1800], ['ore', 6700, 220], ['ore', 6960, 1720], ['ore', 4420, 300], ['ore', 7120, 520]]) for (let i = 0; i < 6; i++) { const x = gx + (i % 3 - 1) * 108 + r() * 24 - 12, y = clamp(gy + (i < 3 ? -40 : 40) + r() * 16 - 8, 165, WH - 130); if (pathDist(x, y) > 44 && !inPond(x, y, 36) && !camp(x, y, 100)) place(t, x, y); }
  let tries = 0; while (this.nodes.length < 370 && tries++ < 26000) {
    const x = 380 + r() * (WW - 700), y = 170 + r() * (WH - 305), a = ironAt(x), type = a === 0 && r() < (x < 1700 ? 0.78 : 0.5) ? 'log' : 'ore'; if (a > 0 && r() < 0.35) continue;
    if (camp(x, y, 112) || inCamp(x, y, 105) || gate(x, y, 190) || pathDist(x, y) < 54 || inPond(x, y, 36) || !far(this.nodes, x, y, 98)) continue; place(type, x, y);
  }
  // the edges: pines on the slopes, bare rock inside the hill
  const edge = (y0, dy) => { for (let x = -20; x < WW;) { const in_ = x + (r() - 0.5) * 500 > 2250, y = y0 + r() * dy; if (in_) { dec(x > 3900 ? pick('dst1', 'dst2') : pick('crag1', 'crag2', 'dst2'), x, y); dec(x > 3900 ? 'dst1' : 'crag1', x + 40, y0 - (y0 < 300 ? 44 : -46) + r() * 14); x += 62 + r() * 22; } else { dec(pick('pine1', 'pine2', 'pine3'), x, y); dec('pine3', x + 22, y0 + (y0 < 300 ? -38 : 50) + r() * 18); x += 46 + r() * 20; } } };
  edge(80, 32); edge(WH - 34, 26); for (let y = 130; y < WH - 20; y += 48) { if (y < STARTY - 60 || y > STARTY + 74) dec('pine3', -14 + r() * 24, y); dec('dst1', WW - 24 + r() * 24, y); }
  // loose things: big rocks on the slopes, spikes, crystals and mushrooms further in
  const free = (x, y, m) => !camp(x, y, 110) && !inCamp(x, y, 96) && !gate(x, y, 170) && pathDist(x, y) > 40 + m && !inPond(x, y, 20 + m) && far(this.nodes, x, y, 62 + m) && far(this.deco.filter((d) => d.r), x, y, 60 + m) && !bosses.some((e) => Math.hypot(e.x - x, e.y - y) < 110);
  const some = (n, x0, x1, pics, rad) => { let k = 0, t = 0; while (k < n && t++ < n * 40) { const x = x0 + r() * (x1 - x0), y = 165 + r() * (WH - 300); if (!free(x, y, rad)) continue; dec(pick(...pics), x, y, rad); k++; } };
  some(16, 700, 2500, ['crag2'], 34); some(12, 2350, 4300, ['crag1', 'dst2'], 40); some(26, 3000, 5900, ['spike1'], 20); some(14, 2500, 4200, ['icart', 'bcart'], 28); some(10, 3700, 4500, ['cry1'], 32); some(44, 4300, 5900, ['cry1', 'cry2', 'cry3', 'cry1', 'cry2'], 32); some(9, 5800, 6500, ['cry2', 'cry3'], 32); some(16, 5700, 7300, ['dst1', 'dst2'], 40); some(36, 5700, 7300, ['spike2', 'spike1'], 20); some(40, 4000, 7300, ['mush'], 0); some(20, 2300, 7000, ['rubble'], 0);
  // the miners' own work: beams over the way in, lamps along the rails
  dec('beams', 2440, 1052); dec('beams', 2860, 1186); dec('beams', 3420, 1168); dec('beams', 3960, 1006); for (const [x, y] of [[2590, 1030], [3010, 1170], [3250, 1240], [3600, 1030], [4080, 890], [4760, 1130], [5240, 1130]]) dec('lamp', x, y);
  const by = (k, pic, dx, dy, rad = 0) => dec(pic, NPCS[k].x + dx, NPCS[k].y + dy, rad);
  by('brenna', 'tent', -104, -26, 40); by('brenna', 'crates', 62, -18, 18); by('brenna', 'icart', 146, -20, 28); by('brenna', 'logs', -30, -58, 20); if (qDone('props')) by('brenna', 'logs', 20, -66, 20);
  by('pip', 'crates', -52, -14, 18); by('pip', 'rubble', 50, 16); if (qDone('tools')) by('pip', 'icart', 76, -34, 28); by('snik', 'tent', -92, -22, 40); by('snik', 'totem', 52, -10, 8); by('snik', 'tent', 124, -40, 40); by('maelis', 'cry1', -84, -14, 32); by('maelis', 'crates', 58, -12, 18); by('maelis', 'cry2', 118, -46, 32); by('corwin', 'lamp', 34, -6); by('corwin', 'bcart', -78, -16, 28); by('corwin', 'rubble', 74, 10);
  for (const [x, y] of [[160, 940], [2270, 945], [4140, 872], [5800, 1000]]) dec('sign', x, y); dec(dunOpen(1) ? 'shaft2' : 'shaft', GATE[0], GATE[1]); dec('lamp', GATE[0] - 96, GATE[1] + 16); dec('lamp', GATE[0] + 90, GATE[1] + 16);
  // monsters
  const add = (k, x, y, lv, grp) => { const m = this.mob(k, x, y, lv); if (grp) m.grp = grp; this.mobs.push(m); };
  CAMPS.forEach(([x, y, lv, a, b], i) => { dec('tent', x, y - 26, 40); dec('totem', x + 66, y - 14, 8); if (i % 3 === 0) dec('tent', x - 96, y - 6, 40); for (let j = 0; j < a + b; j++) add(j < a ? 'gob' : 'spear', x + [-44, 44, 0][j], y + [44, 48, 78][j], lv + (j === 2 ? 1 : 0), 'camp' + i); });
  const solid = this.deco.filter((d) => d.r); const spawn = (k, n, x0, x1, l0, l1, gap = 170) => { for (let i = 0; i < n; i++) { let x, y, t = 0; do { x = x0 + (x1 - x0) * ((i + r()) / n); y = 180 + r() * (WH - 320); } while ((inPond(x, y, 40) || camp(x, y, 215) || inCamp(x, y, 190) || gate(x, y, 150) || !far(this.mobs, x, y, gap) || !far(this.nodes, x, y, 52) || !far(solid, x, y, 66)) && t++ < 200); if (t < 200) add(k, x, y, Math.round(l0 + (l1 - l0) * clamp((x - x0) / (x1 - x0), 0, 1))); } };
  spawn('bat', 40, 760, 2420, 25, 30, 150); spawn('bat', 8, 2500, 4100, 31, 35); spawn('troll', 40, 4270, 5820, 37, 43); spawn('bat', 8, 4300, 5800, 37, 41); spawn('golem', 38, 5960, 7230, 44, 50);
  for (const k in ELITES) this.addElite(k); this.placeChests(); this.sortStrips();
};
