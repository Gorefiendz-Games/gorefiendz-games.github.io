'use strict';
// ---------- Greenwood's people and their quests ----------
const NPCS = {
  bram: { name: 'Bram', job: 'Old woodsman', x: 455, y: 700, pic: 0, where: 'near the entrance', hi: 'Mind the boars, friend. They were never this angry before.', idle: 'Good to see you in one piece. Keep that axe sharp.' },
  tilda: { name: 'Tilda', job: 'Miner', x: 905, y: 352, pic: 1, where: 'at the northern mine', hi: 'If you are here to work, grab a pickaxe. If not, mind the holes.', idle: 'Rocks do not argue. That is why I like them.' },
  wren: { name: 'Wren', job: 'Huntress', x: 2010, y: 356, pic: 2, where: 'in the north of the Middle', hi: 'Stop there. You walk louder than a bear. What do you want?', idle: 'The wind has changed. The forest is calmer where you have been.' },
  orla: { name: 'Orla', job: 'Forest hermit', x: 3440, y: 1146, pic: 3, where: 'in the south of the Deep', hi: 'Ah, a visitor. The mushrooms said someone would come. They are usually wrong.', idle: 'Sit, if you like. The spiders do not come near my staff.' },
  aldric: { name: 'Sir Aldric', job: 'Last gatekeeper', x: 4690, y: 688, pic: 4, where: 'by the old gate at the Far edge', hi: 'Halt. Nobody passes this gate while I still stand.', idle: 'Thirty years I have kept this watch. It is good to share it.' }
};
// need types: give (hand over items), gather (collect after accepting), kill, elite (one special monster), make (craft at the Forge), wear (gear equipped), find (a place)
// Quest XP is worth 10 to 30 minutes of training for a side quest, about 45 for a main quest and 2 hours for the last one, so it never skips you ahead.
// xp: skill XP. pick: combat XP for a skill the player chooses. after: a quest that must be finished first
const QUESTS = [
  { id: 'fence', npc: 'bram', main: 1, lv: 2, name: 'The Broken Fence',
    say: 'Forty years I have lived in these woods, and never once did a boar charge my fence. Last night they broke it to splinters. Bring me good oak, and thin out the ones hanging around, would you?',
    done: 'Solid work. But look at their eyes when they come at you. That is not hunger. Something is wrong in this forest.',
    need: [{ t: 'give', id: 'log0', n: 40 }, { t: 'kill', k: 'boar', n: 5 }], pick: 150, gold: 60, items: [['potion', 2]] },
  { id: 'tusker', npc: 'bram', main: 2, lv: 4, after: 'fence', name: 'Old Tusker',
    say: 'There is one behind it all. Old Tusker, big as a cart and mean as winter. He has something stuck in his hide that glows at night. Thin out his herd, then bring him down. Wear some copper first. I mean it.',
    done: 'A piece of carved stone, still warm. I have seen this mark before, on the old gate at the far edge of Greenwood. That gate was sealed for a reason. Keep this safe, and go and see Tilda at the mine up north.',
    need: [{ t: 'kill', k: 'boar', n: 30 }, { t: 'elite', k: 'tusker', n: 1 }], pick: 450, gold: 150, seal: 1 },
  { id: 'mine', npc: 'tilda', main: 3, lv: 6, after: 'tusker', name: 'The Overrun Mine',
    say: 'Bram sent you? Good. My diggers ran off when the boars moved in. I need this place cleared, and I need ore moving again. Show me you can do both and I will tell you what we dug up.',
    done: 'Right. We found a wall under the hill, covered in the same marks as your stone. It says the seal had four pieces. Somebody broke it on purpose.',
    need: [{ t: 'kill', k: 'boar', n: 25 }, { t: 'gather', id: 'ore0', n: 100 }, { t: 'give', id: 'ore0', n: 60 }], pick: 900, xp: { mine: 1500 }, gold: 300 },
  { id: 'ready', npc: 'tilda', main: 4, lv: 8, after: 'mine', name: 'Ready for Wolves',
    say: 'The next piece is deeper in, and the wolves own that part of the forest. Nobody walks in there wearing cloth. Put on a full set of copper, shield and all, and prove it holds up.',
    done: 'You will do. A huntress called Wren tracks those wolves. If anyone has seen the second piece, she has. Find her once you are strong enough. And do not die, I hate paperwork.',
    need: [{ t: 'wear' }, { t: 'kill', k: 'wolf', n: 10 }], pick: 1000, gold: 500 },
  { id: 'winter', npc: 'bram', lv: 2, after: 'fence', name: 'Winter Wood',
    say: 'My back is not what it was, and winter does not wait. Fill my woodpile and I will see you right.',
    done: 'That will keep an old man warm. You swing an axe better than I did at your age. Do not tell anyone I said so.',
    need: [{ t: 'gather', id: 'log0', n: 120 }, { t: 'give', id: 'log0', n: 80 }], xp: { wood: 1500 }, gold: 150 },
  { id: 'axe', npc: 'bram', lv: 4, after: 'fence', name: 'A Decent Axe',
    say: 'My axe is older than you are. Make me a copper one at your Forge. I would do it myself, but the hammer and I are no longer friends.',
    done: 'Now that is an edge. Balanced, too. You have a smith\'s hands.',
    need: [{ t: 'give', id: 'Axe:0', n: 1 }], xp: { smith: 100, wood: 1000 }, gold: 200 },
  { id: 'grove', npc: 'bram', lv: 6, after: 'tusker', name: 'The Quiet Grove',
    say: 'Far to the south-west there is a grove my wife planted. I cannot walk that far any more. See if it still stands, and clear out the old wood so the young trees can breathe.',
    done: 'Still standing. She would have liked you. Thank you, truly.',
    need: [{ t: 'find', x: 330, y: 1240, r: 170, text: 'Find the grove in the far south-west' }, { t: 'gather', id: 'log0', n: 60 }], xp: { wood: 2500 }, pick: 200, gold: 250 },
  { id: 'cart', npc: 'tilda', lv: 6, after: 'tusker', name: 'The Missing Cart',
    say: 'One of my diggers dropped a full cart of ore and ran. He says it is somewhere south, past the big pond. Find it, and bring me oak to mend the wheels.',
    done: 'Half the ore is still in it! You are more useful than he ever was.',
    need: [{ t: 'find', x: 1290, y: 1300, r: 90, text: 'Find the lost cart, south of the big pond' }, { t: 'give', id: 'log0', n: 30 }], xp: { mine: 2500 }, gold: 250, items: [['ore0', 20]] },
  { id: 'bars', npc: 'tilda', lv: 8, after: 'mine', name: 'Bars for the Road',
    say: 'I have a buyer who wants bars, not rocks, and my smelter ran off with my diggers. Twenty copper bars. I pay better than any shop.',
    done: 'Clean, no cracks. I could sell these twice.',
    need: [{ t: 'give', id: 'bar0', n: 20 }], xp: { smith: 250 }, gold: 450 },
  { id: 'wolves', npc: 'tilda', lv: 10, after: 'ready', name: 'Wolf Trouble',
    say: 'The wolves are coming closer to the mine every night. Push them back. Bring me the pelts and fangs too, the diggers will want proof before they come back.',
    done: 'That is a lot of wolf. The diggers start again tomorrow. Greenwood owes you one.',
    need: [{ t: 'kill', k: 'wolf', n: 30 }, { t: 'give', id: 'pelt', n: 10 }, { t: 'give', id: 'fang', n: 10 }], pick: 700, gold: 600 },

  // ----- Wren -----
  { id: 'trail', npc: 'wren', main: 5, lv: 11, after: 'ready', name: 'The Hunter\'s Trail',
    say: 'Tilda sent you? Then you can fight. I have tracked these wolves for years and I have never seen them move like this. They walk in lines, like soldiers. Something leads them. Find their tracks for me, and thin out the pack.',
    done: 'As I feared. All the tracks lead to one den. Greyfang. I put an arrow in him last spring, and it did not even slow him down.',
    need: [{ t: 'find', x: 1750, y: 1130, r: 80, pic: 'tracks', text: 'Find wolf tracks in the south' }, { t: 'find', x: 2560, y: 820, r: 80, pic: 'tracks', text: 'Find wolf tracks to the east' }, { t: 'kill', k: 'wolf', n: 40 }], pick: 1200, gold: 700 },
  { id: 'greyfang', npc: 'wren', main: 6, lv: 14, after: 'trail', name: 'Greyfang',
    say: 'You are ready. Greyfang dens near the southern trail. He carries one of your stones, I have seen it shine between his teeth. Bring potions. If it goes badly, run. There is no shame in it.',
    done: 'You did it. The pack has scattered already, just wolves again. That is two pieces. The third is in the Deep, where the spiders are. Look for Orla. She is strange, but she knows more than anyone about that gate.',
    need: [{ t: 'kill', k: 'wolf', n: 20 }, { t: 'elite', k: 'greyfang', n: 1 }], pick: 1350, gold: 900, seal: 2 },
  { id: 'arrows', npc: 'wren', lv: 11, after: 'ready', name: 'Straight Arrows',
    say: 'A good arrow needs straight oak and a bit of bone. I am out of both, and out of patience. Help me fill my quiver?',
    done: 'Straight as a promise. I will make every one of them count.',
    need: [{ t: 'give', id: 'log0', n: 60 }, { t: 'give', id: 'bones', n: 15 }], xp: { wood: 3500 }, gold: 350 },
  { id: 'pelts', npc: 'wren', lv: 12, after: 'trail', name: 'Winter Coats',
    say: 'There are families in the hills with nothing warm to wear. Fifteen good pelts would see them through to spring.',
    done: 'I will take these up tonight. You will not hear them thank you, but they will.',
    need: [{ t: 'give', id: 'pelt', n: 15 }], pick: 600, gold: 500 },
  { id: 'heads', npc: 'wren', lv: 13, after: 'trail', name: 'Copper Heads',
    say: 'Bone tips snap on a wolf that size. I want copper. Thirty bars will make enough heads to last me years.',
    done: 'Listen to that ring. Good metal. You know what you are doing at that Forge.',
    need: [{ t: 'give', id: 'bar0', n: 30 }], xp: { smith: 350 }, gold: 800 },

  // ----- Orla -----
  { id: 'web', npc: 'orla', main: 7, lv: 17, after: 'greyfang', name: 'What the Web Holds',
    say: 'Two pieces already! Then listen. The seal was broken from this side, by somebody who wanted what is behind it. The spiders dragged the third piece into their nests and grew fat on its power. Burn out the nests, dear, and mind their mother.',
    done: 'Oh, that is the one. Feel how it hums? Three pieces. But you cannot carry the last one dressed like that. The dark would go straight through you.',
    need: [{ t: 'find', x: 2990, y: 1290, r: 85, pic: 'nest', text: 'Destroy the southern spider nest' }, { t: 'find', x: 3620, y: 520, r: 85, pic: 'nest', text: 'Destroy the northern spider nest' }, { t: 'kill', k: 'spider', n: 40 }, { t: 'elite', k: 'broodmother', n: 1 }], pick: 1500, gold: 1200, seal: 3 },
  { id: 'proof', npc: 'orla', main: 8, lv: 20, after: 'web', name: 'Proof Against the Dark',
    say: 'Bone and copper, melted together. The old gatekeepers wore nothing else. The bone remembers being alive, you see, and the dark does not like that. Wear a full set of Hardened Copper, and bring me five spare bars for a charm.',
    done: 'There. Now you look like one of them. Go to the far edge and find Sir Aldric. He is the last of the gatekeepers, and he has been alone a long time. Be kind to him.',
    need: [{ t: 'wear', m: 1 }, { t: 'give', id: 'bar1', n: 5 }], pick: 1700, gold: 1500 },
  { id: 'herbs', npc: 'orla', lv: 16, after: 'greyfang', name: 'Bitter Herbs',
    say: 'My knees, dear. There is a purple flower that helps, but it only grows in three places, and all of them have spiders. Naturally.',
    done: 'Lovely. They taste terrible. Here, I made you something from the leftovers.',
    need: [{ t: 'find', x: 2700, y: 330, r: 75, pic: 'herb', text: 'Pick herbs on the northern trail' }, { t: 'find', x: 3290, y: 780, r: 75, pic: 'herb', text: 'Pick herbs south of the main path' }, { t: 'find', x: 3740, y: 1320, r: 75, pic: 'herb', text: 'Pick herbs in the far south' }], pick: 700, gold: 500, items: [['big', 3]] },
  { id: 'broth', npc: 'orla', lv: 18, after: 'web', name: 'Bone Broth',
    say: 'Forty bones and a very big pot. Do not make that face. It keeps the dark out, and it is quite nice with onion.',
    done: 'Perfect. You will smell it cooking from the bridge. There is no bridge, but you will smell it.',
    need: [{ t: 'give', id: 'bones', n: 40 }, { t: 'give', id: 'log0', n: 40 }], pick: 700, xp: { cook: 1500 }, gold: 700, items: [['big', 2]] },
  { id: 'shield', npc: 'orla', lv: 19, after: 'web', name: 'Something Sturdy',
    say: 'My door blew off. I want a Hardened Copper shield to put in its place. It is the right size, and if a bear knocks, I want it to regret it.',
    done: 'It even has a handle! What a clever door.',
    need: [{ t: 'give', id: 'Shield:1', n: 1 }], xp: { smith: 300 }, gold: 1500 },

  // ----- Sir Aldric -----
  { id: 'last', npc: 'aldric', main: 9, lv: 22, after: 'proof', name: 'The Last Piece',
    say: 'Bone-copper. I have not seen that armor in thirty years. So Orla lives, and the seal can be mended. The last piece lies with Stonehide, the great bear. I was young when I first fought him. I am not young now. Will you finish it for me?',
    done: 'Four pieces. I had stopped believing I would see it. Then only one thing remains, and I am sorry to ask it of you.',
    need: [{ t: 'kill', k: 'bear', n: 40 }, { t: 'elite', k: 'stonehide', n: 1 }], pick: 1800, gold: 2000, seal: 4 },
  { id: 'guardian', npc: 'aldric', main: 10, lv: 25, after: 'last', name: 'The Guardian',
    say: 'The Ancient Stag guarded this forest long before any gate was built. The dark took him first, because he stood closest to it. He will not know you. Break its hold on him. Do not fear, he cannot die, not truly. But he can be freed.',
    done: 'Did you see his eyes at the end? Clear as morning. The seal is whole, and it answers to you now. The gate is open. What waits below is no longer our secret, it is your fight. Greenwood will not forget your name.',
    need: [{ t: 'elite', k: 'guardian', n: 1 }], pick: 5000, gold: 5000, items: [['pendant', 1]] },
  { id: 'watch', npc: 'aldric', lv: 21, after: 'proof', name: 'The Long Watch',
    say: 'The nights are cold at the edge of the world. A big fire keeps the bears back, and it keeps me from talking to the gate. A hundred oak logs would last me the month.',
    done: 'Warm hands. I had forgotten. Thank you, friend.',
    need: [{ t: 'give', id: 'log0', n: 100 }, { t: 'gather', id: 'log0', n: 150 }], xp: { wood: 5000 }, gold: 900 },
  { id: 'blade', npc: 'aldric', lv: 23, after: 'last', name: 'A Knight\'s Blade',
    say: 'My sword has more rust than edge. Forge me one in Hardened Copper, and I can hold this post another thirty years.',
    done: 'Balanced like the old ones. The smith who made my first sword would shake your hand.',
    need: [{ t: 'give', id: 'Weapon:1', n: 1 }], xp: { smith: 350 }, gold: 1800 },
  { id: 'bears', npc: 'aldric', lv: 24, after: 'last', name: 'Bear Country',
    say: 'With Stonehide gone, the other bears are fighting over his ground. Settle it for them, before they come looking for the gate.',
    done: 'Quiet at last. You can hear the wind in the stones again.',
    need: [{ t: 'kill', k: 'bear', n: 30 }], pick: 1200, gold: 1500 }
];
const ELITES = {
  tusker: { k: 'boar', name: 'Old Tusker', lv: 6, x: 1420, y: 1060, hp: 2.2, size: 1.45, quest: 'tusker', where: 'south of the big pond' },
  greyfang: { k: 'wolf', name: 'Greyfang', lv: 14, x: 2280, y: 1040, hp: 2.4, size: 1.45, quest: 'greyfang', where: 'by the southern trail' },
  broodmother: { k: 'spider', name: 'The Broodmother', lv: 19, x: 3760, y: 480, hp: 2.3, size: 1.5, quest: 'web', where: 'near the northern nest' },
  stonehide: { k: 'bear', name: 'Stonehide', lv: 23, x: 4420, y: 1080, hp: 2, size: 1.35, quest: 'last', where: 'on the south-east trail' },
  guardian: { k: 'stag', name: 'The Ancient Stag', lv: 25, x: 4600, y: 420, hp: 2.6, size: 1.4, quest: 'guardian', where: 'north of the gate' }
};
for (const k in NPCS) { NPCS[k].x = Math.round(NPCS[k].x * BX); NPCS[k].y = Math.round(NPCS[k].y * BY); }
for (const k in ELITES) { ELITES[k].x = Math.round(ELITES[k].x * BX); ELITES[k].y = Math.round(ELITES[k].y * BY); }
QUESTS.forEach((q) => q.need.forEach((n) => { if (n.t === 'find') { n.x = Math.round(n.x * BX); n.y = Math.round(n.y * BY); } }));

