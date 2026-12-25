'use strict';
// ---------- Screens, loading, touch controls ----------
const $ = (q) => document.querySelector(q);
const TESTING = !/\.github\.io$/.test(location.hostname) || /[?&]test\b/.test(location.search); // the free gold and items buttons stay off on the shared link
const stage = $('#stage'), uiEl = $('#ui'), hudEl = $('#hud'), toastEl = $('#toast'), featEl = $('#feat'), loadEl = $('#loading');
const icon = (it, k = 1) => `<i class="i ${it.sheet}" style="background-position:${-44 * it.x}px ${-44 * it.y}px;zoom:${k}"></i>`;
const talIcon = (id, k = 1) => `<i class="i tal" style="background-position:${-40 * id}px 0;zoom:${k}"></i>`;
const skIcon = (n, k = 1) => `<i class="i skill" style="background-position:${-44 * n}px 0;zoom:${k}"></i>`;
const coin = (k = 0.7) => `<i class="i goods" style="background-position:0 0;zoom:${k}"></i>`;
const clock = (s) => s >= 3600 ? Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const num = (n) => n.toLocaleString('en-US');
const left = (end) => Math.max(0, Math.ceil((end - now()) / 1000));
const btn = (label, act, cls = 'g', off = false, style = '') => `<button class="btn ${cls}" data-a="${act}" ${off ? 'disabled' : ''} style="${style}">${label}</button>`;
const lockImg = '<img src="img/lock.png" alt="Locked" width="16" height="16">';

