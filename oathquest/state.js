'use strict';
// ---------- The one shared save, and every rule that changes it. ----------
const SAVE_KEY = 'rpgbase1';
const now = () => Date.now();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function freshState(sex) {
  return {
    v: 1, sex, name: '', claimed: 0, look: 0, season: '', vids: { day: '' }, cheated: 0, renames: 0, rules: 0, gold: 0, hp: 9999, place: 'base', t: now(),
    sk: { mine: [1, 0], wood: [1, 0], smith: [1, 0], prec: [1, 0], might: [1, 0], guard: [1, 0], vit: [1, 0], cook: [1, 0], arch: [1, 0], sorc: [1, 0], craft: [1, 0], alch: [1, 0] },
    bagSize: BAG_START, roomy: 1, bag: [['potion', 2]], bank: [],
    eq: { Chest: 'Chest:s', Legs: 'Legs:s', Boots: 'Boots:s', Hands: 'Hands:s', Weapon: 'Weapon:w', Pickaxe: 'Pickaxe:w', Axe: 'Axe:w' },
    b: { town: 1, forge: 1, bank: 1, hall: 1, cook: 1, work: 1 }, up: null,
    q: { done: [], on: {}, seal: 0 }, dun: { runs: 0, clears: 0, best: 0, got: {} }, dun2: { runs: 0, clears: 0, best: 0, got: {} }, train: 'might', smelt: [null, null], smith: [null, null], cook: [null, null], arrow: [null, null], spell: [null, null], alch: [null, null], pots2: 1, brew: { power: 0, skin: 0, fortune: 0 }, ammo: { arr: null, spl: null }, tal: {}, spec: [null, null],
    feats: {}, stat: { trips: 0, kills: 0, log0: 0, ore0: 0, bars: 0, made: [], far: 0, k: {}, above: 0, close: 0, falls: 0, rare: 0, chests: 0, goldChests: 0, cooked: 0, burnt: 0, ammo: 0, arch: 0, sorc: 0, gold: 0, purse: 0 }
  };
}
let S = null, memorySave = null;

// ---------- The Forge only works while the game is open and on screen ----------
let beat = Date.now(); // the last moment the game was open
const JOB_LISTS = ['smelt', 'smith', 'cook', 'arrow', 'spell', 'alch'];
function pauseForge(ms) {
  if (!S || ms <= 0 || member()) return; // Guild members: time away counts as work
  JOB_LISTS.flatMap((k) => S[k]).forEach((j) => { if (j) j.start += ms; });
}
function heartbeat() { if (document.hidden) return; const t = now(), gap = t - beat; if (gap > 4000) pauseForge(gap); beat = t; }

function save() {
  if (!S) return;
  S.t = document.hidden ? beat : now();
  memorySave = JSON.stringify(S);
  try { localStorage.setItem(SAVE_KEY, memorySave); } catch (e) { /* no storage here: the game still plays */ }
}
function load() {
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { raw = null; }
  if (!raw) return false;
  try {
    const d = JSON.parse(raw), f = freshState(d.sex || 'm');
    S = Object.assign(f, d, { stat: Object.assign(f.stat, d.stat), sk: Object.assign(f.sk, d.sk), b: Object.assign(f.b, d.b) });
    S.smelt = S.smelt.map((j) => (j && !j.each ? { m: j.m, n: j.n, all: j.n, each: Math.max(1, j.total / j.n), start: j.end - j.total * 1000 } : j)); // saves from the first version
    S.smith = S.smith.map((j) => (j && !j.each ? { m: j.m, slot: j.slot, n: 1, all: 1, each: Math.max(1, j.total), start: j.end - j.total * 1000 } : j)); // from when the anvil made one piece at a time
    if (!S.ammo || Array.isArray(S.ammo)) S.ammo = { arr: null, spl: null, ...(S.ammo ? { [S.ammo[0].slice(0, 3)]: S.ammo } : {}) }; // from when there was one spot for both
    if (!d.roomy) S.bagSize = Math.min(35, (d.bagSize || 10) + 10); // bags used to start at 10 slots
    for (const k in S.sk) { const q = S.sk[k]; while (q[0] < MAX_SKILL && q[1] >= xpNeed(q[0], k)) { q[1] -= xpNeed(q[0], k); q[0]++; } } // XP saved up past an older max level
    if (!d.pots2) { // from before each land had two potions: no more Swift tonic (paid back) or Renewal, and the recipes changed places
      for (const l of [S.bag, S.bank]) l.forEach((q, i) => { if (q && q[0] === 'tonic') { S.gold += 60 * q[1]; q[0] = ''; } else if (q && q[0] === 'renew') q[0] = 'power'; });
      S.bag = S.bag.filter((q) => !q || q[0]); S.bank = S.bank.filter((q) => !q || q[0]);
      delete S.brew.renew; S.alch.forEach((j) => { if (j) j.m = [0, 1, 3, 2, 1, 5, 7, 4, 6][j.m]; });
    }
    S.pots2 = 1; beat = now(); pauseForge(beat - S.t);
    return true;
  } catch (e) { return false; }
}
function wipe() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* nothing saved */ } S = null; }

