'use strict';
// ---------- Greenwood: walking, gathering and fighting ----------
const VW = 844, VH = 390, WW = 7596, WH = 2016, MINX = 36, MAXX = WW - 79, MINY = 128, MAXY = WH - 108, STARTY = 1003;
const IMG = {};
const PONDS = [[1330, 960, 136, 62], [3110, 500, 134, 58], [4300, 1240, 109, 52], [1660, 585, 108, 50], [3440, 950, 125, 56], [860, 525, 92, 44], [2560, 1200, 102, 47]].map(([a, b, c, d]) => [a * BX, b * BY, c * 1.33, d * 1.33]);
const REGIONS = [[0, 'Entrance'], [1600, 'Middle'], [2750, 'Deep'], [3900, 'Far edge']].map(([a, n]) => [a * BX, n]);
const GATE = [4850 * BX, 720 * BY];
// groups of rocks (ore) or oaks (oak) at the ends of the side trails
const GROUPS = [['ore', 1130, 300], ['oak', 330, 1240], ['oak', 2420, 270], ['ore', 2480, 1330], ['ore', 4090, 250], ['oak', 4740, 1290], ['ore', 4500, 270], ['oak', 1050, 1290], ['ore', 3480, 1340], ['oak', 2900, 1330]].map(([t, a, b]) => [t, a * BX, b * BY]);
function rng(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
function pathDist(x, y) {
  let d = 1e9;
  for (const P of TRAILS) for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], dx = bx - ax, dy = (by - ay) * 1.7, px = x - ax, py = (y - ay) * 1.7, t = clamp((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1); d = Math.min(d, Math.hypot(px - t * dx, py - t * dy)); }
  return d;
}
const inPond = (x, y, m = 0) => PONDS.some(([a, b, c, d]) => Math.hypot((x - a) / (c + m), (y - b) / (d + m)) < 1);

