/* «Ποιος αγόρασε…»: προϊόν (δέχεται παρατσούκλια) + περιοχές → πελάτες με τεμάχια φέτος/πέρσι και αξία.
   Τάμπλετ: πάτημα σε πελάτη → φύλλο αγοράς δεξιά (buyer.js)· χωρίς πάτημα, όσοι το έπαιρναν πέρσι και φέτος όχι.
   Εκθέτει PL.wb.query για την Υπαγόρευση. */
(function () {
  const PL = window.PL, u = PL.u, M = PL.model, S = PL.store, esc = u.esc, nn = u.nn;
  const AL = { βαφη: ['topchic', 'tc'], βαφες: ['topchic', 'tc'], βαφειο: ['topchic', 'tc'], ρεφλε: ['colorance', 'col'], gloss: ['gloss'], ντεκαπαζ: ['silklift', 'ld'], ξανοιγμα: ['silklift', 'ld'], πλεξ: ['bond'], οξυζενε: ['developer', 'dev', 'lotion'], λουτηρα: ['ds'], μεταπωληση: ['ds'], σαμπουαν: ['sh', 'shampoo'], μασκα: ['mask', 'trt'], λακ: ['lacquer'], κερι: ['wax', 'pomade'], δοχειο: ['can', 'δοχειο', '250ml', '120ml'], σωληναριο: ['60ml', 'tb'] };
  const tk = (s) => nn(s).replace(/[()/,+&]/g, ' ').split(/\s+/).filter(Boolean);
  function match(name, g, qs) { const H = tk(name + ' ' + (g || '')); for (const t of qs) { const A = AL[t]; const m = A ? H.some((w) => A.includes(w)) : H.some((w) => w === t || w.startsWith(t)); if (!m) return false; } return true; }
  /* cities: Set ονομάτων πόλης (κενό = όλες). sort: c (φέτος) | p (πέρσι) | v (αξία). X: το μοντέλο της χρονιάς (js/year.js), κενό = φέτος.
     «Πέρσι» (qp) = ό,τι λέει το M.was: η ίδια περίοδος, ή στην αρχή της χρονιάς όλο το πέρσι. gone: το έπαιρνε και σταμάτησε. */
  function query(q, cities, sort, X) {
    X = X || M; const qs = tk(q); if (!qs.length) return null; const by = {}, names = {}, [L, d] = X.itemRows(), IN = cities && cities.size ? new Set(M.clients().filter((c) => cities.has(c.city)).map((c) => c.i)) : null;
    L.forEach(([cid, x]) => { if ((IN && !IN.has(cid)) || !((+x.qc || 0) || X.was(x)) || !match(x.n, x.g, qs)) return; (by[cid] = by[cid] || []).push(x); });
    const rows = []; for (const cid in by) { const c = M.byId(cid), its = by[cid];
      let qp = 0, qc = 0, tc = 0; its.forEach((x) => { qp += X.was(x); qc += +x.qc || 0; tc += +x.tc || 0; names[x.n] = (names[x.n] || 0) + 1; }); rows.push({ c, its, qp, qc, tc, gone: !X.early() && qp > 0 && !qc }); }
    const k = sort === 'p' ? 'qp' : sort === 'v' ? 'tc' : 'qc';
    rows.sort((a, b) => b[k] - a[k] || b.qc - a.qc || b.qp - a.qp || a.c.name.localeCompare(b.c.name, 'el')); return { rows, names, d };
  }
  /* ποια περίοδο δείχνουν τα τεμάχια «φέτος» και «πέρσι» */
  const period = (X, d) => (X.closed() ? `Το ${X.year()}${d && d.slice(5) !== '12-31' ? ' (έως ' + u.fd(d) + ')' : ''} και το ${X.year() - 1} (orders).` : X.early() ? `Φέτος ${d ? '1/1 έως ' + u.fd(d) : 'δεν έχει έρθει ακόμα ενημέρωση'}· πέρσι όλη η χρονιά (orders).` : `Περίοδος: 1/1 έως ${u.fd(d)}, φέτος και ίδια περίοδος πέρσι (orders).`);
  PL.wb = { query, match, period };
  const st = { q: '', sel: new Set(), sort: 'c', cq: '' };
  let asidePaint = () => {};   // το δεξί μέρος (τάμπλετ) ακολουθεί την αναζήτηση της λίστας

  /* Δεξί μέρος χωρίς επιλογή: όσοι το έπαιρναν πέρσι και φέτος όχι (για τηλέφωνο), και οι μεγαλύτεροι φέτος· στην αρχή της χρονιάς οι περσινοί. */
  function asideHtml(Y) {
    if (!Y.ok('items')) return '<p class="mu">Φορτώνω…</p>';
    const H = PL.sheet, X = Y.M, w = X.w(), r = query(st.q, st.sel, 'c', X);
    if (!r) return '<h2 style="margin-top:0">Ποιος αγόρασε</h2><p class="mu">Γράψε ένα προϊόν αριστερά. Εδώ θα δεις ποιοι το έπαιρναν και σταμάτησαν, και τους μεγαλύτερους. Πάτα έναν πελάτη για τι ακριβώς πήρε.</p>';
    const row = (x, right, cls) => ({ attr: `data-byo="${esc(x.c.i)}"`, name: esc(x.c.name), sub: esc(x.c.city) + (x.c.area ? ' · ' + esc(x.c.area) : ''), right, cls });
    const lost = r.rows.filter((x) => (X.early() ? x.qp && !x.qc : x.gone) && !M.out(x.c.i)).sort((a, b) => b.qp - a.qp), top = r.rows.filter((x) => x.qc).slice(0, 8), early = X.early();
    return `<h2 style="margin-top:0">«${esc(st.q)}»</h2><p class="mu" style="margin-top:-6px">${u.custs(r.rows.length)}${st.sel.size ? ' σε ' + esc([...st.sel].join(', ')) : ''}. Πάτα έναν για τι ακριβώς πήρε.</p>` +
      H.box(early ? `Το έπαιρναν πέρσι, φέτος όχι ακόμα (${lost.length})` : `⚠️ ${X.closed() ? w.Was + ' το έπαιρναν, ' + w.now : 'Πέρσι το έπαιρναν, φέτος'} όχι (${lost.length})`, H.list(lost.slice(0, 12).map((x) => row(x, w.was + ' ' + x.qp + ' τεμ.', early ? '' : 'dn')), 'Κανένας. 👌')) +
      H.box(`Οι μεγαλύτεροι ${w.now}`, H.list(top.map((x) => row(x, x.qc + ' τεμ.' + (x.tc ? ' · ' + u.money(Math.round(x.tc)) : ''), 'up')), 'Κανένας ' + w.now + '.'));
  }

  PL.register('whobought', {
    title: 'Ποιος αγόρασε',
    split: ['client', 'buyer'],
    yearly: true,
    aside(el, params, e) {
      const paint = () => { el.innerHTML = asideHtml(Y); }, Y = PL.year.page(e, el, ['items', 'cats'], paint);
      asidePaint = paint; paint();
      const off = S.on('clients', paint);
      el.addEventListener('click', (ev) => { const r = ev.target.closest('[data-byo]'); if (r) PL.nav.push('buyer', { id: r.dataset.byo, q: st.q }); });
      return () => { asidePaint = () => {}; Y.off(); off(); };
    },
    render(el, params, e) {
      el.classList.add('wb');
      el.innerHTML = `<h2>🔎 Ποιος αγόρασε…</h2><div id="wbyr" class="yrw"></div>
        <label>Προϊόν</label><input id="wbq" placeholder="π.χ. ρεφλέ 5na, βαφή 7n, lagoom" autocomplete="off">
        <label>Περιοχές <span id="wbcn" class="mu"></span></label><input id="wbcq" placeholder="Αναζήτηση περιοχής…" autocomplete="off" style="margin-bottom:6px"><div class="cts" id="wbc"></div>
        <div style="display:flex;gap:6px;margin-top:8px"><button id="wbclr" style="flex:none">Όλες οι περιοχές</button><select id="wbs" style="flex:1;min-width:0"></select></div>
        <div id="wbr"></div><p class="mu" style="font-size:calc(12*var(--u));margin-top:14px" id="wbn"></p>`;
      ['clients', 'prospects'].forEach((c) => S.use(c));
      const $ = (s) => el.querySelector(s);
      $('#wbq').value = st.q;
      const renderC = () => { const f = nn($('#wbcq').value), cm = {}; M.live().forEach((c) => { if (!c.prospect) cm[c.city] = (cm[c.city] || 0) + 1; });
        $('#wbc').innerHTML = Object.keys(cm).sort((a, b) => (st.sel.has(b) - st.sel.has(a)) || a.localeCompare(b, 'el')).filter((k) => !f || nn(k).includes(f) || st.sel.has(k)).map((k) => `<button class="${st.sel.has(k) ? 'on' : ''}" data-c="${esc(k)}">${st.sel.has(k) ? '✓ ' : ''}${esc(k)} <span style="opacity:.8">${cm[k]}</span></button>`).join('');
        $('#wbcn').textContent = st.sel.size ? '· ' + st.sel.size + ' επιλεγμένες' : '· όλες'; };
      const render = () => {
        asidePaint();
        const X = Y.M, w = X.w(), old = X.closed(), at = old ? w.Now : w.now, r = query($('#wbq').value, st.sel, st.sort, X), box = $('#wbr');
        $('#wbyr').innerHTML = Y.sw(); $('#wbs').innerHTML = [['c', at], ['p', old ? w.Was : w.was], ['v', 'αξία ' + at]].map(([k, l]) => `<option value="${k}"${k === st.sort ? ' selected' : ''}>Σειρά: ${l}</option>`).join('');
        if (!Y.ok('items')) { box.innerHTML = '<p class="mu">Φορτώνω…</p>'; return; }
        if (!r) { box.innerHTML = '<p class="mu">Γράψε ένα προϊόν. Καταλαβαίνω και τα παρατσούκλια: βαφή, ρεφλέ, ντεκαπάζ, οξυζενέ, πλεξ, λουτήρα.</p>'; $('#wbn').textContent = ''; return; }
        const N = Object.keys(r.names).sort((a, b) => r.names[b] - r.names[a]), tq = r.rows.reduce((s, x) => s + x.qc, 0), tp = r.rows.reduce((s, x) => s + x.qp, 0);
        box.innerHTML = `<div class="sum"><b>${r.rows.length}</b> ${r.rows.length === 1 ? 'πελάτης' : 'πελάτες'}${st.sel.size ? ' σε ' + esc([...st.sel].join(', ')) : ''} · ${w.now} <b>${tq}</b> τεμ. · ${w.was} ${tp} τεμ.</div>` +
          (N.length ? `<div class="it">Είδη που ταιριάζουν: ${N.slice(0, 8).map(esc).join(' · ')}${N.length > 8 ? ' · +' + (N.length - 8) + ' ακόμα' : ''}</div>` : '') +
          (r.rows.length ? r.rows.slice(0, 200).map((x) => {
            return `<div class="wr" data-open="${esc(x.c.i)}"><div><div class="n">${esc(x.c.name)}</div><div class="c">${esc(x.c.city)}${x.c.area ? ' · ' + esc(x.c.area) : ''} · ${esc(x.c.code || '')}</div></div><div class="q">${w.now} <b>${x.qc}</b><br>${w.was} ${x.qp}${x.tc ? '<br>' + u.money(Math.round(x.tc * 100) / 100) : ''}</div>${!PL.WIDE.matches && (x.its.length > 1 || N.length > 1) ? `<div class="d">${x.its.map((i) => esc(i.n) + ' (' + (+i.qc || 0) + '/' + X.was(i) + ')').join(' · ')}</div>` : ''}${x.gone ? `<div class="d stop">⚠️ ${old ? w.Was + ' το έπαιρνε, ' + w.now : 'Πέρσι το έπαιρνε, φέτος'} όχι</div>` : ''}</div>`; }).join('') : `<p class="mu">Κανένας πελάτης δεν το πήρε ${w.now} ή ${w.was} στις περιοχές αυτές.</p>`);
        $('#wbn').textContent = period(X, r.d) + ' Οι ποσότητες είναι τεμάχια· ημερομηνία κάθε αγοράς δεν υπάρχει στην αναφορά.';
      };
      const Y = PL.year.page(e, el, ['items', 'cats'], render);
      renderC(); render();
      const off = S.on('clients', () => { renderC(); render(); });
      const soon = u.calm(render);   // ψάχνει σε όλα τα είδη όλων των πελατών: όταν σταματήσει το γράψιμο, όχι σε κάθε γράμμα
      el.addEventListener('input', (ev) => { if (ev.target.id === 'wbq') { st.q = ev.target.value; soon(); } else if (ev.target.id === 'wbcq') renderC(); });
      el.addEventListener('change', (ev) => { if (ev.target.id === 'wbs') { st.sort = ev.target.value; render(); } });
      el.addEventListener('click', (ev) => {
        const t = ev.target, b = t.closest('[data-c]'), o = t.closest('[data-open]');
        if (b) { const k = b.dataset.c; st.sel.has(k) ? st.sel.delete(k) : st.sel.add(k); renderC(); render(); }
        else if (t.id === 'wbclr') { st.sel.clear(); $('#wbcq').value = ''; renderC(); render(); }
        else if (o) PL.nav.push(PL.WIDE.matches ? 'buyer' : 'client', PL.WIDE.matches ? { id: o.dataset.open, q: st.q } : { id: o.dataset.open });   /* τάμπλετ: φύλλο αγοράς δεξιά */
      });
      return () => { Y.off(); off(); };
    },
  });
})();