// ---------- Items ----------
const gearVal = (b, t) => Math.round(b * (1 + 0.6 * t)), bowVal = (t) => Math.ceil(gearVal(5, t) * 0.6); // a bow or staff has 60% of a sword's damage, its arrow or spell brings the rest
function item(id) {
  const s = S ? S.sex : 'm';
  if (GOODS[id]) { const g = GOODS[id]; return { id, name: g[0], sheet: potHeal(id) ? 'food' : 'goods', x: g[1], y: potHeal(id) ? 2 : 0, type: g[2], sell: g[3], note: g[4], cap: g[2] === 'Potion' ? 5 : g[2] === 'Loot' ? 20 : 1, bankCap: g[2] === 'Potion' ? 20 : g[2] === 'Loot' ? 100 : 1, slot: g[2] === 'Necklace' ? 'Necklace' : null, stat: g[2] === 'Necklace' ? 'Health' : null, val: { pendant: 40, oathmark: 90 }[id] || 10 }; }
  const k = id.slice(0, 3), n = +id.slice(3);
  if (k === 'ore') return { id, name: ORES[n], sheet: 'start', x: 12 + n, y: 0, type: 'Resource', sell: SELL_ORE[n], cap: 20, bankCap: 100, note: 'Smelt it at the Forge.' };
  if (k === 'log') return { id, name: WOODS[n] + ' logs', sheet: 'goods', x: 1 + n, y: 0, type: 'Resource', sell: SELL_LOG[n], cap: 20, bankCap: 100, note: 'Fuel for the Forge, and used for buildings, shields and handles.' };
  if (k === 'raw') return { id, name: FOODS[n][0], sheet: 'food', x: n, y: 0, type: 'Resource', sell: SELL_RAW[n], cap: 20, bankCap: 100, note: 'Cook it at the Cookhouse before you can eat it.' };
  if (k === 'eat') return { id, name: FOODS[n][1], sheet: 'food', x: n, y: 1, type: 'Food', sell: SELL_FOOD[n], cap: 20, bankCap: 100, note: 'Heals ' + FOODS[n][2] + ' health at once.' };
  if (k === 'bar') return { id, name: METALS[n] + ' bar', sheet: 'metal', x: 0, y: n, type: 'Resource', sell: SELL_BAR[n], cap: 20, bankCap: 100, note: 'Used for gear and buildings.' };
  const z = Math.floor(n / 2), many = (o) => Object.assign({ id, sheet: 'arms', type: 'Resource', cap: 1000, bankCap: 5000 }, o);
  if (k === 'tip') return many({ name: METALS[n] + ' arrow tips', x: 2, y: n, sell: 0.1 * (n + 1), note: 'Put them on ' + WOODS[z].toLowerCase() + ' shafts at the Workshop to make arrows.' });
  if (k === 'sha') return many({ name: WOODS[n] + ' shafts', x: n, y: 8, sell: 0.02 * (n + 1), note: 'For ' + METALS[n * 2] + ' and ' + METALS[n * 2 + 1] + ' arrows.' });
  if (k === 'dus') return many({ name: METALS[n] + ' dust', x: 4, y: n, sell: 0.1 * (n + 1), note: 'Put it on ' + WOODS[z].toLowerCase() + ' paper at the Workshop to make spells.' });
  if (k === 'pap') return many({ name: WOODS[n] + ' paper', x: 4 + n, y: 8, sell: 0.02 * (n + 1), note: 'For ' + SPELLS[n * 2] + ' and ' + SPELLS[n * 2 + 1] + '.' });
  if (k === 'arr' || k === 'spl') return many({ name: k === 'arr' ? METALS[n] + ' arrows' : SPELLS[n], x: k === 'arr' ? 3 : 5, y: n, type: 'Ammo', cap: 1e9, bankCap: 1e9, slot: k === 'arr' ? 'Arrows' : 'Spells', tier: n, stat: 'Damage', val: gearVal(5, n) - bowVal(n), sell: 0.15 * (n + 1), note: '' });
  const [kind, m] = id.split(':'), g = GEAR[kind], slot = kind === 'Bow' || kind === 'Staff' ? 'Weapon' : kind;
  const base = { id, slot, type: kind, cap: 1, bankCap: 1, note: '' };
  if (m === 's') { const q = { Chest: [s === 'f' ? 'Cloth tunic' : 'Cloth shirt', s === 'f' ? 4 : 3, 2], Legs: ['Cloth trousers', 5, 1], Boots: [s === 'f' ? 'Laced boots' : 'Simple boots', s === 'f' ? 7 : 6, 1], Hands: ['Cloth wraps', 8, 1] }[slot]; return Object.assign(base, { name: q[0], sheet: 'start', x: q[1], y: 0, stat: 'Defense', val: q[2], sell: 1 }); }
  if (m === 'w') { const q = { Weapon: ['Wooden sword', 0, 'Damage', 2], Pickaxe: ['Wooden pickaxe', 1, 'Mining speed', 1], Axe: ['Wooden axe', 2, 'Chopping speed', 1] }[slot]; return Object.assign(base, { name: q[0], sheet: 'start', x: q[1], y: 0, stat: q[2], val: q[3], tier: -1, sell: 1 }); }
  if (m === 'g') return Object.assign(base, { name: 'Gold Plated ' + g[0], sheet: kind === slot ? 'metal' : 'arms', x: g[5], y: kind === slot ? 8 : 9, stat: g[1], val: kind === slot ? gearVal(g[2], GOLD_TIER) : bowVal(GOLD_TIER), tier: GOLD_TIER, sell: 500, gold: true });
  if (m === 'c') return Object.assign(base, { name: 'Crystal Plated ' + g[0], sheet: kind === slot ? 'metal' : 'arms', x: g[5], y: kind === slot ? 9 : 10, stat: g[1], val: kind === slot ? gearVal(g[2], CRYSTAL_TIER) : bowVal(CRYSTAL_TIER), tier: CRYSTAL_TIER, sell: 1500, gold: true, crystal: true });
  const t = +m, tool = slot === 'Pickaxe' || slot === 'Axe';
  return Object.assign(base, { name: METALS[t] + ' ' + g[0], sheet: kind === slot ? 'metal' : 'arms', x: g[5], y: t, stat: g[1], val: tool ? TOOL_SPEED[t] : kind === slot ? gearVal(g[2], t) : bowVal(t), tier: t, sell: (g[3] * SELL_BAR[t] * 2 + g[4]) * (Math.floor(t / 2) + 1) });
}
const fmtStat = (it) => it.stat === 'Mining speed' || it.stat === 'Chopping speed' ? it.val + 'x' : '+' + it.val;