const Z = {
  on: false, cv: null, cx: null, cam: [0, 0], p: null, nodes: [], deco: [], mobs: [], fx: [], stick: [0, 0], keys: {},
  region: '', regionT: 0, time: 0, last: 0, raf: 0, champion: true, msgT: 0,

  build() {
    const r = rng(77), far = (l, x, y, d) => l.every((q) => Math.hypot(q.x - x, (q.y - y) * 1.5) > d);
    this.nodes = []; this.deco = []; this.drops = [];
    const camp = (x, y, d) => Object.values(NPCS).some((n) => Math.hypot(n.x - x, (n.y - y) * 1.3) < d) || QUESTS.some((q) => q.need.some((n) => n.t === 'find' && q.id !== 'grove' && (Math.hypot(n.x - x, (n.y - y) * 1.3) < Math.min(d, 105) * 0.7 || (Math.abs(n.x - x) < 64 && y > n.y && y < n.y + 115))));
    const place = (type, x, y) => { const deep = x / WW, lo = 3 + Math.floor(deep * 4), n = lo + Math.floor(r() * 4); this.nodes.push({ type, x, y, kind: type === 'ore' ? 'ore' : 'log', tier: 0, left: n, full: n, back: 0, pic: type === 'ore' ? 'ore' + (1 + Math.floor(r() * 2)) : 'oak' + (1 + Math.floor(r() * 3)), r: type === 'ore' ? 25 : 12, shake: 0 }); };
    const B = NPCS.bram; place('oak', 300, STARTY - 112); place('oak', 470, STARTY + 108); place('ore', B.x + 105, B.y - 10); place('oak', 220, STARTY + 128); place('ore', B.x + 130, B.y + 120); place('oak', B.x - 190, B.y - 120);
    for (const [type, gx, gy] of GROUPS) for (let i = 0; i < 6; i++) { const x = gx + (i % 3 - 1) * 104 + r() * 24 - 12, y = gy + (i < 3 ? -36 : 38) + r() * 16 - 8; if (pathDist(x, y) > 40 && !inPond(x, y, 34)) place(type, x, y); }
    let tries = 0;
    while (this.nodes.length < 430 && tries++ < 24000) {
      const x = 380 + r() * (WW - 660), y = 165 + r() * (WH - 297), type = r() < 0.42 ? 'ore' : 'oak';
      if (camp(x, y, 105) || pathDist(x, y) < 52 || inPond(x, y, 34) || !far(this.nodes, x, y, 92) || Math.hypot(x - GATE[0], y - GATE[1]) < 150) continue;
      place(type, x, y);
    }
    const dec = (pic, x, y, rad = 0) => this.deco.push({ pic, x, y, r: rad });
    for (let x = -20; x < WW; x += 46 + r() * 20) { const d = x / WW + r() * 0.35 > 0.45; dec(d ? 'dark' + (1 + Math.floor(r() * 2)) : 'oak' + (1 + Math.floor(r() * 3)), x, 78 + r() * 34); dec(d ? 'dark2' : 'oak3', x + 20, 40 + r() * 24); }
    for (let x = -20; x < WW; x += 50 + r() * 22) { const d = x / WW + r() * 0.35 > 0.45; dec(d ? 'dark' + (1 + Math.floor(r() * 2)) : 'oak' + (1 + Math.floor(r() * 3)), x, WH - 30 + r() * 26); dec(d ? 'dark2' : 'oak3', x + 24, WH + 24 + r() * 20); }
    for (let y = 130; y < WH - 20; y += 46) { if (y < STARTY - 50 || y > STARTY + 74) dec('oak3', -14 + r() * 24, y); dec('dark2', WW - 28 + r() * 24, y); }
    for (let i = 0; i < 500; i++) { const x = 120 + r() * (WW - 264), y = 145 + r() * (WH - 267); if (camp(x, y, 100) || pathDist(x, y) < 34 || inPond(x, y, 16) || !far(this.nodes, x, y, 40)) continue; const q = r(); dec(q < 0.5 ? (x > 3600 ? 'bush2' : 'bush1') : q < 0.72 ? 'shroom' : 'boulder', x, y, q >= 0.72 ? 32 : 0); }
    this.deco = this.deco.filter((d) => d.pic !== 'boulder' || (far(this.nodes, d.x, d.y, 80) && pathDist(d.x, d.y) > 60));
    // things that belong to somebody stand at the same distance from them, however big the map is
    const by = (k, pic, dx, dy, rad = 0) => dec(pic, NPCS[k].x + dx, NPCS[k].y + dy, rad);
    by('bram', qDone('fence') ? 'fence2' : 'fence', 85, 22); by('bram', 'logs', -67, -24, 20); by('tilda', 'crates', -67, 4, 18); if (qDone('cart')) by('tilda', 'cart', 63, -6, 20); else dec('cart', 1290 * BX, 1300 * BY, 20);
    for (const [x, y] of [[150, 700], [1612, 775], [2762, 790], [3910, 735]]) dec('sign', x * BX, y * BY); dec(qDone('guardian') ? 'gate2' : 'gate', GATE[0], GATE[1], 0); by('wren', 'logs', 66, -18, 20); by('orla', 'shroom', -40, -18); by('orla', 'shroom', 46, 20); by('orla', 'crates', 68, -16, 18); by('aldric', 'banner', -44, -16); by('aldric', 'crates', 50, -24, 18);
    this.mobs = [];
    const spawn = (k, n, x0, x1, l0, l1) => { for (let i = 0; i < n; i++) { let x, y, t = 0; do { x = x0 + (x1 - x0) * ((i + r()) / n); y = 175 + r() * (WH - 312); } while ((inPond(x, y, 40) || camp(x, y, 210) || !far(this.mobs, x, y, 170)) && t++ < 60); this.mobs.push(this.mob(k, x, y, Math.round(l0 + (l1 - l0) * clamp((x - x0) / (x1 - x0), 0, 1)))); } };
    spawn('boar', 42, 1060, 2370, 2, 6); spawn('wolf', 48, 2470, 4080, 7, 12); spawn('spider', 48, 4180, 5780, 13, 19); spawn('bear', 34, 5920, 7140, 20, 25);
    const st = this.mob('stag', 4600 * BX, 400 * BY, 25); st.rare = true; if (Math.random() > 0.35) { st.st = 'dead'; st.t = 90; } this.mobs.push(st); for (const k in ELITES) this.addElite(k);
    this.placeChests();
    // sorted into strips, so walking only checks what is close by
    this.strips = Array.from({ length: Math.ceil(WW / 100) + 1 }, () => [[], []]); this.nodes.forEach((n) => this.strips[Math.floor(n.x / 100)][0].push(n)); this.deco.forEach((d) => { if (d.r) this.strips[clamp(Math.floor(d.x / 100), 0, this.strips.length - 1)][1].push(d); });
  },
  // New chests on every visit: new places, new items. The deeper it lies, the better what is inside
  placeChests() {
    this.chests = []; const need = CHESTS_PER_VISIT; let tries = 0;
    while (this.chests.length < need && tries++ < 4000) {
      const i = this.chests.length, x = 900 + (WW - 1200) * (i + Math.random()) / need, y = 180 + Math.random() * (WH - 340), clear = (l, d) => l.every((o) => Math.hypot(o.x - x, (o.y - y) * 1.4) > d);
      if (inPond(x, y, 30) || pathDist(x, y) < 40 || !clear(this.nodes, 62) || !clear(this.deco.filter((d) => d.r), 60) || !clear(Object.values(NPCS), 160) || Math.hypot(x - GATE[0], y - GATE[1]) < 170) continue;
      const t = rollChest(); this.chests.push({ x, y, t, items: fillChest(t, clamp(Math.round(2 + 23 * (x - 1060) / 6080), 2, 25)), open: false });
    }
  },
  openChest(o) { this.stick = [0, 0]; ui.chest(o); },
  addElite(k) { // a named monster for a quest, there only while that quest needs it
    const e = ELITES[k], q = quest(e.quest); if (!qOn(q.id) || this.mobs.some((m) => m.elite === k)) return; const i = q.need.findIndex((n) => n.k === k); if (needOk(q, i)) return;
    const m = this.mob(e.k, e.x, e.y, e.lv); m.max = m.hp = Math.round(m.max * e.hp); Object.assign(m, { elite: k, title: e.name, size: e.size }); this.mobs.push(m);
  },
  mob(k, x, y, lv) { const hp = Math.round((14 + lv * 7) * MOB_HP * (k === 'bear' ? 1.25 : k === 'stag' ? 1.6 : 1)); return { k, d: MONSTERS[k], x, y, hx: x, hy: y, lv, hp, max: hp, st: 'idle', t: Math.random() * 3, dir: Math.random() < 0.5 ? -1 : 1, vx: 0, vy: 0, anim: Math.random() * 4, hit: 0, stun: 0, tx: x, ty: y, cd: 0 }; },

  enter() {
    this.build(); S.place = 'zone'; S.stat.trips++; S.hp = clamp(S.hp, 1, maxHp());
    this.p = { x: 90, y: STARTY, dir: 's', face: 1, anim: 0, moving: false, act: null, inv: 0, hurt: 0, tonic: 0, stance: 0, thorns: 0, rally: 0, blood: 0, cds: [0, 0], potCd: 0, war: 0, regen: 0 };
    this.fx = []; this.stick = [0, 0]; this.keys = {}; this.region = ''; this.nearR = null; this.warnT = 0; this.champion = true; this.time = 0;
    this.cam = [0, clamp(STARTY - VH / 2, 0, WH - VH)]; this.on = true; this.last = performance.now(); cancelAnimationFrame(this.raf);
    const loop = (t) => { if (!this.on) return; const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t; this.step(dt); this.draw(); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  },
  leave() { this.on = false; cancelAnimationFrame(this.raf); S.place = 'base'; save(); },

  say(text, color = '#fff6dc', x = this.p.x, y = this.p.y - 62, big = false) { this.fx.push({ text, color, x, y, t: 0, life: big ? 1.5 : 1.05, big }); },
  solid(x, y, me) {
    if (inPond(x, y, 6)) return true;
    const c = clamp(Math.floor(x / 100), 0, this.strips.length - 1), near = [this.strips[c - 1], this.strips[c], this.strips[c + 1]].filter(Boolean);
    for (const [l] of near) for (const n of l) if ((n.left > 0 || n.kind === 'ore') && Math.abs(n.x - x) < 44 && Math.hypot(n.x - x, (n.y - y) * 1.7) < n.r + me) return true;
    for (const [, l] of near) for (const d of l) if (Math.abs(d.x - x) < 60 && Math.hypot(d.x - x, (d.y - y) * 1.7) < d.r + me) return true;
    for (const k in NPCS) if (Math.hypot(NPCS[k].x - x, (NPCS[k].y - y) * 1.7) < 12 + me) return true;
    if (Math.abs(x - GATE[0]) < 54 + me && y > GATE[1] - 40 && y < GATE[1] + 26) return true;
    return false;
  },
  move(o, dx, dy, me) {
    const stuck = this.solid(o.x, o.y, me), nx = clamp(o.x + dx, MINX, MAXX), ny = clamp(o.y + dy, MINY, MAXY);
    if (stuck || !this.solid(nx, o.y, me)) o.x = nx; if (stuck || !this.solid(o.x, ny, me)) o.y = ny;
  },
  nearNode() {
    let b = null, bd = 1e9;
    for (const n of this.nodes) { if (n.left < 1) continue; const d = Math.hypot(n.x - this.p.x, (n.y - this.p.y) * 1.5) - n.r; if (d < 30 && d < bd) { bd = d; b = n; } }
    return b;
  },
  // the closest monster or resource you can use right now
  nearMob(max = 62) {
    let b = null, bd = max;
    for (const m of this.mobs) { if (m.st === 'dead') continue; const d = Math.hypot(m.x - this.p.x, (m.y - this.p.y) * 1.3) - m.d.r; if (d < bd) { bd = d; b = m; } }
    return b;
  },
  nearNpc() { for (const k in NPCS) if (Math.hypot(NPCS[k].x - this.p.x, (NPCS[k].y - this.p.y) * 1.3) < 62) return k; return null; },
  mode() {
    const a = this.p.act; if (a) return a.k === 'fight' ? 'fight' : a.n.kind; if (this.nearNpc()) return 'talk';
    const n = this.nearNode(), m = this.nearMob(); if (m && !(n && Math.hypot(n.x - this.p.x, (n.y - this.p.y) * 1.5) - n.r < 8)) return 'fight'; return n ? n.kind : 'none';
  },

  // ----- one tap starts mining, chopping or fighting. Walking stops it -----
  main() {
    const p = this.p; if (!this.on || p.act) return; p.goal = null; const md = this.mode();
    if (md === 'none') return this.say('Walk up to something first', '#ffe8a0');
    if (md === 'talk') { this.stick = [0, 0]; return ui.talk(this.nearNpc()); }
    if (md === 'fight') { if (!S.eq.Weapon) return this.say('Equip a sword first', '#ffb090'); return this.fight(this.nearMob()); }
    this.gather(this.nearNode());
  },
  gather(n) { const p = this.p, w = gatherWhy(n.kind, n.tier); if (w) return this.say(w, '#ffb090'); p.act = { k: 'gather', n, t: 0, c: 0 }; p.face = n.x >= p.x ? 1 : -1; },

  // ----- tap a tree, rock, monster or person: the hero walks there and starts -----
  tapAt(sx, sy) {
    const x = sx + this.cam[0], y = sy + this.cam[1], p = this.p, best = (l) => l.sort((a, b) => b.y - a.y)[0]; // the one drawn in front wins
    const m = best(this.mobs.filter((q) => { const s = q.size || 1; return q.st !== 'dead' && Math.abs(x - q.x) < 36 * s && y > q.y - 60 * s && y < q.y + 14; }));
    if (m) { if (p.act && p.act.m === m) return; if (!S.eq.Weapon) return this.say('Equip a sword first', '#ffb090'); return this.goTo('mob', m); }
    const k = Object.keys(NPCS).find((q) => Math.abs(x - NPCS[q].x) < 26 && y > NPCS[q].y - 76 && y < NPCS[q].y + 12); if (k) return this.goTo('npc', NPCS[k], k);
    const box = (o, pic) => { const b = PROPS[pic]; return Math.abs(x - o.x) < Math.max(24, b[2] * 0.42) && y > o.y - b[5] + 4 && y < o.y + 14; };
    const n = best(this.nodes.filter((q) => box(q, q.left > 0 ? q.pic : q.kind === 'ore' ? 'dead1' : 'stump')));
    if (n) { if (p.act && p.act.n === n) return; if (n.left < 1) return this.say(n.kind === 'ore' ? 'Empty. It fills up again soon' : 'Cut down. It grows back soon', '#ffe8a0', n.x, n.y - 40); const w = gatherWhy(n.kind, n.tier); if (w) return this.say(w, '#ffb090'); return this.goTo('node', n); }
    const h = this.chests.find((q) => !q.done && Math.abs(x - q.x) < 30 && y > q.y - 48 && y < q.y + 14); if (h) return this.goTo('chest', h);
    const d = best(this.deco.filter((q) => /oak|dark/.test(q.pic) && box(q, q.pic))); if (d) this.say('Too thick to chop', '#d8d0c0', x, y - 10);
  },
  reached(g, x = this.p.x, y = this.p.y, closer = 0) {
    const o = g.o; if (g.k === 'mob') return Math.hypot(o.x - x, (o.y - y) * 1.3) - o.d.r < 46 - closer;
    if (g.k === 'chest') return Math.hypot(o.x - x, (o.y - y) * 1.3) < 40 - closer;
    return g.k === 'npc' ? Math.hypot(o.x - x, (o.y - y) * 1.3) < 52 - closer : Math.hypot(o.x - x, (o.y - y) * 1.5) - o.r < 24 - closer;
  },
  goTo(k, o, id) {
    const p = this.p, g = { k, o, id, path: [], again: 0, stuck: 0, tries: 0, lx: p.x, ly: p.y }; p.act = null; p.back = null; p.goal = null;
    if (!this.reached(g)) { g.path = this.route(g); if (!g.path) return this.say("Can't get there", '#ffb090'); } p.goal = g;
  },
  clear(ax, ay, bx, by) { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 7); for (let i = 1; i <= n; i++) if (this.solid(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, 10)) return false; return true; },
  route(g) { // shortest way round trees, rocks and ponds (A* on a small grid), then straightened
    const C = 14, p = this.p, o = g.o, x0 = Math.max(MINX, Math.min(p.x, o.x) - 320), y0 = Math.max(MINY, Math.min(p.y, o.y) - 320), W = Math.ceil((Math.min(MAXX, Math.max(p.x, o.x) + 320) - x0) / C) + 1, H = Math.ceil((Math.min(MAXY, Math.max(p.y, o.y) + 320) - y0) / C) + 1;
    const cost = new Float32Array(W * H).fill(1e9), from = new Int32Array(W * H).fill(-1), shut = new Int8Array(W * H), bins = [], at = (i) => [x0 + (i % W) * C, y0 + Math.floor(i / W) * C];
    const h = (x, y) => Math.max(0, Math.hypot(o.x - x, o.y - y) - 60) / C, push = (i, f) => { const b = Math.floor(f * 2); (bins[b] = bins[b] || []).push(i); }, s = clamp(Math.round((p.y - y0) / C), 0, H - 1) * W + clamp(Math.round((p.x - x0) / C), 0, W - 1);
    cost[s] = 0; push(s, h(p.x, p.y)); let end = -1;
    for (let b = 0; b < bins.length && end < 0; b++) while (bins[b] && bins[b].length) {
      const i = bins[b].pop(); if (shut[i]) continue; shut[i] = 1; const [x, y] = at(i); if (this.reached(g, x, y, 5)) { end = i; break; } const cx = i % W, cy = Math.floor(i / W);
      for (let q = 0; q < 8; q++) {
        const dx = [1, -1, 0, 0, 1, 1, -1, -1][q], dy = [0, 0, 1, -1, 1, -1, 1, -1][q], X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X, c = cost[i] + (q < 4 ? 1 : 1.42);
        if (shut[j] || c >= cost[j]) continue; const [nx, ny] = at(j); if (nx > MAXX || ny > MAXY || this.solid(nx, ny, 11)) { shut[j] = 1; continue; }
        cost[j] = c; from[j] = i; const f = Math.floor((c + h(nx, ny)) * 2); (bins[Math.max(b, f)] = bins[Math.max(b, f)] || []).push(j);
      }
    }
    if (end < 0) return null; const pts = []; for (let i = end; i >= 0; i = from[i]) pts.unshift(at(i)); pts[0] = [p.x, p.y];
    const out = []; let a = 0; while (a < pts.length - 1) { let b = pts.length - 1; while (b > a + 1 && !this.clear(...pts[a], ...pts[b])) b--; out.push(pts[b]); a = b; } return out;
  },
  follow(dt) { // returns which way to walk this moment
    const p = this.p, g = p.goal, o = g.o;
    if ((g.k === 'mob' && o.st === 'dead') || (g.k === 'node' && o.left < 1)) { p.goal = null; return [0, 0]; }
    if (this.reached(g)) { p.goal = null; if (g.k === 'mob') this.fight(o); else if (g.k === 'npc') ui.talk(g.id); else if (g.k === 'chest') this.openChest(o); else this.gather(o); return [0, 0]; }
    g.again += dt; g.stuck += dt;
    if (g.stuck > 0.5) { if (Math.hypot(p.x - g.lx, p.y - g.ly) < 9) { g.again = 9; if (++g.tries > 4) { p.goal = null; this.say("Can't get there", '#ffb090'); return [0, 0]; } } g.stuck = 0; g.lx = p.x; g.ly = p.y; }
    if (!g.path.length || g.again > (g.k === 'mob' ? 0.6 : 8)) { g.again = 0; g.path = this.route(g) || []; if (!g.path.length) { p.goal = null; this.say("Can't get there", '#ffb090'); return [0, 0]; } }
    while (g.path.length > 1 && Math.hypot(g.path[0][0] - p.x, g.path[0][1] - p.y) < 5) g.path.shift();
    const dx = g.path[0][0] - p.x, dy = (g.path[0][1] - p.y) / 0.76, l = Math.hypot(dx, dy); if (l < 3) { g.path.shift(); return [0, 0]; } return [dx / l, dy / l];
  },
  // monsters attack on sight until your combat level is 3 above theirs
  angry(m) { return combatLevel(S) < m.lv + SAFE_LEVELS; },
  // How far out of your depth you are: 0 = fine, up to 4 levels above you. After that a monster sees you from much further, outruns you, brings friends and won't let go
  over(m) { return Math.max(0, m.lv - combatLevel(S) - DEEP_LEVELS); },
  notice(m) { const o = this.over(m); return o ? Math.min(480, m.d.aggro * 1.3 + 110 + o * 50) : m.d.aggro * clamp(1 + (m.lv - combatLevel(S)) * NOTICE_PER_LEVEL, 1, NOTICE_MAX); },
  pack(m) { const o = this.over(m); return o > 1 ? 9 : o ? 5 : 2; }, // how many may fight you at once
  fight(m) { m.st = 'fight'; m.cd = Math.max(m.cd, 0.9); this.p.act = { k: 'fight', m, t: 0, len: swingTime(), walk: 0, side: this.p.x <= m.x ? -1 : 1, done: false }; },
  hurtMob(m, mult = 1, opt = {}) {
    const p = this.p; if (m.st === 'dead') return;
    if (m.st !== 'fight') { m.st = 'fight'; m.cd = 1; }
    if (!opt.sure && Math.random() > hitChance(m.lv)) return this.say('Miss', '#d8d0c0', m.x, m.y - 50);
    const crit = Math.random() < critChance(); const max = maxHit(); let d = (crit ? max * (1 + 0.12 * rank(4)) : roll(max)) * mult; // a critical hit always lands the max
    if (m.hp < m.max * 0.3) d *= 1 + 0.25 * rank(8);
    d = Math.max(1, Math.round(d)); m.hp -= d; m.hit = 0.14;
    this.say(d + (crit ? '!' : ''), crit ? '#ffd050' : '#ffffff', m.x + (Math.random() * 16 - 8), m.y - 52, crit);
    if (opt.stun) m.stun = opt.stun;
    if (m.hp <= 0) this.kill(m); return d;
  },
  kill(m) {
    const p = this.p, x = 4 + m.lv * 0.9, lucky = 1 + 0.2 * rank(26); m.st = 'dead'; m.t = m.elite ? 1e9 : m.rare ? 240 : 30; S.stat.kills++; S.stat.k[m.k] = (S.stat.k[m.k] || 0) + 1; S.stat.above = Math.max(S.stat.above, m.lv - combatLevel(S)); if (S.hp > 0 && S.hp < maxHp() * 0.1) S.stat.close++; p.blood = 5; if (rank(16)) S.hp = Math.min(maxHp(), S.hp + maxHp() * 0.02 * rank(16));
    gainXp(S.train, x); gainXp('vit', x * VIT_SHARE); this.say('+' + Math.round(x) + ' ' + skillName(S.train) + ' XP', '#a5f0e4', m.x, m.y - 40);
    const g = Math.round(m.lv * (1 + Math.random()) * lucky * (m.rare ? 6 : 1)) + 1; S.gold += g; this.say('+' + g + ' gold', '#ffd050', m.x, m.y - 70);
    let row = 0; const got = {}; m.d.loot.forEach(([id, c]) => { if (Math.random() < c * lucky) got[id] = (got[id] || 0) + 1; }); if (S.tut && !got.raw0) got.raw0 = 1;
    Object.keys(got).forEach((id) => { const lost = addTo('bag', id, got[id]); this.say(lost ? 'Bag is full' : '+' + got[id] + ' ' + item(id).name, lost ? '#ffb090' : '#e8f4c8', m.x, m.y - 84 - row++ * 14); });
    questEvent('kill', m.k); if (m.elite) { questEvent('elite', m.elite); if (m.elite === 'guardian') this.say('The stag is free!', '#a5f0e4', m.x, m.y - 100, true); }
    const find = rareDrop(m); if (find) { this.drops.push({ id: find, x: m.x, y: m.y, t: 0 }); ui.toast('Rare find: ' + item(find).name + '!'); }
    ui.feats();
  },
  hurtMe(dmg, m) {
    const p = this.p; if (p.inv > 0 || !this.on) return false;
    let d = dmg * takenScale(); if (S.hp < maxHp() * 0.35) d *= 1 - 0.08 * rank(15); if (p.stance > 0) d *= 0.35;
    if (Math.random() < dodgeChance()) return this.say('Dodge', '#d8f0c0');
    if (Math.random() < blockChance()) { d *= blockScale(); this.say('Block', '#a8d8e8', p.x, p.y - 76); }
    d = Math.max(1, Math.round(d)); { S.hp -= d; p.hurt = 0.25; this.say('-' + d, '#ff7a60'); }
    if (p.thorns > 0 && m && m.st !== 'dead') this.hurtMob(m, 0.6, { sure: true });
    if (S.hp <= 0) { if (rank(27) && this.champion) { this.champion = false; S.hp = Math.round(maxHp() * 0.5); p.inv = 2; this.say('Champion! You get back up', '#ffd050', p.x, p.y - 76, true); } else this.fall(); }
    return true;
  },
  fall() { S.stat.falls++; const lost = Math.floor(S.gold * 0.1); S.gold -= lost; S.hp = Math.round(maxHp() * 0.5); this.on = false; ui.defeated(lost); },
  heal(id, none = 'Nothing to eat') { // one tap on food or a potion
    const p = this.p; if (p.potCd > 0) return; if (!id) return this.say(none, '#ffb090'); if (S.hp >= maxHp()) return this.say('Health is full', '#e8f4c8');
    takeFrom('bag', id, 1); const h = healed(potHeal(id) || FOODS[+id.slice(3)][2]); S.hp = Math.min(maxHp(), S.hp + h); p.potCd = HEAL_WAIT; this.say('+' + h, '#8ef08a');
  },
  potion(id = bestPotion()) { this.heal(id, 'No potions'); },
  eat(id = bestFood()) { this.heal(id, 'No food'); },
  // Specials go off by themselves during a fight, as soon as they are ready
  special(i) {
    const p = this.p, id = S.spec[i], a = p.act; if (id === null || id === undefined || p.cds[i] > 0 || !a || a.k !== 'fight') return; const t = TALENTS[id], k = rank(id), m = a.m; if (!k) return;
    const around = (r) => this.mobs.filter((q) => q === m || (q.st !== 'dead' && Math.hypot(q.x - p.x, (q.y - p.y) * 1.3) < r + q.d.r)), hurt = S.hp < maxHp() * 0.65;
    if ((id === 19 || id === 21) && !hurt) return; if ([1, 3, 5, 10, 21].includes(id) && a.walk !== -1) return;
    p.cds[i] = p['cm' + i] = t.cd * (1 - 0.06 * rank(24)); this.say(t.name, '#a5f0e4', p.x, p.y - 90);
    if (id === 1) this.hurtMob(m, 1.8 + k * 0.4, { sure: true });
    else if (id === 3) { this.ring(82, '#ffe8b0'); around(70).forEach((q) => this.hurtMob(q, 1 + k * 0.25, { sure: true })); }
    else if (id === 5) { this.ring(105, '#ffb070'); around(90).forEach((q) => this.hurtMob(q, 0.8 + k * 0.2, { sure: true, stun: 1.8 + k * 0.6 })); }
    else if (id === 10) this.hurtMob(m, 1 + k * 0.2, { sure: true, stun: 1.8 + k * 0.6 });
    else if (id === 12) p.stance = 4 + k;
    else if (id === 14) p.thorns = 6 + k * 1.5;
    else if (id === 19) { const h = Math.round(maxHp() * (0.2 + k * 0.08)); S.hp = Math.min(maxHp(), S.hp + h); this.say('+' + h, '#8ef08a'); }
    else if (id === 21) { const d = this.hurtMob(m, 1.1 + k * 0.25, { sure: true }) || 0, h = Math.round(d * 0.7); S.hp = Math.min(maxHp(), S.hp + h); this.say('+' + h, '#8ef08a'); }
    else if (id === 23) p.rally = 6 + k * 2;
  },
  ring(r, color) { this.fx.push({ ring: r, color, x: this.p.x, y: this.p.y, t: 0, life: 0.3 }); },

  // ----- one step of the world -----
  step(dt) {
    const p = this.p; this.time += dt;
    ['inv', 'hurt', 'tonic', 'stance', 'thorns', 'rally', 'blood', 'potCd'].forEach((k) => { if (p[k] > 0) p[k] -= dt; }); p.cds = p.cds.map((c) => Math.max(0, c - dt));
    if (rank(25)) { p.regen += dt * maxHp() * 0.001 * rank(25); if (p.regen >= 1) { S.hp = Math.min(maxHp(), S.hp + 1); p.regen -= 1; } }
    p.war = (p.act && p.act.k === 'fight') || this.mobs.some((m) => m.st === 'fight') ? 1.5 : Math.max(0, p.war - dt); // in a fight, and a moment after
    p.calm = this.mobs.some((m) => m.st !== 'dead' && m.st !== 'idle' && m.st !== 'home') ? 0 : (p.calm || 0) + dt; // heal slowly when nothing is chasing you
    if (p.calm > 4 && S.hp < maxHp()) { p.regen += dt * maxHp() * SLOW_HEAL; if (p.regen >= 1) { S.hp = Math.min(maxHp(), S.hp + Math.floor(p.regen)); p.regen %= 1; } }
    // walking
    let [sx, sy] = this.stick; const K = this.keys; if (K.l || K.r || K.u || K.d) { sx = (K.r ? 1 : 0) - (K.l ? 1 : 0); sy = (K.d ? 1 : 0) - (K.u ? 1 : 0); } if (p.goal) { if (Math.hypot(sx, sy) > 0.18) p.goal = null; else [sx, sy] = this.follow(dt); } const l = Math.hypot(sx, sy);
    if (l > 0.18) {
      p.act = null; p.back = null;
      const s = 122 * Math.min(1, l) / Math.max(l, 1e-6) * (p.tonic > 0 ? 1.35 : 1) * (p.rally > 0 ? 1.2 : 1);
      this.move(p, sx * s * dt, sy * s * 0.76 * dt, 9); p.moving = true; p.anim += dt * s / 15;
      if (!p.act) { if (Math.abs(sx) > Math.abs(sy) * 0.8) { p.dir = 's'; p.face = sx > 0 ? 1 : -1; } else p.dir = sy > 0 ? 'f' : 'b'; }
    } else p.moving = false;
    // swinging and gathering
    const a = p.act;
    if (a && a.k === 'fight') {
      const m = a.m; if (m.st === 'dead') p.act = null;
      else {
        const tx = m.x + a.side * (m.d.r + 20), dx = tx - p.x, dy = m.y - p.y, far = Math.hypot(dx, dy); p.face = m.x >= p.x ? 1 : -1;
        if (a.walk >= 0 && far > 9 && a.walk < 2.5) { a.walk += dt; const s = Math.min(far, 122 * dt); this.move(p, dx / far * s, dy / far * s, 4); p.moving = true; p.dir = 's'; p.anim += dt * 8; } // step up to it
        else {
          a.walk = -1; const sp = (p.rally > 0 ? 1.3 : 1) * (p.blood > 0 ? 1 + 0.08 * rank(6) : 1); a.t += dt * sp;
          if (!a.done && a.t > a.len * 0.5) { a.done = true; this.hurtMob(m); }
          if (a.t >= a.len) { a.t -= a.len; a.done = false; } this.special(0); this.special(1);
        }
        if (m.st === 'dead') { const q = this.mobs.find((o) => o.st === 'fight' && Math.hypot(o.x - p.x, o.y - p.y) < 110); if (q) this.fight(q); else { p.act = null; const n = p.back; p.back = null; if (n && n.left > 0 && !gatherWhy(n.kind, n.tier) && Math.hypot(n.x - p.x, (n.y - p.y) * 1.5) - n.r < 60) { p.act = { k: 'gather', n, t: 0, c: 0 }; p.face = n.x >= p.x ? 1 : -1; } } } // back to work
      }
    } else if (a && a.k === 'gather') {
      const n = a.n, id = n.kind + n.tier, T = gatherTime(n.kind, n.tier); const was = a.c % 0.62; a.c += dt; if (was < 0.4 && a.c % 0.62 >= 0.4) { n.shake = 0.15; this.chips(n); }
      a.t += dt; if (a.t >= T) {
        a.t -= T; const sk = n.kind === 'ore' ? 'mine' : 'wood', two = Math.random() < S.sk[sk][0] / 100 ? 2 : 1, left = addTo('bag', id, two), got = two - left; n.left--; S.stat[id] = (S.stat[id] || 0) + got;
        this.say('+' + got + ' ' + item(id).name + (got > 1 ? ' bonus!' : ''), got > 1 ? '#ffd050' : '#fff6dc', n.x, n.y - 58); gainXp(sk, GATHER_XP[n.tier]); questEvent('gather', id, got); ui.feats();
        if (n.left < 1) { n.back = 30; p.act = null; } else { const w = gatherWhy(n.kind, n.tier); if (w) { this.say(w, '#ffb090'); p.act = null; } }
      }
    }
    for (const n of this.nodes) { if (n.shake > 0) n.shake -= dt; if (n.left < 1) { n.back -= dt; if (n.back <= 0 && Math.hypot(n.x - p.x, n.y - p.y) > 50) n.left = n.full; } }
    for (const d of this.drops) { d.t += dt; if (d.t > 0.8 && Math.hypot(d.x - p.x, d.y - p.y) < 42) { if (!addTo('bag', d.id, 1)) { d.got = true; S.stat.rare++; ui.feats(); this.say('+1 ' + item(d.id).name, '#ffd050', p.x, p.y - 76, true); } else if (!(d.full > this.time)) { d.full = this.time + 3; this.say('Bag is full', '#ffb090'); } } }
    this.drops = this.drops.filter((d) => !d.got); questFind(p.x, p.y);
    for (const m of this.mobs) this.think(m, dt);
    for (const f of this.fx) { f.t += dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 260 * dt; } } this.fx = this.fx.filter((f) => f.t < f.life);
    // region and camera
    const g = REGIONS.filter((q) => p.x >= q[0]).pop()[1]; if (g !== this.region) { this.region = g; this.regionT = 2.6; }
    const ri = REGIONS.findIndex((q) => q[0] - 520 > p.x), near = REGIONS[(ri < 0 ? REGIONS.length : ri) - 1], lv = [0, 7, 13, 20][REGIONS.indexOf(near)]; // a warning a little before the monsters can see you
    if (near !== this.nearR) { if (this.nearR && near[0] > this.nearR[0] && lv > combatLevel(S) + DEEP_LEVELS) { this.warn = lv; this.warnT = 4.5; } this.nearR = near; } if (this.warnT > 0) this.warnT -= dt; if (this.regionT > 0) this.regionT -= dt;
    if (p.x > S.stat.far) { S.stat.far = Math.round(p.x); if (Math.floor(p.x / 100) !== Math.floor((p.x - 3) / 100)) ui.feats(); }
    const cx = clamp(p.x - VW / 2 + p.face * 24, 0, WW - VW), cy = clamp(p.y - VH / 2 - 14, 0, WH - VH), q = 1 - Math.pow(0.002, dt); this.cam[0] += (cx - this.cam[0]) * q; this.cam[1] += (cy - this.cam[1]) * q;
    ui.hud();
  },
  chips(n) { for (let i = 0; i < 4; i++) this.fx.push({ chip: n.kind === 'ore' ? (i % 2 ? '#c8703c' : '#9c9ca2') : (i % 2 ? '#a07444' : '#5b9a4c'), x: n.x + (this.p.x - n.x) * 0.45, y: n.y - 16, vx: Math.random() * 120 - 60, vy: -60 - Math.random() * 70, t: 0, life: 0.45 }); },

  think(m, dt) {
    const p = this.p, d = m.d, dx = p.x - m.x, dy = p.y - m.y, dist = Math.hypot(dx, dy * 1.3); if (m.hit > 0) m.hit -= dt; if (m.cd > 0) m.cd -= dt; if (m.bite > 0) m.bite -= dt;
    if (m.st === 'dead') { m.t -= dt; if (m.t <= 0 && dist > 260) { if (m.rare && Math.random() > 0.35) { m.t = 120; return; } Object.assign(m, this.mob(m.k, m.hx, m.hy, m.lv), { rare: m.rare }); } return; }
    if (dist > 760 && m.st === 'idle') return;
    if (m.stun > 0) { m.stun -= dt; if (!p.act && !this.angry(m)) { m.stun = 0; m.st = 'home'; } return; }
    const go = (x, y, s) => { const l = Math.hypot(x, y) || 1; this.move(m, x / l * s * dt, y / l * s * 0.8 * dt, 8); m.anim += dt * s / 13; if (Math.abs(x) > 2) m.dir = x > 0 ? 1 : -1; };
    if (m.st === 'idle') {
      if (this.angry(m) && dist < this.notice(m) && this.mobs.filter((q) => q.st === 'fight').length < this.pack(m)) { m.st = 'fight'; m.cd = 0.5; this.say('!', '#ff8a60', m.x, m.y - 58, true); return; }
      if (this.nearMob(80) === m && !p.act) return; // stands still while you walk up
      m.t -= dt; if (m.t <= 0) { m.t = 1.5 + Math.random() * 3; m.walk = Math.random() < 0.6; m.tx = m.hx + Math.random() * 120 - 60; m.ty = clamp(m.hy + Math.random() * 80 - 40, MINY, MAXY); }
      if (m.walk && Math.hypot(m.tx - m.x, m.ty - m.y) > 6) { go(m.tx - m.x, m.ty - m.y, d.speed * 0.35); m.moving = true; } else m.moving = false;
    } else if (m.st === 'fight') {
      const mine = p.act && p.act.k === 'fight' && p.act.m === m, busy = p.act && p.act.k === 'fight', reach = d.r + 36;
      const o = this.over(m); if (!mine && (dist > (o ? 560 : 260) || Math.hypot(m.x - m.hx, m.y - m.hy) > (o ? 1100 : 340) || (!busy && !this.angry(m)))) { m.st = 'home'; return; } // gives up
      m.dir = dx > 0 ? 1 : -1; m.moving = false; if (mine && p.act.walk >= 0) return;
      if (!mine && dist > reach) { go(dx, dy, o ? Math.max(d.speed, 148 + Math.min(40, o * 8)) : d.speed); m.moving = true; return; }
      if (!busy && !p.moving && S.eq.Weapon) { if (p.act && p.act.k === 'gather') p.back = p.act.n; this.fight(m); return; } // standing still: fight back
      if (m.cd <= 0) { m.cd = (m.k === 'bear' ? 2.3 : 1.8) * (o ? 0.75 : 1); m.bite = 0.3; if (Math.random() < 0.82) this.hurtMe(Math.random() * mobMaxHit(m) * (1 + 0.15 * o), m); else this.say('Miss', '#d8d0c0'); }
    }
    else if (m.st === 'home') { go(m.hx - m.x, m.hy - m.y, d.speed * 1.3); m.hp = Math.min(m.max, m.hp + m.max * 0.3 * dt); if (Math.hypot(m.hx - m.x, m.hy - m.y) < 14) { m.st = 'idle'; m.t = 1; m.hp = m.max; m.moving = false; } }
  },

  // ----- drawing -----
  draw() {
    const c = this.cx, p = this.p, X = Math.round(this.cam[0]), Y = Math.round(this.cam[1]); c.imageSmoothingEnabled = false; c.setTransform(2, 0, 0, 2, 0, 0);
    for (let i = Math.floor(X / 844); i <= Math.min(8, Math.floor((X + VW - 1) / 844)); i++) if (IMG['g' + i]) c.drawImage(IMG['g' + i], i * 844 - X, -Y);
    const shadow = (x, y, w) => { c.fillStyle = 'rgba(10,8,24,.3)'; c.beginPath(); c.ellipse(Math.round(x - X), Math.round(y - Y), w, w * 0.36, 0, 0, 7); c.fill(); };
    const list = []; const vis = (x, y) => x > X - 90 && x < X + VW + 90 && y > Y - 40 && y < Y + VH + 130;
    for (const d of this.deco) if (vis(d.x, d.y)) list.push([d.pic.startsWith('gate') ? d.y - 12 : d.y, () => this.prop(d.pic, d.x, d.y, X, Y)]);
    for (const n of this.nodes) if (vis(n.x, n.y)) list.push([n.y, () => { const s = n.shake > 0 ? Math.round(Math.sin(n.shake * 90) * 2) : 0; if (n.left > 0) this.prop(n.pic, n.x + s, n.y, X, Y); else this.prop(n.kind === 'ore' ? 'dead1' : 'stump', n.x, n.y, X, Y); }]);
    for (const m of this.mobs) if (m.st !== 'dead' && vis(m.x, m.y)) list.push([m.y, () => this.drawMob(m, X, Y, shadow)]);
    for (const k in NPCS) if (vis(NPCS[k].x, NPCS[k].y)) list.push([NPCS[k].y, () => this.drawNpc(k, X, Y, shadow)]);
    for (const id in S.q.on) { const q = quest(id); if (q) q.need.forEach((n, i) => { // places to find, marked when you get close
      if (n.t !== 'find' || S.q.on[id][i] || !vis(n.x, n.y)) return; list.push([n.y, () => { if (n.pic) this.prop(n.pic, n.x, n.y, X, Y); this.label('?', n.x - X, n.y - Y - (n.pic ? 42 : 60) + Math.round(Math.sin(this.time * 4) * 2), 32, '#ffd050'); }]); }); }
    for (const q of this.chests) if (!q.done && vis(q.x, q.y)) list.push([q.y, () => { shadow(q.x, q.y - 3, 22); if (IMG.chest) c.drawImage(IMG.chest, q.t * 48, q.open ? 52 : 0, 48, 52, Math.round(q.x - X) - 24, Math.round(q.y - Y) - 48, 48, 52); }]);
    for (const d of this.drops) if (vis(d.x, d.y)) list.push([d.y, () => { const it = item(d.id), u = Math.round(Math.sin(this.time * 4) * 2); shadow(d.x, d.y, 12); if (IMG[it.sheet]) c.drawImage(IMG[it.sheet], it.x * 44, it.y * 44, 44, 44, Math.round(d.x - X) - 18, Math.round(d.y - Y) - 38 + u, 36, 36); }]);
    list.push([p.y, () => this.drawHero(X, Y, shadow)]); list.sort((a, b) => a[0] - b[0]); for (const q of list) q[1]();
    // where you are walking to
    const arrow = (x, y) => { c.fillStyle = '#ffe8a0'; const u = Math.round(Math.sin(this.time * 6) * 2); c.fillRect(x - 5, y + 14 + u, 10, 3); c.fillRect(x - 3, y + 11 + u, 6, 3); c.fillRect(x - 1, y + 8 + u, 2, 3); };
    if (p.goal) arrow(Math.round(p.goal.o.x - X), Math.round(p.goal.o.y - Y));
    if (p.act && p.act.k === 'gather') { const n = p.act.n, x = Math.round(n.x - X), y = Math.round(n.y - Y); c.fillStyle = '#0f0c1a'; c.fillRect(x - 27, y + 12, 54, 9); c.fillStyle = '#e2ab45'; c.fillRect(x - 25, y + 14, Math.round(50 * Math.min(1, p.act.t / gatherTime(n.kind, n.tier))), 5); }
    const deep = clamp((p.x - 2250) / 4500, 0, 1) * 0.2; if (deep > 0.01) { c.fillStyle = 'rgba(10,12,40,' + deep.toFixed(3) + ')'; c.fillRect(0, 0, VW, VH); }
    c.textAlign = 'center'; c.lineJoin = 'round';
    for (const f of this.fx) {
      const x = Math.round(f.x - X), y = Math.round(f.y - Y), k = f.t / f.life;
      if (f.ring) { c.globalAlpha = 1 - k; c.strokeStyle = f.color; c.lineWidth = 5; c.beginPath(); c.ellipse(x, y, f.ring * (0.5 + k * 0.5), f.ring * 0.7 * (0.5 + k * 0.5), 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
      else if (f.chip) { c.fillStyle = f.chip; c.fillRect(x, y, 3, 3); }
      else { c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; c.font = (f.big ? 26 : 19) + 'px "Jersey 15", monospace'; c.lineWidth = 4; c.strokeStyle = '#0f0c1a'; const yy = y - Math.round(k * 22); c.strokeText(f.text, x, yy); c.fillStyle = f.color; c.fillText(f.text, x, yy); c.globalAlpha = 1; }
    }
    if (Math.hypot(p.x - GATE[0], p.y - GATE[1]) < 150) this.label(qDone('guardian') ? 'Dungeon: coming soon' : 'Sealed: ' + S.q.seal + ' of 4 pieces', GATE[0] - X, GATE[1] - Y - 104, 20, '#a5f0e4');
    tut.draw(c, X, Y, this.time);
    if (this.regionT > 0) { c.globalAlpha = Math.min(1, this.regionT); this.label('Greenwood: ' + this.region, VW / 2, 156, 30, '#ffe8a0'); c.globalAlpha = 1; }
    if (this.warnT > 0) { this.label('Danger ahead: level ' + this.warn + ' and up', VW / 2, 128, 28, '#ff8a6a'); this.label('They will swarm you. Come back stronger', VW / 2, 150, 20, '#ffd0b8'); }
    if (S.hp < maxHp() * 0.3) { c.strokeStyle = 'rgba(200,40,40,.45)'; c.lineWidth = 14; c.strokeRect(0, 0, VW, VH); }
  },
  label(t, x, y, size, color) { const c = this.cx; c.textAlign = 'center'; c.font = size + 'px "Jersey 15", monospace'; c.lineWidth = 5; c.strokeStyle = '#0f0c1a'; c.strokeText(t, x, y); c.fillStyle = color; c.fillText(t, x, y); },
  prop(k, x, y, X, Y) {
    const b = PROPS[k], p = this.p, c = this.cx; if (!IMG.props) return;
    const hides = b[3] > 70 && !k.startsWith('gate') && y > p.y && y - b[5] < p.y - 14 && Math.abs(x - p.x) < b[2] * 0.42; if (hides) c.globalAlpha = 0.45; // see the hero behind trees
    c.drawImage(IMG.props, b[0], b[1], b[2], b[3], Math.round(x - X) - b[4], Math.round(y - Y) - b[5], b[2], b[3]); c.globalAlpha = 1;
    if (k === 'gate') GATE_SOCKETS.slice(0, S.q.seal).forEach(([a, e]) => { c.fillStyle = '#5ee0d0'; c.fillRect(Math.round(x - X) - b[4] + a - 1, Math.round(y - Y) - b[5] + e - 1, 3, 3); c.fillStyle = '#e8fff8'; c.fillRect(Math.round(x - X) - b[4] + a, Math.round(y - Y) - b[5] + e, 1, 1); }); // found pieces glow in the gate
  },
  drawNpc(k, X, Y, shadow) {
    const n = NPCS[k], c = this.cx, x = Math.round(n.x - X), y = Math.round(n.y - Y), mk = npcMark(k); shadow(n.x, n.y - 1, 15);
    if (IMG.npc) c.drawImage(IMG.npc, n.pic * 56, 84, 56, 64, x - 28, y - 58, 56, 64);
    this.label(n.name, x, y - 62, 17, '#ffe8a0'); if (mk) this.label(mk, x, y - 78 + Math.round(Math.sin(this.time * 4) * 2), mk === '...' ? 24 : 36, mk === '...' ? '#cdbfd2' : '#ffd050');
  },
  drawMob(m, X, Y, shadow) {
    const c = this.cx, x = Math.round(m.x - X), y = Math.round(m.y - Y), f = !m.moving && m.st !== 'home' ? 0 : Math.floor(m.anim) % 4; shadow(m.x, m.y - 2, m.d.r * 1.5);
    c.save(); c.translate(x, y); if (m.size) c.scale(m.size, m.size); if (m.dir < 0) c.scale(-1, 1); if (m.bite > 0) c.translate(Math.round(Math.sin(m.bite / 0.3 * Math.PI) * 11), 0); if (m.hit > 0) c.filter = 'brightness(2.2)';
    if (IMG.mon) c.drawImage(IMG.mon, f * 88, m.d.row * 72, 88, 72, -44, -66, 88, 72); c.restore();
    const top = y - (m.k === 'stag' ? 70 : m.k === 'bear' ? 60 : 50) * (m.size || 1);
    if (m.st === 'fight' || (this.p.act && this.p.act.m === m)) { c.fillStyle = '#0f0c1a'; c.fillRect(x - 21, top, 42, 7); c.fillStyle = '#d84a4a'; c.fillRect(x - 19, top + 2, Math.round(38 * clamp(m.hp / m.max, 0, 1)), 3); }
    this.label((m.title ? m.title + ' ' : m.rare ? 'Rare ' : '') + 'Lv ' + m.lv, x, top - 4, 16, this.angry(m) ? '#ff8a6a' : '#a8f0a0'); if (m.stun > 0) this.label('Stunned', x, top - 18, 16, '#a8d8e8');
  },
  drawHero(X, Y, shadow) {
    const c = this.cx, p = this.p, x = Math.round(p.x - X), y = Math.round(p.y - Y), row = S.sex === 'f' ? 1 : 0, a = p.act && p.act.k === 'fight' && p.act.walk >= 0 ? null : p.act; shadow(p.x, p.y - 1, 14);
    if (p.inv > 0 && Math.floor(this.time * 14) % 2) c.globalAlpha = 0.5;
    let f, k = null; if (a) { k = a.k === 'fight' ? Math.min(0.99, a.t / a.len * 1.35) : (a.c % 0.62) / 0.62; f = 15 + (k < 0.38 ? 0 : k < 0.55 ? 1 : 2); } else { const w = p.moving ? 1 + Math.floor(p.anim) % 4 : 0; f = (p.dir === 's' ? 0 : p.dir === 'f' ? 5 : 10) + w; }
    c.save(); c.translate(x, y); if (p.face < 0 && (a || p.dir === 's')) c.scale(-1, 1); if (p.hurt > 0) c.filter = 'brightness(1.7) saturate(.6)';
    const tool = () => {
      const slot = a.k === 'fight' ? 'Weapon' : a.n.kind === 'ore' ? 'Pickaxe' : 'Axe'; if (!S.eq[slot]) return; const it = item(S.eq[slot]), h = HANDS[f - 15], im = IMG[it.sheet], ang = k < 0.38 ? -1.25 - k * 0.6 : k < 0.6 ? -1.5 + (k - 0.38) / 0.22 * 2.7 : 1.2 - (k - 0.6) * 0.5;
      if (im) { c.save(); c.translate(h[0], h[1]); c.rotate(ang); c.scale(0.66, 0.66); c.drawImage(im, it.x * 44, it.y * 44, 44, 44, -9, -37, 44, 44); c.restore(); }
    };
    if (a && f === 15) tool(); if (IMG.hero) c.drawImage(IMG.hero, f * 56, row * 64, 56, 64, -28, -58, 56, 64); if (a && f > 15) tool();
    c.restore(); c.globalAlpha = 1;
    if (p.war > 0) { const k = clamp(S.hp / maxHp(), 0, 1); c.fillStyle = '#0f0c1a'; c.fillRect(x - 23, y - 70, 46, 8); c.fillStyle = k < 0.35 ? '#f0803c' : '#6cc04a'; c.fillRect(x - 21, y - 68, Math.round(42 * k), 4); }
    if (p.stance > 0) { c.strokeStyle = 'rgba(168,216,232,.8)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y - 24, 22, 32, 0, 0, 7); c.stroke(); }
  }
};