const ui = {
  screen: 'title', v: { bagSel: 0, slot: 'Chest', list: false, skill: 0, tal: 0, tab: 'smelt', metal: 0, piece: 'Pickaxe', build: 'town', lvl: 0, shop: 'buy', buy: 0, sell: 0, zone: -1, drop: false }, modal: '', page: '', loadingNow: false,

  // ----- fit the 844 x 390 game to any screen, turning it on an upright phone -----
  fit() {
    const w = innerWidth, h = innerHeight; this.turned = h > w * 1.05; const s = this.turned ? Math.min(h / 844, w / 390) : Math.min(w / 844, h / 390); this.s = s;
    if (this.turned) { this.ox = (w - 390 * s) / 2; this.oy = (h - 844 * s) / 2; stage.style.transform = `translate(${w - this.ox}px,${this.oy}px) rotate(90deg) scale(${s})`; }
    else { this.ox = (w - 844 * s) / 2; this.oy = (h - 390 * s) / 2; stage.style.transform = `translate(${this.ox}px,${this.oy}px) scale(${s})`; }
    stage.classList.toggle('turned', this.turned);
  },
  point(e) { return this.turned ? [(e.clientY - this.oy) / this.s, (innerWidth - this.ox - e.clientX) / this.s] : [(e.clientX - this.ox) / this.s, (e.clientY - this.oy) / this.s]; },

  toast(t) { if (!t) return; toastEl.textContent = t; toastEl.style.top = Z.on ? (S && S.tut ? '106px' : '84px') : '13px'; toastEl.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => toastEl.classList.remove('on'), 2100); },
  feats() { const l = checkFeats(); if (!l.length) return; this.fq = (this.fq || []).concat(l); if (!this.fOn) { this.fOn = true; setTimeout(() => this.featNext(), 400); } },
  featNext() { // one banner at a time; a big pile (an old save) becomes one banner
    const q = this.fq; if (!q.length) { this.fOn = false; featEl.classList.remove('on'); return; } if (this.modal || this.loadingNow) { featEl.classList.remove('on'); setTimeout(() => this.featNext(), 500); return; } this.fOn = true; const many = q.length > 4, l = many ? q.splice(0) : [q.shift()], p = l.reduce((a, f) => a + f.pts, 0);
    featEl.innerHTML = `<img src="img/u_trophy.png" alt="" width="32" height="32"><span><small>Achievement${many ? 's' : ''}</small>${many ? l.length + ' unlocked' : l[0].name}</span><b>+${p}</b>`; featEl.style.top = Z.on ? '10px' : '62px'; featEl.classList.add('on'); setTimeout(() => this.featNext(), 2600);
  },

  // ----- loading screens -----
  loading(kind, then) {
    const secs = LOAD_SECONDS[kind] * (window.__fast ? 0.05 : 1), tips = TIPS[kind], tip = tips[Math.floor(Math.random() * tips.length)], sex = S ? S.sex : 'm', t0 = performance.now(); this.loadingNow = true;
    const art = { game: 'base.png', zone: 'load_zone.png', base: 'load_base.png' }[kind], head = { game: 'Oathquest', zone: 'Greenwood', base: 'Your base' }[kind], sub = { game: 'by GorefiendzGames', zone: 'Zone 1', base: 'Heading home' }[kind];
    loadEl.innerHTML = `<img class="art" src="img/${art}" alt=""><div class="fade"></div><h1 style="top:${kind === 'game' ? 72 : 46}px">${head}</h1><p style="top:${kind === 'game' ? 136 : 108}px">${sub}</p>${kind === 'game' ? '<img src="img/m.png" alt="" width="104" height="158" class="abs" style="left:300px;top:164px"><img src="img/f.png" alt="" width="104" height="158" class="abs" style="left:440px;top:164px">' : '<div class="walk"></div>'}<div class="lb"><i style="width:0"></i></div><p style="top:352px">${tip}</p>`;
    const bar = loadEl.querySelector('.lb i'), walk = loadEl.querySelector('.walk'), flip = kind === 'base';
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 1000 / secs), e = k < 0.25 ? k * 1.3 : k < 0.6 ? 0.325 + (k - 0.25) * 0.8 : 0.605 + (k - 0.6) * 0.9875; const ready = kind !== 'game' || this.ready, shown = ready ? e : Math.min(e, 0.95);
      bar.style.width = (shown * 100).toFixed(1) + '%';
      if (walk) { const x = flip ? 500 - shown * 500 : shown * 500; walk.style.transform = `translateX(${x.toFixed(1)}px)${flip ? ' scaleX(-1)' : ''}`; walk.style.backgroundPosition = `${-56 * (1 + Math.floor(t / 130) % 4)}px ${sex === 'f' ? -64 : 0}px`; }
      if (k < 1 || !ready) return requestAnimationFrame(tick);
      this.loadingNow = false; loadEl.innerHTML = ''; then();
    };
    requestAnimationFrame(tick);
  },

  go(s) { this.screen = s; this.page = ''; this.sel = null; this.modal = ''; this.v.list = false; this.v.drop = false; this.v.lvl = 0; this.render(); if (S) save(); },
  toZone() { save(); uiEl.innerHTML = ''; this.loading('zone', () => { this.screen = 'zone'; this.modal = ''; uiEl.innerHTML = ''; $('#zone').hidden = false; hudEl.hidden = false; Z.enter(); this.hudBuild(); this.feats(); save(); }); },
  toBase() { Z.leave(); hudEl.hidden = true; this.modal = ''; uiEl.innerHTML = ''; this.loading('base', () => { $('#zone').hidden = true; this.go('base'); this.feats(); }); },
  defeated(lost) { this.modal = `<h2>You were defeated</h2><p>Someone carried you home and patched you up a little. You lost ${num(lost)} gold, but kept all your items.</p>${btn('Back to base', 'toBase')}`; this.render(); },

  render() {
    if (this.screen === 'zone') { uiEl.innerHTML = this.page ? this['s_' + this.page]() : this.modal ? this.modalHtml() : ''; return; }
    const keep = uiEl.querySelector('.scroll'), y = keep ? keep.scrollTop : 0;
    uiEl.innerHTML = (this['s_' + this.screen] ? this['s_' + this.screen]() : '') + (this.modal ? this.modalHtml() : ''); const n = uiEl.querySelector('.scroll'); if (n) n.scrollTop = y;
  },
  get mustTap() { return this.modal.includes('data-a="toBase"'); },
  modalHtml() { return `<div class="modal"><div class="paper">${this.modal}</div></div>`; },

  // once a second: move timers along, and redraw when something finishes
  tick() {
    heartbeat(); if (!S || this.loadingNow || document.hidden) return; const m = checkUpgrade(); if (m) { this.toast(m); this.feats(); save(); if (!Z.on) this.render(); }
    if (Z.on) return; if (this.screen !== 'zone' && S.hp < maxHp()) S.hp = Math.min(maxHp(), S.hp + maxHp() * SLOW_HEAL); // the same slow healing at home
    let done = false; const rc = readyCount() + 1000 * cookReady(); if (rc !== this.rc) { this.rc = rc; done = true; }
    uiEl.querySelectorAll('[data-end]').forEach((e) => { const s = left(+e.dataset.end); if (s <= 0) done = true; e.textContent = clock(s); const b = e.parentElement.querySelector('.bar i'); if (b && e.dataset.total) b.style.width = 100 * (1 - s / +e.dataset.total) + '%'; }); if (done) this.render();
  },

  top(title, right = '', back = 'base') { return `<div class="top">${this.page ? '<button class="btn a" data-a="close">&#9664; Greenwood</button>' : `<button class="btn a" data-a="go:${back}">&#9664; Base</button>`}<h1 class="box">${title}</h1>${right}</div>`; },
  bg() { return '<img class="bg" src="img/base.png" alt=""><div class="dim"></div>'; },
  combat() { return `<div class="sp"></div><div class="box pill"><span class="num">${combatLevel(S)}</span>Combat level</div>`; },
  gold() { return `<div class="box pill y" style="padding-left:6px">${coin(0.85)}${num(S.gold)}</div>`; },

  // ----- start -----
  s_title() {
    const saved = !!S;
    if (saved) return `<img class="bg" src="img/base.png" alt=""><div class="dim" style="background:rgba(15,12,26,.5)"></div><div class="abs paper col" style="left:262px;top:92px;width:320px;padding:20px;gap:12px"><h1 style="font-size:32px;line-height:32px;text-align:center">Welcome back</h1><p style="text-align:center">Combat level ${combatLevel(S)}, ${num(S.gold)} gold</p>${btn('Continue', 'continue', 'g', false, 'min-height:52px;font-size:26px')}${btn('Start a new game', 'askNew', 't')}</div>`;
    const c = (s, n) => `<button class="abs" data-a="pick:${s}" style="left:${s === 'm' ? 232 : 432}px;top:64px;width:180px;height:252px;background:${this.v.sex === s ? 'rgba(92,70,96,.9)' : 'rgba(43,32,48,.8)'};border:3px solid ${this.v.sex === s ? '#f6d56b' : '#0f0c1a'};padding:0"><img src="img/${s}.png" alt="${n} hero" width="156" height="237" style="position:absolute;left:9px;top:2px;object-fit:cover;object-position:top"></button>`;
    return `<img class="bg" src="img/room.png" alt=""><h1 class="abs" style="left:0;right:0;top:14px;text-align:center;font-size:36px;line-height:40px;text-shadow:3px 3px 0 #0f0c1a">Choose your hero</h1>${c('m', 'Male')}${c('f', 'Female')}<div class="abs" style="left:297px;top:328px;width:250px">${btn('Start the game', 'newGame', 'g', !this.v.sex, 'width:100%;min-height:50px;font-size:26px')}</div>`;
  },

  // ----- base: a big picture you can drag around and zoom -----
  cam: { x: 48, y: 98, z: 0.7 },
  camCss() { const c = this.cam; return `transform:scale(${c.z}) translate(${-c.x}px,${-c.y}px);--k:${1 / c.z}`; },
  look(x, y, z) { // x, y = the top left corner of the view, in picture pixels
    const c = this.cam; c.z = clamp(z, 0.65, 2); c.x = clamp(x, 0, 1300 - 844 / c.z); c.y = clamp(y, 0, 720 - 390 / c.z); const m = $('#map'); if (m) m.style.cssText = this.camCss();
  },
  showPop() { // slide the picture just enough to fit the panel on screen; if it can't fit below the building, it goes above
    const e = $('.pop'), c = this.cam; if (!e) return; const w = e.offsetWidth / 2, h = e.offsetHeight, x = (e.offsetLeft - c.x) * c.z, low = x - w < 296 || x + w > 674 ? 312 : 380, dx = Math.min(0, x - w - 10) + Math.max(0, x + w - 834);
    const y = (e.offsetTop - c.y) * c.z, room = (720 - 390 / c.z - c.y) * c.z, over = Math.max(0, y + h - low);
    if (over <= room) this.look(c.x + dx / c.z, c.y + (over + Math.min(0, y - 62)) / c.z, c.z);
    else { this.popUp = true; this.render(); const t = (+e.dataset.top - c.y) * c.z; this.look(c.x + dx / c.z, c.y + (Math.min(0, t - h - 62) + Math.max(0, t - low)) / c.z, c.z); }
  },
  zoomAt(px, py, z) { const c = this.cam, wx = c.x + px / c.z, wy = c.y + py / c.z, n = clamp(z, 0.65, 2); this.look(wx - px / n, wy - py / n, n); },
  panning() {
    const on = new Map(); let start = null; this.dragged = false; const list = () => [...on.values()];
    const begin = () => { const l = list(), c = this.cam; start = l.length === 1 ? { x: l[0][0], y: l[0][1], cx: c.x, cy: c.y } : l.length > 1 ? { d: Math.max(20, Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1])), z: c.z, wx: c.x + (l[0][0] + l[1][0]) / 2 / c.z, wy: c.y + (l[0][1] + l[1][1]) / 2 / c.z } : null; };
    stage.addEventListener('pointerdown', (e) => { if (e.isPrimary) { on.clear(); this.dragged = false; } if (this.screen !== 'base' || this.modal || this.loadingNow || !e.target.closest('#map')) return; on.set(e.pointerId, this.point(e)); if (on.size > 1) this.dragged = true; begin(); });
    addEventListener('pointermove', (e) => {
      if (!on.has(e.pointerId)) return; on.set(e.pointerId, this.point(e)); const l = list(), c = this.cam;
      if (l.length === 1) { const dx = l[0][0] - start.x, dy = l[0][1] - start.y; if (!this.dragged && Math.hypot(dx, dy) < 9) return; this.dragged = true; $('#map').classList.add('moving'); if (!S.panned) S.panned = 1; this.look(start.cx - dx / c.z, start.cy - dy / c.z, c.z); }
      else { const z = clamp(start.z * Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) / start.d, 0.65, 2); this.look(start.wx - (l[0][0] + l[1][0]) / 2 / z, start.wy - (l[0][1] + l[1][1]) / 2 / z, z); }
    });
    const end = (e) => { if (on.delete(e.pointerId)) begin(); const m = $('#map'); if (m && !on.size) m.classList.remove('moving');
      // taps on buildings are handled here, because browsers can skip the click that follows a swipe
      const b = e.type === 'pointerup' && e.isPrimary && !this.dragged && this.screen === 'base' && !this.modal && !this.loadingNow && e.target.closest && e.target.closest('#map [data-a]'); if (e.type === 'pointerup' && e.isPrimary && !this.dragged && !b && this.sel && this.screen === 'base' && e.target.closest('#map') && !e.target.closest('.pop')) { this.sel = null; this.render(); }
      if (b) { this.tapped = [performance.now(), e.clientX, e.clientY]; this.act(b.dataset.a); } }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
    stage.addEventListener('wheel', (e) => { if (this.screen !== 'base' || this.modal || !e.target.closest('#map')) return; e.preventDefault(); const [x, y] = this.point(e); this.zoomAt(x, y, this.cam.z * (e.deltaY < 0 ? 1.12 : 0.89)); }, { passive: false });
  },

  // ----- base -----
  s_base() {
    const ql = questLine(), B = [['town', 'Town Hall', S.b.town, 652, 378, 562, 180, 190, 200, 'town'], ['forge', 'Forge', S.b.forge, 372, 283, 300, 156, 140, 126, 'forge'], ['', 'Shop', '', 354, 498, 284, 396, 142, 104, 'shop'], ['bank', 'Bank', S.b.bank, 950, 330, 864, 210, 144, 118, 'bank'], ['hall', 'Training Hall', S.b.hall, 640, 614, 558, 494, 162, 120, 'talents'], ['cook', 'Cookhouse', S.b.cook, 962, 506, 895, 382, 134, 126, 'cookhouse']];
    const ready = jobsReady(), working = ['smelt', 'smith'].some((k) => S[k].some(Boolean)), pts = pointsLeft();
    // no names on the picture: only a small sign when something is happening there
    const tags = B.map(([k, , , x, y, , hy, , hh]) => { const t = S.up && S.up.b === k && k ? ['busy', `<span data-end="${S.up.end}">${clock(left(S.up.end))}</span>`] : k === 'forge' && ready ? ['act', '!'] : (k === 'hall' && pts > 0) || (k === 'cook' && cookReady()) ? ['act', '!'] : null; return t && this.sel !== (k || 'shop') ? `<div class="tag ${t[0]}" style="left:${x}px;top:${t[0] === 'act' ? hy + hh * 0.4 : y}px">${t[1]}</div>` : ''; }).join('');
    const o = B.find((q) => (q[0] || 'shop') === this.sel), pop = o ? (([k, n, lv, x, y, , hy, , , s]) => { const up = S.up && S.up.b === k && k, note = k === 'forge' && ready ? readyCount() + ' ready to collect' : k === 'cook' && cookReady() ? cookReady() + ' ready to collect' : k === 'cook' && S.cook.some(Boolean) ? 'Cooking' : k === 'forge' && working ? 'Working' : k === 'hall' && pts > 0 ? pts + ' talent point' + (pts === 1 ? '' : 's') + ' to spend' : ''; return `<div class="pop paper ${this.popUp ? 'up' : ''}" data-top="${hy}" style="left:${x}px;top:${this.popUp ? hy : y}px"><h2>${n}</h2>${k ? `<div class="lv">${up ? `Building level ${lv + 1}: <span data-end="${S.up.end}">${clock(left(S.up.end))}</span>` : 'Level ' + lv + (lv >= 10 ? ' (max)' : '')}</div>` : ''}${note ? `<div class="ok" style="font-size:14px">${note}</div>` : ''}<div class="two">${k && lv < 10 && !up ? btn('Upgrade', 'upg:' + k, 'a') : ''}${btn('Enter', 'go:' + s, 'g')}</div></div>`; })(o) : '';
    const news = QUESTS.some((q) => qReady(q) || qOpen(q)), nav = (s, n, i, x) => `<button class="abs box f" data-a="go:${s}" style="left:${x}px;bottom:10px;width:64px;height:60px;padding:0;font-size:18px;line-height:16px;display:flex;flex-direction:column;align-items:center;justify-content:center">${i}${n}${s === 'quests' && news ? '<b class="dot">!</b>' : ''}</button>`;
    return `<div id="map" style="${this.camCss()}"><img src="img/basebig.png" alt="Your base" width="1300" height="720">${B.map(([, n, , , , x, y, w, h, s]) => `<button class="hit" data-a="bld:${s}" aria-label="${n}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></button>`).join('')}${tags}${pop}</div>
      <div class="abs box pill" style="left:12px;top:10px;height:44px;padding-left:7px"><span class="num">${combatLevel(S)}</span>Combat level</div>
      <div class="abs" style="right:12px;top:10px;display:flex;gap:8px;height:44px">${this.gold()}<button class="btn t" data-a="menu" style="min-height:0">Menu</button></div>
      ${ql && !S.tut ? `<button class="goal quest abs" data-a="go:quests" style="left:216px;top:10px;height:44px;max-width:404px"><b>Quest</b><span>${ql}</span></button>` : ''}
      ${nav('hero', 'Hero', '<img src="img/u_hero.png" alt="" width="32" height="32">', 12)}${nav('skills', 'Skills', '<img src="img/u_skills.png" alt="" width="32" height="32">', 82)}${nav('bag', 'Bag', '<img src="img/u_bag.png" alt="" width="32" height="32">', 152)}${nav('quests', 'Quests', '<img src="img/u_quest.png" alt="" width="32" height="32">', 222)}${nav('awards', 'Awards', '<img src="img/u_trophy.png" alt="" width="32" height="32">', 292)}
      <button class="btn a abs" data-a="go:map" style="right:12px;bottom:10px;width:150px;height:60px;font-size:28px">Travel</button>`;
  },

  s_map() {
    const lv = combatLevel(S), P = [[0, 58, 326, 142, 214, 92, 588], [518, 58, 326, 146, 684, 92, 12], [0, 204, 326, 186, 178, 306, 588], [518, 208, 326, 182, 684, 316, 12]], z = this.v.zone;
    const zs = ZONES.map(([n, need], i) => { const p = P[i], open = lv >= need; return `<button class="hit" data-a="zone:${i}" aria-label="${n}" style="left:${p[0]}px;top:${p[1]}px;width:${p[2]}px;height:${p[3]}px"></button><div class="tag" style="left:${p[4]}px;top:${p[5]}px;padding:4px 12px 5px;text-align:center;font-size:22px;line-height:21px;border-color:${z === i ? '#f6d56b' : '#0f0c1a'}">${n}<br><span style="font-size:18px;display:inline-flex;gap:5px;align-items:center;color:${open ? '#a0c25e' : '#f6d56b'}">${open ? (i ? 'Coming soon' : 'Open') : lockImg + 'Level ' + need}</span></div>`; }).join('');
    let card = ''; if (z >= 0) { const [n, need, res, mon] = ZONES[z], open = lv >= need; card = `<section class="abs paper" style="left:${P[z][6]}px;top:66px;width:244px;padding:13px 14px"><div style="display:flex;justify-content:space-between"><h2 style="font-size:26px;line-height:28px">${n}</h2><button data-a="zone:-1" aria-label="Close" class="f" style="width:44px;height:44px;margin:-9px -11px -8px 0;border:0;background:none;font-size:28px">X</button></div><div class="row"><span>Gather</span><span>${res}</span></div><div class="row"><span>Monsters</span><span>${mon}</span></div><div class="row"><span>Dungeon</span><span>Coming soon</span></div>${z === 0 ? btn('Enter', 'enter', 'g', false, 'width:100%;margin-top:6px;min-height:48px;font-size:25px') : `<p class="f" style="margin-top:6px;padding:12px 6px;background:#2b2030;color:#f6d56b;text-align:center;font-size:19px;line-height:19px">${open ? 'This zone is coming soon' : 'Reach combat level ' + need}</p>`}</section>`; }
    return `<img class="bg" src="img/map.png" alt="Map of the four zones">${[1, 2, 3].map((i) => lv < ZONES[i][1] ? `<img class="bg" src="img/veil${i}.png" alt="">` : '').join('')}${zs}<button class="hit" data-a="go:base" aria-label="Return to base" style="left:326px;top:118px;width:192px;height:128px"></button><div class="tag" style="left:422px;top:222px;background:#e2ab45;color:#2b1810;font-size:22px;line-height:19px">Base</div>${this.top('Travel map', this.combat())}${card}`;
  },

  // ----- character, bag -----
  s_hero() {
    const v = this.v, P = [['Head', 226, 62], ['Chest', 226, 142], ['Legs', 226, 222], ['Boots', 226, 302], ['Necklace', 542, 62], ['Hands', 542, 142], ['Weapon', 542, 222], ['Shield', 542, 302], ['Pickaxe', 14, 288, 96, 92], ['Axe', 114, 288, 96, 92]];
    const ghost = { Head: 9, Necklace: 10, Shield: 11 };
    const slots = P.map(([s, x, y, w = 76, h = 74]) => { const it = S.eq[s] ? item(S.eq[s]) : null, i = it || (s in ghost ? { sheet: 'start', x: ghost[s], y: 0 } : null); return `<button class="slot ${v.slot === s ? 'on' : ''}" data-a="slot:${s}" aria-label="${s}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;flex-direction:column;justify-content:space-between;padding:3px 0;background:#2b2030;border-width:3px">${i ? icon(i, w > 80 ? 1.35 : 1) : '<i style="height:44px"></i>'}<span class="f" style="font-size:17px;line-height:15px;color:${it ? '#f7e9c2' : '#b3a3bd'}">${s}</span></button>`; }).join('');
    const it = S.eq[v.slot] ? item(S.eq[v.slot]) : null, fits = S.bag.map((q, i) => [q, i]).filter(([q]) => q && item(q[0]).slot === v.slot);
    const d = v.list ? `<h2 style="font-size:23px;line-height:25px;margin-bottom:8px">${v.slot} items in bag</h2><div class="scroll" style="flex:1;min-height:0">${fits.map(([q, i]) => { const f = item(q[0]); return `<button class="btn ${canWear(q[0]) ? 'g' : ''}" data-a="wear:${i}" ${canWear(q[0]) ? '' : 'disabled'} style="width:100%;min-height:58px;margin-bottom:7px;padding:4px 8px;justify-content:flex-start;text-align:left;font-size:18px">${icon(f, 0.95)}<span>${f.name}<br><span class="y">${canWear(q[0]) ? this.diff(f) : 'Needs ' + needText(q[0])}</span></span></button>`; }).join('') || '<p style="font-weight:500">Nothing in your bag fits here. Make gear at the Forge.</p>'}</div>${btn('Back', 'list:0', 't', false, 'margin-top:6px')}`
      : `<div class="sub">${v.slot} slot</div><h2 style="font-size:24px;line-height:26px;margin-bottom:6px">${it ? it.name : 'Empty'}</h2>${it ? `<div class="row"><span>${it.stat}</span><span class="ok">${fmtStat(it)}</span></div>` : ''}<p class="row" style="font-weight:500">${it ? 'You are wearing this.' : 'Nothing equipped here.'}</p><div class="push col" style="gap:7px">${btn(it ? 'Change' : 'Equip', 'list:1')}${it ? btn('Take off', 'off:' + v.slot, 't') : ''}</div>`;
    return `<img class="bg" src="img/room.png" alt=""><img class="abs" src="img/${S.sex}.png" alt="Your hero" width="208" height="316" style="left:317px;top:52px">${this.top('Character', `<button class="btn t" data-a="go:bag">Bag</button>${this.combat()}`)}
      <section class="abs paper" style="left:12px;top:62px;width:200px;height:216px;padding:12px 13px"><h2 style="font-size:24px;line-height:24px;margin-bottom:6px">Stats</h2>${[['Health', Math.max(1, Math.round(Math.min(S.hp, maxHp()))) + ' / ' + maxHp()], ['Hit chance', Math.round(hitChance(combatLevel(S)) * 100) + '%'], ['Damage', '1 to ' + maxHit()], ['Defense', defence()], ['Block chance', Math.round(blockChance() * 100) + '%'], ['Critical hit', Math.round(critChance() * 100) + '%']].map(([a, b]) => `<div class="row" style="padding:3px 0"><span>${a}</span><span>${b}</span></div>`).join('')}</section>${slots}<section class="abs paper col" style="left:632px;top:62px;width:200px;height:316px;padding:12px 13px">${d}</section>`;
  },
  diff(f) { const w = S.eq[f.slot] ? item(S.eq[f.slot]).val : 0, d = Math.round((f.val - w) * 100) / 100; return (d >= 0 ? '+' : '') + d + ' ' + f.stat; },
  s_bag() {
    const v = this.v, L = S.bag = compact(S.bag), sel = Math.min(v.bagSel, S.bagSize - 1), q = L[sel], it = q ? item(q[0]) : null, big = S.bagSize > 10, small = S.bagSize > 15, cols = small ? 7 : 5, H = S.bagSize > 20 ? 45 : small ? 62 : big ? 70 : 92; let c = ''; for (let i = 0; i < S.bagSize; i++) { const b = L[i], t = b && item(b[0]); c += `<button class="slot ${b ? 'full' : ''} ${i === sel ? 'on' : ''}" data-a="bag:${i}" aria-label="${t ? t.name + ' ' + b[1] : 'Empty slot'}" style="height:${H}px">${t ? icon(t, small ? 1 : big ? 1.15 : 1.45) : ''}${b && b[1] > 1 ? `<b>${b[1]}</b>` : ''}</button>`; }
    const next = [15, 20, 25].find((n) => n > S.bagSize), nl = { 15: 3, 20: 6, 25: 8 }[next];
    const d = it ? `<div style="display:flex;gap:11px;align-items:center"><div class="slot full" style="width:66px;height:66px;flex:none">${icon(it, 1.25)}</div><div><h2 style="font-size:23px;line-height:23px">${it.name}</h2><div class="sub">${it.slot ? it.slot + ' slot' : it.type + ' x' + q[1]}</div></div></div>${it.slot ? `<div class="row" style="margin-top:9px"><span>${it.stat}</span><span>${fmtStat(it)}</span></div><div class="row"><span>Wearing</span><span>${S.eq[it.slot] ? item(S.eq[it.slot]).name : 'Nothing'}</span></div><div class="row"><span>Change</span><span class="${it.val >= eqVal(it.slot) ? 'ok' : 'no'}">${this.diff(it)}</span></div>` : `<p class="row" style="margin-top:9px;font-weight:500">${it.note}</p>`}<div class="push grid" style="grid-template-columns:1fr 1fr">${it.slot ? btn(canWear(q[0]) ? 'Equip' : 'Needs ' + needText(q[0]), 'equip', 'g', !canWear(q[0]), 'grid-column:1/-1;font-size:' + (canWear(q[0]) ? 24 : 20) + 'px') : potHeal(it.id) || it.type === 'Food' ? btn(it.type === 'Food' ? 'Eat' : 'Drink', 'drink', 'g', S.hp >= maxHp(), 'grid-column:1/-1') : ''}${btn('To Bank', 'toBank', 't')}${btn(v.drop ? 'Tap to confirm' : 'Drop', 'drop', v.drop ? 'r' : 't', false, v.drop ? 'font-size:18px;padding:0 4px' : '')}</div>` : '<h2 style="font-size:24px;line-height:28px">Empty slot</h2><p style="font-weight:500">Tap an item to see what it does.</p>';
    return `${this.bg()}${this.top(`Bag <span class="y">${L.length} / ${S.bagSize}</span>`, '<div class="sp"></div><button class="btn t" data-a="go:hero">Character</button>')}<section class="abs box col" style="left:12px;top:62px;width:540px;height:318px;padding:14px;gap:9px"><div class="grid" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${c}</div><div class="push" style="font-size:14px;color:#cdbfd2">${next ? `Forge level ${nl} unlocks a ${next}-slot bag` : 'This is the biggest bag'}</div>${btn('Move all resources to Bank', 'allBank', 't')}</section><section class="abs paper col" style="left:562px;top:62px;width:270px;height:318px;padding:13px">${d}</section>`;
  },
  s_bank() {
    const cell = (l, n, w) => { let o = ''; for (let i = 0; i < n; i++) { const b = l[i], t = b && item(b[0]); o += `<button class="slot ${b ? 'full' : ''}" data-a="${w}:${i}" aria-label="${t ? 'Move ' + t.name + ' ' + b[1] : 'Empty slot'}" style="height:60px">${t ? icon(t) : ''}${b && b[1] > 1 ? `<b>${b[1]}</b>` : ''}</button>`; } return o; }; S.bag = compact(S.bag); S.bank = compact(S.bank);
    return `${this.bg()}${this.top('Bank', `${btn('Deposit all resources', 'allBank')}<div class="sp"></div><div class="box pill">${S.b.bank < 10 ? 'Next level: ' + (30 + S.b.bank * 10) + ' slots' : 'Biggest size'}</div>`)}<section class="abs box col" style="left:12px;top:62px;width:226px;height:318px;padding:9px 12px"><h2 style="font-size:21px;line-height:26px;margin-bottom:4px">Bag <span class="y">${S.bag.length} / ${S.bagSize}</span></h2><div class="scroll" style="flex:1;min-height:0"><div class="grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">${cell(S.bag, S.bagSize, 'inBank')}</div></div></section><section class="abs box col" style="left:248px;top:62px;width:584px;height:318px;padding:9px 12px"><h2 style="font-size:21px;line-height:26px;margin-bottom:4px;display:flex;justify-content:space-between"><span>Bank <span class="y">${S.bank.length} / ${bankSize()}</span></span><span style="font-size:17px;color:#cdbfd2">Tap an item to move it across</span></h2><div class="scroll" style="flex:1;min-height:0"><div class="grid" style="grid-template-columns:repeat(8,minmax(0,1fr))">${cell(S.bank, bankSize(), 'outBank')}</div></div></section>`;
  },

  // ----- skills, talents -----
  s_skills() {
    const v = this.v, card = (i) => { const [k, n] = SKILLS[i], [lv, xp] = S.sk[k]; return `<button class="card ${v.skill === i ? 'on' : ''}" data-a="skill:${i}" style="height:116px;font-size:20px"><span style="flex:1;display:flex;align-items:center;gap:8px">${skIcon(i, 1.1)}<span class="y" style="font-size:36px;line-height:34px">${lv}</span></span>${n}${k === S.train ? '<b class="tr">Training</b>' : ''}<span class="bar" style="margin-top:6px;height:7px"><i style="width:${lv >= 50 ? 100 : 100 * xp / xpNeed(lv, k)}%"></i></span></button>`; };
    const [k, n, what, how] = SKILLS[v.skill], [lv, xp] = S.sk[k], next = k === 'mine' || k === 'wood' ? (() => { const i = GATHER_REQ.findIndex((r) => r > lv); return i < 0 ? 'Even faster, more bonus' : (k === 'mine' ? ORES : WOODS)[i] + ' at level ' + GATHER_REQ[i]; })() : k === 'smith' ? (() => { const i = METAL_LV.findIndex((r) => r > lv); return i < 0 ? 'Every metal unlocked' : METALS[i] + ' at level ' + METAL_LV[i]; })() : k === 'cook' ? (() => { const i = METAL_LV.findIndex((r) => r > lv); return i < 0 ? 'Every food unlocked' : FOODS[i][1] + ' at level ' + METAL_LV[i]; })() : k === 'vit' ? '+5 health at level ' + (lv + 1) : 'A little better every level';
    const cl = combatLevel(S), now_ = { prec: `You hit a level ${cl} monster ${Math.round(hitChance(cl) * 100)}% of the time.`, might: `Each hit rolls 1 to ${maxHit()} damage.`, guard: `You take ${Math.round(takenScale() * 100)}% of a monster's damage.`, vit: `You have ${maxHp()} health.` }[k];
    const extra = now_ ? now_ : k === 'cook' ? (() => { const i = bestOf(METAL_LV, lv); return `You burn ${Math.round(burnChance(i) * 100)}% of your ${FOODS[i][1].toLowerCase()}.`; })() : k === 'mine' || k === 'wood' ? `${lv}% chance of a bonus. ${gatherTime(k === 'mine' ? 'ore' : 'log', 0) < 999 ? gatherTime(k === 'mine' ? 'ore' : 'log', 0).toFixed(1) + ' seconds each here.' : ''}` : '';
    return `${this.bg()}${this.top('Skills', this.combat())}<section class="abs box" style="left:12px;top:62px;width:560px;height:318px;padding:9px 14px"><h2 style="font-size:20px;line-height:26px">Gathering and crafting</h2><div class="grid" style="grid-template-columns:repeat(4,minmax(0,1fr))">${[0, 1, 2, 7].map(card).join('')}</div><h2 style="font-size:20px;line-height:28px;margin-top:4px">Combat</h2><div class="grid" style="grid-template-columns:repeat(4,minmax(0,1fr))">${[3, 4, 5, 6].map(card).join('')}</div></section><section class="abs paper" style="left:582px;top:62px;width:250px;height:318px;padding:13px"><div style="display:flex;gap:11px;align-items:center"><div class="slot full" style="width:66px;height:66px">${skIcon(v.skill, 1.2)}</div><div><h2 style="font-size:26px;line-height:26px">${n}</h2><div class="sub" style="font-size:15px">Level ${lv} of 50</div></div></div><div class="bar" style="height:14px;margin-top:11px;border:2px solid #0f0c1a;background:#2b2030"><i style="width:${lv >= 50 ? 100 : 100 * xp / xpNeed(lv, k)}%"></i></div><div style="text-align:right;font-size:13px;margin:3px 0 5px">${lv >= 50 ? 'Maxed' : num(xp) + ' / ' + num(xpNeed(lv, k)) + ' XP'}</div><p style="font-weight:500">${what} ${extra}</p><div class="row col" style="gap:0;margin-top:7px"><span class="sub">How to level it</span><span style="text-align:left">${how}</span></div>${TRAIN.includes(k) ? `<div style="margin-top:8px">${btn(S.train === k ? 'Training now' : 'Train this', 'train:' + k, S.train === k ? 'a' : 'g', S.train === k, 'width:100%')}</div>` : `<div class="row col" style="gap:0"><span class="sub">Next reward</span><span style="text-align:left">${next}</span></div>`}</section>`;
  },
  s_talents() {
    const v = this.v, t = TALENTS[v.tal], pts = pointsLeft(), w = talentWhy(t), why = w || (pts < 1 ? 'No points left. Gain a combat level for more.' : ''), hall = S.b.hall;
    const cols = [...Array(10)].map((_, i) => { const lock = hall < i + 1; return `<div class="abs" style="left:${10 + i * 59}px;top:31px;width:54px;height:278px;background:${lock ? '#1c1424' : '#3d2c46'}"><div class="f" style="display:flex;gap:4px;align-items:center;justify-content:center;font-size:19px;line-height:22px;color:${lock ? '#b3a3bd' : '#f6d56b'}">${lock ? lockImg : ''}${i + 1}</div></div>`; }).join('');
    const rows = BRANCHES.map(([n, c], i) => `<div class="abs" style="left:30px;top:${97 + i * 80}px;width:512px;height:4px;background:#6b5470"></div><div class="abs f" style="left:14px;top:${54 + i * 80}px;padding:0 6px;background:${c};font-size:17px;line-height:18px">${n}</div>`).join('');
    const nodes = TALENTS.map((q) => { const r = rank(q.id), lock = !!talentWhy(q) && !r, full = r >= q.max, on = S.spec.includes(q.id); return `<button class="abs" data-a="tal:${q.id}" aria-label="${q.name} ${r} of ${q.max}" style="left:${11 + q.col * 59}px;top:${73 + q.bi * 80}px;width:52px;height:52px;padding:0;display:flex;align-items:center;justify-content:center;background:${lock ? '#2a1f33' : q.color};border:3px solid ${v.tal === q.id ? '#fff' : full ? '#f6d56b' : lock ? '#4a3850' : '#0f0c1a'}"><span style="opacity:${lock ? 0.42 : 1}">${talIcon(q.id)}</span>${on ? '<span class="abs f" style="left:-2px;top:-3px;padding:0 4px;background:#f6d56b;color:#2b1810;font-size:15px;line-height:14px">In use</span>' : ''}<span class="abs f" style="right:-2px;bottom:-3px;padding:0 3px;background:#0f0c1a;font-size:16px;line-height:15px;color:${full ? '#f6d56b' : '#fff'}">${r}/${q.max}</span></button>`; }).join('');
    const sp = t.cd && rank(t.id) ? `<div class="grid" style="grid-template-columns:1fr 1fr;margin-bottom:6px">${[0, 1].map((i) => btn('Slot ' + (i + 1), `spec:${i}`, S.spec[i] === t.id ? 'a' : 't', false, 'font-size:18px;padding:0')).join('')}</div>` : '';
    return `${this.bg()}${this.top('Talent tree', `<div class="pill" style="border:2px solid #0f0c1a;background:${pts > 0 ? '#f6d56b' : '#5c4660'};color:${pts > 0 ? '#2b1810' : '#f7e9c2'}">${pts} point${pts === 1 ? '' : 's'} to spend</div>${this.combat()}`)}<section class="abs box" style="left:12px;top:62px;width:612px;height:318px"><div class="abs f" style="left:12px;top:8px;font-size:18px;line-height:20px;color:#cdbfd2">Training Hall level</div>${cols}${rows}${nodes}</section><section class="abs paper col" style="left:634px;top:62px;width:198px;height:318px;padding:12px"><div class="sub">${t.id === 27 ? 'Final talent' : t.b + (t.cd ? ' special' : ' talent')}</div><h2 style="font-size:24px;line-height:25px">${t.name}</h2><div class="row" style="margin-top:6px"><span>Points</span><span>${rank(t.id)} of ${t.max}</span></div><p class="row" style="font-weight:500">${t.text}</p><div class="push">${sp}${why ? `<p class="why" style="margin-bottom:6px">${why}</p>` : btn('Add point', 'addTal', 'g', false, 'width:100%')}${btn('Reset all', 'resetTal', 't', !Object.keys(S.tal).length, 'width:100%;margin-top:6px;font-size:19px')}</div></section>`;
  },

  xBtn: (kind, i) => `<button class="jx" data-a="askStop:${kind}:${i}" aria-label="Cancel this job"><span>x</span></button>`,
  // ----- forge -----
  s_forge() {
    const v = this.v, sm = v.tab === 'smelt', two = jobSlots() > 1;
    const job = (kind, i) => { const j = S[kind][i], h = two ? 52 : 62; if (!j) return `<div style="height:${h}px;border:2px dashed #6b5470;background:#1c1424;display:flex;align-items:center;justify-content:center;color:#cdbfd2">Ready for a job</div>`; const gear = kind === 'smith', dn = doneBars(j), full = dn >= j.n, end = nextBar(j), s = left(end), ic = gear ? (j.slot === 'Bag' ? { sheet: 'metal', x: 9, y: j.m } : item(j.slot + ':' + j.m)) : item('bar' + j.m), nm = gear ? `<span style="display:block;text-transform:capitalize">${j.slot === 'Bag' ? 'Bag' : GEAR[j.slot][0]}</span>` : '', time = `<span class="y" data-end="${end}" data-total="${j.each}">${clock(s)}</span>`; return `<div class="job"><button data-a="collect:${kind}:${i}" style="width:100%;height:${h}px;padding:3px 7px 3px 4px;display:flex;align-items:center;gap:6px;text-align:left;color:#fff;background:${dn ? '#356341' : '#4a3850'};border:2px solid ${dn ? '#f6d56b' : '#0f0c1a'}">${icon(ic, 0.95)}<span class="f" style="flex:1;font-size:${two && gear ? 16 : 17}px;line-height:${two && gear ? 14 : 16}px">${nm}${dn ? `<span class="y">Collect ${dn}</span>${gear || full ? ' ' : '<br>'}` : ''}${full ? '' : `<span>${gear && dn ? '' : `<span style="white-space:nowrap">${j.n - dn} left</span> `}${time}<span class="bar" style="display:block;height:5px;margin-top:2px"><i style="width:${100 * (1 - s / j.each)}%"></i></span></span>`}</span></button>${full ? '' : this.xBtn(kind, i)}</div>`; };
    const jobs = (kind, t) => `<h2 style="font-size:20px;line-height:22px;margin-bottom:4px">${t}</h2>${job(kind, 0)}<div style="margin:5px 0 9px">${two ? job(kind, 1) : `<div style="height:30px;background:#1c1424;display:flex;gap:7px;align-items:center;justify-content:center;color:#cdbfd2;font-size:13px">${lockImg}2nd job at level 5</div>`}</div>`;
    const m = v.metal, mw = metalWhy(m); if (v.piece === 'Bag' && !BAG_SIZES[m]) v.piece = 'Head';
    let mid; if (sm) mid = `<div class="grid" style="grid-template-columns:repeat(4,minmax(0,1fr));margin-top:9px">${METALS.map((n, i) => { const w = metalWhy(i); return `<button class="card ${m === i ? 'on' : ''} ${w ? 'lock' : ''}" data-a="metal:${i}" style="height:114px">${icon(item('bar' + i), 1.1)}<span>${n}</span><span style="font:600 12px/14px Barlow,sans-serif;color:${w ? '#f6d56b' : '#cdbfd2'}">${w ? w.replace('Needs ', '').replace(' level', '').replace('.', '') : 'You have ' + count('bar' + i)}</span></button>`; }).join('')}</div>`;
    else mid = `<div class="grid" style="grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;margin-top:8px">${METALS.map((n, i) => `<button class="slot ${m === i ? 'on full' : ''}" data-a="metal:${i}" aria-label="${n}" style="height:44px;overflow:hidden"><span style="opacity:${metalWhy(i) ? 0.45 : 1}">${icon(item('bar' + i))}</span></button>`).join('')}</div><div class="f" style="font-size:18px;line-height:20px;margin:6px 0 4px">${METALS[m]} <span style="color:#f0a070">${mw}</span></div><div class="grid" style="grid-template-columns:repeat(5,minmax(0,1fr));gap:6px">${SMITH_ORDER.concat(BAG_SIZES[m] ? ['Bag'] : []).map((p) => `<button class="card ${v.piece === p ? 'on' : ''} ${mw ? 'lock' : ''}" data-a="piece:${p}" style="height:75px;padding:2px 0 4px;font-size:16px">${icon(p === 'Bag' ? { sheet: 'metal', x: 9, y: m } : item(p + ':' + m))}${{ Head: 'Helmet', Hands: 'Gloves', Weapon: 'Sword' }[p] || p}</button>`).join('')}</div>`;
    const pc = v.piece, need = sm ? smeltNeed(m) : smithNeed(m, pc), it = sm ? item('bar' + m) : pc === 'Bag' ? { sheet: 'metal', x: 9, y: m, name: BAG_SIZES[m] + '-slot bag' } : item(pc + ':' + m), busy = freeSlot(sm ? 'smelt' : 'smith') < 0, mb = sm ? maxBatch(m) : maxSmith(m, pc), pick = (l, a) => l.filter((q, i) => q <= mb && l.indexOf(q) === i).map((q) => btn(q, a + ':' + q, q === mb ? 'g' : 't', false, 'padding:0')).join('');
    const old = !sm && pc === 'Bag' && S.bagSize >= BAG_SIZES[m], why = mw || (busy ? (sm ? 'The smelter is busy.' : 'The anvil is busy.') : old ? 'You already have this bag.' : mb < 1 ? 'Not enough materials.' : '');
    const gives = sm ? (m % 2 ? 'A mixed metal for stronger gear.' : 'Used for gear, buildings and mixing.') : pc === 'Bag' ? 'Carry more items.' : it.stat + ' ' + fmtStat(it) + (S.eq[pc] ? ' (you have ' + fmtStat(item(S.eq[pc])) + ')' : '') + (needText(pc + ':' + m) ? `<br><b class="${canWear(pc + ':' + m) ? 'ok' : 'no'}">To use it: ${needText(pc + ':' + m)}</b>` : '');
    const act = why ? `<p class="why">${why}</p>` : sm ? `<div class="sub" style="margin-bottom:4px">How many bars?</div><div class="grid" style="grid-template-columns:repeat(3,1fr);gap:5px">${pick([1, 10, mb], 'smelt')}</div>` : pc === 'Bag' ? btn('Make', 'smith:1', 'g', false, 'width:100%;min-height:48px;font-size:24px') : `<div class="sub" style="margin-bottom:4px">Make how many?</div><div class="grid" style="grid-template-columns:repeat(3,1fr);gap:5px">${pick([1, 5, mb], 'smith')}</div>`;
    return `${this.bg()}${this.top(`Forge <span class="y">${S.b.forge}</span>`, `<div class="box pill" style="gap:14px"><span>Ore <span class="y">${count('ore0')}</span></span><span>Oak <span class="y">${count('log0')}</span></span><span>Bones <span class="y">${count('bones')}</span></span></div><div class="sp"></div><div class="box pill"><span class="num">${S.sk.smith[0]}</span>Smithing</div>`)}<section class="abs box" style="left:12px;top:62px;width:200px;height:318px;padding:9px 12px">${jobs('smelt', 'Smelting')}${jobs('smith', 'Smithing')}</section><section class="abs box" style="left:222px;top:62px;width:396px;height:318px;padding:10px 12px"><div class="grid" style="grid-template-columns:1fr 1fr">${btn('Smelt and mix', 'tab:smelt', sm ? 'a' : '', false, sm ? '' : 'background:#4a3850')}${btn('Smith', 'tab:smith', sm ? '' : 'a', false, sm ? 'background:#4a3850' : '')}</div>${mid}</section><section class="abs paper col" style="left:628px;top:62px;width:204px;height:318px;padding:12px"><div style="display:flex;gap:9px;align-items:center;margin-bottom:8px"><div class="slot full" style="width:52px;height:52px;flex:none">${icon(it)}</div><h2 style="font-size:21px;line-height:20px">${it.name}</h2></div><p class="row" style="font-weight:500">${gives}</p>${need.map(([id, c]) => `<div class="row"><span>${item(id).name}</span><span class="${count(id) >= c ? 'ok' : 'no'}" style="white-space:nowrap">${count(id)} / ${c}</span></div>`).join('')}<div class="row"><span>Time</span><span>${sm ? clock(smeltSecs(m)) + ' each' : clock(smithSecs(m, pc)) + (pc === 'Bag' ? '' : ' each')}</span></div>${sm ? '<p class="sub">Only while the game is open.</p>' : ''}<div class="push">${act}</div></section>`;
  },

  // ----- cookhouse -----
  s_cookhouse() {
    const v = this.v, m = v.food || 0, f = FOODS[m], two = fires() > 1, w = foodWhy(m), mb = maxCook(m), log = fuelLog(m), h = two ? 62 : 74;
    const job = (i) => { const j = S.cook[i]; if (!j) return `<div style="height:${h}px;border:2px dashed #6b5470;background:#1c1424;display:flex;align-items:center;justify-content:center;color:#cdbfd2">Ready to cook</div>`; const dn = doneBars(j), full = dn >= j.n, end = nextBar(j), s = left(end); return `<div class="job"><button data-a="collect:cook:${i}" style="width:100%;height:${h}px;padding:3px 7px 3px 4px;display:flex;align-items:center;gap:6px;text-align:left;color:#fff;background:${dn ? '#356341' : '#4a3850'};border:2px solid ${dn ? '#f6d56b' : '#0f0c1a'}">${icon(item('eat' + j.m), 0.95)}<span class="f" style="flex:1;font-size:17px;line-height:16px">${dn ? `<span class="y">Collect ${dn}</span>` : ''}${full ? '' : `<span>${dn ? '<br>' : ''}<span style="white-space:nowrap">${j.n - dn} left</span> <span class="y" data-end="${end}" data-total="${j.each}">${clock(s)}</span><span class="bar" style="display:block;height:5px;margin-top:2px"><i style="width:${100 * (1 - s / j.each)}%"></i></span></span>`}</span></button>${full ? '' : this.xBtn('cook', i)}</div>`; };
    const cards = FOODS.map((q, i) => { const c = foodWhy(i); return `<button class="card ${m === i ? 'on' : ''} ${c ? 'lock' : ''}" data-a="food:${i}" style="height:143px;font-size:18px">${icon(item('eat' + i), 1.35)}<span>${q[1]}</span><span style="white-space:nowrap;font:600 12px/14px Barlow,sans-serif;color:${c ? '#f6d56b' : '#cdbfd2'}">${c ? c.replace('Needs ', '').replace(' level', '').replace('.', '') : 'Raw: ' + count('raw' + i)}</span></button>`; }).join('');
    const why = w || (freeFire() < 0 ? 'The fire is busy.' : mb < 1 ? (count('raw' + m) ? 'You need logs for the fire.' : 'You have none of these. Get them from ' + f[5] + '.') : '');
    const row = (n, t, c = '') => `<div class="row" style="padding:3px 0"><span>${n}</span><span class="${c}">${t}</span></div>`, burn = Math.round(burnChance(m) * 100);
    const act = why ? `<p class="why">${why}</p>` : `<div class="sub" style="margin-bottom:4px">How many?</div><div class="grid" style="grid-template-columns:repeat(3,1fr);gap:5px">${[1, 10, mb].filter((q, i, l) => q <= mb && l.indexOf(q) === i).map((q) => btn(q, 'cook:' + q, q === mb ? 'g' : 't', false, 'padding:0')).join('')}</div>`;
    return `${this.bg()}${this.top(`Cookhouse <span class="y">${S.b.cook}</span>`, `<div class="box pill">Food in bag <span class="y">${foodCount()}</span></div><div class="sp"></div><div class="box pill"><span class="num">${S.sk.cook[0]}</span>Cooking</div>`)}<section class="abs box" style="left:12px;top:62px;width:200px;height:318px;padding:9px 12px"><h2 style="font-size:20px;line-height:22px;margin-bottom:4px">On the fire</h2>${job(0)}<div style="margin:7px 0 12px">${two ? job(1) : `<div style="height:30px;background:#1c1424;display:flex;gap:7px;align-items:center;justify-content:center;color:#cdbfd2;font-size:13px">${lockImg}2nd fire at level 5</div>`}</div><p class="sub" style="color:#cdbfd2;font-size:14px;line-height:18px">Tap food in Greenwood to heal. Potions from the Shop heal more.</p></section><section class="abs box grid" style="left:222px;top:62px;width:396px;height:318px;padding:10px 12px;grid-template-columns:repeat(4,minmax(0,1fr));align-content:start">${cards}</section><section class="abs paper col" style="left:628px;top:62px;width:204px;height:318px;padding:12px"><div style="display:flex;gap:9px;align-items:center;margin-bottom:6px"><div class="slot full" style="width:52px;height:52px;flex:none">${icon(item('eat' + m))}</div><h2 style="font-size:21px;line-height:20px">${f[1]}</h2></div>${row('Heals', healed(f[2]) + ' health')}${row(f[0], count('raw' + m), count('raw' + m) ? 'ok' : 'no')}${row(item(log).name, count(log), count(log) ? 'ok' : 'no')}${row('Cooks', FOOD_PER_LOG + ' per log')}${row('Burns', burn + '%')}${row('Time', clock(Math.round(f[3] * cookSpeed())) + ' each')}<div class="push">${act}</div></section>`;
  },

  // ----- town hall, shop -----
  s_town() {
    const v = this.v, b = v.build, cur = S.b[b], L = v.lvl || Math.min(10, cur + 1), c = upCost(b, L), w = upWhy(b, L), bi = BUILDINGS.findIndex((q) => q[0] === b), name = BUILDINGS[bi][1];
    const gets = b === 'town' ? 'other buildings can reach level ' + L : b === 'forge' ? FORGE_GETS[L] : b === 'cook' ? COOK_GETS[L] : b === 'bank' ? 20 + L * 10 + ' bank slots' : 'section ' + L + ' of the talent tree';
    const list = BUILDINGS.map(([k, n], i) => `<button data-a="build:${k}" style="padding:0 6px 0 3px;display:flex;align-items:center;gap:9px;text-align:left;background:${k === b ? '#5c4660' : '#3d2c46'};border:2px solid ${k === b ? '#f6d56b' : '#5c4660'}"><i style="flex:none;width:84px;height:50px;background:url(img/thumbs.png) ${-18 - [0, 1, 2, 3, 5][i] * 120}px -18px;image-rendering:pixelated"></i><span><span class="f" style="font-size:19px;line-height:19px;display:block">${n}</span><span class="y" style="font-size:13px">${S.up && S.up.b === k ? `Building <span data-end="${S.up.end}">${clock(left(S.up.end))}</span>` : 'Level ' + S.b[k] + ' of 10'}</span></span></button>`).join('');
    const need = c.mats.map(([id, n]) => [item(id), count(id), n]).concat([[{ sheet: 'goods', x: 0, y: 0, name: 'Gold' }, S.gold, c.gold]]).map(([it, h, n]) => `<div style="flex:1;max-width:128px;height:104px;padding:6px 2px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;background:#2b2030;color:#f7e9c2;border:2px solid ${h >= n ? '#4d7f45' : '#8c4a3a'}">${icon(it)}<span class="f" style="font-size:16px;line-height:15px;text-align:center">${it.name.replace(/bar$/, 'bars')}</span><span class="f" style="font-size:18px;line-height:17px;color:${h >= n ? '#a0c25e' : '#f0a070'}">${num(h)} / ${num(n)}</span></div>`).join('');
    return `${this.bg()}${this.top(`Town Hall <span class="y">${S.b.town}</span>`, `<div class="pill" style="font:600 14px Barlow,sans-serif">No building can go above the Town Hall</div><div class="sp"></div>${this.gold()}`)}<section class="abs box grid" style="left:12px;top:62px;width:236px;height:318px;padding:10px;grid-template-rows:repeat(5,minmax(0,1fr));gap:5px">${list}</section><section class="abs paper col" style="left:258px;top:62px;width:574px;height:318px;padding:11px 14px"><h2 style="font-size:25px;line-height:26px">${name} level ${L}</h2><div style="font-size:15px"><span class="sub" style="font-size:15px">You get:</span> ${gets}</div><div class="grid" style="grid-template-columns:repeat(9,minmax(0,1fr));gap:5px;margin-top:6px">${[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<button class="f" data-a="lvl:${n}" style="height:44px;font-size:22px;padding:0;border:2px solid ${n === L ? '#e2ab45' : '#8c5b3c'};background:${n === L ? '#2b2030' : n <= cur ? '#a0c25e' : '#dcc490'};color:${n === L ? '#f6d56b' : '#2b1810'}">${n}</button>`).join('')}</div><div style="display:flex;gap:7px;margin-top:9px">${need}</div><div class="push" style="display:flex;align-items:center;gap:14px"><div style="flex:1;line-height:18px">Build time: ${clock(BUILD_SECONDS[L])}<div class="why">${w}</div></div>${w ? '' : btn('Upgrade', 'upgrade', 'g', false, 'width:200px;min-height:48px;font-size:24px')}</div></section>`;
  },
  s_shop() {
    const v = this.v, buy = v.shop !== 'sell', gear = v.shop === 'gear', L = buy ? (gear ? gearShop() : SHOP).map(([id, p, need]) => ({ it: item(id), p, need })) : compact(S.bag).map((q, i) => ({ it: item(q[0]), p: item(q[0]).sell, n: q[1], i })), ix = clamp(buy ? v.buy : v.sell, 0, Math.max(0, L.length - 1)), c = L[ix];
    const cards = L.map((q, i) => `<button class="card ${i === ix ? 'on' : ''}" data-a="${buy ? 'buySel' : 'sellSel'}:${i}" style="height:${buy ? 112 : 98}px">${icon(q.it, buy ? 1.2 : 1)}<span>${q.it.name}</span><span class="y" style="font-size:18px">${buy ? num(q.p) + ' gold' : 'x' + q.n}</span></button>`).join('');
    const why = !c ? '' : buy ? (c.need > combatLevel(S) ? 'Needs combat level ' + c.need + '.' : S.gold < c.p ? 'Not enough gold.' : room(S.bag, S.bagSize, c.it.id) < 1 ? 'Your bag is full.' : '') : '';
    const d = c ? `<div style="display:flex;gap:11px;align-items:center"><div class="slot full" style="width:58px;height:58px;flex:none">${icon(c.it, 1.1)}</div><h2 style="font-size:24px;line-height:23px">${c.it.name}</h2></div><p style="font-weight:500;margin:9px 0 7px">${c.it.slot ? c.it.stat + ' ' + fmtStat(c.it) + (needText(c.it.id) ? `<br><b class="${canWear(c.it.id) ? 'ok' : 'no'}">To use it: ${needText(c.it.id)}</b>` : '') + (gear ? '<br><span class="sub">Much cheaper to make at the Forge.</span>' : '') : c.it.note}</p><div class="row"><span>${buy ? 'Price' : 'Sells for'}</span><span>${num(c.p)} gold</span></div><div class="row"><span>${buy ? 'You have' : 'In your bag'}</span><span>${buy ? count(c.it.id) : c.n}</span></div><div class="push col" style="gap:6px">${why ? `<p class="why">${why}</p>` : btn(buy ? 'Buy' : 'Sell 1', buy ? 'buy' : 'sell:1', 'g', false, 'min-height:48px')}${!buy && c.n > 1 ? btn('Sell all for ' + num(c.p * c.n) + ' gold', 'sell:all', 't', false, 'font-size:19px;padding:0 6px') : ''}</div>` : '';
    return `${this.bg()}${this.top('Shop', '<div class="sp"></div>' + this.gold())}<section class="abs box col" style="left:12px;top:62px;width:560px;height:318px;padding:11px 14px;gap:10px"><div class="grid" style="grid-template-columns:1fr 1fr 1fr">${btn('Supplies', 'shop:buy', buy && !gear ? 'a' : '', false, buy && !gear ? '' : 'background:#4a3850')}${btn('Gear', 'shop:gear', gear ? 'a' : '', false, gear ? '' : 'background:#4a3850')}${btn('Sell', 'shop:sell', buy ? '' : 'a', false, buy ? 'background:#4a3850' : '')}</div><div class="scroll" style="flex:1;min-height:0"><div class="grid" style="grid-template-columns:repeat(${buy ? 4 : 5},minmax(0,1fr))">${cards}</div>${L.length ? '' : '<p style="text-align:center;margin-top:40px;font-size:16px">Your bag is empty.</p>'}</div></section><section class="abs paper col" style="left:582px;top:62px;width:250px;height:318px;padding:13px">${d}</section>`;
  },

  // ----- a chest in Greenwood -----
  chest(o, full) {
    Z.on = false; this.box = o; toastEl.classList.remove('on'); const art = `<i style="display:block;flex:none;width:48px;height:52px;zoom:1.7;image-rendering:pixelated;background:url(img/chest.png) ${-48 * o.t}px -52px"></i>`;
    this.modal = `<div style="display:flex;gap:16px;align-items:center">${art}<div style="flex:1"><h2>${CHESTS[o.t][0]}</h2>${full ? '<p class="why">Your bag is full. Drop or use something, then come back for the rest.</p>' : ''}<div style="margin-top:4px">${o.items.map(([id, n]) => `<div class="row" style="align-items:center;padding:2px 0"><span style="display:flex;align-items:center;gap:8px">${id === 'gold' ? coin(0.7) : icon(item(id), 0.7)}${id === 'gold' ? 'Gold' : item(id).name}</span><span>${id === 'gold' ? num(n) : 'x' + n}</span></div>`).join('')}</div></div></div>${full ? btn('Leave it for now', 'close') : btn('Take everything', 'loot')}`; this.render();
  },

  // ----- talking and quests -----
  needRows(q) { const on = qOn(q.id); return q.need.map((n, i) => `<div class="row" style="padding:3px 0"><span>${needLabel(n)}</span><span class="${on && needOk(q, i) ? 'ok' : ''}">${needMax(n) > 1 || n.t === 'give' ? (on || n.t === 'give' || n.t === 'wear' ? needHave(q, i) : 0) + ' / ' + needMax(n) : on && needOk(q, i) ? 'Done' : ''}</span></div>`).join(''); },
  face(k) { return `<i style="display:block;flex:none;width:80px;height:84px;zoom:1.75;image-rendering:pixelated;background:#3f6b46 url(img/npc.png) ${-80 * NPCS[k].pic}px 0;border:1px solid #0f0c1a"></i>`; },
  talkBox(k, body) { const n = NPCS[k]; this.modal = `<div class="talk">${this.face(k)}<div class="col" style="flex:1;gap:7px;min-width:0"><h2 style="font-size:26px;line-height:24px">${n.name} <span class="sub f" style="font-size:19px">${n.job}</span></h2>${body}</div></div>`; },
  talk(k) {
    Z.on = false; const rank_ = (q) => qReady(q) ? 0 : qOpen(q) ? (q.main ? 1 : 2) : 3, l = QUESTS.filter((q) => q.npc === k && (qOpen(q) || qOn(q.id))).sort((a, b) => rank_(a) - rank_(b)), low = QUESTS.filter((q) => q.npc === k && qLater(q)).sort((a, b) => a.lv - b.lv)[0];
    const wait = QUESTS.find((q) => q.npc === k && q.main && !qDone(q.id) && !qOn(q.id) && q.after && !qDone(q.after) && quest(q.after).npc !== k), met = QUESTS.some((q) => q.npc === k && (qDone(q.id) || qOn(q.id)));
    const row = (q) => `<button class="btn ${qReady(q) ? 'g' : qOpen(q) ? 'a' : 't'}" data-a="quest:${q.id}" style="justify-content:space-between;font-size:20px"><span>${q.name}</span><span style="font-size:17px">${qReady(q) ? 'Finish' : qOpen(q) ? (q.main ? 'Main quest' : 'Side quest') : 'In progress'}</span></button>`;
    this.talkBox(k, `<p style="font-weight:500">${wait ? 'I do not know you. Has ' + NPCS[quest(wait.after).npc].name + ' got nothing for you to do?' : met ? NPCS[k].idle : NPCS[k].hi}</p><div class="col scroll" style="gap:6px;max-height:172px">${l.map(row).join('')}</div>${low ? `<p class="why" style="font-size:14px">I have more for you, but you would not survive it yet. Come back at combat level ${low.lv}.</p>` : ''}<div class="push">${btn('Leave', 'close', 't', false, 'width:100%')}</div>`); this.render();
  },
  questBox(id, pick) {
    const q = quest(id), ready = qReady(q); if (!q) return;
    if (pick) this.talkBox(q.npc, `<p style="font-weight:500">Which skill gets the ${num(q.pick)} XP?</p><div class="col" style="gap:7px">${TRAIN.map((k) => btn(`${skIcon(SKILLS.findIndex((x) => x[0] === k), 0.75)} ${skillName(k)} <span style="font-size:17px">level ${S.sk[k][0]}</span>`, 'finish:' + id + ':' + k, 'g')).join('')}</div>`);
    else this.talkBox(q.npc, `<h3 class="f" style="font-size:22px;line-height:20px;color:#8c2a3a">${q.name}</h3><p style="font-weight:500;line-height:18px">${ready ? 'You have done it! Let me see.' : q.say}</p><div>${this.needRows(q)}</div><p class="sub" style="line-height:17px"><b>Reward:</b> ${rewardText(q).join(', ')}</p><div class="push grid" style="grid-template-columns:1fr 1.4fr">${btn('Back', 'talk:' + q.npc, 't')}${ready ? btn('Finish quest', (q.pick ? 'pick:' : 'finish:') + id, 'g') : qOn(id) ? btn('Keep going', 'close', 'a') : btn('Accept', 'accept:' + id, 'g')}</div>`);
  },
  questModal() { const l = Object.keys(S.q.on).map(quest).filter(Boolean); return `<h2>Your quests</h2><div class="scroll col" style="gap:10px">${l.map((q) => `<div><h3 class="f" style="font-size:20px;line-height:22px">${q.name} <span class="sub">${NPCS[q.npc].name}</span></h3>${this.needRows(q)}</div>`).join('') || `<p>${questLine() || 'No quests right now.'}</p>`}</div>${btn('Back to Greenwood', 'close')}`; },
  s_quests() {
    const l = QUESTS.filter((q) => qOn(q.id) || qOpen(q) || qLater(q) || qDone(q.id)), order = (q) => qReady(q) ? 0 : qOn(q.id) ? 1 : qOpen(q) ? 2 : qLater(q) ? 3 : 4; l.sort((a, b) => order(a) - order(b) || (b.main ? 1 : 0) - (a.main ? 1 : 0) || a.lv - b.lv);
    const c = l.find((q) => q.id === this.v.quest) || l[0], st = (q) => ['Ready to finish', 'In progress', 'New', 'Combat level ' + q.lv, 'Done'][order(q)];
    const cards = l.map((q) => `<button data-a="qsel:${q.id}" style="display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:46px;padding:4px 12px;text-align:left;font:400 20px/19px var(--px);background:${q === c ? '#5c4660' : '#362840'};border:2px solid ${q === c ? '#f6d56b' : '#5c4660'};opacity:${order(q) > 2 && q !== c ? 0.7 : 1}"><span>${q.name}<br><span style="font-size:16px;color:#cdbfd2">${q.main ? 'Main quest ' + q.main : 'Side quest'}, ${NPCS[q.npc].name}</span></span><span class="${order(q) < 3 ? 'y' : ''}" style="font-size:17px;white-space:nowrap">${st(q)}</span></button>`).join('');
    const d = c ? `<div class="sub">${NPCS[c.npc].name}, ${NPCS[c.npc].where}</div><h2 style="font-size:23px;line-height:23px;margin-bottom:6px">${c.name}</h2>${qDone(c.id) ? `<p style="font-weight:500">${c.done}</p>` : `${this.needRows(c)}<p class="sub" style="margin-top:6px"><b>Reward:</b> ${rewardText(c).join(', ')}</p><p class="push why" style="font-size:14px">${qReady(c) ? 'Go back to ' + NPCS[c.npc].name + ' to finish it.' : qOn(c.id) ? '' : qOpen(c) ? 'Talk to ' + NPCS[c.npc].name + ' in Greenwood to start.' : 'Opens at combat level ' + c.lv + '.'}</p>`}` : '';
    const all = QUESTS.length, dn = S.q.done.length; return `${this.bg()}${this.top('Quests', `<div class="box pill">Greenwood <span class="y">${dn} / ${all}</span></div><div class="box pill">Seal pieces <span class="y">${S.q.seal} / 4</span></div>${this.combat()}`)}<section class="abs box col" style="left:12px;top:62px;width:500px;height:318px;padding:11px"><div class="scroll col" style="gap:6px;flex:1;min-height:0">${cards}</div></section><section class="abs paper col" style="left:522px;top:62px;width:310px;height:318px;padding:14px">${d}</section>`;
  },

  // ----- achievements -----
  s_awards() {
    const v = this.v, g = v.feat || 0, dn = FEATS.filter((f) => S.feats[f.id]).length, max = FEATS.reduce((a, f) => a + f.pts, 0);
    const tabs = FEAT_GROUPS.map((n, i) => { const l = FEATS.filter((f) => f.g === i); return `<button class="btn ${g === i ? 'a' : 't'}" data-a="feat:${i}" style="font-size:19px;padding:0 4px">${n} ${l.filter((f) => S.feats[f.id]).length}/${l.length}</button>`; }).join('');
    const cards = FEATS.filter((f) => f.g === g).map((f) => { const ok = !!S.feats[f.id], h = Math.min(f.need, f.has(S)); return `<div class="feat ${ok ? 'ok' : ''}"><img src="img/u_trophy.png" alt="" width="32" height="32"><div><h3>${f.name}</h3><p>${f.text}</p>${ok || f.need < 2 ? '' : `<div class="fb"><span class="bar"><i style="width:${100 * h / f.need}%"></i></span>${num(h)} / ${num(f.need)}</div>`}</div><b>${f.pts}</b></div>`; }).join('');
    return `${this.bg()}${this.top('Achievements', `<div class="box pill">Unlocked <span class="y">${dn} / ${FEATS.length}</span></div><div class="sp"></div><div class="box pill">Points <span class="y">${num(featPoints())} / ${num(max)}</span></div>`)}<section class="abs box col" style="left:12px;top:62px;width:820px;height:318px;padding:11px;gap:9px"><div class="grid" style="grid-template-columns:repeat(5,minmax(0,1fr))">${tabs}</div><div class="scroll" style="flex:1;min-height:0"><div class="grid" style="grid-template-columns:1fr 1fr">${cards}</div></div></section>`;
  },

  // ----- zone controls -----
  hudBuild() {
    const sp = (i) => { const id = S.spec[i]; return id === null || id === undefined || !rank(id) ? '' : `<div class="pad" data-p="sp${i}" role="img" aria-label="${TALENTS[id].name}, used automatically" style="position:relative;width:44px;height:44px;pointer-events:none;background:${TALENTS[id].color}">${talIcon(id, 0.9)}<span class="c"></span></div>`; };
    hudEl.innerHTML = `<div class="hp box"><span class="num" id="h_lv"></span>${skIcon(6, 0.6)}<small id="h_hp"></small></div>
      <div class="abs" style="right:12px;top:10px;display:flex;gap:8px"><button class="btn t" data-p="bag" style="min-width:112px;padding:0 10px"><img src="img/u_bag.png" alt="" width="28" height="28"><span id="h_bag"></span></button><button class="btn t" data-p="skills" style="padding:0 10px"><img src="img/u_skills.png" alt="" width="28" height="28">Skills</button><button class="btn a" data-p="home">Base</button></div>
      <button class="goal quest abs" data-p="qlog" id="h_quest" aria-label="Your quests" style="left:12px;top:60px;max-width:470px;height:30px;font-size:17px;opacity:.94"><b>Quest</b><span id="h_line"></span></button><div id="ring" style="left:44px;top:232px"><i></i></div>
      <div id="corner"><div class="sps">${sp(0)}${sp(1)}</div><div id="h_heal"></div></div>`;
    this.h = {}; ['lv', 'hp', 'line', 'bag', 'heal', 'quest'].forEach((k) => { this.h[k] = $('#h_' + k); }); this.last = {}; this.c = {}; hudEl.querySelectorAll('[data-p]').forEach((b) => { this.c[b.dataset.p] = b.querySelector('.c'); });
  },
  set(k, v, f) { if (this.last[k] !== v) { this.last[k] = v; f(v); } },
  hud() {
    const h = this.h, p = Z.p; if (!h || !h.lv) return; const m = maxHp(), hp = Math.max(0, Math.round(S.hp));
    this.set('lv', combatLevel(S), (v) => { h.lv.textContent = v; }); this.set('hp', hp + ' / ' + m, (v) => { h.hp.textContent = v; h.hp.style.color = hp < m * 0.35 ? '#ff8a6a' : ''; });
    this.set('bag', compact(S.bag).length + ' / ' + S.bagSize, (v) => { h.bag.textContent = v; h.bag.style.color = room(S.bag, S.bagSize, 'ore0') < 1 || compact(S.bag).length >= S.bagSize ? '#a03028' : ''; });
    // everything in your bag that heals, one tap each: food first, then potions
    const L = FOODS.map((f, i) => 'eat' + i).concat(POTIONS.map((q) => q[0])).map((id) => [id, countIn('bag', id)]).filter((q) => q[1]);
    this.set('heal', L.join(), () => { h.heal.style.gridTemplateColumns = `repeat(${clamp(L.length, 1, 4)},54px)`; h.heal.innerHTML = L.map(([id, n]) => `<button class="pad" data-p="use:${id}" aria-label="${item(id).name}">${icon(item(id), 0.9)}<b>${n}</b><span class="c"></span></button>`).join(''); this.last.wait = ''; });
    this.set('wait', Math.round(25 * clamp(p.potCd / HEAL_WAIT, 0, 1)) * 4, (v) => h.heal.querySelectorAll('.c').forEach((e) => { e.style.height = v + '%'; }));
    this.set('quest', S.tut ? '' : questLine(), (v) => { h.line.textContent = v; h.quest.hidden = !v; });
    const cd = (k, a, b) => { const e = this.c[k]; if (e) this.set('c' + k, Math.round(100 * clamp(a / (b || 1), 0, 1)), (v) => { e.style.height = v + '%'; }); }; cd('sp0', p.cds[0], p.cm0); cd('sp1', p.cds[1], p.cm1);
  },

  // ----- everything a tap can do -----
  act(a) {
    const [f, x, y] = a.split(':'), v = this.v, n = +x; let msg = '';
    switch (f) {
      case 'go': return this.go(x);
      case 'bld': this.popUp = false; { const k = { talents: 'hall', cookhouse: 'cook' }[x] || x; this.sel = this.sel === k ? null : k; } this.render(); this.showPop(); return;
      case 'upg': this.go('town'); v.build = x; break;
      case 'newGame': S = freshState(v.sex); S.hp = maxHp(); save(); this.modal = `<h2>Welcome, adventurer</h2><p>You have cloth clothes, a wooden sword, a wooden pickaxe and a wooden axe. Chop wood, mine copper and make something better.</p><p class="sub">New here? The tutorial takes about 3 minutes and ends with a reward.</p><div class="grid" style="grid-template-columns:1fr 1.5fr">${btn('Skip it', 'close', 't')}${btn('Start tutorial', 'tutGo')}</div>`; this.screen = 'base'; break;
      case 'continue': return this.resume();
      case 'tutGo': if (this.screen !== 'base') this.go('base'); this.modal = ''; tut.begin(); break;
      case 'tutSkip': tut.stop(); msg = 'You can play the tutorial again from the Menu'; if (this.screen === 'zone') { this.toast(msg); return; } break;
      case 'askNew': this.modal = `<h2>Start again?</h2><p>This deletes your saved hero and everything they own.</p><div class="grid" style="grid-template-columns:1fr 1fr">${btn('Keep my hero', 'close', 't')}${btn('Delete and restart', 'restart', 'r', false, 'font-size:19px;padding:0 6px')}</div>`; break;
      case 'restart': wipe(); v.sex = null; this.screen = 'title'; this.modal = ''; break;
      case 'close': this.modal = ''; this.page = ''; if (this.screen === 'base' && !S.panned && !S.tut) msg = 'Tap a building. Drag to look around, pinch to zoom'; if (this.screen === 'zone') { Z.on || this.unpause(); } break;
      case 'menu': if (!TESTING) this.modal = `<h2>Menu</h2>${btn('Tutorial', 'tutGo', 't')}${btn('Start again', 'askNew', 'r')}${btn('Close', 'close')}`; else this.modal = `<h2>Menu</h2><p class="sub">These buttons are for testing. They won't be in the finished game.</p><div class="grid" style="grid-template-columns:1fr 1fr">${btn('+200 copper and oak', 'cheat:res', 't', false, 'font-size:18px;padding:0 4px')}${btn('+1,000 gold', 'cheat:gold', 't', false, 'font-size:18px')}${btn('Every metal and wood', 'cheat:all', 't', false, 'font-size:18px;padding:0 4px')}${btn('+5 to every skill', 'cheat:lv', 't', false, 'font-size:18px;padding:0 4px')}${btn('Finish all timers', 'cheat:time', 't', false, 'font-size:18px')}${btn('Start again', 'askNew', 'r', false, 'font-size:18px')}${btn('Tutorial', 'tutGo', 't', false, 'font-size:18px')}${btn('Close', 'close', 'g', false, 'font-size:18px')}</div>`; break;
      case 'cheat': {
        if (!TESTING) return;
        const put = (id, k) => { S.bank = compact(S.bank); const q = S.bank.find((b) => b[0] === id); if (q) q[1] += k; else S.bank.push([id, k]); };
        if (x === 'res') { put('ore0', 200); put('log0', 200); put('bones', 40); } if (x === 'gold') S.gold += 1000; if (x === 'all') { for (let i = 0; i < 8; i++) { put('bar' + i, 200); put('raw' + i, 50); } for (let i = 0; i < 4; i++) { put('log' + i, 300); put('ore' + i, 200); } }
        if (x === 'lv') { SKILLS.forEach(([k]) => { S.sk[k][0] = Math.min(50, S.sk[k][0] + 5); S.sk[k][1] = 0; }); S.hp = maxHp(); } if (x === 'time') { ['smelt', 'smith', 'cook'].forEach((k) => S[k].forEach((j) => { if (j) j.start = now() - j.n * j.each * 1000 - 1; })); if (S.up) S.up.end = now(); }
        msg = x === 'time' ? 'Timers finished' : x === 'gold' ? '1,000 gold added' : x === 'lv' ? 'Skills raised' : 'Added to your Bank'; break;
      }
      case 'zone': v.zone = v.zone === n ? -1 : n; break;
      case 'enter': return this.toZone();
      case 'toBase': return this.toBase();
      case 'slot': v.slot = x; v.list = false; break;
      case 'list': v.list = n === 1; break;
      case 'wear': msg = equipFromBag(n); v.list = false; break;
      case 'off': msg = takeOff(x); break;
      case 'bag': v.bagSel = n; v.drop = false; break;
      case 'equip': msg = equipFromBag(v.bagSel); break;
      case 'drink': { const id = S.bag[v.bagSel][0]; takeFrom('bag', id, 1); S.hp = Math.min(maxHp(), S.hp + healed(potHeal(id) || FOODS[+id.slice(3)][2])); msg = 'You feel better'; break; }
      case 'toBank': { const q = S.bag[v.bagSel]; if (!q) break; const l = addTo('bank', q[0], q[1]); msg = l === q[1] ? 'Bank is full' : item(q[0]).name + ' moved to Bank'; q[1] = l; if (!l) S.bag.splice(v.bagSel, 1); v.drop = false; break; }
      case 'drop': if (!v.drop) v.drop = true; else { msg = 'Dropped'; S.bag.splice(v.bagSel, 1); v.drop = false; } break;
      case 'allBank': { let t = 0; S.bag = compact(S.bag).filter((q) => { if (item(q[0]).type !== 'Resource') return true; const l = addTo('bank', q[0], q[1]); t += q[1] - l; q[1] = l; return l > 0; }); msg = t ? t + ' resources moved to Bank' : 'No resources to move'; break; }
      case 'inBank': { const q = S.bag[n]; if (!q) return; const l = addTo('bank', q[0], q[1]); if (l === q[1]) msg = 'Bank is full'; q[1] = l; if (!l) S.bag.splice(n, 1); break; }
      case 'outBank': { const q = S.bank[n]; if (!q) return; const k = Math.min(q[1], item(q[0]).cap), l = addTo('bag', q[0], k); if (l === k) msg = 'Bag is full'; q[1] -= k - l; if (q[1] < 1) S.bank.splice(n, 1); break; }
      case 'skill': v.skill = n; break;
      case 'feat': { v.feat = n; const q = uiEl.querySelector('.scroll'); if (q) q.scrollTop = 0; break; }
      case 'train': S.train = x; msg = 'Now training ' + skillName(x); break;
      case 'tal': v.tal = n; break;
      case 'addTal': addTalent(v.tal); break;
      case 'resetTal': S.tal = {}; S.spec = [null, null]; S.hp = Math.min(S.hp, maxHp()); msg = 'All points returned'; break;
      case 'spec': { const o = S.spec.indexOf(v.tal); if (o >= 0) S.spec[o] = S.spec[n]; S.spec[n] = v.tal; msg = TALENTS[v.tal].name + ' is in slot ' + (n + 1); break; }
      case 'tab': v.tab = x; break;
      case 'metal': v.metal = n; break;
      case 'piece': v.piece = x; break;
      case 'food': v.food = n; break;
      case 'cook': if (startCook(v.food || 0, n)) msg = 'Cooking started'; break;
      case 'smelt': if (startSmelt(v.metal, n)) msg = 'Smelting started'; break;
      case 'smith': if (startSmith(v.metal, v.piece, n)) msg = 'Smithing started'; break;
      case 'askStop': {
        const j = S[x][+y]; if (!j) break; const dn = doneBars(j), n_ = j.n - dn; if (n_ < 1) break; const it = x === 'smith' ? (j.slot === 'Bag' ? { sheet: 'metal', x: 9, y: j.m, name: BAG_SIZES[j.m] + '-slot bag' } : item(j.slot + ':' + j.m)) : item((x === 'cook' ? 'eat' : 'bar') + j.m);
        this.modal = `<h2>${x === 'cook' ? 'Stop cooking?' : x === 'smith' ? 'Stop smithing?' : 'Stop smelting?'}</h2><div style="display:flex;gap:12px;align-items:center"><div class="slot full" style="width:56px;height:56px;flex:none">${icon(it, 1.1)}</div><p style="font-weight:500">${n_} x ${it.name} won't be made.${dn ? ` The ${dn} finished ${dn > 1 ? 'ones go' : 'one goes'} in your bag.` : ''}</p></div><div><span class="sub">You get back:</span>${jobRefund(x, j).map(([id, k]) => `<div class="row" style="padding:3px 0"><span>${item(id).name}</span><span>${k}</span></div>`).join('')}</div><div class="grid" style="grid-template-columns:1fr 1fr">${btn('Keep going', 'close', 't')}${btn('Yes, cancel', 'stop:' + x + ':' + y, 'r')}</div>`; break;
      }
      case 'stop': this.modal = ''; msg = cancelJob(x, +y); break;
      case 'collect': { const j = S[x][+y]; if (!j) return; msg = collect(x, +y); break; }
      case 'build': v.build = x; v.lvl = 0; break;
      case 'lvl': v.lvl = n; break;
      case 'upgrade': if (startUpgrade(v.build)) { msg = 'Building started'; v.lvl = 0; } break;
      case 'talk': return this.talk(x);
      case 'quest': this.questBox(x); break;
      case 'accept': if (acceptQuest(x)) { const q = quest(x); if (q.need.some((d) => d.t === 'elite')) Object.keys(ELITES).forEach((k) => Z.addElite(k)); msg = 'Quest accepted: ' + q.name; save(); this.toast(msg); return this.talk(q.npc); } break;
      case 'pick': if (quest(x)) { this.questBox(x, true); break; } v.sex = x; break;
      case 'finish': { const q = quest(x), e = finishQuest(x, y); if (e === null) break; if (e) { msg = e; break; } if (x === 'fence') Z.deco.forEach((d) => { if (d.pic === 'fence') d.pic = 'fence2'; }); if (x === 'guardian') Z.deco.forEach((d) => { if (d.pic === 'gate') d.pic = 'gate2'; }); this.talkBox(q.npc, `<h3 class="f" style="font-size:22px;color:#2c6a34">${q.name}: complete!</h3><p style="font-weight:500;line-height:19px">${q.done}</p><p><b>You got:</b> ${rewardText(q).join(', ').replace(' for a combat skill you pick', ' in ' + (y ? skillName(y) : ''))}</p><div class="push">${btn('Continue', 'talk:' + q.npc, 'g', false, 'width:100%')}</div>`); break; }
      case 'qsel': v.quest = x; break;
      case 'shop': v.shop = x; v.buy = 0; break;
      case 'buySel': v.buy = n; break;
      case 'sellSel': v.sell = n; break;
      case 'buy': { const [id, p, need] = (v.shop === 'gear' ? gearShop() : SHOP)[v.buy]; if (S.gold >= p && need <= combatLevel(S) && !addTo('bag', id, 1)) { S.gold -= p; msg = item(id).name + ' bought'; } break; }
      case 'sell': { S.bag = compact(S.bag); const i = clamp(v.sell, 0, S.bag.length - 1), q = S.bag[i]; if (!q) break; const k = x === 'all' ? q[1] : 1, g = item(q[0]).sell * k; q[1] -= k; S.gold += g; if (!q[1]) S.bag.splice(i, 1); msg = '+' + num(g) + ' gold'; break; }
      case 'loot': { const o = this.box, done = emptyChest(o); this.feats(); save(); if (done) { this.act('close'); this.toast(CHESTS[o.t][0] + ' emptied'); } else this.chest(o, true); return; }
      case 'zEquip': msg = equipFromBag(n); this.zoneBag(); this.hudBuild(); break;
      case 'zEat': Z.eat(x); this.zoneBag(); break;
      case 'zDrink': Z.potion(x); this.zoneBag(); break;
      case 'zTonic': takeFrom('bag', 'tonic', 1); Z.p.tonic = 60; msg = 'You feel quick'; this.zoneBag(); break;
      default: return;
    }
    this.toast(msg); if (S) { S.hp = Math.min(S.hp, maxHp()); this.feats(); save(); } this.render();
  },
  zoneBag() {
    Z.on = false; const L = S.bag = compact(S.bag); let c = ''; for (let i = 0; i < S.bagSize; i++) { const b = L[i], t = b && item(b[0]), a = !t ? '' : t.slot ? 'zEquip:' + i : t.id === 'tonic' ? 'zTonic' : t.type === 'Food' ? 'zEat:' + t.id : t.type === 'Potion' ? 'zDrink:' + t.id : ''; c += `<button class="slot ${b ? 'full' : ''}" ${a ? `data-a="${a}"` : ''} style="height:60px;border-color:${a ? '#f6d56b' : '#5c4660'}">${t ? icon(t) : ''}${b && b[1] > 1 ? `<b>${b[1]}</b>` : ''}</button>`; }
    this.modal = `<h2>Bag</h2><p class="sub">Tap gear to equip it, or food and potions to use them.</p><div class="grid" style="grid-template-columns:repeat(${S.bagSize > 15 ? 7 : 5},minmax(0,1fr))">${c}</div>${btn('Back to Greenwood', 'close')}`;
  },
  unpause() { this.hudBuild(); Z.on = true; Z.last = performance.now(); const loop = (t) => { if (!Z.on) return; const dt = Math.min(0.05, (t - Z.last) / 1000); Z.last = t; Z.step(dt); Z.draw(); Z.raf = requestAnimationFrame(loop); }; cancelAnimationFrame(Z.raf); Z.raf = requestAnimationFrame(loop); },

  resume() {
    const r = awayReward(); S.place = 'base'; checkUpgrade();
    if (r) this.modal = `<h2>While you were away</h2><div style="display:flex;gap:14px;align-items:center">${talIcon(26, 1.7)}<div>Your hero kept gathering slowly for ${clock(r.secs)}.<br>${Object.entries(r.got).map(([id, n]) => `<b>+${n} ${item(id).name}</b>`).join('<br>')}</div></div>${btn('Collect', 'close')}`;
    const m = this.modal; this.go('base'); this.modal = m; this.feats(); this.render();
  },

  // ----- touch and keys -----
  input() {
    this.panning();
    // tapping the dark area around a window closes it. The press has to start there too, so the tap that opened it cannot close it. Being defeated needs its button
    let off = false; const outside = (e) => !!this.modal && !this.mustTap && e.target.classList.contains('modal'); stage.addEventListener('pointerdown', (e) => { off = outside(e); }, true);
    stage.addEventListener('click', (e) => { if (off && outside(e)) { off = false; this.act('close'); return; } const b = e.target.closest('[data-a]'); if (e.detail && (e.target.closest('#map') || (this.tapped && performance.now() - this.tapped[0] < 300 && Math.hypot(e.clientX - this.tapped[1], e.clientY - this.tapped[2]) < 24))) return; if (b && !b.disabled && !this.loadingNow) this.act(b.dataset.a); });
    const press = { skills: (d) => { if (d && Z.on) { Z.on = false; this.page = 'skills'; this.render(); } }, qlog: (d) => { if (d && Z.on) { Z.on = false; this.modal = this.questModal(); this.render(); } }, home: (d) => { if (d && Z.on) this.toBase(); }, bag: (d) => { if (d && Z.on) { this.zoneBag(); this.render(); } } };
    const held = new Map(), taps = new Map(); let stickId = null, moved = false, sx = 0, sy = 0; const ring = () => $('#ring');
    stage.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'zone' || !Z.on) return; const b = e.target.closest('[data-p]');
      if (b) { e.preventDefault(); held.set(e.pointerId, b.dataset.p); b.classList.add('on'); if (b.dataset.p.startsWith('use:')) Z.heal(b.dataset.p.slice(4)); else press[b.dataset.p](true); return; }
      if (e.target.closest('[data-a]')) return; const [x, y] = this.point(e); e.preventDefault(); taps.set(e.pointerId, [x, y, performance.now()]); // a quick touch is a tap on the world; holding or dragging on the left walks
      if (x < 430 && stickId === null) { stickId = e.pointerId; moved = false; sx = clamp(x, 64, 380); sy = clamp(y, 70, 330); }
    });
    addEventListener('pointermove', (e) => { if (e.pointerId !== stickId) return; const [x, y] = this.point(e), t = taps.get(e.pointerId); if (!moved) { if (t && Math.hypot(x - t[0], y - t[1]) < 9) return; moved = true; const q = ring(); if (q) { q.style.left = sx - 58 + 'px'; q.style.top = sy - 58 + 'px'; } } let dx = x - sx, dy = y - sy; const l = Math.hypot(dx, dy); if (l > 46) { dx *= 46 / l; dy *= 46 / l; } Z.stick = [dx / 46, dy / 46]; const r = ring(); if (r) r.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; });
    const up = (e) => {
      if (held.has(e.pointerId)) { const k = held.get(e.pointerId); held.delete(e.pointerId); const b = hudEl.querySelector(`[data-p="${k}"]`); if (b) b.classList.remove('on'); }
      const t = taps.get(e.pointerId); taps.delete(e.pointerId); const quick = t && e.type === 'pointerup' && performance.now() - t[2] < 450 && !(e.pointerId === stickId && moved);
      if (quick) { const [x, y] = this.point(e); if (Math.hypot(x - t[0], y - t[1]) < 14 && this.screen === 'zone' && Z.on) Z.tapAt(t[0], t[1]); }
      if (e.pointerId === stickId) { stickId = null; Z.stick = [0, 0]; const r = ring(); if (r) { r.style.left = '44px'; r.style.top = '232px'; r.firstElementChild.style.transform = ''; } }
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    const K = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd' };
    addEventListener('keydown', (e) => { if (!Z.on) return; const k = K[e.key]; if (k) { Z.keys[k] = 1; e.preventDefault(); } if (e.repeat) return; if (e.key === ' ') { e.preventDefault(); Z.main(); } if (e.key === 'q') Z.potion(); if (e.key === 'e') Z.eat(); });
    addEventListener('keyup', (e) => { const k = K[e.key]; if (k) Z.keys[k] = 0; });
    addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('resize', () => this.fit()); document.addEventListener('visibilitychange', () => { if (document.hidden) { beat = now(); save(); } else { Z.last = performance.now(); heartbeat(); if (S && !Z.on && !this.loadingNow) this.render(); } }); addEventListener('pagehide', save);
  },

  start() {
    this.fit(); this.input(); Z.cv = $('#zone'); Z.cx = Z.cv.getContext('2d'); Z.cv.hidden = true;
    onLevel = (k, lv, combat) => { const n = SKILLS.find((q) => q[0] === k)[1]; if (Z.on) { Z.say(n + ' ' + lv + '!', '#8ef08a', Z.p.x, Z.p.y - 78, true); if (combat) { this.toast('Combat level ' + combat + '! You have a talent point.'); S.hp = maxHp(); } } else this.toast(n + ' is now level ' + lv); };
    const files = { props: 'props.png', hero: 'hero.png', mon: 'mon.png', metal: 'metal.png', food: 'food.png', chest: 'chest.png', goods: 'goods.png', start: 'start.png', npc: 'npc.png', ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ['g' + i, 'g' + i + '.png'])) }, extra = ['base.png', 'basebig.png', 'map.png', 'veil1.png', 'veil2.png', 'veil3.png', 'room.png', 'm.png', 'f.png', 'talents.png', 'skill.png', 'thumbs.png', 'load_zone.png', 'load_base.png', 'lock.png', 'u_hero.png', 'u_skills.png', 'u_bag.png', 'u_quest.png'];
    const get = (src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = 'img/' + src; });
    Promise.all([...Object.entries(files).map(([k, f]) => get(f).then((i) => { IMG[k] = i; })), ...extra.map(get)]).then(() => { this.ready = true; });
    if (document.fonts) document.fonts.load('20px "Jersey 15"').catch(() => {});
    load(); this.loading('game', () => { this.screen = 'title'; this.render(); }); setInterval(() => this.tick(), 1000); setInterval(() => { if (!document.hidden) tut.run(); }, 150); setInterval(() => { if (!document.hidden) save(); }, 5000);
  }
};
ui.start();