// Arrows and spells each have their own spot, and both stay equipped whatever weapon you hold
const AMMO_SLOT = { Arrows: 'arr', Spells: 'spl' }, loaded = (id) => { const a = S.ammo[id.slice(0, 3)]; return a && a[0] === id ? a : null; };
// Lists hold [id, amount] or null.
const compact = (l) => l.filter(Boolean);
const bankSize = () => bankSlots(S.b.bank);
function room(list, size, id, bank) {
  const it = item(id), cap = bank ? it.bankCap : it.cap; let n = (size - compact(list).length) * cap;
  list.forEach((q) => { if (q && q[0] === id) n += cap - q[1]; });
  return !bank && loaded(id) ? n + AMMO_MAX - loaded(id)[1] : n;
}
function addTo(which, id, n) { // returns how many did not fit
  const bank = which === 'bank', size = bank ? bankSize() : S.bagSize, it = item(id), cap = bank ? it.bankCap : it.cap, l = S[which] = compact(S[which]);
  if (!bank && loaded(id)) { const a = loaded(id), k = Math.min(AMMO_MAX - a[1], n); a[1] += k; n -= k; } // what you have equipped fills up first
  for (const q of l) if (q[0] === id && n > 0) { const k = Math.min(cap - q[1], n); q[1] += k; n -= k; }
  while (n > 0 && l.length < size) { const k = Math.min(cap, n); l.push([id, k]); n -= k; }
  return n;
}
const countIn = (which, id) => S[which].reduce((a, q) => a + (q && q[0] === id ? q[1] : 0), 0);
const count = (id) => countIn('bag', id) + countIn('bank', id);
function takeFrom(which, id, n) {
  const l = S[which];
  for (let i = l.length - 1; i >= 0 && n > 0; i--) { const q = l[i]; if (!q || q[0] !== id) continue; const k = Math.min(q[1], n); q[1] -= k; n -= k; if (!q[1]) l.splice(i, 1); }
  return n;
}
const take = (id, n) => takeFrom('bank', id, takeFrom('bag', id, n));

// ---------- Levels ----------
const xpNeed = (lv, k) => COMBAT.includes(k) ? combatNeed(lv) : craftNeed(lv, k);
const combatLevel = (s) => Math.floor((s.sk.prec[0] + s.sk.guard[0] + s.sk.vit[0] + Math.max(...DAMAGE.map((k) => s.sk[k][0]))) / 2);
const skillName = (k) => SKILLS.find((q) => q[0] === k)[1];
let onLevel = () => {};
function gainXp(k, n) {
  const q = S.sk[k]; // at the max level XP keeps adding up: it counts on the leaderboards, and turns into levels if the max ever goes up
  const before = combatLevel(S); q[1] += Math.round(n);
  let up = false;
  while (q[0] < MAX_SKILL && q[1] >= xpNeed(q[0], k)) { q[1] -= xpNeed(q[0], k); q[0]++; up = true; }
  if (up) onLevel(k, q[0], combatLevel(S) > before ? combatLevel(S) : 0);
}
const rank = (id) => S.tal[id] || 0;
const pointsLeft = () => combatLevel(S) - Object.values(S.tal).reduce((a, q) => a + q, 0);
function talentWhy(t) {
  if (S.b.hall < t.col + 1) return 'Needs Training Hall level ' + (t.col + 1) + '.';
  if (rank(t.id) >= t.max) return 'Maxed out.';
  if (t.id === 27) return [8, 17, 26].every((q) => rank(q) > 0) ? '' : 'Needs a point in all three level 9 talents.';
  if (t.col > 0 && !rank(t.id - 1)) return 'Needs a point in ' + TALENTS[t.id - 1].name + ' first.';
  return '';
}
function addTalent(id) {
  const t = TALENTS[id]; if (talentWhy(t) || pointsLeft() < 1) return false;
  S.tal[id] = rank(id) + 1;
  if (t.cd && !S.spec.includes(id)) { const i = S.spec.indexOf(null); if (i >= 0) S.spec[i] = id; }
  S.hp = Math.min(S.hp, maxHp()); return true;
}

// ---------- Fighting numbers ----------
const eqId = (slot) => { const k = AMMO_SLOT[slot]; return k ? (S.ammo[k] ? S.ammo[k][0] : null) : S.eq[slot]; };
const eqVal = (slot) => (eqId(slot) ? item(eqId(slot)).val : 0);
const dmgSkill = () => ({ Bow: 'arch', Staff: 'sorc' }[(S.eq.Weapon || '').split(':')[0]] || 'might'), style = () => STYLE[dmgSkill()], twoHands = () => style().range > 0;
const canTrain = (k) => TRAIN.includes(k) && (!DAMAGE.includes(k) || k === dmgSkill());
const held = () => S.ammo[style().ammo] || null, ammoOk = () => { const a = held(); return !!(a && a[1] > 0 && canShoot(a[0])); };
const attack = () => (twoHands() ? (ammoOk() ? eqVal('Weapon') + item(held()[0]).val : eqVal('Weapon') * 0.4) : eqVal('Weapon'));
const defence = () => Math.round(['Head', 'Chest', 'Legs', 'Hands', 'Boots'].reduce((a, k) => a + eqVal(k), 0) * (1 + 0.06 * rank(13)));
const maxHp = () => Math.round((50 + 5 * S.sk.vit[0] + eqVal('Necklace')) * (1 + 0.04 * rank(18)));
// Every attack is a dice roll from 1 up to a max hit. Max hit = weapon and its skill only. Precision never changes damage, only the hit or miss roll
const maxHit = () => Math.max(2, Math.round((2 + attack()) * 1.9 * style().hit * (1 + 0.04 * (S.sk[dmgSkill()][0] - 1)) * (1 + 0.04 * rank(0)) * (brewed('power') ? BREW_HIT : 1)));
const MOB_HIT = 2.25, MOB_HP = 1.15; // how hard monsters hit and how much health they have
const SLOW_HEAL = 0.0015; // share of your health that comes back each second when nothing is chasing you: about 11 minutes from empty to full
const mobMaxHit = (m) => (3 + m.lv * 1.02) * MOB_HIT * (m.pow || 1) * (m.k === 'bear' ? 1.25 : (m.d.hit || 1) * ((m.d.row > 4 || m.d.boss !== undefined) && !m.d.sheet ? DUN.hit : m.room !== undefined ? DUN.hit : 1)); // before Guard, armor and shield
const roll = (max) => 1 + Math.floor(Math.random() * Math.max(1, Math.round(max)));
const critChance = () => 0.05 + 0.03 * rank(2);
// The three trained skills each do one job:
// Precision = how often you hit. It is weighed against the monster's level: 80% when evenly matched, 3% per level either way
const hitChance = (mlv) => clamp(0.8 + 0.03 * (S.sk.prec[0] - mlv / 2), 0.35, 0.97);
// Might = how hard you hit (maxHit above). Guard = how hard you get hit: each level takes a cut on top of armor
const takenScale = () => 100 / (100 + defence() * 5) / (1 + 0.04 * (S.sk.guard[0] - 1)) * (1 - 0.03 * rank(9)) * (brewed('skin') ? BREW_GUARD : 1);
const blockChance = () => (S.eq.Shield ? Math.min(0.6, 0.1 + 0.01 * eqVal('Shield') + 0.04 * rank(11)) : 0); // shields block by themselves
const blockScale = () => 0.5 - 0.25 * rank(17);
const dodgeChance = () => 0.03 + 0.04 * rank(20);
const swingTime = () => style().swing / (1 + 0.05 * rank(7));
const toolTier = (slot) => (S.eq[slot] ? item(S.eq[slot]).tier : -2);
function gatherTime(kind, tier) {
  const slot = kind === 'ore' ? 'Pickaxe' : 'Axe', lv = S.sk[kind === 'ore' ? 'mine' : 'wood'][0];
  return GATHER_BASE[tier] / (eqVal(slot) * (1 + 0.02 * (lv - 1)));
}
function gatherWhy(kind, tier) {
  const slot = kind === 'ore' ? 'Pickaxe' : 'Axe', sk = kind === 'ore' ? 'mine' : 'wood';
  if (!S.eq[slot]) return 'Equip a' + (kind === 'ore' ? ' pickaxe' : 'n axe') + ' first';
  if (S.sk[sk][0] < GATHER_REQ[tier]) return 'Needs ' + (kind === 'ore' ? 'Mining' : 'Woodcutting') + ' level ' + GATHER_REQ[tier];
  if (toolTier(slot) < (tier - 1) * 2) return 'Needs a better ' + (kind === 'ore' ? 'pickaxe' : 'axe');
  if (room(S.bag, S.bagSize, (kind === 'ore' ? 'ore' : 'log') + tier) < 1) return 'Bag is full';
  return '';
}