const WEAR_SET = ['Head', 'Chest', 'Legs', 'Hands', 'Boots', 'Weapon', 'Shield'];
const quest = (id) => QUESTS.find((q) => q.id === id);
const qDone = (id) => S.q.done.includes(id), qOn = (id) => !!S.q.on[id];

function needHave(q, i) { // how far along one part of a quest is
  const n = q.need[i];
  if (n.t === 'give') return Math.min(n.n, count(n.id));
  if (n.t === 'wear') return WEAR_SET.map((s) => S.eq[s === 'Shield' && twoHands() ? 'Weapon' : s]).filter((s) => s && toolLike(s) && item(s).tier >= (n.m || 0)).length;
  return Math.min(n.n || 1, (S.q.on[q.id] || [])[i] || 0);
}
const toolLike = (id) => /:(\d+|g|c)$/.test(id); // metal gear, not cloth or wood
const needMax = (n) => n.t === 'wear' ? WEAR_SET.length : n.n || 1;
function plural(id, n) { const s = item(id).name; return n === 1 || /s$|ore$/.test(s) ? s : s + 's'; }
function needLabel(n) {
  if (n.t === 'give') return 'Bring ' + n.n + ' ' + plural(n.id, n.n).toLowerCase();
  if (n.t === 'gather') return (n.id.startsWith('ore') ? 'Mine ' : 'Chop ') + n.n + ' ' + item(n.id).name.toLowerCase();
  if (n.t === 'kill') return 'Defeat ' + n.n + ' ' + { boar: 'boars', wolf: 'wolves', spider: 'spiders', bear: 'bears', bat: 'cave bats', gob: 'goblins', spear: 'goblin spearmen', troll: 'cave trolls', golem: 'rock golems' }[n.k];
  if (n.t === 'elite') return (n.k === 'guardian' ? 'Free ' : 'Defeat ') + ELITES[n.k].name + ' (' + ELITES[n.k].where + ')';
  if (n.t === 'wear') return 'Wear a full ' + (n.m ? METALS[n.m] : 'copper') + ' set' + (n.m ? '' : ' or better');
  return n.text;
}
const needOk = (q, i) => needHave(q, i) >= needMax(q.need[i]);
const qReady = (q) => qOn(q.id) && q.need.every((n, i) => needOk(q, i));
const qNear = (q) => !q.z || zoneOpen(q.z); // quests of a land you cannot enter yet stay hidden
const qOpen = (q) => qNear(q) && !qDone(q.id) && !qOn(q.id) && (!q.after || qDone(q.after)) && combatLevel(S) >= q.lv; // can be accepted now
const qLater = (q) => qNear(q) && !qDone(q.id) && !qOn(q.id) && (!q.after || qDone(q.after)) && combatLevel(S) < q.lv; // next, but the player is too low
const npcMark = (k) => { const l = QUESTS.filter((q) => q.npc === k); return l.some(qReady) ? '?' : l.some(qOpen) ? '!' : l.some((q) => qOn(q.id)) ? '...' : ''; };

