/* ΦΠΑ ΑΠΟ ΤΟΝ Τ.Κ. (απόφαση Πασχάλη 28/12/2026) — το ΕΝΑ σημείο που ξέρει ποσοστά. Το ρωτούν: παραγγελίες (js/orders/catalog.js),
   καρτέλα πελάτη (js/pages/client.js), «Στοιχεία πελατών» και «ΦΠΑ ανά περιοχή» (lab/team/clients.js).
   Πίνακας: {from: ισχύει από, src: πηγή, base: ποσοστό όπου δεν πιάνει περιοχή, zones: [{n: όνομα, z: Τ.Κ., r: ποσοστό}]}.
   Ο αρχικός (DEF) είναι εδώ: ΑΑΔΕ Ε.2113/2025, 24 νησιά στο 17% από 01/01/2026. Η εγκύκλιος γράφει ονόματα νησιών, όχι Τ.Κ.· την
   αντιστοίχιση την κάναμε εμείς (68002 μόνο η Σαμοθράκη, η Ρόδος μένει στο βασικό). Αν τον αλλάξει ο διαχειριστής, ισχύουν οι δικοί του:
   κοινό έγγραφο vat/all = {v: [πίνακες με σειρά ημερομηνίας]}, ώστε νέος νόμος να μπαίνει από πριν και να αρχίζει τη μέρα του.
   Τ.Κ. περιοχής: αρχή («81» = όλοι οι 81xxx) ή ολόκληρος, με κόμμα, και «εκτός» με διαστήματα: «85 εκτός 85100-85109, 85131-85133».
   Πελάτης με ποσοστό με το χέρι (vat στα στοιχεία του) δεν κοιτά τον Τ.Κ. */
(function () {
  const PL = window.PL, S = PL.store;
  const DEF = { from: '2026-01-01', src: 'ΑΑΔΕ Ε.2113/2025', base: 24, zones: [
    { n: 'Λέσβος, Λήμνος, Άγ. Ευστράτιος', z: '81', r: 17 },
    { n: 'Χίος, Οινούσσες, Ψαρά', z: '82', r: 17 },
    { n: 'Σάμος, Ικαρία, Φούρνοι', z: '83', r: 17 },
    { n: 'Σαμοθράκη', z: '68002', r: 17 },
    { n: 'Δωδεκάνησα εκτός Ρόδου', z: '85 εκτός 85100-85109, 85131-85133', r: 17 },
  ] };
  const list = () => ((S.get('vat', 'all') || {}).v || [DEF]);
  /* ο πίνακας που ισχύει μια μέρα ('ΕΕΕΕ-ΜΜ-ΗΗ', αλλιώς σήμερα) */
  const table = (d) => { const L = list(), t = d || PL.u.today(); return L.filter((x) => x.from <= t).pop() || L[0]; };
  /* «81, 68002» ή «85100-85109» → [[από, έως]]· null = δεν διαβάζεται */
  const parts = (s) => { const L = String(s || '').split(',').map((x) => x.replace(/\s/g, '')).filter(Boolean); if (!L.every((x) => /^\d{1,5}(-\d{1,5})?$/.test(x))) return null;
    return L.map((x) => { const [a, b] = x.split('-'); return [a.padEnd(5, '0'), (b || a).padEnd(5, '9')]; }); };
  const rules = {};   // κείμενο Τ.Κ. → συνάρτηση (μία φορά το καθένα)
  const rule = (z) => { if (z in rules) return rules[z]; const [yes, no] = String(z || '').split(/εκτ[όο]ς/i).map(parts), hit = (L, x) => L.some(([a, b]) => x >= a && x <= b);
    return (rules[z] = yes && yes.length && no !== null ? (x) => hit(yes, x) && !hit(no || [], x) : null); };
  const zip = (c) => { const z = String((c && c.zip) || '').replace(/\D/g, ''); return z.length === 5 ? z : ''; };

  PL.vat = {
    DEF, list, table, zip,
    valid: (z) => !!rule(z),
    /* για έναν πελάτη μια μέρα (ή με άλλον πίνακα, t0): r = το ποσοστό του · auto = αυτό που βγάζει ο Τ.Κ. · zone = η περιοχή ('' = παντού
       αλλού) · hand = μπήκε με το χέρι */
    of(c, d, t0) {
      const t = t0 || table(d), z = zip(c), k = z && t.zones.find((x) => { const f = rule(x.z); return f && f(z); }), auto = k ? +k.r : +t.base, hand = !!c && c.vat != null && c.vat !== '';
      return { r: hand ? +c.vat : auto, auto, zone: k ? k.n : '', hand };
    },
    /* ποιοι θέλουν έλεγχο: χωρίς σωστό Τ.Κ., ή με άλλο ποσοστό από τους υπόλοιπους της πόλης τους (όπου 3+ πελάτες και οι 8 στους 10 έχουν
       το ίδιο), δηλαδή λάθος Τ.Κ. που αλλάζει το ΦΠΑ. Όποιος έχει ποσοστό με το χέρι δεν χρειάζεται. Παίρνει [{c: πελάτης, …}] και δίνει
       όσους πιάνει, με το why. */
    check(L) {
      const by = {}, auto = (c) => PL.vat.of(c).auto;
      L.forEach(({ c }) => { if (!zip(c) || !c.city) return; const m = (by[c.city] = by[c.city] || { n: 0, r: {} }), r = PL.vat.of(c).r; m.n++; m.r[r] = (m.r[r] || 0) + 1; });
      const most = (k) => { const m = by[k]; if (!m || m.n < 3) return null; const [r, n] = Object.entries(m.r).sort((a, b) => b[1] - a[1])[0]; return n / m.n >= 0.8 ? +r : null; };
      return L.filter(({ c }) => !PL.vat.of(c).hand).map((x) => { const c = x.c, m = most(c.city);
        return Object.assign({}, x, { why: !c.zip ? 'Δεν έχει Τ.Κ.' : !zip(c) ? 'Ο Τ.Κ. δεν έχει 5 ψηφία' : m !== null && m !== auto(c) ? `Οι άλλοι εκεί έχουν ΦΠΑ ${m}%, δες τον Τ.Κ.` : '' }); }).filter((x) => x.why);
    },
  };
  /* τον αλλαγμένο πίνακα τον δίνει ο server· μόνο με χρήστες (Sales 2.0: ο αρχικός) */
  PL.bus.on('started', () => { if (PL.adapter.org) S.use('vat'); });
})();
