/* «Εισαγωγή αντιγράφου» (απόφαση Πασχάλη 24/12/2026): ο διαχειριστής βάζει στον λογαριασμό ενός χρήστη το αρχείο που βγάζει το
   Sales 2.0 (⚙️ Ρυθμίσεις → Λήψη αντιγράφου). Μόνο όταν το προσφέρει ο server (PL.adapter.org.importBackup, βάση Supabase) και μόνο
   ο διαχειριστής (το ελέγχει και η βάση, import_backup).
   Διάλεξε αρχείο → η βάση λέει τι είναι νέο / ίδιο / διαφέρει, χωρίς να γράψει → «Εισαγωγή» → όλα ή τίποτα.
   Ό,τι υπάρχει ήδη και διαφέρει μένει όπως είναι, εκτός αν τικάρει «Αντικατάσταση».
   Το ίδιο κουμπί δέχεται και την ΕΝΗΜΕΡΩΣΗ ΑΠΟ ΤΟ ORDERS (sales2-enimerosi-…, 24/12): το καταλαβαίνει μόνο του, αντικαθιστά πάντα και
   γράφει μόνο νούμερα (PL.dataio.UPD_COLS)· αρχείο με οτιδήποτε άλλο απορρίπτεται ολόκληρο. Θέλει να έχει περάσει πρώτα το αντίγραφο.
   Πρώτη ενημέρωση μιας νέας χρονιάς: η βάση φυλάει πρώτα την παλιά (js/year.js) και λέει ποια (closing)· φαίνεται πριν από την εισαγωγή.
   Καλείται: PL.teamImport(θέση, χρήστης) από την καρτέλα «Λογαριασμός» του χρήστη. Η μορφή των αρχείων: PL.dataio.readFile. */