// ---------- Equipping ----------
function wearNeed(id) { // [skill, level], or null when anyone can wear it
  const [slot, m] = id.split(':'); if (!GEAR[slot] || !/^(\d+|g)$/.test(m || '')) return null;
  const k = slot === 'Weapon' ? 'prec' : slot === 'Bow' ? 'arch' : slot === 'Staff' ? 'sorc' : slot === 'Pickaxe' ? 'mine' : slot === 'Axe' ? 'wood' : 'guard', lv = METAL_LV[m === 'g' ? 1 : m === 'c' ? 3 : +m]; // gold plate is as heavy as the Hardened Copper under it
  return lv > 1 ? [k, lv] : null;
}
const isAmmo = (id) => /^(arr|spl)\d$/.test(id); // arrows need a bow at least as good as they are, spells a staff
// the Gold Plated set: five pieces of armor, the weapon, and the shield if your weapon leaves a hand for it
const goldSlots = () => ['Head', 'Chest', 'Hands', 'Legs', 'Boots', 'Weapon', ...(twoHands() ? [] : ['Shield'])], goldWorn = (c = 'g') => goldSlots().filter((k) => (S.eq[k] || '').endsWith(':' + c)).length, goldSet = (c = 'g') => goldWorn(c) === goldSlots().length;
const zoneOpen = (i) => combatLevel(S) >= ZONES[i][1] && (!i || !DUNGEONS[i - 1] || S[DUNGEONS[i - 1].key].clears > 0); // each new land also needs the dungeon before it finished once
const dunOpen = (i = 0) => qDone(i ? 'kept' : 'guardian');
const needText = (id) => { if (isAmmo(id)) return METALS[+id[3]] + (id[0] === 'a' ? ' bow' : ' staff') + (id[3] < 7 ? ' or better' : ''); const w = wearNeed(id); return w ? skillName(w[0]) + ' ' + w[1] : ''; };
const canShoot = (id) => twoHands() && style().ammo === id.slice(0, 3) && item(S.eq.Weapon).tier >= +id[3], canUse = (id) => (isAmmo(id) ? canShoot(id) : canWear(id)); // ammo can always be equipped, but a weak bow can't shoot good arrows
const canWear = (id) => { const w = wearNeed(id); return !w || S.sk[w[0]][0] >= w[1]; };
function loadAmmo(id) { // false = no room in the bag for what was there
  const k = id.slice(0, 3), o = S.ammo[k], n = Math.min(AMMO_MAX, countIn('bag', id)), keep = JSON.stringify([S.bag, S.ammo]); takeFrom('bag', id, n); S.ammo[k] = [id, n];
  if (o && o[1] && addTo('bag', o[0], o[1])) { [S.bag, S.ammo] = JSON.parse(keep); return false; } return true;
}
function loadBest() { const best = S.bag.map((b) => b && b[0]).filter((b) => b && isAmmo(b) && canShoot(b)).sort().pop(); return !!best && loadAmmo(best); } // the best in your bag that this weapon can use
function equipFromBag(i) {
  const q = S.bag[i]; if (!q) return '';
  const id = q[0], it = item(id); if (!it.slot) return ''; if (!canWear(id)) return 'Needs ' + needText(id) + ' to use this';
  if (it.slot === 'Shield' && twoHands()) return 'You need both hands for your ' + style().weapon;
  const was = JSON.stringify([S.bag, S.eq, S.ammo]), full = () => { [S.bag, S.eq, S.ammo] = JSON.parse(was); return 'Your bag is full. Make some room first'; };
  if (isAmmo(id)) return loadAmmo(id) ? it.name + ' equipped' : full();
  const old = S.eq[it.slot]; S.eq[it.slot] = id; if (old) S.bag[i] = [old, 1]; else S.bag.splice(i, 1);
  if (it.slot === 'Weapon') { // bows and staffs need both hands: the shield goes in your bag, and comes back with your next sword
    if (twoHands()) {
      if (S.eq.Shield) { if (addTo('bag', S.eq.Shield, 1)) return full(); S.shield = S.eq.Shield; S.eq.Shield = null; }
      if (!ammoOk()) loadBest();
    } else if (!S.eq.Shield && S.shield) { const k = S.bag.findIndex((b) => b && b[0] === S.shield); if (k >= 0) { S.bag.splice(k, 1); S.eq.Shield = S.shield; } S.shield = null; }
    trainFix();
  }
  S.hp = Math.min(S.hp, maxHp()); return it.name + ' equipped' + (twoHands() && it.slot === 'Weapon' && !ammoOk() ? (held() && held()[1] ? '. Your ' + style().out + ' need a better ' + style().weapon : '. You need ' + style().out) : '');
}
// Straight from the Bank: what you had on goes to the Bank in its place
function equipFromBank(i) {
  const q = S.bank[i]; if (!q) return ''; const [id, n] = q, was = JSON.stringify([S.bag, S.bank, S.eq, S.ammo, S.shield, S.train]), slot = item(id).slot, old = eqId(slot);
  S.bank.splice(i, 1); S.bag = compact(S.bag); S.bag.push([id, n]); const msg = equipFromBag(S.bag.length - 1);
  if (eqId(slot) === id && old && old !== id && !isAmmo(id)) { const k = S.bag.map((b) => b && b[0]).lastIndexOf(old); if (k >= 0 && !addTo('bank', old, 1)) S.bag.splice(k, 1); }
  if (eqId(slot) !== id || compact(S.bag).length > S.bagSize) { [S.bag, S.bank, S.eq, S.ammo, S.shield, S.train] = JSON.parse(was); return eqId(slot) === id ? 'You already have this on' : / equipped/.test(msg) ? 'Your bag is full. Make some room first' : msg; }
  return msg;
}
const trainFix = () => { if (DAMAGE.includes(S.train)) S.train = dmgSkill(); }; // damage training follows the weapon in your hand
function takeOff(slot) {
  const id = eqId(slot); if (!id) return '';
  if (AMMO_SLOT[slot]) { const k = AMMO_SLOT[slot], a = S.ammo[k]; S.ammo[k] = null; if (a[1] && room(S.bag, S.bagSize, id) < a[1]) { S.ammo[k] = a; return 'Bag is full'; } addTo('bag', id, a[1]); return item(id).name + ' taken off'; }
  if (room(S.bag, S.bagSize, id) < 1) return 'Bag is full';
  addTo('bag', id, 1); S.eq[slot] = null; trainFix(); S.hp = Math.min(S.hp, maxHp()); return item(id).name + ' taken off';
}

