/* «Ιστορικό αλλαγών» (απόφαση 18/11/2026, Β9· με αναίρεση 29/11, αναζήτηση στη βάση 30/12): ποιος άλλαξε τι και πότε, για όποιον έχει το
   δικαίωμα «Ιστορικό αλλαγών» και μόνο για όσους βλέπει. Τα γράφει ο server (στη βάση: triggers → doc_history και audit· στο demo:
   lab/team/session.js) και τα δίνει το PL.adapter.org.history:
   - people() → [{id, name}] για το φίλτρο
   - list({user, q, cols, upto, lim}) → οι πιο πρόσφατες lim γραμμές (πριν από το upto): {id, at, till, n: συνεχόμενες αλλαγές σε μία γραμμή, many: εγγραφές
     μιας μαζικής αλλαγής, kind: doc ή ένα από τα KIND, op: new|edit|del|undo, path, user, owner, by_name, name: πελάτης ή τίτλος, info, undo, undone}.
     q = λέξη, cols = οι συλλογές και τα είδη που τα ονόματά τους (COLS, KIND εδώ) ταιριάζουν στη λέξη.
   - undo(id, force) → γυρνά πίσω την αλλαγή (και γράφεται κι αυτό).
   Εμφάνιση: lab/history/history.css (+ team.css, usage.css). */
