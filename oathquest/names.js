'use strict';
// ---------- Hero names: 3 to 12 letters or numbers, single spaces ----------
const NAME_MIN = 3, NAME_MAX = 12, FREE_RENAMES = 1;
const names = (() => {
  const un = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97)).split(' ');
  const ANY = un("shpx shx spx shd cuhpx sipx fuvg fug phag xhag ovgpu ovngpu ogpu onfgneq juber fyhg avtt avte avdd sntt snttbg ergneq genaal furznyr cbea cravf intvan chffl chffv qvyqb wvmm oybjwbo unaqwbo evzwbo obbo gvggvrf nffubyr nefrubyr qhzonff wnpxnff nffung nffyvpx sngnff ovtnff onqnff ynmlnff fznegnff uhtrnff xvffnff ohggfrk crqbcu cnrqbcu crqbsvy zbyrfg encvfg encre uvgyre anmv urvyu xhxyhkxyna jrgonpx gbjryurnq enturnq ornare wvtnobb uragnv znfgheo betnfz rwnphy pyvgbe rerpgvba phzfubg pernzcvr jnaxre ohxxnxr zvys ubbxre xvyylbhefrys xvyyhefrys ubybpnhfg cvff zbgures greebevfg xvxr fvrturv");
  const WORD = un("nff nefr phz pbpx pbpxf qvpx qvpxf gvg gvgf nany nahf frk frkl encr snt sntf pbba pbbaf fcvp fcvpf puvax tbbx cnxv qlxr gjng jnax penc xxx xlf ubzb crqb cnrqb cevpx xabo ahqr ahqrf frzra fpebghz wnc wncf arteb pbbpu ubr ubrf gubg fhpx fhpxf fcrez gheq onyyf onyyfnpx abapr vfvf wvunq");
  const END = un("qvpx pbpx gvgf phz fhpxre juber crqb encr");
  const SAFE = un("fuvvgnxr fuvgnxr fphagubecr gurencvfg gurencvfgf crnpbpx unapbpx jbbqpbpx tnzrpbpx uvgpupbpx onopbpx nypbpx pbpxngbb evqqvpx orarqvpx tenff onff oenff tynff pynff pbzcnff crtnff phgynff zbenff znff phvenff ynff cnff fnff olcnff unenff gerfcnff rzoneenff pnepnff pnainff oybbqfhpxre tbngfhpxre tencr qencr fpencr tencrf gbecrqb fghcrqb obobbx qbphzraghz grphz ybphz gnyphz");
  const STAFF = ["gorefiend","oathquest","administrator","moderator","gamemaster","playersupport","anthropic"], STAFFW = ["admin","admins","mod","mods","owner","developer","dev","official","system","support","gm","google","null","undefined","server"];
  // stretched spellings count too: every letter may repeat, and a double letter has to be at least double
  const rx = (w) => w.replace(/(.)\1*/g, (m, c) => c + (m.length > 1 ? '{' + m.length + ',}' : '+'));
  const any = new RegExp(ANY.map(rx).join('|')), word = new RegExp('^(' + WORD.map(rx).join('|') + ')$'), end = new RegExp('(' + END.map(rx).join('|') + ')$');
  const safe = new RegExp('^(' + SAFE.join('|') + ')$'), staff = new RegExp(STAFF.join('|')), staffw = new RegExp('^(' + STAFFW.join('|') + ')$');
  const plain = (s, one) => s.toLowerCase().replace(/[0134578926]/g, (d) => ({ 0: 'o', 1: one, 2: 'z', 3: 'e', 4: 'a', 5: 's', 6: 'g', 7: 't', 8: 'b', 9: 'g' })[d]);
  const bad = (s) => {
    const words = s.replace(/([a-z])([A-Z])/g, '$1 $2').split(' ').concat(s.split(' '), s.replace(/ /g, '')), forms = words.flatMap((w) => [w, w.replace(/^\d+|\d+$/g, '')]).filter(Boolean);
    return forms.some((w) => ['i', 'l'].some((one) => { const p = plain(w, one); return !safe.test(p) && (any.test(p) || word.test(p) || end.test(p)); }));
  };
  const posing = (s) => ['i', 'l'].some((one) => { const p = plain(s.replace(/ /g, ''), one); return staff.test(p) || [s, ...s.split(' ')].some((w) => staffw.test(plain(w.replace(/\d+$/, ''), one))); }) || /^hero ?\d+$/i.test(s);
  return {
    tidy: (s) => s.replace(/[^A-Za-z0-9 ]/g, '').replace(/ +/g, ' ').replace(/^ /, '').slice(0, NAME_MAX),
    key: (s) => s.toLowerCase().replace(/ /g, ''), // two names with the same key count as the same name
    problem(raw) { // '' = fine
      const s = raw.trim(); if (/[^A-Za-z0-9 ]|  /.test(s)) return 'Use only letters, numbers and single spaces';
      if (s.length < NAME_MIN) return 'At least ' + NAME_MIN + ' letters or numbers'; if (s.length > NAME_MAX) return 'No more than ' + NAME_MAX + ' letters'; if (!/[A-Za-z]/.test(s)) return 'Use at least one letter';
      return bad(s) ? "That name isn't allowed" : posing(s) ? 'That name is kept for the game team' : '';
    }
  };
})();
