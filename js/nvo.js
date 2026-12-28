/* Ανοιχτό πρόγραμμα με ένα πάτημα από κάθε σελίδα (απόφαση Πασχάλη 28/12/2026· ως τότε στρογγυλό κουμπί «0/4» πάνω από τη σελίδα).
   Κινητό: το τελευταίο κουμπί της κάτω μπάρας, «Πρόγραμμα» (core.js, PL.bar.live)· όσο υπάρχει ανοιχτό πρόγραμμα γεμίζει χρώμα, γράφει
   πόλη και πρόοδο και ανοίγει κατευθείαν αυτό. Μεγάλη οθόνη: κάρτα (#nvo) κάτω από την πλαϊνή μπάρα.
   Με πολλά ανοιχτά, «τρέχον» είναι όποιο άνοιξες τελευταίο σε αυτή τη συσκευή. Τα υπόλοιπα (PL.nvo.list): «N ανοιχτά ▾» μέσα στο
   πρόγραμμα, παρατεταμένο πάτημα στο κουμπί, ή ο αριθμός στην κάρτα της μεγάλης οθόνης. */
(function () {
  const PL = window.PL, S = PL.store, M = PL.model, esc = PL.u.esc, KEY = 'pl.plan';
  const CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M16 3v4M8 3v4M4 11h16"/><path d="M9 15.5l2 2 4-4"/></svg>';
  /* όνομα για το κουμπί: η πρώτη πόλη (ή περιοχή της Θεσσαλονίκης) και «+N» για τις υπόλοιπες· οι δύο μακριές πόλεις με τη γνωστή συντομογραφία */
  const AB = { 'ΘΕΣΣΑΛΟΝΙΚΗ': 'ΘΕΣ/ΝΙΚΗ', 'ΑΛΕΞΑΝΔΡΟΥΠΟΛΗ': 'ΑΛΕΞ/ΠΟΛΗ' };
  const short = (p) => { const k = [...PL.plans.selOf(p)].map((x) => x.split('|').pop()); return (AB[k[0]] || k[0] || 'Πρόγραμμα') + (k.length > 1 ? ' +' + (k.length - 1) : ''); };
  const open = () => (S.loaded('plans') ? PL.plans.activeList() : []);
  const info = ([id, p]) => { const st = p.stops || [], nx = st.find((s) => !s.done), c = nx && M.byId(nx.id);
    return { id, name: PL.plans.planName(p), short: short(p), d: st.filter((s) => s.done).length, n: st.length, next: c ? c.name : '' }; };
  const last = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const current = () => { const L = open(), k = last(), x = L.find(([id]) => id === k) || L[0]; return x ? info(x) : null; };
  const go = (id) => PL.nav.swap('planview', { id });
  /* πρόοδος σε δαχτυλίδι (r=16 → περίμετρος 100,5) */
  const ring = (x) => `<span class="nvr"><svg viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="16"/>${x.d ? `<circle class="p" cx="19" cy="19" r="16" stroke-dasharray="${(100.5 * x.d / x.n).toFixed(1)} 101"/>` : ''}</svg>${CAL}</span>`;

  PL.nvo = {
    count: () => open().length,
    list() {
      const c = current();
      PL.menu.open('Ανοιχτά προγράμματα', open().map(info).map((x) => ({ e: ring(x), label: `${esc(x.name)} <em>${x.d}/${x.n}</em>${x.id === c.id ? ' ✓' : ''}`, d: x.next ? 'Επόμενος: ' + esc(x.next) : '', fn: () => go(x.id) }))
        .concat({ e: '＋', label: 'Νέο πρόγραμμα ημέρας', fn: () => PL.nav.push('dayplan') }));
    },
  };

  const box = document.createElement('div');
  box.id = 'nvo'; box.hidden = true;
  box.innerHTML = '<button data-nv="go"></button><button data-nv="list" aria-label="Όλα τα ανοιχτά προγράμματα"></button>';
  document.body.appendChild(box);
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-nv]'), c = current(); if (b && b.dataset.nv === 'list') PL.nvo.list(); else if (b && c) go(c.id); });

  function paint() {
    const c = current(), n = open().length, wide = PL.WIDE.matches, say = c ? `Ανοιχτό πρόγραμμα ${c.name}, ${c.d} από ${c.n}` : '', at = PL.nav.current();
    const inside = !!c && !!at && at.id === 'planview' && at.params.id === c.id;
    /* κινητό: μέσα στο ίδιο το πρόγραμμα, το κουμπί βγάζει τα υπόλοιπα ανοιχτά */
    PL.bar.live('plan', c && !wide ? { label: c.short, badge: c.d + '/' + c.n, aria: say, tap: () => { if (!inside) go(c.id); else if (n > 1) PL.nvo.list(); } } : null);
    /* στο Ημερολόγιο τη θέση της την παίρνει το + (νέα εκκρεμότητα, js/pages/tasks.js) */
    const on = !!c && wide && !PL.nav.trail().includes('tasks') && !document.querySelector('#nav.off');
    box.hidden = !on; document.body.classList.toggle('hasnvo', !!c && wide);
    if (!on) return;
    const [m, k] = box.children;
    m.setAttribute('aria-label', say); m.innerHTML = `${ring(c)}<b>${esc(c.short)}</b><em>${c.d}/${c.n}</em>`; PL.u.fit(m.children[1]);
    k.hidden = n < 2; k.innerHTML = n + ' <span aria-hidden="true">▾</span>';
  }
  /* ενημερώνεται μόνο όταν αλλάζει σελίδα/μπάρα ή τα προγράμματα (όχι με χρονόμετρο) */
  PL.bus.on('bar', paint);
  PL.bus.on('page', () => { const at = PL.nav.current(); if (at.id === 'planview' && at.params.id) { try { localStorage.setItem(KEY, at.params.id); } catch (e) { /* χωρίς μνήμη: τρέχον = το πιο πρόσφατο */ } paint(); } });
  PL.longPress(document.getElementById('nav'), '.nb.go', () => PL.nvo.list());
  S.use('plans'); S.on('plans', paint);
})();