// ---------- Forge ----------
const forgeSpeed = () => (S.b.forge >= 10 ? 0.5 : 1 - 0.05 * (S.b.forge - 1));
const jobSlots = () => (S.b.forge >= 5 ? 2 : 1);
function metalWhy(m) {
  if (S.b.forge < FORGE_REQ[m]) return 'Needs Forge level ' + FORGE_REQ[m] + '.';
  if (S.sk.smith[0] < METAL_LV[m]) return 'Needs Smithing level ' + METAL_LV[m] + '.';
  return '';
}
const smeltNeed = (m) => m === 1 ? [['bar0', 1], ['bones', 2]] : m % 2 ? [['bar' + (m - 1), 1], ['bar' + (m - 3), 1]] : [['ore' + m / 2, 2], ['log' + m / 2, 1]];
function smithNeed(m, slot) {
  const t = Math.floor(m / 2), g = t + 1;
  if (slot === 'Bag') return [['bar' + m, 4 * g]];
  const q = GEAR[slot], n = [['bar' + m, q[3] * g]]; if (q[4]) n.push(['log' + t, q[4] * g]); return n;
}
const canPay = (need, n = 1) => need.every(([id, c]) => count(id) >= c * n);
const maxBatch = (m) => Math.min(jobRoom('smelt', m), ...smeltNeed(m).map(([id, c]) => Math.floor(count(id) / c)));
const smeltSecs = (m) => Math.round(SMELT_MIN[m] * 60 * forgeSpeed());
const smithSecs = (m, slot) => Math.round(SMITH_MIN[m] * 60 * smithNeed(m, slot)[0][1] * forgeSpeed());
// Where new work goes: an empty place first, otherwise the queue already making the same thing (the shorter one). -1 = busy with something else
function jobPlace(kind, m, slot) {
  const max = kind === 'cook' ? fires() : BENCH[kind] || kind === 'alch' ? 2 : jobSlots(); for (let i = 0; i < max; i++) if (!S[kind][i]) return i;
  let b = -1; if (slot !== 'Bag') for (let i = 0; i < max; i++) { const j = S[kind][i]; if (j.m === m && j.slot === slot && (b < 0 || j.n < S[kind][b].n)) b = i; } return b;
}
const jobAdds = (kind, m, slot) => { const i = jobPlace(kind, m, slot); return i >= 0 && !!S[kind][i]; }; // true = it joins a queue
const jobRoom = (kind, m, slot) => { const i = jobPlace(kind, m, slot); return i < 0 ? 0 : slot === 'Bag' && S[kind][i] ? 0 : Infinity; };
function addJob(kind, m, n, each, slot) {
  const i = jobPlace(kind, m, slot), j = S[kind][i]; if (!j) { S[kind][i] = { m, n, all: n, each, start: now() }; if (slot) S[kind][i].slot = slot; return; }
  if (doneBars(j) >= j.n) j.start = now() - j.n * j.each * 1000; // everything was finished and waiting: the new ones start now
  j.n += n; j.all = j.n;
}
function startSmelt(m, n) {
  if (metalWhy(m) || n < 1 || n > maxBatch(m)) return false;
  smeltNeed(m).forEach(([id, c]) => take(id, c * n)); addJob('smelt', m, n, smeltSecs(m)); return true;
}
const maxSmith = (m, slot) => Math.min(slot === 'Bag' ? 1 : Infinity, jobRoom('smith', m, slot), ...smithNeed(m, slot).map(([id, c]) => Math.floor(count(id) / c)));
function startSmith(m, slot, n = 1) {
  if (metalWhy(m) || n < 1 || n > maxSmith(m, slot)) return false;
  smithNeed(m, slot).forEach(([id, c]) => take(id, c * n)); addJob('smith', m, n, smithSecs(m, slot), slot); return true;
}
const jobName = (j) => j.slot ? (j.slot === 'Bag' ? BAG_SIZES[j.m] + '-slot bag' : METALS[j.m] + ' ' + GEAR[j.slot][0]) : METALS[j.m] + ' bars';
// A batch finishes one bar or one piece of gear at a time. j.n = how many are still in there, j.start = when the next one began
const doneBars = (j) => clamp(Math.floor((now() - j.start) / (j.each * 1000)), 0, j.n);
const nextBar = (j) => j.start + (doneBars(j) + 1) * j.each * 1000;
const readyCount = () => S.smelt.concat(S.smith).reduce((a, j) => a + (j ? doneBars(j) : 0), 0);
function collect(kind, i) {
  if (kind === 'alch') return takeBrew(i); if (kind === 'cook') return takeFood(i); if (BENCH[kind]) return takeMade(kind, i);
  const j = S[kind][i]; if (!j || doneBars(j) < 1) return '';
  const g = Math.floor(j.m / 2) + 1;
  if (kind === 'smelt') {
    const d = doneBars(j), left = addTo('bag', 'bar' + j.m, d), got = d - left; if (!got) return 'Bag is full. Make some room first.';
    S.stat.bars += got; gainXp('smith', got * 8 * (1 + j.m)); j.n -= got; j.start += got * j.each * 1000; if (j.n < 1) S.smelt[i] = null;
    return left ? 'Bag is full. ' + left + ' finished bars are still here.' : '+' + got + ' ' + METALS[j.m] + (got > 1 ? ' bars' : ' bar');
  }
  if (j.slot === 'Bag') { S.bagSize = Math.max(S.bagSize, BAG_SIZES[j.m]); S.smith[i] = null; gainXp('smith', 60 * g); return 'Your bag now has ' + S.bagSize + ' slots'; }
  const id = j.slot + ':' + j.m, d = doneBars(j), left = addTo('bag', id, d), got = d - left; if (!got) return 'Bag is full. Make some room first.';
  gainXp('smith', got * GEAR[j.slot][3] * g * 12 * (1 + j.m * 0.5)); if (!S.stat.made.includes(id)) S.stat.made.push(id); j.n -= got; j.start += got * j.each * 1000; if (j.n < 1) S.smith[i] = null;
  return left ? 'Bag is full. ' + left + ' finished ' + (left > 1 ? 'pieces are' : 'piece is') + ' still here.' : (got > 1 ? got + ' x ' : '') + item(id).name + ' in your bag';
}
const jobsReady = () => readyCount() > 0;

