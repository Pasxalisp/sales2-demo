/* ΔΟΚΙΜΑΣΤΙΚΟ «Χρήστες και ρόλοι» (lab/team/, μόνο στη δοκιμαστική έκδοση).
   - Οθόνη εισόδου: email + κωδικός, και γρήγορη είσοδος ανά ρόλο.
   - Αρχική: ποιος είναι μέσα, «Αλλαγή», πλακίδια ανάλογα με τον ρόλο.
   - «Η ομάδα μου» (υπεύθυνος) / «Όλες οι ομάδες» (διευθυντής): λίστα πωλητών → πωλητής σε όλη την οθόνη με γραφήματα,
     → κατηγορία/μάρκα → πελάτες. ΜΟΝΟ ανάγνωση.
   - «Χρήστες και ρόλοι» (διαχειριστής). Με βάση (db.html) και εργαλεία λογαριασμών: lab/team/accounts.js (PL.teamAcc).
   Χρήστες, ομάδες και δεδομένα πωλητών: ΜΟΝΟ από το PL.adapter.org (τους κανόνες πρόσβασης τους κρατά εκείνο).
   Νούμερα: ΜΟΝΟ από το μοντέλο (PL.model.over(δεδομένα πωλητή)) και το PL.flash — οι ίδιοι υπολογισμοί με τις σελίδες
   του πωλητή, ώστε ο υπεύθυνος να βλέπει ακριβώς ό,τι βλέπει ο πωλητής. Εδώ μόνο συνδυάζονται και ζωγραφίζονται. */