(function () {
  const PL = window.PL, O = PL.adapter.org, me = O && O.me;
  if (!me) return;
  const u = PL.u, esc = u.esc, LIM = 200;
  const OP = { new: ['νέο', 'up'], edit: ['αλλαγή', ''], del: ['διαγραφή', 'dn'], undo: ['αναίρεση', ''] };
  const COLS = Object.assign({}, PL.usage && PL.usage.ACT, { clients: 'Πελάτης', balances: 'Υπόλοιπο', balnotes: 'Σημείωση υπολοίπου', deals: 'Συμφωνίες', dealmsg: 'Μήνυμα συμφωνίας', extra: 'Λιανικές',
    month: 'Πρόγραμμα μήνα', pdrafts: 'Πρόχειρο πρόγραμμα', route: 'Σειρά διαδρομής', manual: 'Μπαίνει στα προγράμματα', zskip: 'Αφαίρεση από πρόγραμμα', wish: 'Ευχές γιορτής', settings: 'Ρυθμίσεις', trash: 'Κάδος' });
  const KIND = { seminar: 'Σεμινάριο', treq: 'Αίτημα τεχνικού', user: 'Χρήστης', rperms: 'Δικαιώματα ρόλων', vat: 'ΦΠΑ ανά περιοχή', import: 'Εισαγωγή από αρχείο', acct: 'Λογαριασμός' };
  const ACCT = { temp: 'νέος προσωρινός κωδικός', unlock: 'ξεκλείδωμα', signout: 'έξοδος από όλες τις συσκευές' };
  const time = (t) => { const d = new Date(t); return u.pad(d.getHours()) + ':' + u.pad(d.getMinutes()); };
  /* τι άλλαξε, με λόγια: «Σημειώσεις · ΧΡΙΣΤΟΔΟΥΛΟΥ ΜΑΡΙΑ», «Μαζική αλλαγή · 62 εγγραφές» */
  function what(r) {
    if (r.many > 1) return 'Μαζική αλλαγή · ' + u.many(r.many, 'εγγραφή', 'εγγραφές');
    const x = r.info || {}, col = String(r.path || '').split('/')[0];
    return [r.kind === 'doc' ? COLS[col] || col : KIND[r.kind] || r.kind, r.name,
      r.kind === 'acct' ? ACCT[x.act] : r.kind === 'import' ? u.many(x.n || 0, 'εγγραφή', 'εγγραφές') : x.was && x.now && x.was !== x.now ? 'email: ' + x.was + ' → ' + x.now : ''].filter(Boolean).join(' · ');
  }
  /* μικρά γράμματα: ποιου είναι, ποιος το έκανε, πόσες αλλαγές μαζί */
  const under = (r) => [r.owner, r.by_name && r.by_name !== r.owner ? 'από ' + r.by_name : '', r.n > 1 ? r.n + ' αλλαγές ως τις ' + time(r.till) : ''].filter(Boolean).join(' · ');
  const matching = (q) => Object.entries(COLS).concat(Object.entries(KIND)).filter(([, t]) => u.nn(t).includes(q)).map(([k]) => k);

  PL.register('history', {
    title: 'Ιστορικό αλλαγών',
    render(el) {
      el.classList.add('tmpage');
      if (PL.perm('his') < 1 || !O.history) { el.innerHTML = '<h2>Χωρίς πρόσβαση</h2><p class="mu">Το ιστορικό αλλαγών το βλέπει όποιος έχει το δικαίωμα «Ιστορικό αλλαγών».</p>'; return; }
      const P = O.history.people().sort((a, b) => a.name.localeCompare(b.name, 'el')), st = { user: '', q: '' };
      let L = null, more = false, err = '', ask = 0;   // ask: μετρά μόνο η απάντηση στην τελευταία αναζήτηση
      el.innerHTML = `<div class="tmhead"><h2>Ιστορικό αλλαγών</h2><p class="mu">Ποιος άλλαξε τι και πότε${O.db ? ' · τελευταίες 60 μέρες' : ' · οι τελευταίες 300'} · «Αναίρεση» γυρνά πίσω μία αλλαγή</p></div>` +
        `<div class="hisf"><select id="hisu" aria-label="Χρήστης"><option value="">Όλοι οι χρήστες</option>${P.map((x) => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select><input id="hisq" type="search" placeholder="Πελάτης, χρήστης, είδος…" aria-label="Αναζήτηση"></div><div id="hisl"></div>`;
      const box = el.querySelector('#hisl');
      const paint = () => {
        if (err) { box.innerHTML = `<p class="warn">${esc(err)}</p><button id="hisretry">Ξαναδοκίμασε</button>`; return; }
        if (!L) { box.innerHTML = '<p class="mu">Φορτώνω…</p>'; return; }
        if (!L.length) { box.innerHTML = `<p class="mu">${st.user || st.q ? 'Καμία αλλαγή με αυτά τα φίλτρα.' : 'Καμία αλλαγή ακόμα.'}</p>`; return; }
        let day = '';
        box.innerHTML = '<section class="tmcard">' + L.map((r) => {
          const d = new Date(r.at).toLocaleDateString('el-GR', { weekday: 'long', day: 'numeric', month: 'long' }), h = d !== day ? `<h4 class="hisd">${esc(d)}</h4>` : ''; day = d;
          return h + `<div class="hisr"><span class="hist">${esc(time(r.at))}</span><span class="hism"><b>${esc(what(r))}</b><small>${esc(under(r))}</small></span>` +
            `<span class="hiso ${(OP[r.op] || OP.edit)[1]}">${(OP[r.op] || OP.edit)[0]}</span>${r.undo ? `<button class="hisu" data-undo="${esc(r.id)}">Αναίρεση</button>` : r.undone ? '<span class="hisx">αναιρέθηκε</span>' : ''}</div>`;
        }).join('') + '</section>' + (more ? '<button class="tmmore" id="hismore">Παλιότερα ▾</button>' : '');
      };
      const load = async (older) => {
        const k = ++ask, q = u.nn(st.q); err = ''; if (!older) { L = null; paint(); }
        try {
          const R = await O.history.list({ user: st.user, q: q.length > 1 ? q : '', cols: q.length > 1 ? matching(q) : [], upto: older ? L[L.length - 1].at : '', lim: LIM });
          if (k !== ask) return; L = older ? L.concat(R) : R; more = R.length === LIM;
        } catch (e) { if (k !== ask) return; err = e.message || 'Δεν φόρτωσε το ιστορικό.'; }
        paint();
      };
      const search = u.calm(() => load(), 350);
      el.addEventListener('change', (ev) => { if (ev.target.id === 'hisu') { st.user = ev.target.value; load(); } });
      el.addEventListener('input', (ev) => { if (ev.target.id === 'hisq') { st.q = ev.target.value; search(); } });
      el.addEventListener('click', async (ev) => {
        if (ev.target.closest('#hisretry')) { load(); return; }
        const m = ev.target.closest('#hismore'); if (m) { m.disabled = true; load(true); return; }
        const b = ev.target.closest('[data-undo]'), r = b && L && L.find((z) => String(z.id) === b.dataset.undo); if (!r) return;
        const all = r.n > 1 ? `\nΕίναι ${r.n} αλλαγές μαζί (${time(r.at)}–${time(r.till)}): γυρνά όπως ήταν πριν από την πρώτη.` : '';
        if (!(await PL.dlg.confirm('Να γυρίσει πίσω αυτή η αλλαγή;\n' + what(r) + (r.by_name ? ' · από ' + r.by_name : '') + all + '\nΘα γραφτεί κι αυτό στο ιστορικό.', 'Ναι, αναίρεση'))) return;
        b.disabled = true;
        try { await O.history.undo(r.id); PL.dlg.toast('Έγινε αναίρεση'); }
        catch (e) {
          if (e.later && await PL.dlg.confirm(e.message + '\nΝα συνεχίσω;', 'Ναι, αναίρεση και των νεότερων')) {
            try { await O.history.undo(r.id, true); PL.dlg.toast('Έγινε αναίρεση'); } catch (e2) { PL.dlg.toast(e2.message || 'Δεν έγινε η αναίρεση'); }
          } else if (!e.later) PL.dlg.toast(e.message || 'Δεν έγινε η αναίρεση');
        }
        load();
      });
      load();
    },
  });
})();