(function () {
  const PL = window.PL, O = PL && PL.adapter && PL.adapter.org; if (!O || !O.importBackup) return;
  const u = PL.u, esc = u.esc;
  const LBL = { clients: 'Πελάτες', prospects: 'Προσωρινοί πελάτες', notes: 'Σημειώσεις', visits: 'Επισκέψεις', tasks: 'Εκκρεμότητες', plans: 'Προγράμματα', orders: 'Παραγγελίες',
    balances: 'Υπόλοιπα', items: 'Αγορές ανά είδος', deals: 'Συμφωνίες', seminars: 'Σεμινάρια', campaigns: 'Καμπάνιες', tech: 'Χρειάζονται τεχνικό', cats: 'Κατηγορίες', brands: 'Μάρκες', flash: 'FLASH', ocat: 'Κατάλογος ειδών (κοινός)' };

  PL.teamImport = function (slot, x) {
    if (!slot || !O.canImport(x)) return;
    let docs = null, info = null, closing = 0;   // closing: η χρονιά που θα κλείσει με αυτό το αρχείο
    /* η απάντηση της βάσης: πόσες εγγραφές ανά συλλογή */
    const ask = async (L, run, over) => { const r = Object.assign({}, await O.importBackup(x.id, L, run, over)); closing = r.closing || 0; delete r.closing; return r; };
    slot.innerHTML = `<section class="tmacc"><h3>Εισαγωγή αντιγράφου ή ενημέρωσης</h3>` +
      `<p class="mu">Βάζει στον χρήστη <b>${esc(x.name)}</b> τα στοιχεία από αντίγραφο του Sales 2.0 (⚙️ Ρυθμίσεις → Λήψη αντιγράφου) ή τα νούμερα από αρχείο ενημέρωσης του orders. Πρώτα βλέπεις τι θα γραφτεί.</p>` +
      `<p class="tmaccb"><button type="button" data-imp="pick">Διάλεξε αρχείο</button></p><input type="file" accept=".json,application/json" hidden><div class="tmimp" aria-live="polite"></div></section>`;
    const file = slot.querySelector('input[type=file]'), out = slot.querySelector('.tmimp');
    const fail = (e) => { out.innerHTML = `<p class="dn">${esc((e && e.message) || 'Κάτι πήγε στραβά. Δεν γράφτηκε τίποτα.')}</p>`; };
    const sum = (C, k) => Object.values(C).reduce((a, z) => a + (z[k] || 0), 0);
    const preview = (C) => {
      const L = Object.keys(LBL).filter((k) => C[k]), rest = Object.keys(C).filter((k) => !LBL[k]);
      const row = (t, z) => `<tr><td>${t}</td><td>${z.new || '–'}</td><td>${z.same || '–'}</td><td>${z.diff || '–'}</td></tr>`;
      const other = rest.reduce((a, k) => ({ new: a.new + C[k].new, same: a.same + C[k].same, diff: a.diff + C[k].diff }), { new: 0, same: 0, diff: 0 });
      const nw = sum(C, 'new'), df = sum(C, 'diff');
      out.innerHTML = `<p><b>${info.upd ? 'Ενημέρωση από το orders' : 'Αντίγραφο'} ${esc(info.date ? PL.u.fd(info.date) : '')}</b></p>` +
        `<table class="tmimpt"><thead><tr><th></th><th>Νέα</th><th>Ίδια</th><th>${info.upd ? 'Αλλάζουν' : 'Διαφέρουν'}</th></tr></thead><tbody>${L.map((k) => row(LBL[k], C[k])).join('')}${rest.length ? row('Υπόλοιπα στοιχεία', other) : ''}</tbody></table>` +
        PL.dataio.closingNote(closing) +
        (info.upd ? '<p class="mu">Αλλάζουν μόνο τα νούμερα. Σημειώσεις, επισκέψεις και προγράμματα μένουν όπως είναι.</p>' : df ? `<label class="tmck"><input type="checkbox" id="tmimpo"> Αντικατάσταση όσων διαφέρουν (${df}) με του αρχείου</label><p class="mu">Χωρίς το τικ μένουν όπως είναι στην εφαρμογή.</p>` : '') +
        (nw || df ? '<p class="tmaccb"><button type="button" class="pri" data-imp="go">Εισαγωγή</button><button type="button" data-imp="x">Άκυρο</button></p>' : '<p>✓ Υπάρχουν ήδη όλα. Δεν χρειάζεται εισαγωγή.</p>');
    };
    file.onchange = async () => {
      const f = file.files && file.files[0]; file.value = ''; docs = null; if (!f) return;
      out.innerHTML = '<p class="mu">Διαβάζω το αρχείο…</p>';
      try { info = PL.dataio.readFile(await f.text()); const C = await ask(info.docs, false, !!info.upd);
        /* νούμερα χωρίς πελάτες δεν έχουν νόημα: πρώτα το αντίγραφο, μετά οι ενημερώσεις */
        if (info.upd && !['items', 'balances'].some((k) => C[k] && C[k].same + C[k].diff)) throw { message: `Ο χρήστης ${x.name} δεν έχει κανέναν από τους πελάτες του αρχείου. Πέρασε πρώτα το αντίγραφό του. Δεν γράφτηκε τίποτα.` };
        docs = info.docs; preview(C); } catch (e) { fail(e); }
    };
    slot.onclick = async (ev) => {
      const b = ev.target.closest('[data-imp]'); if (!b) return;
      if (b.dataset.imp === 'pick') { file.click(); return; }
      if (b.dataset.imp === 'x') { docs = null; out.innerHTML = ''; return; }
      if (!docs) return;
      const o = out.querySelector('#tmimpo'), over = !!info.upd || !!(o && o.checked);
      if (!(await PL.dlg.confirm(`${info.upd ? 'Ενημέρωση ' + (info.date ? PL.u.fd(info.date) + ' ' : '') : 'Εισαγωγή '}στον χρήστη ${x.name};` + (info.upd ? '\nΘα αλλάξουν μόνο τα νούμερα από το orders.' : over ? '\nΌσα διαφέρουν θα αντικατασταθούν με του αρχείου.' : ''), 'Ναι, εισαγωγή'))) return;
      out.innerHTML = '<p class="mu">Γράφω… Μην κλείσεις τη σελίδα.</p>';
      try {
        const C = await ask(docs, true, over); docs = null;
        out.innerHTML = `<p class="up"><b>✓ Έγινε.</b> Γράφτηκαν: ${u.many(sum(C, 'new') + (over ? sum(C, 'diff') : 0), 'εγγραφή', 'εγγραφές')}${C.clients ? ', ' + u.custs(C.clients.new) : ''}.</p><p class="mu">Ο χρήστης τα βλέπει μόλις ανοίξει την εφαρμογή.</p>`;
      } catch (e) { fail(e); }
    };
  };
})();
