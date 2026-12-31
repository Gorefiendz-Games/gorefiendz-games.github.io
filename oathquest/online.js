'use strict';
// ---------- Names and leaderboards, kept online ----------
const FIREBASE = { apiKey: 'AIzaSyAuAi45DOs_s1-gbW0a8_UEFJ0I4_G5vlU', authDomain: 'oathquest-5b6a0.firebaseapp.com', projectId: 'oathquest-5b6a0', appId: '1:1010162607611:web:9803b3b2fa1ecd27f8175e' };
const HIDE_AT = 3, BOARD_SIZE = 100, SEND_EVERY = 300; // reports before a name is covered up, players on a board, seconds between sending scores
const NET_MOST = 1000000000, NET_RATE = { mine: 40, wood: 40, smith: 1, cook: 7, craft: 3, alch: 2 }; // most XP on a board, most XP a second (5 for combat skills). The same numbers are in the database's rules
const BOARDS = [['cmb', 'Combat level'], ['dun', 'Gatehall time'], ['dun2', 'Shaft time'], ['pts', 'Achievements'], ...SKILLS.map(([k, n]) => [k, n])];
const allXp = (k) => { const [lv, xp] = S.sk[k]; let t = xp; for (let l = 1; l < lv; l++) t += xpNeed(l, k); return Math.round(t); };
const lvOf = (k, xp) => { let l = 1; while (l < MAX_SKILL && xp >= xpNeed(l, k)) { xp -= xpNeed(l, k); l++; } return l; };

// The combat board sorts by combat level first and combat XP second, both kept in one number
const CMB = 10000000000, cmbOf = (sk) => { const xp = sk.prec + sk.guard + sk.vit + Math.max(...DAMAGE.map((k) => sk[k])), l = (k) => lvOf(k, sk[k]); return xp ? Math.floor((l('prec') + l('guard') + l('vit') + Math.max(...DAMAGE.map(l))) / 2) * CMB + xp : 0; };

