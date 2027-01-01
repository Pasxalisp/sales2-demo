/* «Φύλλο αγοράς» (τάμπλετ, δεξιά από το «Ποιος αγόρασε…» και τις «Πωλήσεις»): τι πήρε ο πελάτης από το προϊόν που ψάχνεις
   (τεμάχια πέρσι → φέτος, αξία), τι άλλο παίρνει φέτος, Κλήση / Οδηγίες / Παραγγελία. Μόνο ανάγνωση.
   params: {id, q} = αναζήτηση όπως στο «Ποιος αγόρασε» (δέχεται παρατσούκλια) ή {id, n} = ακριβώς ένα είδος (Πωλήσεις). */
(function () {
  const PL = window.PL, u = PL.u, M = PL.model, S = PL.store, H = PL.sheet, esc = u.esc, nn = u.nn;
  const COLS = ['clients', 'prospects', 'notes', 'balances', 'deals', 'campaigns'];
  const tok = (s) => nn(s).replace(/[()/,+&]/g, ' ').split(/\s+/).filter(Boolean);

  PL.register('buyer', {
    title: 'Αγορές πελάτη',
    yearly: true,   // η χρονιά της λίστας από όπου άνοιξε (js/year.js)
    render(el, params, e) {
      const { id, q, n } = params;
      let all = false;   // «Δείξε όλα» για αναζήτηση με πολλά είδη
      COLS.forEach((c) => S.use(c));
      const paint = () => {
        const c = M.byId(id); if (!c || !Y.ok('items')) { el.innerHTML = '<p class="mu">Φορτώνω…</p>'; return; }
        const X = Y.M, w = X.w(), early = X.early(), no = X.closed() ? w.Was + ' ναι, ' + w.now + ' όχι' : 'Πέρσι ναι, φέτος όχι', it = X.items(id).filter((x) => (+x.qc || 0) || X.was(x)), qs = q ? tok(q) : [];
        const hit = it.filter((x) => (n ? x.n === n : qs.length && PL.wb.match(x.n, x.g, qs)));
        const sum = (L, k) => L.reduce((a, x) => a + (+x[k] || 0), 0), qc = sum(hit, 'qc'), qp = hit.reduce((a, x) => a + X.was(x), 0), tc = sum(hit, 'tc');
        const row = (x) => `<div class="shr"><span>${esc(x.n)}</span><span class="${X.gone(x) ? 'dn' : ''}" style="white-space:nowrap">${X.was(x)} → <b>${+x.qc || 0}</b>${+x.tc ? ' · ' + u.money(+x.tc) : ''}</span></div>`;
        const stop = hit.filter((x) => !(+x.qc) && X.was(x) > 0).sort((a, b) => X.was(b) - X.was(a)), now = hit.filter((x) => +x.qc > 0).sort((a, b) => (+b.qc || 0) - (+a.qc || 0));
        const other = it.filter((x) => !hit.includes(x) && +x.qc > 0).sort((a, b) => (+b.tc || 0) - (+a.tc || 0)).slice(0, 6);
        el.innerHTML = H.head(c, esc(c.city) + (c.area ? ' · ' + esc(c.area) : '') + (c.code ? ' · κωδ. ' + esc(c.code) : '')) +
          H.acts(H.call(c), H.map(c), '<button id="byord">🛒 Παραγγελία</button>') +
          H.box(esc(n || '«' + (q || '') + '»') + ' <span style="text-transform:none;font-weight:400">· τεμ. ' + w.was + ' → ' + w.now + '</span>',
            hit.length === 1 ? row(hit[0]) + (X.gone(hit[0]) ? `<div class="dn" style="margin-top:6px">⚠️ ${no}</div>` : '')
            : hit.length ? `<div class="shr" style="font-size:calc(17*var(--u));padding-bottom:6px"><b>${u.many(hit.length, 'είδος', 'είδη')}</b><span>${qp} → <b>${qc}</b>${tc ? ' · ' + u.money(tc) : ''}</span></div>` +
              (stop.length ? `<div class="${early ? 'mu' : 'dn'}" style="margin:6px 0 2px">${early ? 'Τα έπαιρνε πέρσι' : '⚠️ ' + no} (${stop.length}):</div>` + stop.map(row).join('') : '') +
              (now.length ? (stop.length ? `<div class="mu" style="margin:8px 0 2px">${w.Now}:</div>` : '') + now.slice(0, all ? 999 : 10).map(row).join('') +
                (now.length > 10 && !all ? `<button class="shlink" id="byall">Δείξε όλα (${now.length}) ▾</button>` : '') : '')
              : `<span class="mu">Δεν το έχει πάρει ${w.now} ή ${w.was}.</span>`, 'hi') +
          (other.length ? H.box(X.closed() ? 'Τι άλλο πήρε ' + w.now : 'Τι άλλο παίρνει φέτος', other.map(row).join('')) : '') +
          H.facts(c) + H.last(id) +
          H.nav(id, 'Λίστα', n ? `<button class="shlink" data-byitem="${esc(n)}">‹ ${esc(n.length > 28 ? n.slice(0, 27) + '…' : n)}</button>` : '') +
          `<p class="mu" style="font-size:calc(12*var(--u))">${esc(PL.wb.period(X, X.itemsDate(id)))}</p>`;
      };
      const Y = PL.year.page(e, el, ['items', 'cats'], paint);
      paint();
      const offs = COLS.map((c) => S.on(c, paint));
      el.addEventListener('click', async (ev) => {
        const t = ev.target;
        if (t.id === 'byord') await PL.orders.openFor(id);
        else if (t.id === 'byall') { all = true; paint(); }
        else if (t.closest('[data-byitem]')) PL.nav.push('salesitem', { key: t.closest('[data-byitem]').dataset.byitem });
      });
      return () => { Y.off(); offs.forEach((f) => f()); };
    },
  });
})();