// ---------- The Cookhouse: raw food and a log or two in, dinner out ----------
const cookSpeed = () => (S.b.cook >= 10 ? 0.5 : 1 - 0.05 * (S.b.cook - 1)), fires = () => (S.b.cook >= 5 ? 2 : 1);
const foodWhy = (m) => (S.b.cook < COOK_REQ[m] ? 'Needs Cookhouse level ' + COOK_REQ[m] + '.' : S.sk.cook[0] < METAL_LV[m] ? 'Needs Cooking level ' + METAL_LV[m] + '.' : '');
const burnChance = (m) => (S.sk.cook[0] >= MAX_SKILL ? 0 : clamp(0.3 - 0.03 * (S.sk.cook[0] - METAL_LV[m]), 0, 0.3)); // none left 10 levels after you learn it, and never at the max level
const fuelLog = (m) => 'log' + Math.floor(m / 2), maxCook = (m) => Math.min(jobRoom('cook', m), count('raw' + m), count(fuelLog(m)) * FOOD_PER_LOG);
const cookReady = () => S.cook.reduce((a, j) => a + (j ? doneBars(j) : 0), 0);
function startCook(m, n) {
  if (foodWhy(m) || n < 1 || n > maxCook(m)) return false;
  take('raw' + m, n); take(fuelLog(m), Math.ceil(n / FOOD_PER_LOG)); addJob('cook', m, n, FOODS[m][3] * cookSpeed()); return true;
}
let burntFood = null; // [food, amount] from the last time you collected, which a video can save
function takeFood(i) {
  const j = S.cook[i]; if (!j || doneBars(j) < 1) return ''; const d = doneBars(j), chance = S.tut ? 0 : burnChance(j.m); let ok = 0, bad = 0;
  while (ok + bad < d && room(S.bag, S.bagSize, 'eat' + j.m) > 0) { if (Math.random() < chance) bad++; else { ok++; addTo('bag', 'eat' + j.m, 1); } }
  const k = ok + bad; if (!k) return 'Bag is full. Make some room first.'; S.stat.cooked += ok; S.stat.burnt += bad; if (bad) burntFood = [j.m, bad]; gainXp('cook', k * FOODS[j.m][4]);
  j.n -= k; j.start += k * j.each * 1000; if (j.n < 1) S.cook[i] = null; return '+' + ok + ' ' + FOODS[j.m][1] + (bad ? ', ' + bad + ' burnt' : '') + (k < d ? '. Bag is full' : '');
}
// ---------- The Workshop: an arrow bench and a spell bench, two jobs on each. Jobs count in packs of 100 ----------
const workSpeed = () => (S.b.work >= 10 ? 0.3 : 1 - 0.05 * (S.b.work - 1) - (S.b.work >= 5 ? 0.15 : 0)), byWood = (p) => p === 'sha' || p === 'pap', craftTier = (p, m) => (byWood(p) ? m * 2 : m);
const craftWhy = (p, m) => { const t = craftTier(p, m); return S.b.work < FORGE_REQ[t] ? 'Needs Workshop level ' + FORGE_REQ[t] + '.' : S.sk.craft[0] < METAL_LV[t] ? 'Needs Crafting level ' + METAL_LV[t] + '.' : ''; };
const packSecs = (p, m) => CRAFT_SEC[craftTier(p, m)] * (byWood(p) ? 0.7 : 1), makeSecs = (p, m) => Math.round(packSecs(p, m) * workSpeed());
function makeNeed(p, m) { // for one pack
  const w = Math.floor(m / 2); return { tip: [['bar' + m, 1]], dus: [['bar' + m, 1]], sha: [['log' + m, 1]], pap: [['log' + m, 1]], arr: [['tip' + m, PACK], ['sha' + w, PACK]], spl: [['dus' + m, PACK], ['pap' + w, PACK]] }[p];
}
const benchOf = (p) => (BENCH.arrow.includes(p) ? 'arrow' : 'spell'), maxMake = (p, m) => Math.min(jobRoom(benchOf(p), m, p), ...makeNeed(p, m).map(([id, c]) => Math.floor(count(id) / c)));
const madeReady = (k) => (k ? S[k] : S.arrow.concat(S.spell)).reduce((a, j) => a + (j ? doneBars(j) * PACK : 0), 0);
function startMake(p, m, n) {
  if (craftWhy(p, m) || n < 1 || n > maxMake(p, m)) return false; makeNeed(p, m).forEach(([id, c]) => take(id, c * n)); addJob(benchOf(p), m, n, makeSecs(p, m), p); return true;
}
function takeMade(kind, i) {
  const j = S[kind][i]; if (!j || doneBars(j) < 1) return ''; const id = j.slot + j.m, d = doneBars(j), got = Math.min(d, Math.floor(room(S.bag, S.bagSize, id) / PACK)); if (!got) return 'Bag is full. Make some room first.';
  addTo('bag', id, got * PACK); if (isAmmo(id)) S.stat.ammo += got * PACK; gainXp('craft', got * packSecs(j.slot, j.m) / 60 * CRAFT_XP[craftTier(j.slot, j.m)]);
  j.n -= got; j.start += got * j.each * 1000; if (j.n < 1) S[kind][i] = null; return '+' + got * PACK + ' ' + item(id).name + (got < d ? '. Bag is full' : '');
}
// ---------- The Alchemy House: two cauldrons, for guild members ----------
const brewNeed = (m) => [['vial', 1], ...RECIPES[m][2]], brewWhy = (m) => potWhy(RECIPES[m][0]) || (S.sk.alch[0] < RECIPES[m][1] ? 'Needs Alchemy level ' + RECIPES[m][1] + '.' : '');
const maxBrew = (m) => Math.min(jobRoom('alch', m), ...brewNeed(m).map(([id, c]) => Math.floor(count(id) / c))), brewReady = () => S.alch.reduce((a, j) => a + (j ? doneBars(j) : 0), 0);
function startBrew(m, n) {
  if (!member() || brewWhy(m) || n < 1 || n > maxBrew(m)) return false; brewNeed(m).forEach(([id, c]) => take(id, c * n)); addJob('alch', m, n, RECIPES[m][4]); return true;
}
function takeBrew(i) { // finished brews are yours, even if the membership has ended
  const j = S.alch[i]; if (!j || doneBars(j) < 1) return ''; const [id, , , makes, , xp] = RECIPES[j.m], d = doneBars(j); let got = 0;
  while (got < d && room(S.bag, S.bagSize, id) + room(S.bank, bankSize(), id, true) >= makes) { const l = addTo('bag', id, makes); if (l) addTo('bank', id, l); got++; }
  if (!got) return 'Bag and Bank are full. Make some room first.'; gainXp('alch', got * xp); j.n -= got; j.start += got * j.each * 1000; if (j.n < 1) S.alch[i] = null;
  return '+' + got * makes + ' ' + item(id).name + (got * makes > 1 ? 's' : '') + (got < d ? '. No room for the rest' : '');
}
const brewed = (k) => S.brew[k] > 0, anyBrew = () => Object.values(S.brew).some((t) => t > 0); // the time only runs while you are out exploring
function drinkBrew(id) { takeFrom('bag', id, 1); const [secs, l] = BREWS[id]; l.forEach((k) => { S.brew[k] = Math.max(S.brew[k], secs); }); return item(id).name + ' is working'; }
// The food or potion to use now: the smallest one that is enough, or the biggest you carry
function bestHeal(list) { const l = list.filter(([id]) => countIn('bag', id)), miss = maxHp() - S.hp; return l.length ? (l.find(([, h]) => h >= miss) || l[l.length - 1])[0] : null; }
const bestFood = () => bestHeal(FOODS.map((f, i) => ['eat' + i, f[2]])), bestPotion = () => bestHeal(POTIONS);
const healed = (h) => Math.round(h * (1 + 0.12 * rank(22))), foodCount = () => FOODS.reduce((a, f, i) => a + countIn('bag', 'eat' + i), 0), potCount = () => POTIONS.reduce((a, p) => a + countIn('bag', p[0]), 0);