const net = (() => {
  const on = /(^|\.)github\.io$/.test(location.hostname) || location.hostname === 'localhost'; // only the game's own web page can reach the database
  const DB = `projects/${FIREBASE.projectId}/databases/(default)/documents`, API = 'https://firestore.googleapis.com/v1/', path = (p) => DB + '/' + p;
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } return v; };
  let id = null, me = null, skew = 0, sentAt = 0, sentAs = '', busy = null; const boards = {};
  const enc = (v) => typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : { mapValue: { fields: encAll(v) } };
  const encAll = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
  const dec = (v) => 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue : 'integerValue' in v ? +v.integerValue : 'timestampValue' in v ? Date.parse(v.timestampValue) : v.mapValue ? decAll(v.mapValue.fields || {}) : null;
  const decAll = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, dec(v)]));
  const read = (d) => ({ uid: d.name.split('/').pop(), ...decAll(d.fields || {}) });

  async function ask(url, body, token) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000);
    try {
      const r = await fetch(url, { method: 'POST', signal: stop.signal, headers: { ...(typeof body === 'string' ? { 'Content-Type': 'application/x-www-form-urlencoded' } : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: typeof body === 'string' ? body : JSON.stringify(body) }), j = await r.json();
      if (!r.ok) { const e = new Error((j.error || (j[0] || {}).error || {}).status || (j.error || {}).message || 'HTTP ' + r.status); e.code = r.status; throw e; } return j;
    } finally { clearTimeout(t); }
  }
  // every phone gets a hidden ID of its own the first time. It isn't part of the save, so starting again keeps it
  async function token() {
    if (id && id.until > Date.now()) return id.token;
    if (!busy) busy = (async () => {
      const old = store('oqid');
      if (old && old.refresh) {
        try { const r = await ask('https://securetoken.googleapis.com/v1/token?key=' + FIREBASE.apiKey, 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(old.refresh)); id = { uid: r.user_id, token: r.id_token, until: Date.now() + (r.expires_in - 120) * 1000 }; store('oqid', { uid: id.uid, refresh: r.refresh_token }); return; }
        catch (e) { if (!/USER_NOT_FOUND|INVALID_REFRESH_TOKEN|USER_DISABLED/.test(e.message)) throw e; }
      }
      const r = await ask('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + FIREBASE.apiKey, { returnSecureToken: true }); id = { uid: r.localId, token: r.idToken, until: Date.now() + (r.expiresIn - 120) * 1000 }; me = null; store('oqid', { uid: id.uid, refresh: r.refreshToken });
    })().finally(() => { busy = null; });
    await busy; return id.token;
  }
  const call = async (what, body) => { const t = await token(); return ask(API + DB + what, body, t); };
  async function get(...paths) { const r = await call(':batchGet', { documents: paths.map(path) }), out = paths.map(() => null); r.forEach((q) => { if (q.readTime) skew = Date.parse(q.readTime) - Date.now(); if (q.found) out[paths.map(path).indexOf(q.found.name)] = read(q.found); }); return out; }
  const commit = (writes) => call(':commit', { writes });
  const put = (p, o, times = []) => ({ update: { name: path(p), fields: encAll(o) }, currentDocument: { exists: false }, ...(times.length ? { updateTransforms: times.map((f) => ({ fieldPath: f, setToServerValue: 'REQUEST_TIME' })) } : {}) });
  const set = (p, o, times = []) => ({ update: { name: path(p), fields: encAll(o) }, updateMask: { fieldPaths: Object.keys(o) }, currentDocument: { exists: true }, ...(times.length ? { updateTransforms: times.map((f) => ({ fieldPath: f, setToServerValue: 'REQUEST_TIME' })) } : {}) });
  const del = (p) => ({ delete: path(p) });

  let plain = 0; // the database may still have older rules: 1 leaves out the shaft's time, 2 also the combat level and Alchemy
  const orPlain = async (f) => { try { return await f(); } catch (e) { if (e.code !== 403 || plain > 1) throw e; const was = plain; for (plain++; ; plain++) { try { return await f(); } catch (q) { if (q.code !== 403 || plain > 1) { plain = was; throw q; } } } } };
  const counts = () => S && !S.trial && !S.cheated; // heroes helped by the test buttons stay off the boards
  function scores(born) { // never more than the rules allow; a hero from before the leaderboards catches up by itself
    const secs = born ? Math.max(0, (Date.now() + skew - born) / 1000 - 10) : 0, sk = {}; let tot = 0;
    SKILLS.forEach(([k]) => { sk[k] = counts() ? Math.min(allXp(k), NET_MOST, Math.floor(5000 + (NET_RATE[k] || 5) * secs)) : 0; if (k !== 'alch') tot += sk[k]; });
    const cmb = cmbOf(sk), best = (k) => (counts() && S[k].best >= 120 ? Math.min(36000, Math.round(S[k].best)) : 0); if (plain > 1) delete sk.alch; return { sk, tot, ...(plain > 1 ? {} : { cmb }), ...(plain ? {} : { dun2: best('dun2') }), dun: best('dun'), pts: counts() ? Math.min(5000, featPoints()) : 0 };
  }

  // Take a name. Answers 'ok', 'taken' or 'used' (no name change left). Throws without internet
  const claim = (name, why) => orPlain(() => claimNow(name, why));
  async function claimNow(name, why) { // why: new = a new hero, change = the same hero, old = a hero whose name isn't kept online yet
    await token(); const key = names.key(name), [p, n] = await get('players/' + id.uid, 'names/' + key);
    if (n && n.uid !== id.uid) return 'taken'; me = p;
    const fresh = why === 'new' || (why === 'old' && p && !p.bad); if (p && p.name === name && why !== 'new') return 'ok';
    try {
      if (p && !fresh) { // a new name for the same hero
        if (!p.bad && p.ren >= FREE_RENAMES) return 'used';
        const w = [set('players/' + id.uid, { name, key, ren: p.bad ? p.ren : p.ren + 1, rep: 0, ok: false, bad: false, ...scores(p.born) }, ['at'])];
        if (key !== p.key) { w.push(put('names/' + key, { uid: id.uid })); const [o] = await get('names/' + p.key); if (o && o.uid === id.uid) w.push(del('names/' + p.key)); } await commit(w);
      } else {
        if (p) { const [o] = await get('names/' + p.key), w = [del('players/' + id.uid)]; if (o && o.uid === id.uid) w.push(del('names/' + p.key)); await commit(w); }
        const left = !p && n; await commit([put('players/' + id.uid, { name, key, ...scores(0), ren: 0, rep: 0, ok: false, bad: false }, ['at', 'born']), ...(left ? [] : [put('names/' + key, { uid: id.uid })])]);
      }
    } catch (e) { if (e.code === 409) return 'taken'; throw e; }
    [me] = await get('players/' + id.uid); for (const k in boards) delete boards[k]; return 'ok';
  }

  // Send scores. Answers 'bad' when the owner removed the name, 'gone' when it isn't kept online yet
  async function send(now_) {
    if (!on || !S || S.trial || !S.name || !S.claimed) return ''; if (!now_ && Date.now() - sentAt < SEND_EVERY * 1000) return ''; sentAt = Date.now();
    if (!me) { await token(); [me] = await get('players/' + id.uid); if (!me) return 'gone'; if (me.bad) return 'bad'; }
    let s = scores(me.born); const as = JSON.stringify(s); if (as === sentAs) return ''; await orPlain(() => { s = scores(me.born); return commit([set('players/' + id.uid, s, ['at'])]); }); sentAs = as; Object.assign(me, s); return 'sent';
  }

  // Time played, for the owner only: minutes, days and combat level under the hero's name
  let timeAt = 0; async function sendTime() {
    if (!on || !S || S.trial || !S.name || !S.claimed || Date.now() - timeAt < 600000 || played.data.secs < 60) return; timeAt = Date.now(); await token(); const p = played.data;
    await commit([{ update: { name: path('play/' + id.uid), fields: encAll({ name: S.name, first: p.first, last: p.last, days: p.days, total: Math.round(p.secs / 60), day: Math.round(p.day / 60), lv: combatLevel(S), iron: p.iron, test: !!S.cheated }) } }]);
  }
  const times = async () => (await call(':runQuery', { structuredQuery: { from: [{ collectionId: 'play' }], orderBy: [{ field: { fieldPath: 'last' }, direction: 'DESCENDING' }], limit: 300 } })).filter((q) => q.document).map((q) => read(q.document));
  const field = (b) => ['cmb', 'dun', 'dun2', 'pts'].includes(b) ? b : 'sk.' + b, val = (p, b) => (b in p ? p[b] : p.sk ? p.sk[b] : 0) || 0;
  const more = (f, op, v) => ({ fieldFilter: { field: { fieldPath: f }, op, value: { integerValue: String(v) } } });
  async function board(b) {
    const old = boards[b]; if (old && Date.now() - old.at < 600000) return Object.assign(old, { mine: me ? val(me, b) : 0 });
    const f = field(b), up = b === 'dun' || b === 'dun2', r = await call(':runQuery', { structuredQuery: { from: [{ collectionId: 'players' }], where: more(f, 'GREATER_THAN', 0), orderBy: [{ field: { fieldPath: f }, direction: up ? 'ASCENDING' : 'DESCENDING' }], limit: BOARD_SIZE } });
    const rows = r.filter((q) => q.document).map((q) => read(q.document)).filter((p) => b !== 'cmb' || cmbOf(p.sk) === p.cmb); // a level that does not fit its own XP was made up
    let rank = rows.findIndex((p) => p.uid === id.uid) + 1; const mine = me ? val(me, b) : 0;
    if (!rank && mine) { const w = up ? { compositeFilter: { op: 'AND', filters: [more(f, 'GREATER_THAN', 0), more(f, 'LESS_THAN', mine)] } } : more(f, 'GREATER_THAN', mine); const c = await call(':runAggregationQuery', { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: 'players' }], where: w }, aggregations: [{ alias: 'n', count: {} }] } }); rank = +c[0].result.aggregateFields.n.integerValue + 1; }
    return boards[b] = { at: Date.now(), rows, rank, mine };
  }
  async function report(p) { // 'ok' or 'again' (one report for each name)
    const [q, r] = await get('players/' + p.uid, 'names/' + p.key); if (!q || !r || q.key !== p.key) return 'ok';
    try { await commit([put(`reports/${p.key}_${id.uid}`, { who: p.uid }), set('players/' + p.uid, { rep: q.rep + 1 })]); } catch (e) { if (e.code === 409 || e.code === 403) return 'again'; throw e; } p.rep = q.rep + 1; return 'ok';
  }
  let owner = null; const isOwner = async () => { if (owner === null) { await token(); owner = !!(await get('admins/' + id.uid))[0]; } return owner; };
  const reported = async () => (await call(':runQuery', { structuredQuery: { from: [{ collectionId: 'players' }], where: more('rep', 'GREATER_THAN', 0), orderBy: [{ field: { fieldPath: 'rep' }, direction: 'DESCENDING' }], limit: 50 } })).filter((q) => q.document).map((q) => read(q.document));
  async function judge(p, ok) { await commit(ok ? [set('players/' + p.uid, { rep: 0, ok: true })] : [set('players/' + p.uid, { rep: 0, ok: false, bad: true }), set('names/' + p.key, { uid: 'banned' })]); for (const k in boards) delete boards[k]; }
  const cover = (p) => { let h = 7; for (const c of p.uid) h = (h * 31 + c.charCodeAt(0)) % 9000; return 'Hero ' + (1000 + h); };
  const shown = (p) => p.bad || (p.rep >= HIDE_AT && !p.ok) || names.problem(p.name) ? cover(p) : p.name;
  const hidden = () => store('oqhide') || [];
  return { on, claim, send, sendTime, times, board, report, isOwner, reported, judge, shown, val, hidden, hide: (u) => { store('oqhide', [...hidden().filter((q) => q !== u), u].slice(-300)); }, show: (u) => { store('oqhide', hidden().filter((q) => q !== u)); }, get uid() { return id && id.uid; } };
})();
