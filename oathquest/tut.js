'use strict';
// ---------- The 3 minute tutorial: one short line at a time, and an arrow to what you need ----------
// S.tut = { i: step, c: a count from when the step began } while it runs. S.tutDone = its reward was given.
const near = (list) => list.reduce((b, o) => { const d = Math.hypot(o.x - Z.p.x, (o.y - Z.p.y) * 1.3); return !b || d < b.d ? { o, d } : b; }, null);
const nodeNear = (k) => { const q = near(Z.nodes.filter((n) => n.kind === k && n.left > 0)); return q && q.o; };
const meatPile = () => { const q = near(Z.drops.filter((d) => !d.got && d.items.some((i) => i[0] === 'raw0'))); return q && q.o; };
const ofBag = () => potCount();
const TUT = [
  { zone: 1, text: () => '', done: () => ui.screen === 'zone' },
  { zone: 1, text: () => 'Hold your thumb on the left side and drag to walk', ring: '#ring', from: () => 0, tick: (t) => { const p = Z.p; if (t.x !== undefined) t.c += Math.min(20, Math.hypot(p.x - t.x, p.y - t.y)); t.x = p.x; t.y = p.y; }, done: (t) => t.c > 140 },
  { zone: 1, text: (t) => `Tap a tree to chop it. Oak logs: ${Math.min(4, S.stat.log0 - t.c)} / 4`, from: () => S.stat.log0, at: () => nodeNear('log'), done: (t) => S.stat.log0 - t.c >= 4 },
  { zone: 1, text: (t) => `Tap a rock with orange spots to mine it. Copper ore: ${Math.min(4, S.stat.ore0 - t.c)} / 4`, from: () => S.stat.ore0, at: () => nodeNear('ore'), done: (t) => S.stat.ore0 - t.c >= 4 },
  { zone: 1, text: () => 'People with a ! have quests. Tap Bram to talk', at: () => NPCS.bram, inModal: () => (qOpen(quest('fence')) ? ['[data-a="accept:fence"]', '[data-a="quest:fence"]'] : ['.talk [data-a="close"]']), done: () => !qOpen(quest('fence')) && !ui.modal },
  { zone: 1, text: () => 'Tap Skills to pick what your fights level up', from: () => S.train, ring: '[data-p="skills"]', inPage: (t) => (S.train !== t.c ? '[data-a="close"]' : canTrain(SKILLS[ui.v.skill][0]) && SKILLS[ui.v.skill][0] !== S.train ? '[data-a^="train:"]' : `[data-a="skill:${S.train === 'guard' ? 4 : 5}"]`), done: (t) => S.train !== t.c && !ui.page },
  { zone: 1, text: () => S.hp < maxHp() * 0.45 && ofBag() ? 'Low on health! Tap the potion in the corner' : Z.p.act && Z.p.act.k === 'fight' ? 'Good! Your hero keeps fighting on their own' : 'Tap a boar to fight it', from: () => S.stat.kills, ring: () => (S.hp < maxHp() * 0.45 && ofBag() ? '[data-p^="use:"]' : ''), at: () => { if (Z.p.act && Z.p.act.k === 'fight') return null; const q = near(Z.mobs.filter((m) => m.st !== 'dead' && m.k === 'boar' && !m.elite && m.lv <= Math.max(2, combatLevel(S)))); return q && q.o; }, done: (t) => S.stat.kills > t.c },
  { zone: 1, text: () => 'Monsters leave their loot behind. Tap the pile', at: () => meatPile(), inModal: () => ['[data-a="take:all"]'], done: () => !meatPile() && !ui.modal },
  { zone: 1, text: () => 'Health comes back very slowly. Tap the potion to heal', from: () => ofBag(), ring: '[data-p^="use:"]', done: (t) => S.hp >= maxHp() || !ofBag() || ofBag() < t.c },
  { text: () => 'Time to head home. Tap Base', ring: '[data-p="home"]', done: () => ui.screen !== 'zone' },
  { text: () => 'You got raw meat. Tap the Cookhouse, then tap Enter', base: 1, ring: () => (ui.sel === 'cook' ? '[data-a="go:cookhouse"]' : '[data-a="bld:cookhouse"]'), done: () => ui.screen === 'cookhouse' || (!S.cook.some(Boolean) && maxCook(0) < 1) },
  { text: () => 'Cooked food heals you. Tap 1 to cook some meat', room: 'cookhouse', from: () => { ui.v.food = 0; ui.render(); return 0; }, ring: () => (ui.v.food ? '[data-a="food:0"]' : '[data-a="cook:1"]'), done: () => S.cook.some(Boolean) || maxCook(0) < 1 },
  { text: () => (cookReady() ? 'Dinner is ready. Tap Collect' : 'It takes a few seconds. Higher Cooking burns less food'), room: 'cookhouse', from: () => { const j = S.cook.find(Boolean); if (j && !doneBars(j)) { j.start = Math.min(j.start, now() - j.each * 1000 + 4000); ui.render(); } return S.stat.cooked; }, ring: () => (cookReady() ? '[data-a^="collect:cook"]' : ''), done: (t) => S.stat.cooked > t.c || !S.cook.some(Boolean) },
  { text: () => 'Tap the Forge, then tap Enter', base: 1, ring: () => (ui.sel === 'forge' ? '[data-a="go:forge"]' : '[data-a="bld:forge"]'), done: () => ui.screen === 'forge' },
  { text: () => 'A copper bar needs 2 ore and 1 log. Tap 1 to smelt it', room: 'forge', from: () => { ui.v.tab = 'smelt'; ui.v.metal = 0; ui.render(); return 0; }, ring: () => (ui.v.tab !== 'smelt' ? '[data-a="tab:smelt"]' : ui.v.metal ? '[data-a="metal:0"]' : '[data-a="smelt:1"]'), done: () => S.smelt.some(Boolean) || maxBatch(0) < 1 },
  { text: () => (S.smelt.some((j) => j && doneBars(j)) ? 'Your bar is ready. Tap Collect' : 'This one is quick. A copper bar normally takes 3 minutes'), room: 'forge', from: () => { const j = S.smelt.find((q) => q && q.m === 0); if (j && !doneBars(j) && !S.tutDone) { j.start = Math.min(j.start, now() - j.each * 1000 + 5000); ui.render(); } return S.stat.bars; }, ring: () => (S.smelt.some((j) => j && doneBars(j)) ? '[data-a^="collect:smelt"]' : ''), done: (t) => S.stat.bars > t.c || !S.smelt.some(Boolean) || (S.tutDone && !S.smelt.some((j) => j && doneBars(j))) }
];
const tut = {
  el: null, ringEl: null, world: null, shown: '',
  begin() { S.tut = { i: 0 }; toastEl.classList.remove('on'); this.enterStep(); },
  enterStep() { const t = S.tut, q = TUT[t.i]; delete t.x; delete t.y; t.c = null; t.on = false; if (q.from && this.here(q)) { t.c = q.from(); t.on = true; } },
  here: (q) => (q.zone ? ui.screen === 'zone' && !!Z.p : q.room ? ui.screen === q.room : true),
  stop() { S.tut = null; this.world = null; this.hide(); if (ui.last) ui.last.quest = undefined; save(); },
  hide() { this.el.hidden = this.ringEl.hidden = this.arrow.hidden = true; this.shown = ''; },
  finish() {
    const first = !S.tutDone; this.stop(); if (first) { S.tutDone = true; for (const [id, n] of [['bar0', 2], ['potion', 3]]) { const l = addTo('bag', id, n); if (l) addTo('bank', id, l); } }
    ui.modal = `<h2>You're ready!</h2>${first ? `<div style="display:flex;gap:14px;align-items:center;justify-content:center">${icon(item('bar0'))}<b>+2 copper bars</b>${icon(item('potion'))}<b>+3 potions</b></div><p>That's enough for your first copper sword. It's already picked out for you, so just tap <b>1</b>.</p>` : '<p>You know the basics.</p>'}<p class="sub">After that, help Bram in Greenwood. When you're hurt, tap your food in the corner. A ! on a building means something is waiting for you there.</p>${btn("Let's go", 'close')}`;
    ui.v.tab = 'smith'; ui.v.metal = 0; ui.v.piece = 'Weapon'; ui.render(); save();
  },
  // several times a second: is this step done, what does the line say, and what should the arrow point at?
  run() {
    if (!this.el) { this.el = $('#coach'); this.ringEl = $('#coachring'); this.arrow = $('#coacharrow'); }
    if (!S || !S.tut || ui.loadingNow || ui.screen === 'title') { if (!this.el.hidden) this.hide(); this.world = null; return; }
    const t = S.tut, q = TUT[t.i]; if (!q) return this.finish(); const here = this.here(q);
    if (here && q.from && !t.on) { t.c = q.from(); t.on = true; }
    if (here && q.tick && Z.on) q.tick(t);
    if (here && q.done(t)) { t.i++; if (t.i >= TUT.length) return this.finish(); this.enterStep(); return this.run(); }
    let text = q.text(t), ring = typeof q.ring === 'function' ? q.ring() : q.ring || ''; this.world = null; const sc = ui.screen;
    if (q.zone && sc !== 'zone') { // on the way to Greenwood, from wherever you are
      if (sc === 'base') { text = 'Tap Travel to leave your base'; ring = '[data-a="go:map"]'; } else if (sc === 'map') { const o = ui.v.zone === 0; text = o ? 'Tap Enter' : 'Tap Greenwood, your first zone'; ring = o ? '[data-a="enter"]' : '[data-a="zone:0"]'; } else { text = 'Tap Base to go back'; ring = '.top [data-a="go:base"]'; }
    } else if ((q.base && sc !== 'base') || (q.room && sc !== q.room && sc !== 'base')) { text = 'Tap Base to go back'; ring = '.top [data-a="go:base"]'; } else if (q.room && sc === 'base') { const f = q.room === 'forge'; text = 'Go back into the ' + (f ? 'Forge' : 'Cookhouse'); ring = ui.sel === (f ? 'forge' : 'cook') ? `[data-a="go:${q.room}"]` : `[data-a="bld:${q.room}"]`; } else if (q.at && Z.on) this.world = q.at();
    if (ui.modal || (sc === 'zone' && ui.page)) { text = ''; ring = ui.page ? (q.inPage ? q.inPage(t) : '[data-a="close"]') : (q.inModal ? q.inModal() : []).find((s) => $(s)) || ''; }
    const key = text + sc; if (key !== this.shown) { this.shown = key; this.el.hidden = !text; this.el.className = sc; this.el.innerHTML = `<b>${t.i + 1}/${TUT.length}</b><span>${text}</span><button data-a="tutSkip">Skip</button>`; }
    const o = ring && $(ring); if (!o || !o.getClientRects().length) { this.ringEl.hidden = this.arrow.hidden = true; return; }
    const r = o.getBoundingClientRect(), a = ui.point({ clientX: r.left, clientY: r.top }), b = ui.point({ clientX: r.right, clientY: r.bottom }), x = Math.max(2, Math.min(a[0], b[0]) - 5), y = Math.max(2, Math.min(a[1], b[1]) - 5);
    Object.assign(this.ringEl.style, { left: x + 'px', top: y + 'px', width: Math.min(842, Math.max(a[0], b[0]) + 5) - x + 'px', height: Math.min(388, Math.max(a[1], b[1]) + 5) - y + 'px' }); this.ringEl.hidden = false;
    this.point(x, y, Math.min(842, Math.max(a[0], b[0]) + 5), Math.min(388, Math.max(a[1], b[1]) + 5), !!ui.modal || sc === 'map' || sc === 'forge' || sc === 'cookhouse');
  },
  // the same bouncing arrow for buttons: above, below or beside them, wherever there is room
  point(x0, y0, x1, y1, side) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let x, y, r;
    if (y1 - y0 > 125 && x1 - x0 > 200) { x = cx; y = y0 + 34; r = 0; } // a big area, like a zone on the map: inside it
    else if (side && x0 > 56) { x = x0 - 25; y = cy; r = -90; } else if (side) { x = x1 + 25; y = cy; r = 90; }
    else if (y0 > 110) { x = cx; y = y0 - 24; r = 0; } else { x = cx; y = y1 + 26; r = 180; }
    this.arrow.style.transform = `translate(${Math.round(x) - 22}px,${Math.round(y) - 23}px) rotate(${r}deg)`; this.arrow.hidden = false;
  },
  // a big arrow over the tree, rock, monster or person, or at the screen's edge when it is out of sight
  draw(c, X, Y, time) {
    const o = this.world; if (!o || !S.tut) return; const x = o.x - X, y = o.y - Y - (o.items ? 40 : o.kind === 'log' ? 74 : o.kind === 'ore' ? 44 : 96), u = Math.round(Math.sin(time * 6) * 4), out = x < 30 || x > VW - 30 || y < 104 || (x > 520 && y > 215) || o.y - Y > VH - 20;
    const ax = clamp(x, 34, VW - 34), ay = clamp(out ? o.y - Y - 20 : y, 124, ax > 520 ? 215 : VH - 110); /* stays clear of the buttons */ let dx = 0, dy = 1; if (out) { const l = Math.hypot(o.x - X - ax, o.y - Y - ay) || 1; dx = (o.x - X - ax) / l; dy = (o.y - Y - ay) / l; }
    c.save(); c.translate(Math.round(ax + dx * u), Math.round(ay + dy * u)); c.rotate(Math.atan2(dy, dx) - Math.PI / 2); c.beginPath(); for (const [i, j] of [[-6, -20], [6, -20], [6, -4], [16, -4], [0, 14], [-16, -4], [-6, -4]]) c.lineTo(i, j); c.closePath(); c.lineJoin = 'miter'; c.lineWidth = 6; c.strokeStyle = '#0f0c1a'; c.stroke(); c.fillStyle = '#ffd050'; c.fill(); c.restore();
  }
};