// ---------- Buildings ----------
const matId = (k) => (k[0] === 'm' ? 'bar' : 'log') + k.slice(1);
function upCost(b, L) { const c = COST[L], x = b === 'town' ? 2 : 1; return { mats: c.slice(0, -1).map(([k, n]) => [matId(k), n * x]), gold: c[c.length - 1] * x }; }
function upWhy(b, L) {
  const cur = S.b[b]; if (L <= cur) return 'Already built.'; if (L > cur + 1) return 'Build level ' + (cur + 1) + ' first.';
  if (S.up) return 'Another building is being upgraded.'; if (b !== 'town' && L > S.b.town) return 'Needs Town Hall level ' + L + '.';
  const c = upCost(b, L), s = c.mats.find(([id, n]) => count(id) < n); if (s) return 'Not enough ' + item(s[0]).name.toLowerCase().replace(/bar$/, 'bars') + '.';
  return S.gold < c.gold ? 'Not enough gold.' : '';
}
function startUpgrade(b) {
  const L = S.b[b] + 1; if (L > MAX_BUILDING || upWhy(b, L)) return false; const c = upCost(b, L);
  c.mats.forEach(([id, n]) => take(id, n)); S.gold -= c.gold; S.up = { b, end: now() + BUILD_SECONDS[L] * 1000, total: BUILD_SECONDS[L] }; return true;
}
function checkUpgrade() {
  if (!S || !S.up || S.up.end > now()) return ''; const b = S.up.b; S.b[b]++; S.up = null;
  return BUILDINGS.find((q) => q[0] === b)[1] + ' is now level ' + S.b[b];
}