function questEvent(t, key, n = 1) { // called by the game when something happens
  let hit = false;
  for (const id in S.q.on) { const q = quest(id); if (!q) continue; const was = qReady(q); q.need.forEach((d, i) => { if (d.t === t && (d.k || d.id) === key && S.q.on[id][i] < d.n) { S.q.on[id][i] = Math.min(d.n, S.q.on[id][i] + n); hit = true; } }); if (!was && qReady(q)) ui.toast('Quest ready: go back to ' + NPCS[q.npc].name); }
  return hit;
}
function questFind(x, y) {
  for (const id in S.q.on) { const q = quest(id); if (q && (q.z || 0) === Z.zone) q.need.forEach((d, i) => { if (d.t === 'find' && !S.q.on[id][i] && Math.hypot(x - d.x, y - d.y) < d.r) { S.q.on[id][i] = 1; ui.toast(qReady(q) ? 'Found it! Go back to ' + NPCS[q.npc].name : 'Found it!'); ui.hudBuild(); } }); }
}
function acceptQuest(id) { const q = quest(id); if (!q || !qOpen(q)) return false; S.q.on[id] = q.need.map(() => 0); Z.people = null; return true; }
function finishQuest(id, skill) {
  const q = quest(id); if (!q || !qReady(q) || (q.pick && !TRAIN.includes(skill))) return null;
  const extra = (q.items || []).filter(([i, n]) => room(S.bag, S.bagSize, i) < n && !q.need.some((d) => d.t === 'give'));
  if (extra.length) return 'Make some room in your bag first';
  q.need.forEach((d) => { if (d.t === 'give') take(d.id, d.n); });
  delete S.q.on[id]; S.q.done.push(id); Z.people = null; S.gold += q.gold || 0; if (q.seal) S.q.seal = q.seal;
  (q.items || []).forEach(([i, n]) => { const l = addTo('bag', i, n); if (l) addTo('bank', i, l); });
  for (const k in q.xp || {}) gainXp(k, q.xp[k]); if (q.pick) gainXp(skill, q.pick); return '';
}
function trackedQuest() { // the one shown on screen: ready first, then the main story
  const all = Object.keys(S.q.on).map(quest).filter(Boolean), here = all.filter((q) => (q.z || 0) === Z.zone), l = here.length ? here : all; return l.find(qReady) || l.find((q) => q.main) || l[0] || null;
}
function questLine() {
  const q = trackedQuest();
  if (q) { if (qReady(q)) return q.name + ': return to ' + NPCS[q.npc].name; const i = q.need.findIndex((n, j) => !needOk(q, j)), n = q.need[i]; return needLabel(n) + (needMax(n) > 1 ? ' (' + needHave(q, i) + '/' + needMax(n) + ')' : ''); }
  const here = (x) => qOpen(x) && (x.z || 0) === Z.zone, o = QUESTS.find((x) => x.main && here(x)) || QUESTS.find(here) || QUESTS.find((x) => x.main && qOpen(x)) || QUESTS.find(qOpen); if (o) return 'Talk to ' + NPCS[o.npc].name + ' ' + NPCS[o.npc].where + ((o.z || 0) === Z.zone ? '' : ', ' + ZONES[o.z || 0][0]);
  const w = QUESTS.find(qLater); return w ? 'Next quest at combat level ' + Math.min(...QUESTS.filter(qLater).map((x) => x.lv)) : Object.keys(S.q.on).length ? '' : !S.dun.clears ? 'The gate is open. Enter the dungeon' : dunOpen(1) && !S.dun2.clears ? 'The shaft is open. Enter the dungeon' : '';
}
const rewardText = (q) => [...(q.pick ? [num(q.pick) + ' XP for a combat skill you pick'] : []), ...Object.entries(q.xp || {}).map(([k, n]) => num(n) + ' ' + skillName(k) + ' XP'), ...(q.gold ? [num(q.gold) + ' gold'] : []), ...(q.items || []).map(([i, n]) => n + ' ' + plural(i, n)), ...(q.seal ? ['A piece of the seal'] : [])];

// Rare finds: finished gear, so fighters do not have to craft. Chance per monster defeated
function rareDrop(m) {
  const lucky = 1 + 0.2 * rank(26), slots = SMITH_ORDER, any = () => slots[Math.floor(Math.random() * slots.length)];
  if (m.d.zone) { if (Math.random() < (m.lv >= 37 ? 1 / 500 : 0) * lucky) return any() + ':3'; return Math.random() < 1 / 260 * lucky ? any() + ':2' : null; }
  if (Math.random() < (m.lv >= 13 ? 1 / 500 : 0) * lucky || (m.rare && Math.random() < 0.2 * lucky)) return any() + ':1';
  if (Math.random() < 1 / 220 * lucky) return any() + ':0'; return null;
}
