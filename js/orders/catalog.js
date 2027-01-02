/* ΠΑΡΑΓΓΕΛΙΕΣ — κοινά (προδιαγραφές: claude/pelatologio-v2/paraggelia-prodiagrafes.md, απόφαση 10/12/2026):
   κατάλογος ειδών με τη σειρά του orders, στοκ/δεσμευμένα/αναμενόμενα, αγορές πελάτη (Πέρσι→Φέτος), δημοφιλή («κίτρινοι» κωδικοί),
   λογαριασμοί με έκπτωση, καταστάσεις, κανόνας έγκρισης, κείμενο για το orders.
   Το πρόγραμμα ΠΟΤΕ δεν στέλνει τίποτα στο orders· ο πωλητής την περνάει μόνος του (μόνο ανάγνωση στο σύστημα της εταιρείας). */
(function () {
  const PL = window.PL, u = PL.u, M = PL.model, S = PL.store, nn = u.nn, db = () => PL.adapter.db;
  const r2 = (x) => Math.round(x * 100) / 100;
  /* Η σειρά του orders (όχι αλφαβητική): κατηγορίες και επιλογές της κεφαλίδας. */
  const CATS = ['GOLDWELL', 'KERASILK', 'Moroccanoil', 'REUZEL', 'UPD', 'DUNKER', 'BRAZILIANBONDBUILD3R', 'QIQI', 'KENZAI', 'ΑΝΑΛΩΣΙΜΑ'];
  const SAL = ['ΓΕΝΙΚΟΙ ΟΡΟΙ', 'ΕΛΕΥΘΕΡΑ', 'ΣΥΜΦΩΝΙΑ'];
  const PAY = ['ΑΝΤΙΚΑΤΑΒΟΛΗ', 'ΜΕΤΡΗΤΟΙΣ', 'ΠΙΣΤΩΣΗ (ΠΛΗΡΩΜΗ ΜΕ ΤΗΝ ΠΑΡΑΛΑΒΗ)', 'ΠΙΣΤΩΣΗ (ΠΡΟΕΙΣΠΡΑΞΗ ΜΕΤΡΗΤΩΝ)', 'ΠΙΣΤΩΣΗ 45 ΗΜΕΡΩΝ', 'ΠΙΣΤΩΣΗ 5 ΗΜΕΡΩΝ'];
  const DEF = { sal: 'ΕΛΕΥΘΕΡΑ', pay: 'ΠΙΣΤΩΣΗ 5 ΗΜΕΡΩΝ', camp: 'ΓΕΝΙΚΟΙ ΟΡΟΙ' };
  /* Καταστάσεις με τους όρους του orders. Η «ΚΛΕΙΔΩΜΕΝΗ» (το λογιστήριο την πέρασε) έρχεται από την ενημέρωση του orders, όχι από κουμπί. */
  const ST = { draft: 'ΣΕ ΕΞΕΛΙΞΗ', ready: 'ΟΛΟΚΛΗΡΩΘΗΚΕ', locked: 'ΚΛΕΙΔΩΜΕΝΗ' };
  const status = (o) => (o && ST[o.st] ? o.st : 'draft');
  /* σήμα κατάστασης: πράσινο ΣΕ ΕΞΕΛΙΞΗ, κόκκινο ΟΛΟΚΛΗΡΩΘΗΚΕ, κίτρινο με λουκέτο ΚΛΕΙΔΩΜΕΝΗ (css/orders.css .od-st) */
  const LOCK = '<svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h1zm2 0h6V7a3 3 0 0 0-6 0v3z"/></svg>';
  const badge = (o) => { const s = status(o); return `<span class="od-st ${s}">${s === 'locked' ? LOCK : ''}${ST[s]}</span>`; };
  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);   // όπως ταξινομεί το orders (λατινικά πριν από ελληνικά)

  /* Ιστορικό παραγγελίας (απόφαση 14/12/2026): o.log = [{ev, at, by, rcv?, sync?, exact?}], ev = new (καταχωρήθηκε) · ready (ολοκληρώθηκε
     από τον πωλητή) · back (επαναφορά σε ΣΕ ΕΞΕΛΙΞΗ) · locked (κλειδώθηκε από το λογιστήριο). Η εφαρμογή γράφει την ώρα της συσκευής·
     με βάση (Supabase), το trigger private.order_log ξαναγράφει την εγγραφή με τον χρήστη του λογαριασμού και ώρα που δεν μπορεί να
     είναι μελλοντική ή πριν από την προηγούμενη (rcv = πότε την πήρε η βάση, όταν απέχει πάνω από 5′, π.χ. χωρίς ίντερνετ).
     Το «locked» το γράφει μόνο η ενημέρωση από το orders (rp_parast_status): sync = η ώρα της ενημέρωσης, exact = η ώρα του λογιστηρίου. */
  const EV = { new: 'Καταχωρήθηκε', ready: 'Ολοκληρώθηκε από τον πωλητή', back: 'Επαναφορά σε ΣΕ ΕΞΕΛΙΞΗ', locked: 'Κλειδώθηκε από το λογιστήριο' };
  const LOG_FROM = '2026-12-14';   // πριν από αυτή τη μέρα δεν κρατιόταν ιστορικό
  const myName = () => { const o = PL.adapter && PL.adapter.org; return (o && o.me && o.me.name) || ''; };
  const mark = (o, ev) => { o.log = (Array.isArray(o.log) ? o.log : []).concat([{ ev, at: new Date().toISOString(), by: myName() }]); };
  /* Καμία παραγγελία σε κλειστή χρονιά (απόφαση Πασχάλη 02/01/2027): ό,τι γράφεται, συνεχίζεται ή ολοκληρώνεται τώρα με παλιότερη (ή χωρίς)
     ημερομηνία παίρνει τη σημερινή. Όσες έκλεισαν μέσα στη χρονιά τους μένουν όπως είναι. */
  const dated = (d) => (+String(d || '').slice(0, 4) >= PL.year.now() ? d : u.today());
  /* αλλαγή κατάστασης από τον πωλητή (ΣΕ ΕΞΕΛΙΞΗ ↔ ΟΛΟΚΛΗΡΩΘΗΚΕ), μαζί με την εγγραφή στο ιστορικό */
  const setSt = (o, st) => { const was = status(o); if (was === st || st === 'locked' || was === 'locked') return;
    o.date = dated(o.date);
    if (st === 'ready') o.vat = rate(o); else delete o.vat;   // η ολοκληρωμένη κρατά το ΦΠΑ της
    o.st = st; mark(o, st === 'ready' ? 'ready' : 'back'); };
  /* οι γραμμές που δείχνει το «Ιστορικό»: ό,τι καταγράφηκε, με τη σειρά· βήματα που έγιναν πριν από το ιστορικό «χωρίς καταγραφή»·
     όσα δεν έγιναν ακόμα «όχι ακόμα». Για παλιές παραγγελίες η καταχώρηση βγαίνει από το ts (γράφεται από την πρώτη μέρα). */
  function history(o) {
    const L = (Array.isArray(o.log) ? o.log : []).filter((e) => e && EV[e.ev]).map((e) => Object.assign({ t: EV[e.ev] }, e)), s = status(o), has = (ev) => L.some((e) => e.ev === ev);
    if (!has('new')) L.unshift(o.ts ? { ev: 'new', t: EV.new, at: o.ts } : { ev: 'new', t: EV.new, none: true });
    if (s !== 'draft' && !has('ready')) L.splice(1, 0, { ev: 'ready', t: EV.ready, none: true });
    if (s === 'locked' && !has('locked')) L.push({ ev: 'locked', t: EV.locked, none: true });
    if (s === 'draft') L.push({ ev: 'ready', t: EV.ready, wait: true });
    if (s !== 'locked') L.push({ ev: 'locked', t: EV.locked, wait: true });
    return L;
  }

  const ALIAS = { βαφη: ['topchic', 'tc'], βαφες: ['topchic', 'tc'], βαφειο: ['δοχειο', 'topchic'], ρεφλε: ['colorance', 'col'], ντεκαπαζ: ['silklift', 'ld'], ξανοιγμα: ['silklift', 'ld'], πλεξ: ['bond'], οξυζενε: ['developer', 'lotion', 'dev', 'οξυζενε'], οξυζεναι: ['developer', 'lotion', 'dev'], σαμπουαν: ['sh', 'shampoo'], μασκα: ['mask', 'trt'], λακ: ['lacquer', 'spray'], ζελε: ['gel'], κερι: ['wax', 'pomade'], ποδια: ['ποδια', 'apron', 'cape'], σωληναριο: ['60ml', 'tb'], δοχειο: ['δοχειο', 'can', '250ml'], λιτρο: ['1l', '1000ml', '1lt'], zero: ['zero'], glosstones: ['gloss'] };
  const tok = (s) => nn(s).replace(/[()/,+&]/g, ' ').split(/\s+/).filter(Boolean);
  const hayC = new WeakMap();
  const hay = (x) => { let h = hayC.get(x); if (!h) { h = tok(x[1] + ' ' + x[0] + ' ' + x[3] + ' ' + x[2]); hayC.set(x, h); } return h; };

  /* Είδος: [κωδικός, περιγραφή, κατηγορία, υποομάδα, τιμή, δώρο(1/0), στοκ, δεσμευμένα, αναμενόμενα] — τα τρία τελευταία
     έρχονται από το «Ευρετήριο Ειδών» του orders (της τελευταίας ενημέρωσης· λείπουν σε παλιούς καταλόγους).
     Ο κατάλογος μπορεί να είναι χωρισμένος σε εγγραφές ανά μάρκα (ocat/*)· ενώνεται εδώ μία φορά και ξανά μόνο όταν αλλάξει. */
  let cat = null, codeIx = null; S.on('ocat', () => { cat = null; codeIx = null; });
  const items = () => cat || (cat = Object.keys(S.all('ocat')).sort().flatMap((k) => S.all('ocat')[k].it || []));
  const byCode = (code) => { if (!codeIx) { codeIx = {}; items().forEach((x) => { codeIx[x[0]] = x; }); } return codeIx[code] || null; };
  const cats = () => { const have = new Set(items().map((x) => x[2]).filter(Boolean));   // είδη χωρίς κατηγορία (γραφικά, καθαριστικά του γραφείου) δεν φαίνονται, όπως στο orders
    return CATS.filter((k) => have.has(k)).concat([...have].filter((k) => !CATS.includes(k)).sort(cmp)); };
  const subs = (k) => [...new Set(items().filter((x) => x[2] === k).map((x) => x[3]))].sort(cmp);
  const inSub = (k, y) => items().filter((x) => x[2] === k && x[3] === y).sort((a, b) => cmp(a[1], b[1]));
  const stock = (x) => (x && x[6] != null ? { st: +x[6] || 0, res: +x[7] || 0, exp: +x[8] || 0, av: (+x[6] || 0) - (+x[7] || 0) } : null);

  function search(q, K, Y, lim) {
    const qs = tok(q); let L = items(); if (K) L = L.filter((x) => x[2] === K); if (Y) L = L.filter((x) => x[3] === Y);
    if (!qs.length) return (K || Y) ? L.slice(0, lim || 200) : [];
    const out = [];
    for (const x of L) { const H = hay(x); let ok = true, sc = 0;
      for (const t of qs) { const alts = ALIAS[t] || [t]; let m = false;
        for (const a of alts) { if (H.some((w) => w === a)) { m = true; sc += 2; break; } if (!ALIAS[t] && H.some((w) => w.startsWith(a))) { m = true; sc += 1; break; } }
        if (!m) { ok = false; break; } }
      if (ok) { if (/ΣΩΛΗΝΑΡΙΟ|ΔΟΧΕΙΟ|COLORANCE BOTTLE/.test(x[3])) sc += 0.5; if (x[5]) sc -= 0.6; out.push([sc, x]); } }
    out.sort((a, b) => b[0] - a[0] || a[1][1].localeCompare(b[1][1])); return out.slice(0, lim || 40).map((a) => a[1]);
  }

  /* Αγορές πελάτη: τεμάχια πέρσι (M.was: ίδια περίοδο, ή όλο το πέρσι στην αρχή της χρονιάς) → φέτος, ανά είδος (όνομα όπως στο orders). */
  const key = (n) => nn(n).replace(/\s+/g, ' ');
  const histC = {}; ['items', 'cats'].forEach((c) => S.on(c, () => { for (const k in histC) delete histC[k]; pop = null; }));
  const hist = (cid) => { if (!cid) return {}; if (histC[cid]) return histC[cid]; const m = {};
    M.items(cid).forEach((x) => { const qp = M.was(x), qc = +x.qc || 0; if (qp || qc) m[key(x.n)] = { qp, qc, gone: M.gone(x) }; });
    return (histC[cid] = m); };
  const histOf = (cid, x) => hist(cid)[key(x[1])] || null;
  /* Δημοφιλή: τα 30 είδη που παίρνουν οι περισσότεροι πελάτες του πωλητή (πέρσι ή φέτος). Σημειώνονται μέσα στη λίστα· η σειρά δεν αλλάζει. */
  let pop = null; const POP_N = 30;
  const popular = () => { if (pop) return pop; const m = {}, L = M.live();
    L.forEach((c) => { Object.keys(hist(c.i)).forEach((k) => { const t = m[k] || (m[k] = { n: 0, qc: 0 }); t.n++; t.qc += hist(c.i)[k].qc; }); });
    const top = Object.entries(m).filter(([, t]) => t.n > 1).sort((a, b) => b[1].n - a[1].n || b[1].qc - a[1].qc).slice(0, POP_N);
    pop = { of: L.length, by: Object.fromEntries(top) }; return pop; };
  const popOf = (x) => { const p = popular(), t = p.by[key(x[1])]; return t ? { n: t.n, of: p.of } : null; };

  /* Γραμμή: {c κωδικός, n περιγραφή, k κατηγορία, g υποομάδα, p τιμή, q ποσότητα, gf δώρα, d έκπτωση %}. Τα δώρα δεν χρεώνονται. */
  const lineFrom = (x, q, gf) => ({ c: x[0], n: x[1], k: x[2], g: x[3], p: +x[4] || 0, q: q == null ? 1 : q, gf: gf || 0, d: 0 });
  const lineNet = (l) => (+l.q || 0) * (+l.p || 0) * (1 - (+l.d || 0) / 100);
  /* ΦΠΑ % της παραγγελίας (28/12/2026): του πελάτη, τη μέρα της παραγγελίας (js/vat.js)· από την ολοκλήρωση κρατά το δικό της (o.vat,
     setSt), για να μην αλλάξει αν αλλάξει μετά ο πελάτης. Μόνο για να φαίνεται το σύνολο· το τιμολόγιο το βγάζει το λογιστήριο. */
  const rate = (o) => (status(o) !== 'draft' && o.vat != null ? +o.vat : PL.vat.of(M.byId(o.cid), o.date).r);
  const sums = (o) => { const r = rate(o); let q = 0, g = 0, n = 0, dv = 0; (o.lines || []).forEach((l) => { q += +l.q || 0; g += +l.gf || 0; n += lineNet(l); dv += (+l.q || 0) * (+l.p || 0) * (+l.d || 0) / 100; });
    n = r2(n); return { q, g, n, dv: r2(dv), v: r2(n * r / 100), t: r2(n * (1 + r / 100)) }; };
  const catOf = (l) => l.k || ((byCode(l.c) || [])[2]) || '';
  const sortLines = (L) => { const ci = (k) => { const i = CATS.indexOf(k); return i < 0 ? 99 : i; };
    return [...(L || [])].sort((a, b) => ci(catOf(a)) - ci(catOf(b)) || cmp(catOf(a), catOf(b)) || cmp(a.g || '', b.g || '') || cmp(a.n || '', b.n || '')); };

  /* Έγκριση εταιρείας: όταν ο πελάτης έχει υπέρβαση ή διαμαρτυρημένα. Χωρίς τσεκ ΚΑΙ αιτιολογία δεν αποθηκεύεται ούτε ολοκληρώνεται. */
  const fin = (cid) => { const v = (k) => +M.bal.v(cid, k) || 0; return { amount: v('amount'), over: v('over'), warn: v('warn'), bounced: v('bounced') }; };
  const needAppr = (cid) => { if (!cid) return false; const f = fin(cid); return f.over > 0 || f.bounced > 0; };
  const apprOk = (o) => !needAppr(o.cid) || (!!o.appr && !!String(o.why || '').trim());

  /* Κείμενο για το orders: με τη σειρά που τα περνάει ο πωλητής στο παράθυρο «Είδη» (Κατηγορία › Υποομάδα). */
  function toText(o) {
    const c = M.byId(o.cid) || {}, s = sums(o), g = {};
    sortLines(o.lines).forEach((l) => { const k = catOf(l) + ' › ' + (l.g || ''); (g[k] = g[k] || []).push(`  ${l.c}  ${l.n}  ×${+l.q || 0}${+l.gf ? '  +' + l.gf + ' δώρα' : ''}${+l.d ? '  έκπτ. ' + l.d + '%' : ''}`); });
    return `Πελάτης: ${c.code || o.code || ''} | ${c.name || o.name || ''}\nΗμερ/νία: ${u.fd(o.date)} · Είδος: ${o.sal} · Πληρωμή: ${o.pay} · Καμπάνια: ${o.camp}` +
      (o.note ? '\nΠαρατηρήσεις: ' + o.note : '') + (o.appr ? '\nΈγκριση εταιρείας: ΝΑΙ — ' + (o.why || '') : '') +
      '\n\n' + (Object.entries(g).map(([k, v]) => k + '\n' + v.join('\n')).join('\n') || '—') +
      `\n\nΚαθαρή αξία ${u.money(s.n)}${s.dv ? ' (έκπτωση ' + u.money(s.dv) + ')' : ''} · ΦΠΑ ${rate(o)}% ${u.money(s.v)} · Σύνολο ${u.money(s.t)}`;
  }

  /* Νέα παραγγελία: γράφεται στη βάση ΜΟΝΟ όταν ο πωλητής πατήσει «Αποθήκευση παραγγελίας». */
  const blank = (cid) => ({ cid: cid || '', date: u.today(), sal: DEF.sal, pay: DEF.pay, camp: DEF.camp, note: '', appr: false, why: '', lines: [], st: 'draft' });
  async function create(o) {
    const c = M.byId(o.cid); if (!c) throw new Error('Δεν βρέθηκε ο πελάτης');
    const id = 'o' + Date.now() + Math.floor(Math.random() * 100);
    const ts = new Date().toISOString(), d = Object.assign({}, o, { date: dated(o.date), code: c.code || '', name: c.name, ts, log: [{ ev: 'new', at: ts, by: myName() }] });
    await db().set('orders/' + id, d); return id;
  }
  /* «Παραγγελία» για πελάτη (καρτέλα, φύλλο επίσκεψης, συμφωνία, αγορές): αν έχει ήδη μία ΣΕ ΕΞΕΛΙΞΗ, ρωτά αν θα ανοίξει αυτή. */
  async function openFor(cid) {
    const c = M.byId(cid) || {}, ex = Object.entries(S.all('orders')).find(([, o]) => o.cid === cid && status(o) === 'draft');
    if (ex && await PL.dlg.confirm('Υπάρχει ήδη παραγγελία ΣΕ ΕΞΕΛΙΞΗ για «' + c.name + '». Να ανοίξει αυτή;', 'Ναι, άνοιξέ τη', 'Όχι, νέα παραγγελία')) { PL.nav.push('order', { id: ex[0] }); return; }
    PL.nav.push('order', { cid });
  }
  PL.orders = { CATS, SAL, PAY, ST, status, badge, EV, LOG_FROM, setSt, history, items, byCode, cats, subs, inSub, stock, search, hist, histOf, popOf, lineFrom, lineNet, rate, sums, sortLines, catOf, fin, needAppr, apprOk, toText, blank, dated, create, openFor };
})();