// ---------- While you were away: slow gathering, no XP ----------
function awayReward() {
  const secs = Math.min(8 * 3600, (now() - S.t) / 1000); if (S.place !== 'zone' || secs < 120) return null;
  const got = {}, due = { ore0: Math.floor(secs * 0.05 / gatherTime('ore', 0)), log0: Math.floor(secs * 0.05 / gatherTime('log', 0)) }; // take turns, so ore and logs share the bag
  for (let go = true; go;) { go = false; for (const id of ['ore0', 'log0']) { const n = Math.min(20, due[id]), k = n - (n ? addTo('bag', id, n) : 0); due[id] -= n; if (k > 0) { got[id] = (got[id] || 0) + k; go = true; } } }
  return Object.keys(got).length ? { secs, got } : null;
}
// ---------- Chests ----------
function rollChest() { let r = Math.random() * 100; for (let t = CHESTS.length - 1; t > 0; t--) { if (r < CHESTS[t][1]) return t; r -= CHESTS[t][1]; } return 0; }
function fillChest(t, lv) { // [[item, amount]...], gold always first. A gold chest always holds a piece of Hardened Copper gear
  const between = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), out = [['gold', Math.round((6 + lv * 2.5) * CHESTS[t][3] * (0.75 + Math.random() * 0.5))]], l = (lv > 25 ? IRON_LOOT : CHEST_LOOT)[t].filter((q) => lv >= q[4]), gear = (m) => SMITH_ORDER[Math.floor(Math.random() * SMITH_ORDER.length)] + ':' + m;
  if (t === 3) out.push([gear(lv > 35 ? 3 : lv > 25 ? 2 : 1), 1]);
  while (out.length <= CHESTS[t][2] && l.length) { let r = Math.random() * l.reduce((a, q) => a + q[3], 0), i = 0; while (i < l.length - 1 && (r -= l[i][3]) > 0) i++; const [id, a, b] = l.splice(i, 1)[0]; out.push([/^gear/.test(id) ? gear(+id[4]) : id, between(a, b)]); }
  return out;
}
// Takes what fits. What doesn't fit stays in the chest
function emptyChest(o) {
  if (!o.open && !o.extra) { o.open = true; S.stat.chests++; if (o.t === 3) S.stat.goldChests++; }
  o.items = o.items.filter((q) => { if (q[0] === 'gold') { S.gold += q[1]; return false; } q[1] = addTo('bag', q[0], q[1]); if (o.extra && q[1]) q[1] = addTo('bank', q[0], q[1]); return q[1] > 0; }); o.done = !o.items.length; return o.done;
}
// ---------- Cancelling a job ----------
// What comes back: everything for the pieces that are not finished yet. A log that is already burning under food is gone
function jobRefund(kind, j) {
  const n = j.n - doneBars(j); if (kind === 'cook') return [['raw' + j.m, n], [fuelLog(j.m), Math.floor(n / FOOD_PER_LOG)]].filter((q) => q[1] > 0);
  return (kind === 'alch' ? brewNeed(j.m) : BENCH[kind] ? makeNeed(j.slot, j.m) : kind === 'smelt' ? smeltNeed(j.m) : smithNeed(j.m, j.slot)).map(([id, c]) => [id, c * n]);
}
function cancelJob(kind, i) {
  if (!S[kind][i]) return ''; if (doneBars(S[kind][i])) collect(kind, i); const j = S[kind][i]; if (!j) return 'It was already finished';
  const back = jobRefund(kind, j), was = JSON.stringify([S.bag, S.bank]); if (doneBars(j) >= j.n) return 'It was already finished';
  if (back.some(([id, n]) => { const l = addTo('bank', id, n); return l && addTo('bag', id, l); })) { [S.bag, S.bank] = JSON.parse(was); return 'No room for the materials. Free up some space first'; }
  if (doneBars(j)) { j.n = doneBars(j); j.start = now() - j.n * j.each * 1000 - 1; } else S[kind][i] = null; // finished pieces that did not fit in your bag stay here
  return 'Cancelled. Materials are in your Bank';
}
// Gives out every achievement that has been earned and returns the new ones
function checkFeats() {
  if (S.gold > S.stat.purse) S.stat.gold += S.gold - S.stat.purse; S.stat.purse = S.gold; // counts gold as it comes in
  const l = FEATS.filter((f) => !S.feats[f.id] && f.has(S) >= f.need); l.forEach((f) => { S.feats[f.id] = now(); }); return l;
}
const featPoints = () => FEATS.reduce((a, f) => a + (S.feats[f.id] ? f.pts : 0), 0);

// ---------- Time Skip, and getting back up after a defeat ----------
const today = () => new Date().toLocaleDateString('en-CA'), jobsOn = () => JOB_LISTS.some((k) => S[k].some((j) => j && now() < j.start + j.n * j.each * 1000));
const seenToday = () => { if (S.vids.day !== today()) S.vids = { day: today() }; return S.vids; }; // a new day, a new count
const vidLeft = (k) => Math.max(0, VIDEOS[k] - (seenToday()[k] || 0)), vidUsed = (k) => { seenToday()[k] = (S.vids[k] || 0) + 1; }, canVid = (k) => shop.canWatch() && vidLeft(k) > 0;
function timeSkip() { JOB_LISTS.forEach((k) => S[k].forEach((j) => { if (j) j.start -= SKIP_MINUTES * 60000; })); vidUsed('skip'); }

// ---------- Time played ----------
// Counts seconds while the game is on screen and was touched in the last 5 minutes. It belongs to the player, so a new hero keeps it. No personal details
const played = (() => {
  const KEY = 'oqtime'; let p = null, touched = Date.now(), mark = Date.now(); try { p = JSON.parse(localStorage.getItem(KEY)); } catch (e) { p = null; } if (!p || !p.first) p = { first: today(), last: today(), days: 1, secs: 0, day: 0, iron: 0 };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* no storage here */ } };
  return {
    keep, touch: () => { touched = Date.now(); }, get data() { return p; },
    tick() {
      const t = Date.now(), gap = Math.min(5, Math.max(0, (t - mark) / 1000)); mark = t; if (document.hidden || t - touched > 300000 || !S || S.trial) return;
      if (p.last !== today()) { p.last = today(); p.day = 0; p.days++; } p.secs += gap; p.day += gap; if (!p.iron && !S.cheated && zoneOpen(1)) p.iron = Math.max(1, Math.round(p.secs / 60)); if (Math.floor(p.secs / 15) !== Math.floor((p.secs - gap) / 15)) keep(); // minutes it took to open Iron Hills
    }
  };
})();
const longTime = (min) => (min < 60 ? Math.round(min) + ' min' : Math.floor(min / 60) + 'h ' + Math.round(min % 60) + 'm');
