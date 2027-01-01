/* «Φύλλο συμφωνίας» (τάμπλετ, δεξιά από τις Συμφωνίες): πρόοδος με τη γραμμή «πού θα έπρεπε να είμαστε», πρόταση
   παραγγελιών, μήνυμα στον πελάτη έτοιμο να το διορθώσεις (SMS / αντιγραφή — το στέλνεις εσύ), ✓ Ενημερώθηκε, Αγνόηση,
   τι παίρνει φέτος (από τα είδη του orders), Κλήση / Οδηγίες / Παραγγελία. params: {id}.
   Και το δεξί μέρος των Συμφωνιών χωρίς επιλογή: PL.dealSheet.aside(el). Γράφει μόνο μέσω PL.deals (dealmsg). */
(function () {
  const PL = window.PL, u = PL.u, M = PL.model, S = PL.store, D = PL.dlg, H = PL.sheet, esc = u.esc, eur = u.eur;
  const COLS = ['dealmsg', 'clients', 'prospects', 'notes', 'balances', 'campaigns'], YC = ['deals', 'cats', 'items'];   // YC: νούμερα της χρονιάς (js/year.js)

  PL.register('deal', {
    title: 'Συμφωνία',
    yearly: true,
    render(el, params, e) {
      const id = params.id;
      COLS.forEach((c) => S.use(c));
      el.innerHTML = '<div id="dktop"></div><div class="shbox" id="dkmb"><h3>Μήνυμα στον πελάτη</h3><textarea id="dkmt" rows="8" style="min-height:170px;font-size:calc(15*var(--u));line-height:1.4"></textarea>' +
        '<div class="mu" id="dkmn" style="font-size:calc(12.5*var(--u))"></div><div class="shrow"><a class="btn" id="dksms" href="#" target="_blank" rel="noopener" style="flex:1;text-align:center;background:var(--okb);border-color:var(--okb);color:#fff;font-weight:700">📱 Άνοιγμα SMS</a><button id="dkcp" style="flex:1">📋 Αντιγραφή</button><button id="dkre" title="Ξανά το αρχικό κείμενο">↺</button></div>' +
        '<div class="shrow" id="dkst"></div></div><div id="dkbot"></div>';
      const $ = (s) => el.querySelector(s);
      let filled = false;
      const link = () => { const c = M.byId(id); $('#dksms').href = PL.call.sms(c, $('#dkmt').value); $('#dkmn').textContent = c && PL.names.mobile(c) ? 'Θα ανοίξει το SMS προς ' + PL.names.mobile(c) + ' με το κείμενο έτοιμο. Το στέλνεις εσύ.' : 'Δεν βρήκα κινητό: το SMS θα ανοίξει χωρίς παραλήπτη.'; };
      const paint = () => {
        const X = Y.M, old = X.closed(), w = X.w(), c = M.byId(id), x = X.dealsAll()[id];
        $('#dkmb').hidden = old || !x;
        if (!c || !x) { $('#dktop').innerHTML = `<p class="mu">${Y.ok('deals') && c ? 'Δεν υπάρχει συμφωνία για αυτόν τον πελάτη.' : 'Φορτώνω…'}</p>`; $('#dkbot').innerHTML = ''; return; }
        const i = X.deal(x), P = old || i.done ? null : PL.deals.plan(id), ig = PL.deals.ignored(id, X), sd = PL.deals.sent(id);
        if (!old && !filled) { filled = true; $('#dkmt').value = PL.deals.text(id); link(); }
        const k = (l, v, cls) => `<div><span>${l}</span><b class="${cls || ''}">${v}</b></div>`;
        $('#dktop').innerHTML = H.head(c, esc(c.city) + ' · συμφωνία ' + (old ? X.year() + ' ' : '') + eur(x.goal) + (ig ? ' · <span class="mu">σε αγνόηση</span>' : ''), `<b style="font-size:calc(26*var(--u));color:var(--tx)">${Math.round(i.pct)}%</b>`) +
          PL.deals.bar(x, X) +
          `<div class="shk">${k(w.Now, eur(x.ty))}${k(w.Was, eur(x.ly))}${i.done ? k('Συμφωνία', '✓ Την έπιασε', 'up') : old ? k('Έλειψαν', eur(i.left)) : k('Μένουν', eur(i.left)) + k(i.ahead >= 0 ? 'Μπροστά από τον ρυθμό' : 'Πίσω από τον ρυθμό', (i.ahead >= 0 ? '▲ ' : '▼ ') + eur(Math.abs(i.ahead)), i.ahead >= 0 ? 'up' : 'dn')}</div>` +
          H.acts(H.call(c), H.map(c), '<button id="dkord">🛒 Παραγγελία</button>') +
          (P ? H.box('💡 Πρόταση', `<div style="font-size:calc(17*var(--u))">${esc(P.when)}.</div><div class="mu" style="margin-top:4px">${i.last ? 'Συνήθως παίρνει' : `Χρειάζεται ~${eur(i.perM)}/μήνα · συνήθως παίρνει`} ~${eur(P.avg)}/μήνα</div>`, 'hi') : '');
        $('#dkst').innerHTML = `<button class="dlsb${sd ? ' on' : ''}" data-dlsent="${esc(id)}" style="flex:1">✓ Ενημερώθηκε · ${sd ? u.fd(sd) : 'όχι ακόμα'}</button><button data-dlign="${esc(id)}">${ig ? '↩ Επαναφορά' : '🚫 Αγνόηση'}</button>`;
        /* τι παίρνει: τα είδη με τη μεγαλύτερη αξία, και όσα έπαιρνε πέρσι αλλά φέτος όχι */
        const it = X.items(id).filter((y) => +y.qc || X.was(y)), top = it.filter((y) => +y.qc > 0).sort((a, b) => (+b.tc || 0) - (+a.tc || 0)).slice(0, 6), lost = it.filter(X.gone).sort((a, b) => X.was(b) - X.was(a)).slice(0, 4);
        const li = (y, cls) => `<div class="shr"><span>${esc(y.n)}</span><span class="${cls || ''}">${X.was(y)} → <b>${+y.qc || 0}</b></span></div>`;
        $('#dkbot').innerHTML = (top.length || lost.length ? H.box(`${old ? 'Τι πήρε ' + w.now : 'Τι παίρνει φέτος'} <span style="text-transform:none;font-weight:400">(τεμ. ${w.was} → ${w.now})</span>`, top.map((y) => li(y)).join('') + (lost.length ? `<div class="mu" style="margin:8px 0 2px">${old ? w.Was + ' το έπαιρνε, ' + w.now : 'Πέρσι το έπαιρνε, φέτος'} όχι:</div>` + lost.map((y) => li(y, 'dn')).join('') : '')) : '') +
          H.facts(c, { deal: true }) + H.last(id) + H.nav(id);
      };
      const Y = PL.year.page(e, el, YC, paint);
      paint();
      const offs = COLS.map((c) => S.on(c, paint));
      $('#dkmt').addEventListener('input', link);
      el.addEventListener('click', async (ev) => {
        const t = ev.target;
        if (PL.deals.click(t)) return;   /* ✓ Ενημερώθηκε / Αγνόηση */
        if (t.id === 'dkord') await PL.orders.openFor(id);
        else if (t.id === 'dkre') { $('#dkmt').value = PL.deals.text(id); link(); }
        else if (t.id === 'dkcp') { let ok = false; try { await navigator.clipboard.writeText($('#dkmt').value); ok = true; } catch (x) { /* τίποτα */ } D.toast(ok ? '📋 Αντιγράφηκε: άνοιξε Viber ή Μηνύματα και κάνε Επικόλληση' : 'Δεν αντιγράφηκε. Επίλεξε το κείμενο και αντέγραψέ το.'); }
      });
      return () => { Y.off(); offs.forEach((f) => f()); };
    },
  });

  /* Δεξί μέρος χωρίς επιλογή: ποιους να ενημερώσεις (πίσω από τον ρυθμό, δεν ενημερώθηκαν 30+ μέρες) και ποιοι είναι κοντά.
     Κλειστή χρονιά (ή φέτος πριν μπουν συμφωνίες): μόνο ποιοι την έπιασαν και ποιοι έλειψαν λίγο. */
  function asideHtml(Y) {
    if (!Y.ok('deals')) return '<p class="mu">Φορτώνω…</p>';
    const X = Y.M, old = X.closed(), L = PL.deals.list(X).filter(([id]) => !PL.deals.ignored(id, X)), m30 = u.addDays(u.today(), -30), I = (r) => X.deal(r[1]), p = (r) => Math.round(I(r).pct) + '%';
    const row = ([id], right, cls, sub) => ({ attr: `data-dko="${esc(id)}"`, name: esc(M.byId(id).name), sub: esc(M.byId(id).city) + ' · ' + sub, right, cls });
    const open = L.filter((r) => !I(r).done), done = L.filter((r) => I(r).done), near = open.filter((r) => I(r).pct >= 80).sort((a, b) => I(b).pct - I(a).pct);
    const win = (n) => (done.length ? H.box(`✓ Την έπιασαν (${done.length})`, H.list(done.slice(0, n).map((r) => row(r, p(r), 'up', X.w().now + ' ' + eur(r[1].ty))))) : '');
    if (!L.length) return `<p class="mu pgempty">Δεν υπάρχουν συμφωνίες για το ${X.year()}.</p>`;
    if (old) return `<h2 style="margin-top:0;color:var(--sem)">Πώς έκλεισε το ${X.year()}</h2>` + win(20) + H.box(`Έλειψαν λίγα (${near.length})`, H.list(near.slice(0, 10).map((r) => row(r, p(r), '', 'έλειψαν ' + eur(I(r).left))), 'Κανείς πάνω από 80%.'));
    const tell = open.filter((r) => I(r).ahead < 0 && (PL.deals.sent(r[0]) || '') < m30).sort((a, b) => I(a).ahead - I(b).ahead);
    return `<h2 style="margin-top:0;color:var(--sem)">Ποιους να ενημερώσεις</h2><p class="mu" style="margin-top:-6px">Πάτα μια συμφωνία για το φύλλο της με το μήνυμα έτοιμο.</p>` +
      H.box(`Πίσω από τον ρυθμό, χωρίς ενημέρωση 30+ μέρες (${tell.length})`, H.list(tell.slice(0, 10).map((r) => row(r, '▼ ' + eur(-I(r).ahead), 'dn', p(r) + ' · ' + (PL.deals.sent(r[0]) ? 'ενημ. ' + u.fd(PL.deals.sent(r[0])) : 'δεν ενημερώθηκε'))), 'Όλοι ενημερωμένοι. 👌') + (tell.length > 10 ? `<div class="mu" style="margin-top:6px">+${tell.length - 10} ακόμα</div>` : '')) +
      H.box(`Κοντά στον στόχο (${near.length})`, H.list(near.slice(0, 6).map((r) => row(r, p(r), 'up', 'μένουν ' + eur(I(r).left))), 'Κανείς πάνω από 80% ακόμα.')) + win(6);
  }
  PL.dealSheet = {
    aside(el, e) {
      const paint = () => { el.innerHTML = asideHtml(Y); }, Y = PL.year.page(e, el, ['deals', 'cats'], paint);
      COLS.forEach((c) => S.use(c)); paint();
      const offs = ['clients', 'prospects', 'dealmsg'].map((c) => S.on(c, paint));
      el.addEventListener('click', (ev) => { const r = ev.target.closest('[data-dko]'); if (r) PL.nav.push('deal', { id: r.dataset.dko }); });
      return () => { Y.off(); offs.forEach((f) => f()); };
    },
  };
})();
