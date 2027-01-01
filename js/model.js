/* ΜΟΝΤΕΛΟ: υπολογισμοί πάνω στα δεδομένα (πελάτες, τζίρος, Goldwell, κατηγορίες, είδη, επισκέψεις, εκκρεμότητες,
   συμφωνίες, υπόλοιπα). Καθαρές συναρτήσεις· δεν γράφουν στη βάση.
   ΕΝΑ σημείο υπολογισμών: οι σελίδες του πωλητή δουλεύουν πάνω στα δικά του δεδομένα (PL.model = make(PL.store)),
   και οι οθόνες ομάδας πάνω στα δεδομένα ενός άλλου πωλητή (PL.model.over(πηγή)), με τις ΙΔΙΕΣ συναρτήσεις.
   Πηγή = οτιδήποτε έχει all(συλλογή) και get(συλλογή, id), όπως το PL.store.
   Κάθε μοντέλο είναι μιας χρονιάς (js/year.js): χωρίς έτος, αυτής που τρέχει· PL.model.over(πηγή, 2026) = η κλειστή 2026. */
(function () {
  const PL = window.PL, u = PL.u;
  const K = {
    /* Kerasilk και Moroccanoil δεν μετράνε στον γενικό τζίρο, με όποια γραφή κι αν έρθουν από το orders (MOROCANOIL, με κενά…) */
    isEx: (k) => /^(KERASILK|MOROC+AN+OIL)/.test(String(k || '').toUpperCase().replace(/[^A-Z]/g, '')),
    PR: ['Topchic', 'Colorance', 'Gloss tones', 'Elumen', 'Silklift', 'Subbrand', 'Dualsenses', 'Styling'],
    /* Μια κατηγορία/μάρκα «τη δούλευε» αν έκανε τουλάχιστον τόσα σε μια χρονιά· αλλιώς απλώς έτυχε να την πάρει και δεν γράφουμε «σταμάτησε». */
    WORKED: 150,
    CATN: ['Topchic', 'Colorance', 'Silklift', 'Elumen', 'Subbrand', 'DS', 'SS', 'Kerasilk'],
    CATL: { DS: 'Dualsenses', SS: 'Styling' },
    BRL: { GOLDWELL: 'Goldwell', KERASILK: 'Kerasilk', MOROCCANOIL: 'Moroccanoil', REUZEL: 'Reuzel', UPD: 'UPD', DUNKER: 'Dunker', BRAZILIANBONDBUILD3R: 'Brazilian Bond Builder', QIQI: 'QIQI', 'ΑΝΑΛΩΣΙΜΑ': 'Αναλώσιμα', KENZAI: 'Kenzai' },
  };
  const isEx = K.isEx;

  function make(raw, year) {
    const Y = PL.year, S = () => Y.view(raw, year || Y.now()), n0 = (x) => +x || 0, some = (o) => { for (const k in o) return true; return false; };
    const M = Object.assign({}, K);

    /* ---- η χρονιά του μοντέλου ---- */
    M.year = () => year || Y.now();
    M.closed = () => M.year() < Y.now();
    /* ως πότε είναι τα στοιχεία (cats, brands, deals, flash)· '' = δεν έχει έρθει ενημέρωση αυτής της χρονιάς */
    M.date = (col) => S().date(col || 'cats');
    /* πώς λέγεται: φέτος / πέρσι, ή το 2026 / το 2025 */
    M.w = () => Y.words(M.year());
    /* η σημερινή μέρα μέσα στη χρονιά του μοντέλου (στα σταθερά ψεύτικα στοιχεία του δημόσιου demo: η μέρα των στοιχείων) */
    M.today = () => { const d = new Date(), t = M.date(); return d.getFullYear() === M.year() || !t ? d : new Date(t + 'T12:00'); };
    /* το ίδιο μοντέλο, την προηγούμενη χρονιά */
    let pm = null; M.before = () => { const y = M.year() - 1; return pm && pm.year() === y ? pm : (pm = make(raw, y)); };
    /* Αρχή χρονιάς, ως τις 31/3: λίγες μέρες δεν λένε τίποτα (όλοι θα είχαν «σταματήσει»). Ποιος σταμάτησε ή πέφτει βγαίνει τότε από την περσινή χρονιά
       ολόκληρη (ref), οι λίστες δείχνουν «πέρσι Χ €» σε όσους δεν αγόρασαν ακόμα, και δίπλα στα είδη μπαίνει το «πέρσι όλο» (was). */
    M.early = () => { if (M.closed()) return false; const d = M.date(); return d ? d.slice(5, 7) < '04' : some(M.before().catAll()); };
    M.ref = () => (M.early() && some(M.before().catAll()) ? M.before() : M);

    /* Όλοι οι πελάτες: κανονικοί + προσωρινοί (prospects). */
    const temp = (i, p) => ({ i, prospect: true, name: p.name || '', city: p.city || '', addr: p.addr || '', zip: '', code: '', t1: p.phone || '', t2: '' });
    M.clients = () => {
      const out = Object.entries(S().all('clients')).map(([i, c]) => Object.assign({ i }, c, { i }));
      Object.entries(S().all('prospects')).forEach(([i, p]) => out.push(temp(i, p)));
      return out;
    };
    /* Εκτός πελατολογίου: «Έκλεισε το κομμωτήριο» / «Δεν ενδιαφέρεται» (συλλογή xout, γράφεται από το ✕ του προγράμματος
       ή από την καρτέλα). Δεν σβήνονται: δεν εμφανίζονται σε λίστες, προτάσεις, προγράμματα, γιορτές, χάρτη (όσοι «Δεν
       ενδιαφέρεται» μένουν στον χάρτη με δικό τους χρώμα) και μετρήματα. Μένουν: αναζήτηση με το όνομα, «Εκτός» στο
       Πελατολόγιο, χρέη, εκκρεμότητες, τζίροι/στατιστικά. «Να ξαναμπαίνει» στην καρτέλα τους φέρνει πίσω. */
    M.OUTL = { closed: 'Έκλεισε το κομμωτήριο', no: 'Δεν ενδιαφέρεται' };
    M.out = (id) => { const x = S().get('xout', id); return x && M.OUTL[x.r] ? x.r : ''; };
    M.live = () => M.clients().filter((c) => !M.out(c.i));
    M.byId = (id) => { const c = S().get('clients', id), p = c ? null : S().get('prospects', id); return c ? Object.assign({}, c, { i: id }) : p ? temp(id, p) : null; };

    /* Γενικός τζίρος (brands/all): όλες οι μάρκες εκτός Kerasilk & Moroccanoil. tz: φέτος · tzf: πέρσι όλο το έτος · tz12: τελευταίοι 12 μήνες =
       περσινό όλο − περσινό ίδιας περιόδου + φέτος (όσο δεν ξέρουμε το «πέρσι όλο» των μαρκών, το φέτος). */
    const last12 = ([a, b, f]) => (f == null ? n0(b) : Math.max(n0(b), n0(f) - n0(a) + n0(b)));
    const general = (c, f) => { const d = M.brAll()[c.i]; let t = 0; if (d) for (const k in d) if (Array.isArray(d[k]) && !isEx(k)) t += f(d[k]); return Math.round(t * 100) / 100; };
    M.tz = (c) => general(c, (v) => n0(v[1]));
    M.tzf = (c) => general(c, (v) => n0(v[2]));
    M.tz12 = (c) => general(c, last12);
    /* Ενεργός πελάτης: αγόρασε τους τελευταίους 12 μήνες (προγράμματα, «με τζίρο», χάρτης). Έτσι την 1η Ιανουαρίου κανείς δεν γίνεται «χωρίς τζίρο». */
    M.active = (c) => M.tz12(c) > 0;
    /* σειρά «μεγαλύτεροι πρώτα» */
    M.rank = (c) => (M.early() ? M.tz12(c) : M.tz(c));
    /* το ποσό δίπλα στο όνομα σε λίστες· στην αρχή της χρονιάς «πέρσι Χ €» για όσους δεν αγόρασαν ακόμα· '' = τίποτα */
    M.tzTxt = (c) => { const t = M.tz(c), l = t > 0 || !M.early() ? 0 : M.tzf(c); return t > 0 ? u.money(t) : l > 0 ? `<span class="tzl">πέρσι ${u.eur(l)}</span>` : ''; };
    /* Goldwell [πέρσι ίδια περίοδο, φέτος, πέρσι όλο] */
    M.gold = (c) => { const k = M.catAll()[c.i]; return k && Array.isArray(k.Goldwell) ? k.Goldwell.map(n0) : null; };
    M.yoy = (c) => {
      const y = M.gold(c); if (!y) return null; const ly = y[0], ty = y[1];
      if (ly <= 0 && ty <= 0) return null;
      if (ly <= 0) return { cls: 'up', txt: y[2] > 0 ? '▲ +' + u.eur(ty) : '▲ νέος', ly, ty };
      if (ty <= 0) return M.early() ? null : { cls: 'dn', txt: '▼ −100%', ly, ty };
      const p = (ty - ly) / ly * 100;
      return { cls: p >= 0 ? 'up' : 'dn', txt: (p >= 0 ? '▲ +' : '▼ −') + Math.abs(p).toFixed(0) + '%', ly, ty };
    };
    M.dd = (y) => { const d = y.ty - y.ly; return (d >= 0 ? '+' : '−') + u.money(Math.abs(d)); };

    M.entries = (id) => (S().get('notes', id) || {}).entries || [];
    /* «Δουλεύει ήδη»: ό,τι σημείωσε ο ίδιος· στον τεχνικό και όσες δουλεύει φέτος κατά το αίτημα (στοιχεία εταιρείας, 29/11) */
    M.works = (id) => { const own = ((S().get('notes', id) || {}).works || []).map((w) => (w === 'Bond pro' ? 'Subbrand' : w)), T = PL.treq;
      return [...new Set(T && T.on() && T.techSide() ? own.concat(T.worked(id)) : own)]; };
    M.nextOf = (id) => { const e = M.entries(id).find((x) => x.next); return e ? e.next : ''; };

    /* Συμφωνία: πρόοδος και ρυθμός. */
    const yearFrac = () => { const y = M.year(), a = new Date(y, 0, 1), b = new Date(y + 1, 0, 1); return M.closed() ? 1 : (M.today() - a) / (b - a); };
    /* μήνες ως το τέλος του έτους· τον τελευταίο μήνα δεν μοιράζεται άλλο: ό,τι μένει, μένει (όχι «~631 €/μήνα» όταν λείπουν 316 €) */
    const monthsLeft = () => { const d = M.today(); return Math.max(1, 12 - d.getMonth() - d.getDate() / 31); };
    M.yearFrac = yearFrac;
    M.deal = (x) => {
      const left = Math.max(0, (x.goal || 0) - (x.ty || 0)), pct = x.goal ? x.ty / x.goal * 100 : 0, exp = (x.goal || 0) * yearFrac(), ahead = (x.ty || 0) - exp;
      return { left, pct, exp, ahead, perM: left / monthsLeft(), last: monthsLeft() === 1, done: left <= 0 };
    };

    /* Εκκρεμότητες: επόμενες επαφές, ρητές εκκρεμότητες, πληρωμές, ραντεβού. */
    M.openTasks = (t) => {
      t = t || u.today(); const L = [];
      M.clients().forEach((c) => M.entries(c.i).forEach((e) => { if (e && e.next && !e.done) L.push({ c, e }); }));
      Object.entries(S().all('tasks')).forEach(([tid, x]) => {
        if (!x || x.done) return; const nx = x.next || x.d || t;
        L.push({ c: (x.cid && M.byId(x.cid)) || null, e: { next: nx, nt: x.nt || '', todo: x.t || '', d: x.d || '', w: x.w || '' }, tid });
      });
      Object.entries(S().all('balnotes')).forEach(([id, n]) => {
        if (!n || !n.pay || n.pdone === n.pay || !M.byId(id)) return;
        const a = (S().get('balances', id) || {}).amount;
        L.push({ c: M.byId(id), e: { next: n.pay, nt: '', todo: 'Είπε ότι θα πληρώσει ' + (n.pay === t ? 'σήμερα' : 'στις ' + u.fd(n.pay)) + (a ? ' (υπόλοιπο ' + u.money(+a) + ')' : '') + (n.t ? ' · ' + n.t : ''), d: n.d || '' }, pay: id });
      });
      Object.entries(S().all('plans')).forEach(([pid, p]) => {
        if (!p || (p.closed && p.mode !== 'free')) return;   // τα «εκτός προγράμματος» είναι πάντα κλειστά, αλλά τα ραντεβού τους μετράνε
        (p.stops || []).forEach((s) => {
          if (!s || !s.appt || s.done || !M.byId(s.id)) return; const d = s.apptD || p.created || t; if (d < t) return;
          L.push({ c: M.byId(s.id), e: { next: d, nt: s.appt, todo: 'στις ' + s.appt + (p.mode === 'free' ? ' · εκτός προγράμματος' : ' · πρόγραμμα ' + PL.plans.planName(p)), d: p.created || '' }, appt: pid + '|' + s.id });
        });
      });
      /* ραντεβού τεχνικού (treq): ο τεχνικός τα βλέπει ως δικά του, ο πωλητής ως πληροφορία για τον πελάτη του */
      Object.entries(S().all('treq')).forEach(([rid, r]) => {
        if (!r || r.st !== 'appt' || !r.appt) return; const [d, nt] = r.appt.split('T'); if (d < t) return;
        const c = M.byId(r.cid) || { i: r.cid, name: (r.c && r.c.name) || '', city: (r.c && r.c.city) || '', t1: '', t2: '' }, tech = !!PL.treq && PL.treq.techSide() && PL.treq.isTech();
        L.push({ c, e: { next: d, nt: nt || '', todo: (tech ? '' : (r.tname || 'Τεχνικός') + ' · ') + (r.note || 'επίσκεψη τεχνικού'), d: r.sent || '' }, treq: rid });
      });
      return L.sort((a, b) => ((a.e.next + (a.e.nt || '99')) < (b.e.next + (b.e.nt || '99')) ? -1 : 1));
    };
    /* «περιμένουν» σήμερα (σήμα στη μπάρα, Αρχική): τα ραντεβού του τεχνικού μετράνε μόνο για τον ίδιο τον τεχνικό */
    M.dueList = (t) => { t = t || u.today(); const tech = !!PL.treq && PL.treq.techSide() && PL.treq.isTech(); return M.openTasks(t).filter((x) => x.e.next <= t && (!x.treq || tech)); };


    /* Τελευταία επαφή με τον πελάτη: επίσκεψη (visits) ή καταγραφή στην καρτέλα, ό,τι είναι πιο πρόσφατο. */
    M.lastVisit = (id) => { let m = ''; ((S().get('visits', id) || {}).dates || []).forEach((d) => { if (d > m) m = d; }); M.entries(id).forEach((e) => { if (e && e.d && e.d > m) m = e.d; }); return m; };
    /* Όλες οι επισκέψεις: [[πελάτης, ημερομηνία]] (για μετρήσεις ανά εβδομάδα/μήνα). */
    M.visitDates = () => { const L = []; Object.entries(S().all('visits')).forEach(([id, v]) => { if (M.byId(id)) (v.dates || []).forEach((d) => L.push([id, d])); }); return L; };

    /* Υπόλοιπα: ποσό ενός πεδίου, «έχει υπόλοιπο», «αξίζει να φαίνεται» (≥ 1 € ή υπέρβαση ή διαμαρτυρημένα). */
    const bv = (id, k) => +((S().get('balances', id) || {})[k] || 0);
    M.bal = {
      v: bv,
      has: (id) => !!M.byId(id) && (bv(id, 'amount') !== 0 || bv(id, 'over') !== 0 || bv(id, 'bounced') !== 0),
      big: (id) => Math.abs(bv(id, 'amount')) >= 1 || bv(id, 'over') >= 1 || bv(id, 'bounced') !== 0,
      /* χρωστάει: υπόλοιπο ή υπέρβαση από 1 € και πάνω, ή διαμαρτυρημένα· το πιστωτικό υπόλοιπο δεν είναι χρέος */
      owes: (id) => bv(id, 'amount') >= 1 || bv(id, 'over') >= 1 || bv(id, 'bounced') > 0,
      /* πελάτες με υπόλοιπο */
      ids: () => Object.keys(S().all('balances')).filter(M.bal.has),
    };
    /* Συμφωνίες: ΕΝΑ έγγραφο deals/all = {πελάτης: {goal, ty, ly, cats…}, _d} */
    M.dealsAll = () => S().get('deals', 'all') || {};
    /* Καμπάνιες: campaigns/{id} = {title, until, products, notes, cust: {πελάτης: 'int'|'won'|'no'}}. Ενεργή = χωρίς λήξη ή until ≥ σήμερα.
       campsInt: τίτλοι ενεργών καμπανιών όπου ο πελάτης «ενδιαφέρεται» (υπενθύμιση στο πρόγραμμα και στα φύλλα). */
    M.campOn = (x) => !!x && (!x.until || x.until >= u.today());
    M.campsInt = (id) => Object.values(S().all('campaigns')).filter((x) => M.campOn(x) && x.cust && x.cust[id] === 'int').map((x) => x.title || 'Καμπάνια');

    /* Τζίρος (σελίδα «Τζίρος» και οθόνες ομάδας). Κλειδιά: 'ALL' = γενικός (όλες οι μάρκες εκτός από όσες πιάνει το isEx), 'Goldwell',
       κατηγορίες Goldwell (CATN), 'B:ΜΑΡΚΑ'. Τα cats/all και brands/all είναι ΕΝΑ έγγραφο το καθένα: {πελάτης: {κλειδί: [πέρσι ίδια περ., φέτος, πέρσι όλο]}}. */
    M.catAll = () => S().get('cats', 'all') || {};
    M.brAll = () => S().get('brands', 'all') || {};
    /* Κατηγορίες (CATN) και μάρκες ενός πελάτη: [{k, a: πέρσι ίδια περίοδο, b: φέτος, f: πέρσι όλο (null = άγνωστο), st: πορεία}]. Πορεία: 'lost'
       σταμάτησε (τη δούλευε, από WORKED και πάνω), 'new' νέα, 'up' / 'dn' πάνω από 5%, '' σταθερή, μικροποσά ή νωρίς για να φανεί. */
    const rowsOf = (d, keys) => { const W = M.WORKED, early = M.early();
      return keys.filter((k) => Array.isArray((d || {})[k])).map((k) => { const v = d[k], [a, b] = v.map(n0), f = v[2] == null ? null : n0(v[2]), all = f == null ? a : f;
        return { k, a, b, f, st: early ? '' : a > 0 && all >= W && b < 1 ? 'lost' : a < W ? (b < W ? '' : all < W ? 'new' : 'up') : b > a * 1.05 ? 'up' : b < a * 0.95 ? 'dn' : '' }; }); };
    M.cats = (id) => rowsOf(M.catAll()[id], M.CATN);
    M.brands = (id) => { const d = M.brAll()[id]; return rowsOf(d, Object.keys(d || {})).filter((x) => [x.a, x.b, x.f].some((v) => Math.abs(v) >= 1)); };
    /* οι κατηγορίες με την πορεία τους, για λίστες και προτάσεις (M.ref)· όποια ξαναπήρε φέτος δεν λέγεται «σταμάτησε» */
    M.trend = (id) => { const R = M.ref(), L = R.cats(id); if (R === M) return L;
      const back = new Set(M.cats(id).filter((x) => x.b >= 1).map((x) => x.k)); return L.map((x) => (x.st === 'lost' && back.has(x.k) ? Object.assign(x, { st: '' }) : x)); };
    M.hasBrands = () => Object.keys(M.brAll()).some((k) => k[0] !== '_');
    M.brandKeys = () => { const s = new Set(), B = M.brAll(); for (const id in B) { if (id[0] === '_') continue; for (const k in B[id]) if (Array.isArray(B[id][k])) s.add(k); } return [...s]; };
    M.turnKeys = () => { const CAT = M.catAll(), cn = M.CATN.filter((k) => Object.values(CAT).some((d) => d && Array.isArray(d[k])));
      return [...(M.hasBrands() ? ['ALL'] : []), 'Goldwell', ...cn, ...M.brandKeys().filter((b) => b !== 'GOLDWELL').sort((a, b) => isEx(a) - isEx(b) || a.localeCompare(b)).map((b) => 'B:' + b)]; };
    M.turnLabel = (k) => (k === 'ALL' ? 'Γενικός τζίρος' : k === 'Goldwell' ? 'Goldwell (σύνολο)' : k.startsWith('B:') ? (M.BRL[k.slice(2)] || k.slice(2)) + (isEx(k.slice(2)) ? ' (εκτός γενικού)' : '') : (M.CATL[k] || k));
    /* γραμμές ανά πελάτη για ένα κλειδί: [{id, name, city, a: πέρσι ίδια περ., b: φέτος, f: πέρσι όλο}] (city: προαιρετικό φίλτρο) */
    M.turnover = (k, city) => {
      const out = [], cityOk = (c) => !city || (c && c.city === city);
      if (k === 'ALL' || k.startsWith('B:')) {
        const B = M.brAll(), bk = k.slice(2);
        for (const id in B) { if (id[0] === '_') continue; const d = B[id] || {}, c = M.byId(id); if (!cityOk(c)) continue; let a = 0, b = 0, f = 0, any = false;
          for (const x in d) { if (!Array.isArray(d[x])) continue; if (k === 'ALL' ? isEx(x) : x !== bk) continue; any = true; a += +d[x][0] || 0; b += +d[x][1] || 0; f += +d[x][2] || 0; }
          if (any) out.push({ id, name: c ? c.name : id, city: c ? c.city : '', a, b, f }); }
        return out;
      }
      const CAT = M.catAll();
      for (const id in CAT) { if (id[0] === '_') continue; const d = CAT[id], c = M.byId(id); if (!d || !Array.isArray(d[k]) || !cityOk(c)) continue; const [a, b, f] = d[k].map((x) => +x || 0); out.push({ id, name: c ? c.name : id, city: c ? c.city : '', a, b, f }); }
      return out;
    };

    /* FLASH της εταιρείας (αναφορά 07): το έγγραφο της χρονιάς, ή null. Υπολογισμοί πάνω του: PL.flash (πιο κάτω). */
    M.flash = () => S().get('flash') || null;

    /* Είδη (από το orders, items/{πελάτης} = {d, codes, it: [{n, g, qp: πέρσι ίδια περίοδο, qc: φέτος, qf: πέρσι όλο (τεμάχια), tp, tc, tf (αξία)}]}) */
    M.items = (id) => (S().get('items', id) || {}).it || [];
    M.itemsDate = (id) => (S().get('items', id) || {}).d || '';
    /* τεμάχια «πέρσι» δίπλα στο φέτος: ίδια περίοδος· στην αρχή της χρονιάς όλο το έτος (αλλιώς θα έγραφε παντού 0). gone: το έπαιρνε και σταμάτησε */
    M.was = (x) => n0(M.early() ? x.qf : x.qp);
    M.gone = (x) => !M.early() && n0(x.qp) > 0 && !n0(x.qc);
    /* όλες οι γραμμές [[πελάτης, είδος]] και η πιο πρόσφατη ημερομηνία· city προαιρετικό. */
    M.itemRows = (city) => { const out = []; let dd = ''; const IT = S().all('items');
      for (const id in IT) { const c = M.byId(id); if (!c) continue; if (city && c.city !== city) continue; const d = IT[id]; if (!d || !Array.isArray(d.it)) continue; if (d.d && d.d > dd) dd = d.d; d.it.forEach((x) => out.push([id, x])); }
      return [out, dd]; };
    /* σύνολα ανά είδος: {n, g, qc, qp, qf, tc, tp, tf, cc: πελάτες φέτος, cp: πελάτες πέρσι, who} */
    M.itemAgg = (list) => { const m = {};
      list.forEach(([id, x]) => { const o = m[x.n] || (m[x.n] = { n: x.n, g: x.g || 'Άλλα', qc: 0, qp: 0, qf: 0, tc: 0, tp: 0, tf: 0, cc: new Set(), cp: new Set(), who: [] });
        o.qc += +x.qc || 0; o.qp += +x.qp || 0; o.qf += +x.qf || 0; o.tc += +x.tc || 0; o.tp += +x.tp || 0; o.tf += +x.tf || 0; if ((+x.qc || 0) > 0) o.cc.add(id); if ((+x.qp || 0) > 0) o.cp.add(id); o.who.push([id, x]); });
      return Object.values(m); };
    return M;
  }

  /* FLASH (αναφορά 07): υπολογισμοί πάνω στο έγγραφο flash/{έτος} (M.flash()). Τους χρησιμοποιούν η σελίδα FLASH και οι οθόνες ομάδας. */
  PL.flash = (function () {
    const R = (r) => ({ code: r[0], name: r[1], target: r[2], sales: r[3], pend: r[4], bal: r[7], over: r[8], prot: r[9], coll: r[10], disc: r[11], newc: r[12] });
    const ach = (x) => (x.target > 0 ? x.sales / x.target * 100 : null);
    /* ο τρέχων μήνας = ο μήνας των στοιχείων (μετά από αυτόν, οι μήνες έχουν μόνο στόχο) */
    const curM = (F) => (String(F.d).slice(0, 4) === String(F.y) ? +String(F.d).slice(5, 7) : 12);

    /* σύνολο έτους ανά πωλητή: άθροισμα μηνών· υπόλοιπα και «προς εκτέλεση» από τον τρέχοντα μήνα· εκπτώσεις σταθμισμένες με τις πωλήσεις */
    function yearRows(F) {
      const ms = Object.keys(F.m).map(Number).sort((a, b) => a - b), c = curM(F), snap = Math.max(...ms.filter((m) => m <= c), ms[0]), by = {};
      ms.forEach((m) => F.m[m].map(R).forEach((x) => {
        const y = by[x.code] || (by[x.code] = { code: x.code, name: x.name, target: 0, sales: 0, pend: 0, bal: 0, over: 0, prot: 0, coll: 0, newc: 0, dw: 0 });
        y.target += x.target; y.sales += x.sales; y.coll += x.coll; y.newc += x.newc; y.dw += x.disc * Math.max(0, x.sales);
        if (m === snap) Object.assign(y, { pend: x.pend, bal: x.bal, over: x.over, prot: x.prot });
      }));
      return Object.values(by).map((y) => Object.assign(y, { disc: y.sales > 0 ? y.dw / y.sales : 0 }));
    }
    const total = (L) => { const t = { name: 'Σύνολο', target: 0, sales: 0, pend: 0, bal: 0, over: 0, prot: 0, coll: 0, newc: 0, dw: 0 };
      L.forEach((x) => { ['target', 'sales', 'pend', 'bal', 'over', 'prot', 'coll', 'newc'].forEach((k) => { t[k] += x[k]; }); t.dw += x.disc * Math.max(0, x.sales); });
      t.disc = t.sales > 0 ? t.dw / t.sales : 0; return t; };
    return { yearRows, total, ach, curM, row: R };
  })();

  const M = (PL.model = make(PL.store));
  /* οι ίδιοι υπολογισμοί πάνω σε άλλη πηγή (π.χ. τα δεδομένα ενός πωλητή της ομάδας, μόνο για ανάγνωση) */
  M.over = make;

  /* Εκκίνηση: φορτώνει ό,τι χρειάζεται η αρχική και η μπάρα (λίστα πελατών και εκκρεμότητες). */
  M.boot = async function () {
    const cols = ['clients', 'prospects', 'notes', 'tasks', 'balnotes', 'balances', 'plans', 'xout', 'ndfix', 'treq', 'settings'];
    /* ο γενικός τζίρος (M.tz) και το Goldwell (M.gold) χρειάζονται brands/cats σε ΚΑΘΕ σελίδα, όπως στην παλιά */
    ['brands', 'cats'].forEach((c) => PL.store.use(c));
    /* ο αριθμός στη μπάρα κλείνει από Ρυθμίσεις → Ειδοποιήσεις (PL.notify 'badge')· το 'due' (π.χ. ειδοποιήσεις στο κινητό) στέλνεται πάντα */
    const upd = () => { const n = M.dueList().length; PL.bar.setBadge(PL.notify.on('badge') ? n : 0); PL.bus.emit('due', n); };
    cols.forEach((c) => PL.store.on(c, upd));
    PL.bus.on('notify', (k) => { if (k === 'badge') upd(); });
    await Promise.all(cols.map((c) => PL.store.use(c)));
    upd();
  };
})();