(function () {
  const PL = window.PL, O = PL.adapter.org; if (!PL || !O) return;
  const u = PL.u, esc = u.esc, money = u.money, eur = u.eur, me = O.me, H = PL.sheet;
  const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
  const yo = (a, b) => (a > 0 ? Math.round((b - a) / a * 100) : null);
  const yoyTxt = (a, b) => { const p = yo(a, b); return p == null ? (b > 0 ? '▲ νέο' : '—') : (p >= 0 ? '▲ +' : '▼ −') + Math.abs(p) + '%'; };
  const yoyCls = (a, b) => (b >= a ? 'up' : 'dn');
  /* χρώμα ποσοστού στόχου: πράσινο από 90%, πορτοκαλί 60–89%, κόκκινο κάτω από 60% (ίδιο σε μπάρα, κύκλο και νούμερο) */
  const pc = (p) => (p >= 90 ? 'up' : p >= 60 ? 'mid' : 'dn');
  const MN = ['Ι', 'Φ', 'Μ', 'Α', 'Μ', 'Ι', 'Ι', 'Α', 'Σ', 'Ο', 'Ν', 'Δ'];
  const initials = (n) => String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('');
  const RO = '<span class="tmro">🔒 Μόνο ανάγνωση</span>';
  /* «υπεύθυνος + 3 πωλητές» / «3 υπεύθυνοι + 9 πωλητές» από μια λίστα χρηστών */
  const ppl = (U) => { const l = U.filter((x) => x.role === 'lead').length, n = U.length - l; return (l ? (l === 1 ? 'υπεύθυνος' : l + ' υπεύθυνοι') + ' + ' : '') + n + (n === 1 ? ' πωλητής' : ' πωλητές'); };
  const ago = (n) => u.addDays(u.today(), -n);
  const deny = (el, t) => { el.innerHTML = '<h2>Χωρίς πρόσβαση</h2><p class="mu">' + (t || 'Αυτή η οθόνη είναι για τον υπεύθυνο της ομάδας και τον διευθυντή.') + '</p>'; };
  const sum = (L, f) => L.reduce((a, x) => a + (+f(x) || 0), 0);

  /* ---------- Πεδίο κωδικού με «ματάκι» (κρυφός αρχικά / φανερός): ΟΛΑ τα πεδία κωδικού (είσοδος, δικός μου κωδικός, αλλαγή email,
     κλείδωμα Διαχείρισης lab/admin/lock.js). Το πάτημα στο ματάκι το πιάνει ένας ακροατής για όλα. */
  const EYE = ['<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.8 9.8 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>'];
  PL.pwField = (id, ac) => `<span class="tmpwr"><input id="${id}" type="password" autocomplete="${ac}" required><button type="button" class="tmeye" aria-label="Εμφάνιση κωδικού" aria-pressed="false">${EYE[0]}</button></span>`;
  document.addEventListener('click', (ev) => {
    const e = ev.target.closest && ev.target.closest('.tmeye'); if (!e) return;
    const pw = e.parentNode.querySelector('input'), show = pw.type === 'password';
    pw.type = show ? 'text' : 'password'; e.innerHTML = EYE[show ? 1 : 0]; e.setAttribute('aria-pressed', String(show)); e.setAttribute('aria-label', show ? 'Απόκρυψη κωδικού' : 'Εμφάνιση κωδικού');
  });

  /* ---------- νούμερα ενός πωλητή: από το μοντέλο, πάνω στα δεδομένα του ----------
     flashOf: μήνας και στόχος (κουμπί «Ομάδα» της Αρχικής) · figures: ό,τι δείχνουν οι λίστες (χρώμα, ποσοστά, πίνακας)· fullOf: και όσα άλλα δείχνει
     η σελίδα του. Χωριστά, ώστε με πολλούς πωλητές κάθε οθόνη να υπολογίζει μόνο όσα δείχνει (30/12/2026).
     Κλειστή χρονιά (02/01/2027, js/year.js): f.y = ποια (0: αυτή που τρέχει), f.w = πώς λέγεται. Τότε στόχος, πωλήσεις και επισκέψεις είναι όλου του
     έτους αντί για του μήνα / των 30 ημερών, και όσα είναι μόνο σημερινά (υπόλοιπα, εκκρεμότητες, «χωρίς επίσκεψη») λείπουν. */
  const tot = (M, k) => { const r = M.turnover(k); return { a: sum(r, (x) => x.a), b: sum(r, (x) => x.b), f: sum(r, (x) => x.f) }; };
  const catTot = (M, L) => L.map((k) => Object.assign({ k, label: M.turnLabel(k) }, tot(M, k))).filter((x) => x.a > 0 || x.b > 0).sort((x, y) => y.b - x.b);
  /* FLASH: ο τρέχων μήνας (κλειστή χρονιά: όλο το έτος), οι μήνες ως τώρα, η θέση στην εταιρεία */
  function flashOf(M) {
    const F = M.flash(), FL = PL.flash, old = M.closed(); if (!F || !F.m || !F.me) return null;
    const cur = FL.curM(F), rowsOf = (m) => (F.m[m] || []).map(FL.row), mine = (m) => rowsOf(m).find((x) => x.code === F.me) || null, Y = FL.yearRows(F);
    const L = old ? Y : rowsOf(cur), now = L.find((x) => x.code === F.me), ranked = L.filter((x) => x.target > 0).sort((a, b) => FL.ach(b) - FL.ach(a)); if (!now) return null;
    /* πού «έπρεπε» να είναι σήμερα: ποσοστό του μήνα που πέρασε (με την ημερομηνία των στοιχείων FLASH) */
    const dd = new Date(F.d + 'T12:00:00'), exp = !old && dd.getMonth() + 1 === cur ? Math.round(dd.getDate() / new Date(dd.getFullYear(), cur, 0).getDate() * 100) : 100;
    return { month: old ? String(M.year()) : u.MONTHS_OF[cur - 1], cur, now, exp, rank: ranked.indexOf(now) + 1, of: ranked.length, months: Array.from({ length: cur }, (_, i) => mine(i + 1) || { target: 0, sales: 0, coll: 0 }), year: Y.find((x) => x.code === F.me), d: F.d };
  }
  function figures(M) {
    const old = M.closed(), T = u.today(), d30 = ago(30), vis = M.visitDates().filter(([, d]) => (old ? d.startsWith(M.year()) : d >= d30 && d <= T)), balIds = old ? [] : M.bal.ids();
    return {
      y: old ? M.year() : 0, w: M.w(), early: M.early(), none: !M.date(),   // αρχή της χρονιάς: δεν συγκρίνεται ακόμα με πέρσι (none: δεν ήρθε ούτε η πρώτη ενημέρωση)
      n: M.live().filter((c) => !c.prospect).length, fl: flashOf(M), gold: tot(M, 'Goldwell'), cats: catTot(M, M.CATN), vis: vis.length, visc: new Set(vis.map(([id]) => id)).size,   // επισκέψεις, και σε πόσους πελάτες
      due: old ? [] : M.dueList().map((x) => ({ name: x.c ? x.c.name : '—', d: x.e.next, t: x.e.todo || x.e.nt || 'Επόμενη επαφή' })),
      debt: sum(balIds, (id) => Math.max(0, M.bal.v(id, 'amount'))), over: sum(balIds, (id) => Math.max(0, M.bal.v(id, 'over'))),
    };
  }
  function fullOf(M) {
    const old = M.closed(), d60 = ago(60), cls = M.clients().filter((c) => !c.prospect), gold = cls.map((c) => M.gold(c)).filter(Boolean), visits = M.visitDates(), last = {}; cls.forEach((c) => { last[c.i] = M.lastVisit(c.i); });
    const deals = Object.entries(M.dealsAll()).filter(([k]) => k[0] !== '_' && M.byId(k)).map(([k, x]) => Object.assign({ id: k, name: M.byId(k).name }, x, M.deal(x)));
    const notes = []; cls.forEach((c) => M.entries(c.i).forEach((e) => { if (e && (e.text || e.todo || e.products) && (!old || String(e.d).startsWith(M.year()))) notes.push({ name: c.name, city: c.city, d: e.d || '', text: e.text || '', products: e.products || '', todo: e.todo || '' }); }));
    const items = M.itemAgg(M.itemRows()[0]);
    return Object.assign(figures(M), {
      all: tot(M, 'ALL'), brands: catTot(M, M.brandKeys().filter((b) => b !== 'GOLDWELL').map((b) => 'B:' + b)),
      buyTy: gold.filter((g) => g[1] > 0).length, buyLy: gold.filter((g) => g[0] > 0).length,
      newc: gold.filter((g) => g[0] <= 0 && g[1] > 0).length, lost: gold.filter((g) => g[0] > 0 && g[1] <= 0).length,
      /* επισκέψεις: οι τελευταίες 8 εβδομάδες, ή οι 12 μήνες της κλειστής χρονιάς */
      weeks: old ? Array.from({ length: 12 }, (_, m) => visits.filter(([, d]) => d.startsWith(M.year() + '-' + u.pad(m + 1))).length) : Array.from({ length: 8 }, (_, w) => visits.filter(([, d]) => d > ago((8 - w) * 7) && d <= ago((7 - w) * 7)).length),
      notes: notes.sort((a, b) => (a.d < b.d ? 1 : -1)),
      cold: old ? [] : cls.filter((c) => !M.out(c.i)).map((c) => ({ c, g: M.gold(c) })).filter((x) => x.g && (+x.g[2] || 0) >= 800 && !(last[x.c.i] >= d60))
        .sort((a, b) => b.g[2] - a.g[2]).map((x) => ({ name: x.c.name, city: x.c.city, ly: +x.g[2], last: last[x.c.i] })),
      deals: deals.sort((a, b) => b.pct - a.pct), dg: sum(deals, (x) => x.goal), dt: sum(deals, (x) => x.ty),
      debtors: old ? [] : M.bal.ids().filter(M.bal.big).map((id) => ({ name: M.byId(id).name, a: M.bal.v(id, 'amount'), o: M.bal.v(id, 'over') })).sort((a, b) => b.a - a.a),
      itemsTop: items.filter((o) => o.tc > 0).sort((a, b) => b.tc - a.tc).slice(0, 8),
      itemsDrop: items.filter((o) => o.qp > o.qc).sort((a, b) => (b.qp - b.qc) - (a.qp - a.qc)).slice(0, 8),
    });
  }
  /* Με βάση (db.html) τα δεδομένα των πωλητών έρχονται λίγο μετά το άνοιγμα (O.teamLoaded / O.teamReady, απόφαση 18/11).
     Μέχρι τότε η σελίδα γράφει «Φορτώνω…» και ζωγραφίζεται μόλις φτάσουν, αν είναι ακόμα ανοιχτή. Στο απλό demo είναι πάντα έτοιμα. */
  const teamOk = () => !O.teamLoaded || O.teamLoaded();
  function afterTeam(el, draw) {
    if (teamOk()) return draw();
    el.innerHTML = '<p class="mu tmwait">Φορτώνω τα στοιχεία των πωλητών…</p>';
    let off = null, gone = false;
    O.teamReady.then(() => { if (gone || !el.isConnected) return; el.innerHTML = ''; off = draw(); });
    return () => { gone = true; if (typeof off === 'function') off(); };
  }
  /* y: κλειστή χρονιά· 0: αυτή που τρέχει */
  const modelOf = (uid, y) => { const src = O.data(uid); return src ? PL.model.over(src, y) : null; };
  const full = (uid, y) => { const M = modelOf(uid, y); return M ? fullOf(M) : null; };
  /* με βάση κάθε πωλητής λέει ποια εκδοχή των στοιχείων του έχω (ver): τα ίδια νούμερα δεν ξαναϋπολογίζονται σε κάθε οθόνη */
  const FIG = {};
  const figOf = (uid, y) => { const src = O.data(uid); if (!src) return null;
    const k = uid + '/' + (y || ''), v = src.ver ? src.ver() + ' ' + u.today() : '', x = FIG[k]; if (v && x && x.v === v) return x.f;
    const f = figures(PL.model.over(src, y)); if (v) FIG[k] = { v, f }; return f; };
  /* Τα είδη ανά πελάτη ενός πωλητή (μόνο με βάση) έρχονται όταν ανοίξει η σελίδα του (κλειστή χρονιά: και τα δικά της): ζητά τα φρέσκα και, μόλις
     φτάσουν, draw(). itemsNote: τι γράφει μέχρι τότε στη θέση τους. */
  const itemsWait = {}, itemsCols = (y) => PL.year.need('items', y || PL.year.now());
  function withItems(uid, y, el, draw) {
    const src = O.data(uid); if (!src || !src.use) return;
    delete itemsWait[uid]; Promise.all(itemsCols(y).map(src.use)).then(() => { if (el.isConnected) draw(); }, (e) => { itemsWait[uid] = e.message; if (el.isConnected) draw(); });
  }
  const itemsNote = (uid, y) => { const src = O.data(uid); return !src || itemsCols(y).every(src.loaded) ? '' : `<span class="mu">${esc(itemsWait[uid] || 'Φορτώνω…')}</span>`; };
  /* η χρονιά μιας σελίδας της ομάδας: δική της (διακόπτης πάνω), ή της Διαχείρισης που την έχει μέσα της (τάμπλετ, lab/admin: e.Y) */
  const yearOf = (e, el, paint) => (e && e.Y) || PL.year.page(e, el, ['flash', 'cats'], paint, () => O.sellers().map((x) => O.data(x.id)));
  const WAIT = 'Δεν ήρθε ακόμα ενημέρωση της χρονιάς.';
  PL.teamFigures = { of: figOf, flash: (uid) => { const M = modelOf(uid); return M ? flashOf(M) : null; }, full, ok: teamOk, after: afterTeam, withItems, yearOf, WAIT,
    yoy: (z) => `<span class="${yoyCls(z.a, z.b)}">${yoyTxt(z.a, z.b)}</span>` };

  /* ---------- γραφήματα (SVG, χρώματα από το CSS για ανοιχτό/σκούρο) ---------- */
  const donut = (p, size, sub) => { const r = size / 2 - 8, c = 2 * Math.PI * r, f = Math.max(0, Math.min(p, 100)) / 100 * c;
    return `<svg class="tmdon" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${p}% ${sub || ''}"><circle class="tk" cx="${size / 2}" cy="${size / 2}" r="${r}"/><circle class="v ${pc(p)}" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-dasharray="${f} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/><text x="50%" y="${sub ? '47%' : '55%'}" class="big" style="font-size:${Math.round(Math.min(size / 4.3, (2 * r - 16) / (String(p).length + 1) / 0.62))}px">${p}%</text>${sub ? `<text x="50%" y="66%" class="sm">${sub}</text>` : ''}</svg>`; };
  const bar = (p) => `<div class="tmbar"><i style="width:${Math.max(0, Math.min(100, p))}%" class="${pc(p)}"></i></div>`;
  function monthly(months, old) {
    const W = 340, Hh = 150, n = months.length, bw = W / Math.max(n, 6), mx = Math.max(1, ...months.map((x) => Math.max(x.target, x.sales))), y = (v) => Hh - 18 - v / mx * (Hh - 30);
    return `<svg class="tmch" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Πωλήσεις και στόχος ανά μήνα">` + months.map((x, i) => { const p = x.target ? x.sales / x.target * 100 : 0;
      return `<rect x="${i * bw + 5}" y="${y(x.sales)}" width="${bw - 10}" height="${Hh - 18 - y(x.sales)}" rx="3" class="b ${pc(p)}${!old && i === n - 1 ? ' cur' : ''}"><title>${u.MONTHS_OF[i]}: ${eur(x.sales)} / ${eur(x.target)}</title></rect>` +
        (x.target ? `<line x1="${i * bw + 2}" x2="${i * bw + bw - 2}" y1="${y(x.target)}" y2="${y(x.target)}" class="t"/>` : '') + `<text x="${i * bw + bw / 2}" y="${Hh - 3}" class="ax">${MN[i]}</text>`; }).join('') + '</svg>';
  }
  /* kk: ποσά σε χιλιάδες χωρίς τη λέξη «χιλ.» (12 μπάρες: δεν χωράει, το λέει ο τίτλος) */
  function simpleBars(L, labels, cur, kk) {
    const W = 340, Hh = 96, bw = W / L.length, mx = Math.max(1, ...L);
    return `<svg class="tmch" viewBox="0 0 ${W} ${Hh}" role="img">` + L.map((v, i) => `<rect x="${i * bw + 6}" y="${Hh - 18 - v / mx * (Hh - 34)}" width="${bw - 12}" height="${Math.max(1, v / mx * (Hh - 34))}" rx="3" class="s${i === cur ? ' on' : ''}"/><text x="${i * bw + bw / 2}" y="${Hh - 22 - v / mx * (Hh - 34)}" class="vl">${typeof v === 'number' && v > 999 ? Math.round(v / 1000) + (kk ? '' : ' χιλ.') : kk && v > 0 ? '<1' : v}</text><text x="${i * bw + bw / 2}" y="${Hh - 3}" class="ax">${labels[i] || ''}</text>`).join('') + '</svg>';
  }
  /* γραμμές πέρσι/φέτος (κατηγορίες, μάρκες) — πατιούνται: data-cat */
  const pairs = (L, who, f) => { const mx = Math.max(1, ...L.map((x) => Math.max(x.a, x.b)));
    return `<div class="tmleg"><span><i class="ly"></i>${f.y ? f.w.Was : 'πέρσι ίδια περίοδο'}</span><span><i class="ty"></i>${f.y ? f.w.Now : 'φέτος'}</span></div>` + L.map((x) => { const dn = x.b < x.a;
      return `<div class="tmpair" data-cat="${esc(x.k)}" data-who="${esc(who)}"><span class="l">${esc(x.label)}</span><span class="bs"><i class="ly" style="width:${x.a / mx * 100}%"></i><i class="ty${dn ? ' dn' : ''}" style="width:${x.b / mx * 100}%"></i></span><span class="r"><b class="${dn ? 'dn' : 'up'}">${yoyTxt(x.a, x.b)}</b><small>${eur(x.b)}</small></span></div>`; }).join(''); };
  const rows = (L, f, empty) => (L.length ? L.map(f).join('') : `<span class="mu">${empty}</span>`);
  const kp = (label, val, cls, sub) => `<div><span>${label}</span><b class="${cls || ''}">${val}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const card = (title, body, cls) => `<section class="tmcard${cls ? ' ' + cls : ''}"><h3>${title}</h3>${body}</section>`;
  const more = (L, n, f, empty, key) => rows(L.slice(0, n), f, empty) + (L.length > n ? `<button class="shlink" data-more="${key}">+ ${L.length - n} ακόμα ▾</button>` : '');

  /* ---------- κατάσταση πωλητή: πρώτα το συμπέρασμα, μετά τα νούμερα ----------
     status(f, ctx) → { lvl: 'g'|'y'|'r', pace, why: [{ t, k? }] }. ctx = διάμεσοι της ομάδας { v: επισκέψεις, d: εκκρεμότητες }.
     Το χρώμα το ορίζει ο ρυθμός FLASH σε σχέση με το πόσο μήνας πέρασε (κάτω από 75% του αναμενόμενου κόκκινο, κάτω από
     92% κίτρινο). Τα υπόλοιπα σημάδια (Goldwell −20%, επισκέψεις κάτω από τις μισές της ομάδας, διπλάσιες εκκρεμότητες
     από την ομάδα, ληξιπρόθεσμα 3.000 €+, κατηγορία −50%) γράφονται ως λόγοι· ανεβάζουν το πράσινο σε κίτρινο μόνο αν
     είναι δύο ή περισσότερα, και το κίτρινο σε κόκκινο μόνο αν είναι τρία ή περισσότερα. Έτσι το κόκκινο σημαίνει πραγματικά βοήθεια.
     Κλειστή χρονιά: ίδια όρια, πάνω στον στόχο του έτους· τα λόγια λένε πώς έκλεισε. */
  const fp = (f) => (f.fl ? pct(f.fl.now.sales, f.fl.now.target) : 0);
  const LV = { r: 2, y: 1, g: 0 };
  const median = (L) => { const a = L.filter((x) => x != null).sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : 0; };
  const ctxOf = (list) => ({ v: median(list.map(({ f }) => f.vis)), d: median(list.map(({ f }) => f.due.length)) });
  function status(f, ctx) {
    const why = [], old = f.y;
    let pace = 'Χωρίς FLASH', lvl = 'g';
    if (f.fl) { const r = f.fl.exp ? fp(f) / f.fl.exp : 1;
      [pace, lvl] = r < 0.75 ? [old ? 'Πολύ κάτω από τον στόχο' : 'Πολύ πίσω', 'r'] : r < 0.92 ? [old ? 'Κάτω από τον στόχο' : 'Λίγο πίσω', 'y'] : old ? [r >= 1 ? 'Έπιασε τον στόχο' : 'Πολύ κοντά στον στόχο', 'g'] : [r >= 1.05 ? 'Πάνω από τον ρυθμό' : 'Στον ρυθμό', 'g']; }
    const g = f.early ? null : yo(f.gold.a, f.gold.b);
    if (g != null && g <= -20) why.push({ t: `Goldwell −${Math.abs(g)}%` });
    if (ctx.v > 0 && f.vis < ctx.v * 0.5) why.push({ t: `λίγες επισκέψεις (${f.vis} ${old ? f.w.now : 'σε 30 μέρες'}, η ομάδα ~${ctx.v})` });
    if (f.due.length >= 8 && f.due.length >= ctx.d * 2) why.push({ t: `${f.due.length} εκκρεμότητες (η ομάδα ~${ctx.d})` });
    if (f.over >= 3000) why.push({ t: `ληξιπρόθεσμα ${eur(f.over)}` });
    const worst = f.cats.filter((c) => !f.early && c.a >= 500).map((c) => Object.assign({ p: yo(c.a, c.b) }, c)).sort((a, b) => a.p - b.p)[0];
    if (worst && worst.p <= -50) why.push({ t: `${worst.label} −${Math.abs(worst.p)}%`, k: worst.k });
    if (lvl === 'g' && why.length >= 2) lvl = 'y'; else if (lvl === 'y' && why.length >= 3) lvl = 'r';
    return { lvl, pace, why };
  }
  /* οι ίδιοι κανόνες και για άλλες οθόνες (π.χ. δείγμα «Διαχείριση», lab/admin/): κατάσταση, ποσοστό στόχου, χρώμα ποσοστού */
  Object.assign(PL.teamFigures, { status, ctxOf, fp, pc, sections });   // sections: τα κομμάτια της σελίδας ενός πωλητή (για τη Διαχείριση)
  const first = (n) => esc(String(n || '').split(' ')[0]);
  /* «Χρειάζεται προσοχή»: όσοι είναι στο κόκκινο (αλλιώς στο κίτρινο), με λόγια */
  function attention(list, med, scope) {
    const y = (list[0] || { f: {} }).f.y; if (!list.some(({ f }) => f.fl)) return `<section class="tmcard"><p class="mu">${WAIT}</p></section>`;
    const S = list.map(({ x, f }) => ({ x, f, st: status(f, med) })), red = S.filter((z) => z.st.lvl === 'r'), L = (red.length ? red : S.filter((z) => z.st.lvl === 'y')).slice(0, 3);
    if (!L.length) return `<section class="tmcard tmok"><h3>👍 ${y ? 'Το ' + y + ' έκλεισε καλά' : 'Όλοι στον ρυθμό'}</h3><p class="tmatt">${y ? 'Όλοι έπιασαν τον στόχο ή έφτασαν πολύ κοντά.' : 'Κανείς δεν χρειάζεται βοήθεια αυτή τη στιγμή.'}</p></section>`;
    return `<section class="tmcard tmalert${red.length ? '' : ' y'}"><h3>${y ? 'Υστέρησαν το ' + y : '⚠️ Χρειάζεται προσοχή'}</h3>` + L.map(({ x, f, st }) =>
      `<p class="tmatt"><b>${esc(x.name)}</b> — ${f.fl ? fp(f) + '% του στόχου' + (y ? '' : ' (έπρεπε ~' + f.fl.exp + '%)') : esc(st.pace)}${st.why.length ? ', ' + st.why.map((w) => esc(w.t)).join(', ') : ''}.</p>` +
      `<button class="shlink" data-mem="${esc(x.id)}" data-scope="${esc(scope)}">${y ? 'Δες τη χρονιά του' : 'Δες τι να ' + (x.role === 'lead' ? 'συζητήσετε' : 'του πεις')} ›</button>`).join('') + '</section>';
  }
  /* μπάρα στόχου με γραμμή «πού έπρεπε να είναι σήμερα» */
  const pbar = (p, exp, lvl) => `<div class="tmbar mk"><i class="${lvl}" style="width:${Math.max(0, Math.min(100, p))}%"></i>${exp != null ? `<u style="left:${exp}%"></u>` : ''}</div>`;
  /* πωλητές με χρώμα, μία φράση, μπάρα στόχου και ποσοστό */
  const sellers = (list, med, scope, withTeam) => list.map(({ x, f }) => { const st = status(f, med), p = fp(f);
    return `<button class="tmsr" data-mem="${esc(x.id)}" data-scope="${esc(scope)}"><span class="tmdot ${st.lvl}" aria-label="${f.y ? esc(st.pace) : st.lvl === 'r' ? 'χρειάζεται βοήθεια' : st.lvl === 'y' ? 'θέλει ματιά' : 'πάει καλά'}"></span>` +
      `<span class="tmsrb"><b>${esc(x.name)}${x.role === 'lead' ? ' <span class="tmtag">υπεύθυν.</span>' : ''}${x.id === me.id ? ' <small class="mu">(εσύ)</small>' : ''}</b>` +
      `<span class="tmwhy ${st.lvl}">${esc([st.pace].concat(st.lvl === 'g' ? [] : st.why.slice(0, 1).map((w) => w.t)).join(' · '))}${withTeam ? ' · ' + esc((O.team(x.team) || {}).name || '') : ''}</span>` +
      `${f.fl ? pbar(p, f.y ? null : f.fl.exp, st.lvl) : ''}</span><span class="tmpct ${st.lvl}">${f.fl ? p + '%' : '—'}</span></button>`; }).join('');
  /* σύνοψη ομάδας / εταιρείας: ένα μεγάλο νούμερο */
  function teamSummary(list) {
    const t = { target: sum(list, ({ f }) => f.fl && f.fl.now.target), sales: sum(list, ({ f }) => f.fl && f.fl.now.sales), ga: sum(list, ({ f }) => f.gold.a), gb: sum(list, ({ f }) => f.gold.b),
      vis: sum(list, ({ f }) => f.vis), due: sum(list, ({ f }) => f.due.length) };
    const fl = (list.find(({ f }) => f.fl) || { f: {} }).f.fl, p = pct(t.sales, t.target), left = t.target - t.sales, y = (list[0] || { f: {} }).f.y;
    return `<section class="tmcard tmsum">${donut(p, 96)}<div class="tmsumb"><div class="tmhero">${eur(t.sales)}</div>` +
      `<div class="mu">${fl ? `από ${eur(t.target)} στόχο ${esc(fl.month)} · ${left > 0 ? (y ? 'έλειψαν ' : 'λείπουν ') + eur(left) : 'πάνω από τον στόχο'}` : WAIT}</div>` +
      `<div class="tmmini"><span>Goldwell <b class="${yoyCls(t.ga, t.gb)}">${yoyTxt(t.ga, t.gb)}</b></span><span>${y ? u.many(t.vis, 'επίσκεψη', 'επισκέψεις') : t.vis + ' επισκ. / 30 ημ.'}</span>${y ? '' : `<span class="${t.due ? 'dn' : ''}">${u.many(t.due, 'εκκρεμότητα', 'εκκρεμότητες')}</span>`}</div></div></section>`;
  }
  /* «Όλα τα νούμερα ανά πωλητή»: πίνακας με ένα νούμερο ανά στήλη */
  const nums = (list, y) => `<div class="tmheat tmnums"><table><thead><tr><th></th><th>FLASH</th><th>Goldwell</th>${y ? '<th>Επισκέψεις</th><th>Πωλήσεις</th>' : '<th>Επισκ. 30ημ.</th><th>Εκκρ.</th><th>Υπόλοιπα</th>'}</tr></thead><tbody>` +
    list.map(({ x, f }) => `<tr data-mem="${esc(x.id)}"><th>${first(x.name)}</th><td class="${pc(fp(f))}">${f.fl ? fp(f) + '%' : '—'}</td><td class="${yoyCls(f.gold.a, f.gold.b)}">${yoyTxt(f.gold.a, f.gold.b)}</td><td>${f.vis}</td>${y ? `<td>${f.fl ? eur(f.fl.now.sales) : '—'}</td>` : `<td class="${f.due.length >= 4 ? 'dn' : ''}">${f.due.length}</td><td>${eur(f.debt)}</td>`}</tr>`).join('') + '</tbody></table></div>';
  const details = (list, open, y) => `<button class="tmmore" data-det="1">${open ? 'Λιγότερα ▴' : 'Όλα τα νούμερα ανά πωλητή ▾'}</button>` +
    (open ? `<div class="tmgrid tmdet">${card('Νούμερα ανά πωλητή', nums(list, y), 'tmwide2')}${card(`Κατηγορίες ανά πωλητή · ${y ? `${y} σε σχέση με ${y - 1}` : 'φέτος σε σχέση με πέρσι'}`, heat(list), 'tmwide2')}</div>` : '');
  /* σύγκριση πωλητών ανά κατηγορία: % αλλαγής φέτος/πέρσι (πίνακας-θερμότητα). Κάτω από M.WORKED πέρσι δεν βγαίνει
     ποσοστό (π.χ. 20 € → 2.000 € δεν είναι «+9.900%»): «νέο» αν φέτος πέρασε το όριο, αλλιώς «—». */
  function heat(list) {
    const W = PL.model.WORKED;
    const ks = PL.model.CATN.filter((k) => list.some(({ f }) => f.cats.some((c) => c.k === k)));
    return `<div class="tmheat"><table><thead><tr><th></th><th>Goldwell</th>${ks.map((k) => `<th>${esc(PL.model.CATL[k] || k)}</th>`).join('')}</tr></thead><tbody>` +
      list.map(({ x, f }) => `<tr data-mem="${esc(x.id)}"><th>${esc(x.name.split(' ')[0])}</th>${[{ a: f.gold.a, b: f.gold.b }].concat(ks.map((k) => f.cats.find((c) => c.k === k) || { a: 0, b: 0 })).map((c) => { const p = c.a >= W ? yo(c.a, c.b) : null, nw = c.a < W && c.b >= W;
        return `<td class="${p == null ? (nw ? 'hu' : '') : p >= 5 ? 'hu' : p <= -5 ? 'hd' : 'hm'}">${p == null ? (nw ? 'νέο' : '—') : (p > 0 ? '+' : '') + p + '%'}</td>`; }).join('')}</tr>`).join('') + '</tbody></table></div>';
  }
  /* ομάδες: από το «Βλέπει πελάτες» (πίνακας ρόλων, 29/11/2026): «Όλων» = όλες οι ομάδες, «Της ομάδας του» = η δική του */
  const CL = me ? PL.perm('cl') : 0, ALL = CL >= 3, TEAM = CL >= 2;
  const TECHR = new Set(['tech', 'techlead']);   // χωρίς ομάδα, κωδικό πωλητή, πελάτες
  const DEPT = new Set(['accounting', 'office', 'marketing']);   // τμήματα: χωρίς ομάδα· κωδικό πωλητή μόνο αν έχουν πελάτες
  const canTeam = (tid) => ALL || (TEAM && !!me && me.team === tid);
  const canUsers = () => !!(O.canUsers && O.canUsers());

  /* εικονίδια των επικεφαλίδων (ομάδα, όλες οι ομάδες, χρήστες) */
  const ICON = {
    team: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    org: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v5M5 17v-2.5a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1V17"/></svg>',
    users: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 9-5.2"/><circle cx="18" cy="17" r="2.5"/><path d="M18 13v1.5M18 19.5V21M14.5 17H16M20 17h1.5"/></svg>',
  };
  PL.register('team', {
    title: 'Η ομάδα μου',
    yearly: true,
    render: (el, params, e) => afterTeam(el, () => {
      const tid = (params && params.team) || me.team, t = O.team(tid); if (!t || !canTeam(tid)) return deny(el);
      let open = false, list = null, med, sorted;
      el.classList.add('tmpage');
      const paint = (ch) => {
        if (ch || !list) { list = O.sellers(tid).map((x) => ({ x, f: figOf(x.id, Y.y) })); med = ctxOf(list); sorted = list.slice().sort((a, b) => LV[status(b.f, med).lvl] - LV[status(a.f, med).lvl] || fp(b.f) - fp(a.f)); }
          el.innerHTML = `<div class="tmhead"><h2>${ICON.team}${me.team === tid ? 'Η ομάδα μου' : esc(t.name)}</h2><p class="mu">${esc(t.name)} · ${ppl(list.map(({ x }) => x))} ${RO}</p></div><div class="yrw">${Y.sw()}</div>` +
            `<div class="tmgrid">${attention(list, med, tid)}${teamSummary(list)}${card('Πωλητές', `<div class="tmsl">${sellers(sorted, med, tid)}</div>`, 'tmwide2')}</div>` + details(sorted, open, Y.y) +
            `<p class="mu tmfoot">${Y.y ? 'Χρώμα: πράσινο έπιασε τον στόχο ή έφτασε πολύ κοντά, κίτρινο κάτω από τον στόχο, κόκκινο πολύ κάτω.' : 'Χρώμα: πράσινο πάει καλά, κίτρινο θέλει ματιά, κόκκινο χρειάζεται βοήθεια. Η μαύρη γραμμή στη μπάρα δείχνει πού έπρεπε να είναι σήμερα.'}</p>`;
      };
      const Y = yearOf(e, el, paint); paint();
      el.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-det]')) { open = !open; paint(); return; }
        const b = ev.target.closest('[data-mem]'); if (b) PL.nav.push('member', { id: b.dataset.mem, scope: tid });
      });
      return Y.off;
    }),
  });

  /* ---------- ένας πωλητής, σε όλη την οθόνη ---------- */
  /* «Τι να συζητήσετε»: οι λόγοι της κατάστασης με λόγια· η κατηγορία που έπεσε ανοίγει τους πελάτες της */
  const talk = (f, st, x) => `<section class="tmcard tmwide2 ${st.lvl === 'r' ? 'tmalert' : st.lvl === 'y' ? 'tmalert y' : 'tmok'}"><h3>${f.y ? 'Πώς έκλεισε το ' + f.y : st.lvl === 'g' ? '👍 Πάει καλά' : '💬 Τι να συζητήσετε'}</h3>` +
    `<p class="tmatt"><b>${esc(st.pace)}</b>${f.fl ? ` — ${fp(f)}% του στόχου${f.y ? '' : `, έπρεπε ~${f.fl.exp}% σήμερα`}` : ''}.</p>` +
    (st.why.length ? '<ul class="tmwhyl ' + st.lvl + '">' + st.why.map((w) => `<li>${esc(w.t)}${w.k ? ` <button class="shlink" data-cat="${esc(w.k)}" data-who="${esc(x.id)}">πελάτες ›</button>` : ''}</li>`).join('') + '</ul>' : '') + '</section>';
  const scopeIds = (scope) => O.sellers(scope && scope !== '*' ? scope : '').map((x) => x.id);
  /* Τα κομμάτια της σελίδας ενός πωλητή, χωριστά (ένα σημείο): η σελίδα «Πωλητής» τα δείχνει όλα με τη σειρά MEMBER·
     η Διαχείριση (lab/admin) τα μοιράζει σε καρτέλες. open: λίστες που άνοιξαν με «+ N ακόμα» (data-more). Κλειστή χρονιά: όσα είναι μόνο
     σημερινά γυρνούν κενά. */
  const MEMBER = ['talk', 'flash', 'kpis', 'months', 'coll', 'weeks', 'cats', 'brands', 'drop', 'top', 'due', 'notes', 'cold', 'deals', 'debt'];
  const memFoot = (f) => `<p class="mu tmfoot">Στοιχεία orders${f.fl ? ' · FLASH ' + esc(u.fd(f.fl.d)) : ''}.</p>`;
  function sections(f, st, x, open) {
    const p = fp(f), y = f.y, W = f.w, per = y || 'φέτος', cmp = (z) => (f.none ? 'πέρσι ' + eur(z.f) : `<span class="${yoyCls(z.a, z.b)}">${yoyTxt(z.a, z.b)}</span> · ${W.was} ${eur(z.a)}`), NO = `<p class="mu">${WAIT}</p>`, gap = f.fl ? f.fl.now.target - f.fl.now.sales : 0;
    return {
      talk: talk(f, st, x),
      flash: f.fl ? `<section class="tmcard tmsum">${donut(p, 120, 'του στόχου')}<div class="tmsumb"><h3>FLASH ${esc(f.fl.month)}</h3><div class="tmbig"><b>${eur(f.fl.now.sales)}</b> <span class="mu">από ${eur(f.fl.now.target)}</span></div>` +
        `<div class="tmmini"><span>${gap > 0 ? `${y ? 'Έλειψαν' : 'Λείπουν'} <b class="dn">${eur(gap)}</b>` : '<b class="up">Πάνω από τον στόχο</b>'}</span>${y ? '' : `<span>Προς εκτέλεση ${eur(f.fl.now.pend)}</span>`}<span>Εισπράξεις ${eur(f.fl.now.coll)}</span>${f.fl.rank ? `<span>${f.fl.rank}ος από ${f.fl.of} στην εταιρεία</span>` : ''}</div></div></section>` : '',
      kpis: `<section class="tmcard tmkp tmwide2">${kp('Γενικός τζίρος ' + per, eur(f.all.b), '', cmp(f.all))}` +
        kp('Goldwell ' + per, eur(f.gold.b), '', cmp(f.gold)) +
        kp('Πελάτες Goldwell', f.buyTy, '', `${W.now} · ${W.was} ${f.buyLy}`) + kp('Νέοι / χάθηκαν', f.early ? '—' : `<span class="up">+${f.newc}</span> / <span class="dn">${f.lost}</span>`, '', f.early ? 'από τον Απρίλιο' : `${W.now} σε σχέση με ${W.was}`) +
        kp(y ? 'Επισκέψεις ' + y : 'Επισκέψεις 30 ημ.', f.vis, '', 'σε ' + u.custs(f.visc)) + kp(y ? 'Συμφωνίες ' + y : 'Συμφωνίες', f.deals.length ? pct(f.dt, f.dg) + '%' : '—', f.deals.length ? pc(pct(f.dt, f.dg)) : '', u.custs(f.deals.length)) +
        (y ? '' : kp('Υπόλοιπα', eur(f.debt), f.debt ? 'dn' : '', f.over ? 'υπερβάσεις ' + eur(f.over) : '') + kp('Εκκρεμότητες σήμερα', f.due.length, f.due.length ? 'dn' : '')) + '</section>',
      months: f.fl ? card('FLASH ανά μήνα · πωλήσεις και στόχος (γραμμή)', monthly(f.fl.months, y) + (f.fl.year && !y ? `<div class="tmmini"><span>Ως τώρα φέτος: <b>${eur(sum(f.fl.months, (m) => m.sales))}</b> από ${eur(sum(f.fl.months, (m) => m.target))}</span><span>Στόχος έτους ${eur(f.fl.year.target)}</span></div>` : '')) : '',
      coll: f.fl ? card('Εισπράξεις ανά μήνα' + (f.fl.months.length > 8 ? ' (χιλ. €)' : ''), simpleBars(f.fl.months.map((m) => Math.round(m.coll)), MN, y ? -1 : f.fl.months.length - 1, f.fl.months.length > 8)) : '',
      weeks: y ? card('Επισκέψεις ανά μήνα · ' + y, simpleBars(f.weeks, MN, -1)) : card('Επισκέψεις ανά εβδομάδα · τελευταίες 8', simpleBars(f.weeks, ['', '', '', '', '', '', '', 'αυτή'], 7)),
      cats: card('Τζίρος ανά κατηγορία Goldwell · πάτα για πελάτες', f.none ? NO : pairs(f.cats, x.id, f)),
      brands: f.brands.length ? card('Άλλες μάρκες · πάτα για πελάτες', pairs(f.brands, x.id, f)) : '',
      drop: card(`Είδη: μεγαλύτερη πτώση (τεμ. ${y ? `${W.Was} → ${W.Now}` : 'πέρσι → φέτος'})`, itemsNote(x.id, y) || (f.none ? NO : '') || rows(f.itemsDrop, (o) => `<div class="shr"><span>${esc(o.n)}<small class="mu"> · ${o.cp.size} → ${o.cc.size} πελ.</small></span><b class="dn" style="white-space:nowrap">${o.qp} → ${o.qc}</b></div>`, 'Καμία πτώση.')),
      top: card('Είδη: κορυφαία ' + (y ? 'το ' + y : 'φέτος'), itemsNote(x.id, y) || (f.none ? NO : '') || rows(f.itemsTop, (o) => `<div class="shr"><span>${esc(o.n)}<small class="mu"> · ${o.cc.size} πελ.</small></span><b style="white-space:nowrap">${eur(o.tc)}</b></div>`, '—')),
      due: y ? '' : card(`Εκκρεμότητες σήμερα (${f.due.length})`, more(f.due, open.has('due') ? 99 : 6, (e) => `<div class="shr"><span><b>${esc(e.name)}</b><div class="mu">${esc(e.t)}</div></span><span class="dn" style="white-space:nowrap">${esc(u.fd(e.d))}</span></div>`, 'Καμία.', 'due')),
      notes: card(y ? 'Σημειώσεις του ' + y : 'Τελευταίες σημειώσεις', more(f.notes, open.has('notes') ? 30 : 6, (e) => `<div class="tmn"><div class="mu">${esc(u.fd(e.d))} · <b>${esc(e.name)}</b>${e.city ? ' · ' + esc(e.city) : ''}</div><div>${esc(e.text)}${e.products ? ` <span class="mu">(${esc(e.products)})</span>` : ''}${e.todo ? `<div class="mu">Να πει: ${esc(e.todo)}</div>` : ''}</div></div>`, y ? 'Καμία σημείωση.' : 'Καμία σημείωση ακόμα.', 'notes')),
      cold: y ? '' : card(`Καλοί πελάτες χωρίς επίσκεψη 60+ ημέρες (${f.cold.length})`, more(f.cold, open.has('cold') ? 99 : 6, (c) => `<div class="shr"><span><b>${esc(c.name)}</b><div class="mu">${esc(c.city)} · ${c.last ? 'τελευταία ' + esc(u.fd(c.last)) : 'καμία επίσκεψη'}</div></span><span style="white-space:nowrap">πέρσι ${eur(c.ly)}</span></div>`, 'Κανένας.', 'cold')),
      deals: f.deals.length ? card(y ? 'Συμφωνίες ' + y : 'Συμφωνίες', more(f.deals, open.has('deals') ? 99 : 6, (d) => `<div class="tmdl"><span>${esc(d.name)}</span>${bar(d.pct)}<small>${eur(d.ty)} / ${eur(d.goal)} · <b class="${pc(d.pct)}">${Math.round(d.pct)}%</b></small></div>`, '', 'deals')) : '',
      debt: f.debtors.length ? card('Μεγαλύτερα υπόλοιπα', more(f.debtors, open.has('debt') ? 99 : 6, (d) => `<div class="shr"><span>${esc(d.name)}${d.o > 0 ? `<div class="mu dn">υπέρβαση ${money(d.o)}</div>` : ''}</span><b class="dn">${money(d.a)}</b></div>`, '', 'debt')) : '',
    };
  }
  PL.register('member', {
    title: 'Πωλητής',
    yearly: true,
    render: (el, params, e) => afterTeam(el, () => {
      const x = O.sellers().find((z) => z.id === params.id);
      if (!x || !O.data(x.id) || !TEAM) return deny(el);
      const t = O.team(x.team), ids = scopeIds(params.scope), k = ids.indexOf(x.id), prev = O.sellers().find((z) => z.id === ids[k - 1]), next = O.sellers().find((z) => z.id === ids[k + 1]);
      const open = new Set(); let f, st;
      el.classList.add('tmpage');
      const load = () => { f = full(x.id, Y.y); st = status(f, ctxOf(O.sellers(x.team).map((z) => ({ f: figOf(z.id, Y.y) })).filter((z) => z.f))); paint(); };
      const all = () => { load(); withItems(x.id, Y.y, el, load); };
      const paint = () => {
        const S = sections(f, st, x, open);
        /* «‹ Πίσω» το βάζει η πάνω γραμμή της εφαρμογής (core.js)· εδώ μόνο προηγούμενος / επόμενος πωλητής */
        el.innerHTML = (prev || next ? `<div class="tmtop"><span class="tmpn">${prev ? `<button data-go="${esc(prev.id)}">‹ ${esc(prev.name.split(' ')[0])}</button>` : ''}${next ? `<button data-go="${esc(next.id)}">${esc(next.name.split(' ')[0])} ›</button>` : ''}</span></div>` : '') +
          `<div class="tmwho"><span class="tmav big${x.role === 'lead' ? ' l' : ''}">${esc(initials(x.name))}</span><div><h2>${esc(x.name)}</h2><div class="mu">${esc(O.ROLES[x.role])}${t ? ' · ' + esc(t.name) : ''} · ${u.custs(f.n)}</div><div style="margin-top:4px">${RO}</div></div></div><div class="yrw">${Y.sw()}</div>` +
          '<div class="tmgrid">' + MEMBER.map((k) => S[k]).join('') + '</div>' + memFoot(f);
      };
      const Y = yearOf(e, el, all); all();
      el.addEventListener('click', (ev) => {
        const g = ev.target.closest('[data-go]'); if (g) { PL.nav.back(); PL.nav.push('member', { id: g.dataset.go, scope: params.scope }); return; }
        const m = ev.target.closest('[data-more]'); if (m) { open.add(m.dataset.more); paint(); return; }
        const c = ev.target.closest('[data-cat]'); if (c) PL.nav.push('memcat', { id: c.dataset.who, k: c.dataset.cat });
      });
      return Y.off;
    }),
  });

  /* ---------- κατηγορία/μάρκα ενός πωλητή → πελάτες ---------- */
  PL.register('memcat', {
    title: 'Κατηγορία',
    yearly: true,
    render: (el, params, e) => afterTeam(el, () => {
      const x = O.sellers().find((z) => z.id === params.id); if (!x || !O.data(x.id) || !TEAM) return deny(el);
      el.classList.add('tmpage');
      const paint = () => {
        const M = modelOf(x.id, Y.y), w = M.w(), y = Y.y, r = M.turnover(params.k), A = sum(r, (z) => z.a), B = sum(r, (z) => z.b), W = M.WORKED;
        const stop = r.filter((z) => z.a >= W && z.b <= 0).sort((a, b) => b.a - a.a), down = r.filter((z) => z.b > 0 && z.b < z.a).sort((a, b) => (a.b - a.a) - (b.b - b.a));
        const up = r.filter((z) => z.a > 0 && z.b >= z.a).sort((a, b) => (b.b - b.a) - (a.b - a.a)), nw = r.filter((z) => z.a <= 0 && z.b > 0).sort((a, b) => b.b - a.b);
        const line = (z) => `<div class="shr"><span><b>${esc(z.name)}</b><div class="mu">${esc(z.city)}</div></span><span style="white-space:nowrap;text-align:right">${eur(z.a)} → <b>${eur(z.b)}</b><div class="${z.b >= z.a ? 'up' : 'dn'}" style="font-size:calc(12.5*var(--u))">${yoyTxt(z.a, z.b)}</div></span></div>`;
        el.innerHTML = `<div class="tmhead"><h2>${esc(M.turnLabel(params.k))}</h2><p class="mu">${esc(x.name)} · ${y ? `${w.Was} → ${w.Now}` : 'πέρσι ίδια περίοδο → φέτος'} ${RO}</p></div><div class="yrw">${Y.sw()}</div>` +
          `<div class="tmgrid"><section class="tmcard tmkp">${kp(w.Now, eur(B), yoyCls(A, B), `<span class="${yoyCls(A, B)}">${yoyTxt(A, B)}</span> · ${w.was} ${eur(A)}`)}${kp('Πελάτες ' + (y || 'φέτος'), r.filter((z) => z.b > 0).length, '', w.was + ' ' + r.filter((z) => z.a > 0).length)}${kp('Σταμάτησαν', stop.length, stop.length ? 'dn' : '', 'έπαιρναν ≥ ' + W + ' €')}${kp('Νέοι', nw.length, nw.length ? 'up' : '')}</section>` +
          card(`Σταμάτησαν (${stop.length})`, rows(stop, line, 'Κανένας.')) + card(`Πέφτουν (${down.length})`, rows(down, line, 'Κανένας.')) +
          card(`Ανεβαίνουν (${up.length})`, rows(up, line, 'Κανένας.')) + card(`Νέοι ${w.now} (${nw.length})`, rows(nw, line, 'Κανένας.')) + '</div>';
      };
      const Y = yearOf(e, el, paint); paint();
      return Y.off;
    }),
  });

  /* ---------- Όλες οι ομάδες (διευθυντής) ---------- */
  PL.register('teams', {
    title: 'Όλες οι ομάδες',
    yearly: true,
    render: (el, params, e) => afterTeam(el, () => {
      if (!ALL) return deny(el, 'Αυτή η οθόνη είναι για όσους βλέπουν όλες τις ομάδες.');
      let open = false, all = null, every, med;
      el.classList.add('tmpage');
      const paint = (ch) => {
        if (ch || !all) { all = O.teams().map((t) => { const list = O.sellers(t.id).map((x) => ({ x, f: figOf(x.id, Y.y) })); return { t, list, med: ctxOf(list) }; }); every = [].concat(...all.map((a) => a.list)); med = ctxOf(every); }
        el.innerHTML = `<div class="tmhead"><h2>${ICON.org}Όλες οι ομάδες</h2><p class="mu">${all.length} ομάδες · ${ppl(every.map(({ x }) => x))} ${RO}</p></div><div class="yrw">${Y.sw()}</div>` +
          `<div class="tmgrid">${attention(every, med, '*')}${teamSummary(every)}` +
          all.map(({ t, list, med: m }) => { const p = pct(sum(list, ({ f }) => f.fl && f.fl.now.sales), sum(list, ({ f }) => f.fl && f.fl.now.target)), lead = list.find(({ x }) => x.role === 'lead');
            const sorted = list.slice().sort((a, b) => LV[status(b.f, m).lvl] - LV[status(a.f, m).lvl] || fp(b.f) - fp(a.f));
            return `<section class="tmcard tmteam"><div class="tmteamh">${donut(p, 64)}<div><h3>${esc(t.name)}</h3><div class="mu">${lead ? 'Υπεύθυνος: ' + esc(lead.x.name) : ''}</div></div></div>` +
              `<div class="tmsl">${sellers(sorted, m, '*')}</div><button class="shlink" data-team="${esc(t.id)}">Όλη η ομάδα ›</button></section>`; }).join('') + '</div>' + details(every, open, Y.y);
      };
      const Y = yearOf(e, el, paint); paint();
      el.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-det]')) { open = !open; paint(); return; }
        const m = ev.target.closest('[data-mem]'); if (m) { PL.nav.push('member', { id: m.dataset.mem, scope: '*' }); return; }
        const t = ev.target.closest('[data-team]'); if (t) PL.nav.push('team', { team: t.dataset.team });
      });
      return Y.off;
    }),
  });

  /* ---------- Χρήστες και ρόλοι (διαχειριστής) ---------- */
  PL.register('users', {
    title: 'Χρήστες και ρόλοι',
    render(el) {
      if (!canUsers()) return deny(el, 'Αυτή την οθόνη τη βλέπει όποιος έχει το δικαίωμα «Χρήστες».');
      const ACC = O.accounts && PL.teamAcc;   // εργαλεία λογαριασμών (μόνο με βάση)
      el.classList.add('tmpage');
      const paint = () => {
      const U = O.users(), n = O.clientCounts(), codes = new Set(U.filter((x) => x.active && x.code).map((x) => x.code)), orphan = Object.entries(n).filter(([c]) => !codes.has(c)).reduce((a, [, v]) => a + v, 0);
      const grp = (title, L) => (L.length ? `<h3 class="tmsec">${esc(title)}</h3><div class="tmrows">` + L.map((x) => `<button class="tmrow tmu${x.active ? '' : ' off'}" data-uid="${esc(x.id)}"><span class="tmav${x.role === 'lead' ? ' l' : x.role === 'director' ? ' d' : ''}">${esc(initials(x.name))}</span><span class="tmrb"><b>${esc(x.name)}</b>` +
        `<span class="tmmini"><span class="tmrole ${esc(x.role)}">${esc(O.ROLES[x.role])}</span>${x.admin ? '<span>🛠 διαχειριστής</span>' : ''}<span>${esc(x.email)}</span>${x.code ? `<span>κωδ. ${esc(x.code)} · ${u.custs(n[x.code] || 0)}</span>` : ''}${x.active ? '' : '<span class="dn">ανενεργός</span>'}${ACC ? PL.teamAcc.badges(x) : ''}${PL.usage && PL.usage.status ? `<span>${PL.usage.status(x.id)}</span>` : ''}</span></span><span class="tmchev">›</span></button>`).join('') + '</div>' : '');
      el.innerHTML = `<div class="tmhead"><h2>${ICON.users}Χρήστες και ρόλοι</h2><p class="mu">${U.filter((x) => x.active).length} ενεργοί χρήστες · ${O.teams().length} ομάδες</p></div>` +
        `<div class="tmgrid"><section class="tmcard tmwide2"><h3>Ποιος βλέπει τι</h3><p class="mu">Τι βλέπει και τι κάνει κάθε ρόλος ορίζεται στα «Δικαιώματα ρόλων»${me.admin ? '' : ' (τα αλλάζει ο διαχειριστής)'}. Οι πελάτες ενός πωλητή είναι όσοι έχουν τον κωδικό πωλητή του στο orders.</p>${me.admin && PL.pages.roleperms ? '<p><button id="tmrp">Δικαιώματα ρόλων</button></p>' : ''}</section></div>` +
        `<p><button class="pri" id="tmnew">+ Νέος χρήστης</button></p>` +
        grp('Διεύθυνση', U.filter((x) => x.role === 'director')) + O.teams().map((t) => grp(t.name, U.filter((x) => x.role !== 'director' && !TECHR.has(x.role) && x.team === t.id).sort((a, b) => (a.role === 'lead' ? -1 : b.role === 'lead' ? 1 : 0)))).join('') +
        grp('Τεχνικοί', U.filter((x) => TECHR.has(x.role)).sort((a, b) => (a.role === 'techlead' ? -1 : b.role === 'techlead' ? 1 : 0))) +
        grp('Λογιστήριο, Γραμματεία, Marketing', U.filter((x) => DEPT.has(x.role))) +
        (orphan ? `<p class="warn">${orphan === 1 ? '1 πελάτης έχει κωδικό πωλητή που δεν ανήκει σε ενεργό χρήστη· δεν τον βλέπει κανείς.' : orphan + ' πελάτες έχουν κωδικό πωλητή που δεν ανήκει σε ενεργό χρήστη· δεν τους βλέπει κανείς.'}</p>` : '') +
        (O.db ? '<p class="mu tmfoot">Οι αλλαγές γράφονται στη βάση και ισχύουν σε όλες τις συσκευές.</p>'
          : '<p class="mu tmfoot">Δοκιμαστική έκδοση: οι αλλαγές μένουν σε αυτή τη συσκευή. Στην κανονική μένουν στον server.</p><p><button id="tmrst">Επαναφορά αρχικών χρηστών</button></p>');
      };
      paint();
      if (ACC) O.accounts.refresh().then(() => { if (el.isConnected) paint(); }, () => {});   // φρέσκια κατάσταση (κλειδωμένοι κ.λπ.)
      const offLive = PL.usage && PL.usage.live ? PL.usage.live(el, paint) : null;   // online τώρα / τελευταία φορά, ζωντανά
      el.addEventListener('click', async (ev) => {
        const c = ev.target.closest('[data-uid]'); if (c) { PL.nav.push('useredit', { id: c.dataset.uid }); return; }
        if (ev.target.id === 'tmnew') PL.nav.push('useredit', { id: '' });
        else if (ev.target.id === 'tmrp') PL.nav.push('roleperms');
        else if (ev.target.id === 'tmrst' && await PL.dlg.confirm('Να γυρίσουν οι χρήστες και οι ρόλοι όπως ήταν στην αρχή; Τα δεδομένα των πωλητών μένουν.', 'Ναι, επαναφορά')) O.resetUsers();
      });
      return () => { if (offLive) offLive(); };
    },
  });

  PL.register('useredit', {
    title: 'Χρήστης',
    render(el, params) {
      if (!canUsers()) return deny(el, 'Αυτή την οθόνη τη βλέπει όποιος έχει το δικαίωμα «Χρήστες».');
      const U = O.users(), n = O.clientCounts(), isNew = !params.id;
      const x = isNew ? { id: 'u' + Date.now().toString(36), name: '', email: '', role: 'sales', team: (O.teams()[0] || {}).id || '', code: '', active: true, admin: false } : U.find((z) => z.id === params.id);
      if (!x) { el.innerHTML = '<p class="mu">Δεν βρέθηκε ο χρήστης.</p>'; return; }
      if (x.admin && !me.admin) return deny(el, 'Τον διαχειριστή τον αλλάζει μόνο ο διαχειριστής.');
      const ACC = O.accounts && PL.teamAcc, mailFixed = ACC && !isNew;   // με βάση το email είναι ο λογαριασμός εισόδου: δεν αλλάζει από εδώ
      const self = x.id === me.id, opt = (v, t, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(t)}</option>`;
      const bare = !!params.bare;   // μέσα σε καρτέλα της Διαχείρισης: χωρίς επικεφαλίδα και χωρίς «Λογαριασμός» (έχουν δική τους θέση)
      el.classList.add('tmpage');
      el.innerHTML = (bare ? '' : `<div class="tmwho">${isNew ? '' : `<span class="tmav big">${esc(initials(x.name))}</span>`}<div><h2>${isNew ? 'Νέος χρήστης' : esc(x.name)}</h2><div class="mu">${isNew ? 'Συμπλήρωσε και πάτησε Αποθήκευση' : esc(O.ROLES[x.role])}</div></div></div>`) +
        `<div class="tmform"><label>Όνομα<input id="ufn" value="${esc(x.name)}" placeholder="π.χ. Δημήτρης Αλεξίου"></label>` +
        `<label>Email (για την είσοδο)<input id="ufe" type="email" value="${esc(x.email)}" placeholder="onoma@sales2.demo"${mailFixed ? ' readonly' : ''}>${mailFixed ? '<small class="mu">Είναι ο λογαριασμός εισόδου του· αλλάζει από τον «Λογαριασμό» του.</small>' : ''}</label>` +
        `<label>Ρόλος<select id="ufr">${Object.entries(O.ROLES).map(([k, t]) => opt(k, t, x.role === k)).join('')}</select></label>` +
        `<label class="ufs">Ομάδα<select id="uft">${O.teams().map((t) => opt(t.id, t.name, x.team === t.id)).join('')}</select></label>` +
        `<label>Κωδικός πωλητή στο orders<input id="ufc" value="${esc(x.code || '')}" placeholder="π.χ. 009" inputmode="numeric"><small class="mu" id="ufcn"></small></label>` +
        `<label class="tmck"><input type="checkbox" id="ufadm"${x.admin ? ' checked' : ''}${self || !me.admin ? ' disabled' : ''}> Διαχειριστής εφαρμογής</label>` +
        `<label class="tmck"><input type="checkbox" id="ufon"${x.active ? ' checked' : ''}${self || (ACC && isNew) ? ' disabled' : ''}> Ενεργός (μπορεί να μπει)</label>` +
        (ACC ? `<p class="mu">Οι πελάτες έρχονται από τον κωδικό πωλητή, όπως είναι στο orders. ${isNew ? 'Με την αποθήκευση βγαίνει προσωρινός κωδικός εισόδου για να του τον δώσεις· στην πρώτη είσοδο βάζει δικό του.' : ''}</p>`
          : '<p class="mu">Οι πελάτες έρχονται από τον κωδικό πωλητή, όπως είναι στο orders. Κωδικός εισόδου στη δοκιμαστική: <b>demo</b>· στην κανονική ο καθένας βάζει δικό του.</p>') +
        `<p><button class="pri" id="ufsave">Αποθήκευση</button> <span id="uferr" class="dn"></span></p></div>` +
        (ACC && !isNew && !bare ? '<div id="ufacc"></div><div id="ufimp"></div>' : '');
      if (ACC && !isNew && !bare) PL.teamAcc.panel(el.querySelector('#ufacc'), x, () => { el.querySelector('#ufe').value = x.email; });
      if (PL.teamImport && ACC && !isNew && !bare) PL.teamImport(el.querySelector('#ufimp'), x);
      const $ = (s) => el.querySelector(s);
      /* διευθυντής και τμήματα: χωρίς ομάδα· κωδικός πωλητή μόνο αν έχουν και δικούς τους πελάτες (απόφαση 19/11) */
      const sync = () => { const r = $('#ufr').value, dir = r === 'director' || DEPT.has(r); el.querySelectorAll('.ufs').forEach((z) => { z.style.display = dir ? 'none' : ''; }); const c = $('#ufc').value.trim();
        $('#ufcn').textContent = c ? u.custs(n[c] || 0) + ' με αυτόν τον κωδικό' : dir ? 'Μόνο αν έχει και δικούς του πελάτες.' : ''; };
      $('#ufr').addEventListener('change', sync); $('#ufc').addEventListener('input', sync); sync();
      el.addEventListener('click', async (ev) => {
        if (ev.target.id !== 'ufsave') return;
        const v = { name: $('#ufn').value.trim(), email: $('#ufe').value.trim().toLowerCase(), role: $('#ufr').value, team: $('#uft').value, code: $('#ufc').value.trim(), admin: $('#ufadm').checked, active: $('#ufon').checked };
        const err = (t) => { $('#uferr').textContent = t; };
        if (!v.name) return err('Γράψε όνομα.');
        if (!/^\S+@\S+\.\S+$/.test(v.email)) return err('Το email δεν φαίνεται σωστό.');
        if (U.some((z) => z.id !== x.id && z.email.toLowerCase() === v.email)) return err('Υπάρχει ήδη χρήστης με αυτό το email.');
        if (v.role === 'director' || TECHR.has(v.role) || DEPT.has(v.role)) v.team = '';
        if (TECHR.has(v.role)) { v.code = ''; v.admin = false; }   /* τεχνικός και υπεύθυνος τεχνικών: χωρίς πελάτες με κωδικό, χωρίς διαχείριση */
        if ((v.role === 'sales' || v.role === 'lead') && !v.code) return err('Ο πωλητής χρειάζεται κωδικό πωλητή.');
        if (v.code && U.some((z) => z.id !== x.id && z.active && z.code === v.code)) return err('Ο κωδικός ' + v.code + ' ανήκει ήδη σε άλλο χρήστη.');
        if (v.role === 'lead' && U.some((z) => z.id !== x.id && z.active && z.role === 'lead' && z.team === v.team)) return err('Η ομάδα έχει ήδη υπεύθυνο. Άλλαξε πρώτα τον άλλον σε πωλητή.');
        /* υπεύθυνος τεχνικών: πάντα ένας (28/11)· ο προηγούμενος γίνεται τεχνικός, αφού το επιβεβαιώσεις */
        const tl = v.role === 'techlead' && v.active && U.find((z) => z.id !== x.id && z.active && z.role === 'techlead');
        if (tl && !(await PL.dlg.confirm('Υπεύθυνος τεχνικών είναι ο/η ' + tl.name + '. Να γίνει ο/η ' + v.name + ' στη θέση του/της; Ο/Η ' + tl.name + ' γίνεται Τεχνικός.', 'Ναι, αλλαγή'))) return;
        /* με βάση οι αλλαγές πάνε στον server και μπορεί να μην τις δεχτεί (await: στο demo γίνονται αμέσως) */
        try { if (tl) await O.saveUser(Object.assign({}, tl, { role: 'tech' })); } catch (e) { return err(e.message); }
        if (ACC && isNew) {   // με βάση: λογαριασμός στον server + προσωρινός κωδικός
          const b = ev.target; b.disabled = true; err('');
          let r; try { r = await PL.drafts.saving(el, O.accounts.create(v)); } catch (e) { b.disabled = false; return err(e.message); }
          await PL.teamAcc.showTemp(v, r.temp);
          PL.dlg.toast('Ο χρήστης προστέθηκε'); PL.nav.back(); return;
        }
        try { await PL.drafts.saving(el, O.saveUser(Object.assign({}, x, v))); } catch (e) { return err(e.message); }
        PL.dlg.toast(isNew ? 'Ο χρήστης προστέθηκε' : 'Αποθηκεύτηκε');
        if (self) setTimeout(() => location.reload(), 900); else PL.nav.back();
      });
    },
  });

  /* ---------- Αρχική: ποιος είναι μέσα ----------
     Η Αρχική είναι ίδια για όλους, μόνο πωλήσεις (απόφαση Πασχάλη 19/11). Ομάδες, χρήστες, χρήση, ιστορικό, σφάλματα: στη
     «Διαχείριση» (lab/admin). Εδώ μόνο ποιος είναι μέσα: στρογγυλό κουμπί με τα αρχικά του, δεξιά από το ⚙️ (απόφαση 21/11,
     δείγμα «Α») → μενού (κωδικός, έξοδος). */
  const roleOf = (x) => (x.admin ? 'Διαχειριστής' : O.ROLES[x.role]) + (O.team(x.team) && !x.admin ? ' · ' + O.team(x.team).name : '');
  /* Έξοδος. Με βάση: από αυτή τη συσκευή ή από όλες (απόφαση 18/11, π.χ. αν χάθηκε το κινητό)· στο απλό demo: άλλος χρήστης */
  async function leave(everywhere) {
    const n = O.unsent ? O.unsent() : 0;
    if (n && !(await PL.dlg.confirm((n === 1 ? 'Μία αλλαγή σου δεν έχει σταλεί ακόμα. Μένει' : n + ' αλλαγές σου δεν έχουν σταλεί ακόμα. Μένουν') + ' σε αυτή τη συσκευή και στέλν' + (n === 1 ? 'εται' : 'ονται') + ' όταν ξαναμπείς από εδώ με σύνδεση. Να βγεις τώρα;', 'Ναι, έξοδος', 'Πίσω'))) return;
    const r = await O.logout(everywhere);
    if (r && r.error) PL.dlg.toast(r.error);
  }
  function meMenu() {
    const L = [];
    if (O.setPassword && PL.teamAcc) L.push({ e: '🔑', label: 'Αλλαγή κωδικού', d: '', fn: () => PL.teamAcc.changePassword() });
    if (O.everywhere) {
      L.push({ e: '🚪', label: 'Έξοδος', d: 'από αυτή τη συσκευή', fn: () => leave(false) });
      L.push({ e: '📵', label: 'Έξοδος από όλες τις συσκευές', d: 'κινητό, τάμπλετ, υπολογιστής· θα χρειαστεί ξανά ο κωδικός σε καθένα', fn: () => leave(true) });
    } else L.push({ e: '🔄', label: 'Αλλαγή χρήστη', d: 'έξοδος και είσοδος με άλλον λογαριασμό', fn: () => leave(false) });
    PL.menu.open(me.name + ' · ' + roleOf(me), L);
  }
  PL.labActs = PL.labActs || [];
  PL.labActs.push({ page: 'home', mount(root) {
    if (!me) return null;
    const hh = root.querySelector('.hh'); if (!hh) return null;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'tmchip'; b.setAttribute('aria-haspopup', 'menu');
    b.setAttribute('aria-label', me.name + ', ' + roleOf(me) + ': κωδικός, έξοδος'); b.title = me.name;
    b.innerHTML = `<span class="tmav">${esc(initials(me.name))}</span>`;
    b.addEventListener('click', (ev) => { ev.stopPropagation(); meMenu(); });
    hh.appendChild(b);
    return () => b.remove();
  } });

  /* ---------- «Πάντα συνδεδεμένος» (Πασχάλης 29/11) ----------
     Χωρίς τικ (αρχική επιλογή): η είσοδος κρατά όσο είναι ανοιχτή η εφαρμογή· την επόμενη φορά που ανοίγει ζητά ξανά κωδικό.
     Με τικ: μένει μέσα μέχρι να πατήσει «Έξοδος». Η επιλογή κρατιέται στη συσκευή.
     Η Διαχείριση έχει δική της επιλογή (ADMSTAY = ποιος, 24/12): με τικ δεν ζητά κωδικό (lab/admin/lock.js) και η εφαρμογή στον ίδιο
     browser δεν τον βγάζει έξω· χωρίς τικ κλειδώνει όπως πριν, αλλά δεν αποσυνδέεται επειδή η εφαρμογή δεν είχε τικ. */
  const STAY = 'pl.stay', ALIVE = 'pl.alive', ADMSTAY = 'pl.admstay';
  const kv = (st, k, v) => { try { if (v === undefined) return st.getItem(k); st.setItem(k, v); } catch (e) { /* ιδιωτική περιήγηση */ } return null; };
  if (me && !O.busy && !window.PL_ADMINAPP && kv(localStorage, STAY) === '0' && !kv(sessionStorage, ALIVE) && kv(localStorage, ADMSTAY) !== me.id) { O.logout(); return; }
  /* στη Διαχείριση (window.PL_ADMINAPP) η είσοδος δεν αλλάζει το «Πάντα συνδεδεμένος» της εφαρμογής και ξεκλειδώνει αμέσως (lab/admin/lock.js) */
  /* λογαριασμός μόνο για Διαχείριση (διαχειριστής χωρίς δουλειά στην εφαρμογή, π.χ. «Διαχειριστής», 30/11): από την εφαρμογή
     πηγαίνει κατευθείαν στη Διαχείριση, ξεκλείδωτη αφού μόλις έβαλε κωδικό (lab/admin/admin.js, pl.goadm) */
  const mx = () => { try { return (O.rolePerms && O.rolePerms.matrix()) || {}; } catch (e) { return {}; } };
  const adminOnly = (x) => !!(x && x.admin && window.PL_PERMS && ['cl', 'nt', 'trv', 'bal'].every((k) => PL_PERMS.lvl(mx(), Object.assign({}, x, { admin: false }), k) === 0));
  const enter = (id, stay, x) => {
    if (window.PL_ADMINAPP || adminOnly(x)) { kv(sessionStorage, 'pl.admok', String(Date.now())); kv(localStorage, ADMSTAY, stay ? id : ''); } else kv(localStorage, STAY, stay ? '1' : '0');
    if (!window.PL_ADMINAPP && adminOnly(x)) kv(sessionStorage, 'pl.goadm', '1');
    kv(sessionStorage, ALIVE, '1'); O.login(id);
  };

  /* ---------- Οθόνη εισόδου ---------- */
  if (!me && !O.busy) {
    kv(localStorage, ADMSTAY, '');   // νέα είσοδος = νέα επιλογή: το παλιό τικ της Διαχείρισης δεν ισχύει μετά από έξοδο
    const LBL = { director: ['🏢', 'Διευθυντής'], lead: ['👥', 'Υπεύθυνος ομάδας'], sales: ['🧑‍💼', 'Πωλητής'], tech: ['🧰', 'Τεχνικός'], techlead: ['🧑‍🔧', 'Υπεύθυνος τεχνικών'], accounting: ['🧾', 'Λογιστήριο'] };
    const o = document.createElement('div'); o.id = 'tmlogin'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Είσοδος');
    o.innerHTML = `<form class="tmlb" autocomplete="on"><div class="tmlogo"><svg viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="9" fill="#2f6f5e"/><rect x="8" y="19" width="5" height="8" rx="1.5" fill="#fff"/><rect x="14.5" y="14" width="5" height="13" rx="1.5" fill="#fff"/><rect x="21" y="8" width="5" height="19" rx="1.5" fill="#8fe3c6"/></svg><span>Sales<small>2.0</small></span></div>` +
      `<p class="mu">Δοκιμαστική έκδοση · ψεύτικα δεδομένα</p>` +
      `<label>Email<input id="tme" type="email" autocomplete="username" placeholder="onoma@sales2.demo" required></label>` +
      `<label>Κωδικός${PL.pwField('tmpw', 'current-password')}</label>` +
      (window.PL_ADMINAPP ? '<p class="mu tmadm">Διαχείριση · μπαίνεις με τον λογαριασμό σου.</p>' : '') +
      `<label class="tmstay"><input type="checkbox" id="tmstay"> Πάντα συνδεδεμένος</label>` +
      `<button class="pri" id="tmgo" type="submit">Είσοδος</button><p id="tmerr" class="dn" aria-live="polite">${esc(O.notice || '')}</p>` +
      (O.resetPassword ? '<button type="button" class="shlink" id="tmfg">Ξέχασα τον κωδικό</button>' : '') +
      (O.quick().length ? `<div class="tmq"><h3>Γρήγορη είσοδος</h3>${O.quick().map((x) => { const [i, r] = x.admin ? ['🛠', 'Διαχειριστής'] : LBL[x.role]; const t = O.team(x.team);
        return `<button type="button" data-quick="${esc(x.id)}"><span class="tmqi">${i}</span><span><b>${r}</b><small>${esc(x.name)}${t && !x.admin ? ' · ' + esc(t.name) : ''}</small></span></button>`; }).join('')}</div>` : '') +
      `<p class="mu tmhint">${O.hint}</p><p class="tmcopy">${esc(PL.about.line())}</p></form>`;
    document.body.appendChild(o); document.body.classList.add('tmlock');
    /* ο έλεγχος μπορεί να ρωτά τον server (βάση): περιμένουμε την απάντηση */
    o.querySelector('form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const go = o.querySelector('#tmgo'), err = o.querySelector('#tmerr'); go.disabled = true; err.textContent = '';
      let x = null; try { x = await O.check(o.querySelector('#tme').value, o.querySelector('#tmpw').value); } catch (e) { x = null; }
      go.disabled = false;
      if (x && x.id) enter(x.id, o.querySelector('#tmstay').checked, x); else err.textContent = (x && x.error) || 'Λάθος email ή κωδικός.';   // με βάση: το μήνυμα του server (π.χ. κλειδωμένος)
    });
    o.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-quick]'); if (b) { enter(b.dataset.quick, o.querySelector('#tmstay').checked, O.quick().find((z) => z.id === b.dataset.quick)); }
    });
    /* «Ξέχασα τον κωδικό» (μόνο με βάση): σύνδεσμος στο email που γράφτηκε πάνω */
    const fg = o.querySelector('#tmfg');
    if (fg) fg.addEventListener('click', async () => {
      const mail = o.querySelector('#tme'), err = o.querySelector('#tmerr');
      if (!/^\S+@\S+\.\S+$/.test(mail.value.trim())) { err.textContent = 'Γράψε πρώτα το email σου και ξαναπάτα «Ξέχασα τον κωδικό».'; mail.focus(); return; }
      fg.disabled = true; err.textContent = '';
      const r = await O.resetPassword(mail.value);
      fg.disabled = false;
      err.textContent = r.error || 'Αν υπάρχει λογαριασμός με αυτό το email, θα σου έρθει μήνυμα με σύνδεσμο για νέο κωδικό. Άνοιξέ τον σε αυτή τη συσκευή.';
    });
  }
})();
