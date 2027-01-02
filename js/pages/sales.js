/* «Πωλήσεις ανά κατηγορία»: σύνολα όλων των πελατών, επιλογή κατηγορίας/περιοχής, λίστα ειδών, πάτημα σε είδος → πελάτες.
   Τάμπλετ: πάτημα σε είδος → «Φύλλο είδους» δεξιά (salesitem: ποιοι το πήραν, ποιοι σταμάτησαν) → πελάτης → φύλλο αγοράς
   (buyer.js)· χωρίς πάτημα, δεξιά τα είδη που χάνεις και τα νέα φέτος (με τα φίλτρα της λίστας). */
(function () {
  const PL = window.PL, u = PL.u, M = PL.model, S = PL.store, esc = u.esc, eur = u.eur, nn = u.nn;
  const n0 = (v) => Math.round(v).toLocaleString('el-GR');
  const pc = (a, b) => (a > 0 ? Math.round((b - a) / a * 100) : (b > 0 ? null : 0));
  const pct = (a, b) => { const p = pc(a, b); return p == null ? '<span class="up">νέο</span>' : `<span class="${p >= 0 ? 'up' : 'dn'}">${p >= 0 ? '▲' : '▼'} ${Math.abs(p)}%</span>`; };
  const st = { g: '', city: '', sort: 'tc', open: null, q: '' };
  /* σειρές: [κείμενο, σύγκριση]· at: «φέτος» ή «2026» (js/year.js) */
  const SORTS = { tc: [(at) => 'Αξία ' + at, (a, b) => b.tc - a.tc || b.tf - a.tf], qc: [(at) => 'Τεμάχια ' + at, (a, b) => b.qc - a.qc || b.qf - a.qf], df: [() => 'Μεγαλύτερη πτώση', (a, b) => (a.qc - a.qp) - (b.qc - b.qp)], up: [() => 'Μεγαλύτερη άνοδος', (a, b) => (b.qc - b.qp) - (a.qc - a.qp)], nm: [() => 'Όνομα', (a, b) => a.n.localeCompare(b.n)] };
  /* γραμμές πελατών ενός είδους, όσοι πήραν πιο πολλά πρώτοι */
  const most = (X) => (a, b) => (+b[1].qc || 0) - (+a[1].qc || 0) || X.was(b[1]) - X.was(a[1]);

  let asidePaint = () => {};
  const byG = (L) => (st.g ? L.filter(([, x]) => (x.g || 'Άλλα') === st.g) : L);
  function asideHtml(Y) {
    const H = PL.sheet; if (!Y.ok('items')) return '<p class="mu">Φορτώνω…</p>';
    const X = Y.M, w = X.w(), A = X.itemAgg(byG(X.itemRows(st.city)[0])), row = (o, right, cls) => ({ attr: `data-sli2="${esc(o.n)}"`, name: esc(o.n), sub: esc(o.g) + ' · ' + u.custs(o.cc.size) + ' ' + w.now + ' · ' + o.cp.size + ' ' + w.was, right, cls });
    const flt = [st.g, st.city].filter(Boolean).map(esc).join(' · ') || 'όλες οι κατηγορίες και περιοχές', top = (t, d, h) => `<h2 style="margin-top:0;color:var(--ac)">${t}</h2><p class="mu" style="margin-top:-6px">${flt}. ${d}</p>` + h;
    /* αρχή της χρονιάς: δεν φαίνεται ακόμα τι χάνεις, μόνο τι πήγε καλά πέρσι */
    if (X.early()) { const L = A.filter((o) => o.tf > 0).sort((a, b) => b.tf - a.tf).slice(0, 12);
      return top('Τι πουλούσες πέρσι', 'Πάτα ένα είδος για ποιοι το έπαιρναν.', H.box('Τα μεγαλύτερα πέρσι', H.list(L.map((o) => ({ attr: `data-sli2="${esc(o.n)}"`, name: esc(o.n), sub: esc(o.g) + ' · ' + n0(o.qf) + ' τεμ.', right: eur(o.tf) })), 'Δεν υπάρχουν στοιχεία.'))); }
    const drop = A.filter((o) => o.qp > o.qc).sort((a, b) => (b.qp - b.qc) - (a.qp - a.qc)).slice(0, 8), nw = A.filter((o) => !o.qp && !o.qf && o.qc > 0).sort((a, b) => b.tc - a.tc).slice(0, 6);
    return top(X.closed() ? 'Τι έχασες, τι κέρδισες' : 'Πού χάνεις, τι κερδίζεις', 'Πάτα ένα είδος για ποιοι το πήραν και ποιοι σταμάτησαν.',
      H.box(`▼ Μεγαλύτερη πτώση (τεμ. ${w.was} → ${w.now})`, H.list(drop.map((o) => row(o, o.qp + ' → ' + o.qc, 'dn')), 'Καμία πτώση. 👌')) +
      H.box('Νέα ' + w.now, H.list(nw.map((o) => row(o, eur(o.tc), 'up')), 'Κανένα νέο είδος ' + w.now + '.')));
  }
  PL.register('sales', {
    title: 'Πωλήσεις ανά κατηγορία',
    split: ['client', 'salesitem', 'buyer'],
    yearly: true,
    aside(el, params, e) {
      const paint = () => { el.innerHTML = asideHtml(Y); }, Y = PL.year.page(e, el, ['items'], paint);
      asidePaint = paint; paint();
      const off = S.on('clients', paint);
      el.addEventListener('click', (ev) => { const r = ev.target.closest('[data-sli2]'); if (r) PL.nav.push('salesitem', { key: r.dataset.sli2 }); });
      return () => { asidePaint = () => {}; Y.off(); off(); };
    },
    render(el, params, e) {
      if (params && params.g != null) { st.g = params.g; st.open = null; }
      el.innerHTML = '<h2 style="color:var(--ac)">📊 Πωλήσεις ανά κατηγορία</h2><div id="slyr" class="yrw"></div><div style="display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px"><select id="slg" style="flex:1 1 calc(174*var(--u));width:auto;min-width:0;max-width:100%" aria-label="Κατηγορία"></select><select id="slc" style="flex:1 1 calc(174*var(--u));width:auto;min-width:0;max-width:100%" aria-label="Περιοχή"></select></div><div id="slsum"></div><div id="slbody"></div><p class="mu" id="slsrc" style="font-size:calc(12*var(--u))"></p>';
      ['clients', 'prospects'].forEach((c) => S.use(c));
      const $ = (s) => el.querySelector(s);
      const fillSel = () => { const X = Y.M, [L] = X.itemRows(st.city), gs = {}; L.forEach(([, x]) => { const g = x.g || 'Άλλα'; gs[g] = (gs[g] || 0) + (+x.tc || 0) + ((+x.tp || 0) + (+x.tf || 0)) * 0.001; });
        $('#slyr').innerHTML = Y.sw();
        $('#slg').innerHTML = '<option value="">Όλες οι κατηγορίες</option>' + Object.keys(gs).sort((a, b) => gs[b] - gs[a]).map((g) => `<option ${g === st.g ? 'selected' : ''}>${esc(g)}</option>`).join('');
        const cs = [...new Set([...new Set(X.itemRows()[0].map(([id]) => id))].map((id) => (M.byId(id) || {}).city).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'el'));
        $('#slc').innerHTML = '<option value="">Όλες οι περιοχές</option>' + cs.map((c) => `<option ${c === st.city ? 'selected' : ''}>${esc(c)}</option>`).join(''); };
      const render = () => {
        asidePaint();
        if (!Y.ok('items')) { $('#slsum').innerHTML = ''; $('#slbody').innerHTML = '<p class="mu">Φορτώνω…</p>'; return; }
        const X = Y.M, w = X.w(), old = X.closed(), at = old ? w.Now : w.now, early = X.early(), [L0, dd] = X.itemRows(st.city), L = byG(L0), A = X.itemAgg(L);
        const T = A.reduce((t, o) => { ['qc', 'qp', 'qf', 'tc', 'tp', 'tf'].forEach((k) => { t[k] += o[k]; }); return t; }, { qc: 0, qp: 0, qf: 0, tc: 0, tp: 0, tf: 0 });
        /* same: συγκρίνεται με την ίδια περίοδο πέρσι (στην αρχή της χρονιάς με όλο το πέρσι, M.was)· full: το «πέρσι όλο» διαφέρει από αυτήν */
        const same = !early, full = Math.abs(T.tf - T.tp) >= 1 || T.qf !== T.qp, per = old ? w.was : 'πέρσι ίδια περίοδο', upto = dd ? 'έως ' + u.fd(dd) : 'δεν ήρθε ακόμα ενημέρωση';
        const cN = new Set(), cP = new Set(); L.forEach(([id, x]) => { if ((+x.qc || 0) > 0) cN.add(id); if (X.was(x) > 0) cP.add(id); });
        const kp = (l, v, sub, small) => `<div><div class="l">${l}</div><div class="v"${small ? ' style="font-size:calc(17*var(--u))"' : ''}>${v}</div><div class="l">${sub}</div></div>`;
        $('#slsum').innerHTML = `<div class="slk">${kp('Αξία ' + at, eur(T.tc), same ? `${per} ${eur(T.tp)} · ${pct(T.tp, T.tc)}` : upto)}${kp('Τεμάχια ' + at, n0(T.qc), same ? `${per} ${n0(T.qp)} · ${pct(T.qp, T.qc)}` : upto)}` +
          (full ? kp(old ? 'Όλο ' + w.was : 'Πέρσι όλο το έτος', eur(T.tf), `${n0(T.qf)} τεμ.${old || !dd ? '' : ` · φέτος έχεις πιάσει ${T.tf > 0 ? Math.round(T.tc / T.tf * 100) : 0}%`}`, 1) : '') +
          kp('Πελάτες που αγόρασαν', cN.size + ' ' + w.now, cP.size + ' ' + (same ? per : 'πέρσι'), 1) + '</div>';
        let h = '';
        const was = same ? 'tp' : 'tf', wasQ = same ? 'qp' : 'qf', hw = old ? w.Was : same ? 'Πέρσι ίδια περ.' : 'Πέρσι';
        if (!st.g) { const gm = {}; A.forEach((o) => { const t = gm[o.g] || (gm[o.g] = { g: o.g, tc: 0, t: 0, qc: 0, q: 0 }); t.tc += o.tc; t.t += o[was]; t.qc += o.qc; t.q += o[wasQ]; });
          h += `<h3 style="margin:14px 0 4px">Ανά κατηγορία</h3><p class="mu" style="margin:0 0 6px;font-size:calc(13*var(--u))">Πάτα μια κατηγορία για να δεις ποια είδη ακριβώς.</p><table class="slt"><tr><th>Κατηγορία</th><th>${hw}</th><th>${w.Now}</th>${same ? '<th>%</th>' : ''}</tr>${Object.values(gm).sort((a, b) => b.tc - a.tc || b.t - a.t).map((t) => `<tr class="cl" data-slg="${esc(t.g)}"><td><b>${esc(t.g)}</b><div class="mu" style="font-size:calc(12*var(--u))">${n0(t.q)} → ${n0(t.qc)} τεμ.</div></td><td>${eur(t.t)}</td><td><b>${eur(t.tc)}</b></td>${same ? `<td>${pct(t.t, t.tc)}</td>` : ''}</tr>`).join('')}</table>`; }
        const q = nn(st.q), SO = Object.entries(SORTS).filter(([k]) => !early || (k !== 'df' && k !== 'up')), cur = SO.find(([k]) => k === st.sort) || SO[0], IL = A.filter((o) => (o.qc || o.qp || o.qf) && (!q || nn(o.n).includes(q))).sort(cur[1][1]), cols = 3 + !!same + !!full, mu = (v) => `<td style="color:var(--mu)">${v || '—'}</td>`;
        h += `<h3 style="margin:16px 0 4px">${st.g ? esc(st.g) + ' · ' : ''}Είδη (${IL.length})</h3><input id="slq" placeholder="Αναζήτηση είδους…" value="${esc(st.q)}" style="margin:4px 0"><div class="slsort">${SO.map(([k, [l]]) => `<button class="chip${k === cur[0] ? ' on' : ''}" data-sls="${k}">${l(at)}</button>`).join('')}</div>
          <div style="overflow-x:auto"><table class="slt"><tr><th>Είδος</th>${same ? `<th>${old ? w.Was : 'Πέρσι<br>ίδια περ.'}</th>` : ''}${full ? `<th>${old ? w.Was : 'Πέρσι'}<br>όλο</th>` : ''}<th>${w.Now}</th><th>Αξία<br>${w.Now}</th></tr>${IL.slice(0, 400).map((o) => { const cls = early ? 'font-weight:700' : o.qc === 0 && o.qp > 0 ? 'color:var(--rd);font-weight:700' : o.qc > 0 && o.qp === 0 ? 'color:var(--ac);font-weight:700' : 'font-weight:700', op = !PL.WIDE.matches && st.open === o.n;   /* τάμπλετ: οι πελάτες στο φύλλο είδους δεξιά */
            return `<tr class="cl" data-sli="${esc(o.n)}"><td>${op ? '▾' : '▸'} ${esc(o.n)}${st.g ? '' : `<div class="mu" style="font-size:calc(11.5*var(--u))">${esc(o.g)}</div>`}<div class="mu" style="font-size:calc(11.5*var(--u))">${u.custs(o.cc.size)} ${w.now} · ${o.who.filter(([, x]) => X.was(x) > 0).length} ${w.was}</div></td>${same ? mu(o.qp) : ''}${full ? mu(o.qf) : ''}<td style="${cls}">${o.qc || '—'}</td><td>${o.tc ? eur(o.tc) : '—'}</td></tr>` +
              (op ? `<tr class="sub"><td colspan="${cols}">${o.who.filter(([, x]) => (+x.qc || 0) || (+x.qp || 0) || (+x.qf || 0)).sort(most(X)).map(([id, x]) => `<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px dashed var(--bd);cursor:pointer" data-slo="${esc(id)}"><span><b>${esc((M.byId(id) || {}).name)}</b> <span class="mu">· ${esc((M.byId(id) || {}).city)}</span></span><span style="white-space:nowrap"><span class="mu">${X.was(x)} →</span> <b style="${X.gone(x) ? 'color:var(--rd)' : ''}">${+x.qc || 0}</b></span></div>`).join('')}</td></tr>` : ''); }).join('')}</table></div>${IL.length > 400 ? '<p class="mu">Εμφανίζονται τα 400 πρώτα.</p>' : ''}`;
        $('#slbody').innerHTML = h;
        $('#slsrc').textContent = `Πηγή: orders, «Πελάτες με πωλήσεις είδους» (${u.fd(dd) || '—'}). Τεμάχια και αξία χωρίς ΦΠΑ.` + (early ? '' : ` Κόκκινο: το έπαιρναν ${w.was}, ${w.now} όχι · Πράσινο: νέο ${w.now}.`);
      };
      const all = () => { fillSel(); render(); }, Y = PL.year.page(e, el, ['items', 'cats'], all);
      all();
      const off = S.on('clients', all);
      el.addEventListener('change', (ev) => { if (ev.target.id === 'slg') { st.g = ev.target.value; st.open = null; render(); } else if (ev.target.id === 'slc') { st.city = ev.target.value; st.open = null; fillSel(); render(); } });
      el.addEventListener('input', (ev) => { if (ev.target.id === 'slq') { st.q = ev.target.value; const p = ev.target.selectionStart; render(); const i = $('#slq'); i.focus(); try { i.setSelectionRange(p, p); } catch (x) { /* τίποτα */ } } });
      el.addEventListener('click', (ev) => {
        const t = ev.target, o = t.closest('[data-slo]'), g = t.closest('[data-slg]'), s = t.closest('[data-sls]'), i = t.closest('[data-sli]');
        if (o) PL.nav.push('client', { id: o.dataset.slo });
        else if (g) { st.g = g.dataset.slg; st.open = null; fillSel(); render(); PL.scroller(el).scrollTop = 0; }
        else if (s) { st.sort = s.dataset.sls; render(); }
        else if (i && PL.WIDE.matches) PL.nav.push('salesitem', { key: i.dataset.sli });   /* τάμπλετ: φύλλο είδους δεξιά */
        else if (i) { st.open = st.open === i.dataset.sli ? null : i.dataset.sli; render(); }
      });
      return () => { Y.off(); off(); };
    },
  });
  /* «Φύλλο είδους» (τάμπλετ): ένα είδος με τα φίλτρα περιοχής της λίστας — σύνολα, ποιοι το πήραν φέτος, ποιοι σταμάτησαν.
     params: {key: όνομα είδους}. Πάτημα σε πελάτη → φύλλο αγοράς (buyer.js). */
  PL.register('salesitem', {
    title: 'Είδος',
    yearly: true,
    render(el, params, e) {
      const n = params.key, H = PL.sheet;
      ['clients', 'prospects'].forEach((c) => S.use(c));
      const paint = () => {
        if (!Y.ok('items')) { el.innerHTML = '<p class="mu">Φορτώνω…</p>'; return; }
        const X = Y.M, w = X.w(), old = X.closed(), early = X.early(), o = X.itemAgg(X.itemRows(st.city)[0].filter(([, x]) => x.n === n))[0];
        if (!o) { el.innerHTML = '<p class="mu">Δεν βρέθηκε το είδος' + (st.city ? ' στην περιοχή ' + esc(st.city) : '') + '.</p>' + H.nav(); return; }
        const W = o.who.filter(([id]) => M.byId(id)), row = ([id, x], cls) => ({ attr: `data-slb="${esc(id)}"`, name: esc(M.byId(id).name), sub: esc(M.byId(id).city), right: X.was(x) + ' → ' + (+x.qc || 0) + (+x.tc ? ' · ' + eur(+x.tc) : ''), cls });
        const now = W.filter(([, x]) => +x.qc > 0).sort(most(X)), stop = W.filter(([id, x]) => X.gone(x) && !M.out(id)).sort(most(X)), rest = early ? W.filter(([id, x]) => !(+x.qc) && X.was(x) > 0 && !M.out(id)).sort(most(X)) : [];
        const k = (l, v, cls) => `<div><span>${l}</span><b class="${cls || ''}">${v}</b></div>`, pcs = (v) => n0(v) + ' τεμ.';
        el.innerHTML = `<div class="shh"><div><h2>${esc(n)}</h2><div class="mu">${esc(o.g)}${st.city ? ' · ' + esc(st.city) : ' · όλες οι περιοχές'}</div></div></div>` +
          `<div class="shk" style="margin-top:12px">${k(w.Now, pcs(o.qc) + (early ? '' : ' <small style="font-size:calc(14*var(--u))">' + pct(o.qp, o.qc) + '</small>'))}${!early ? k(old ? w.Was : 'Πέρσι ίδια περ.', pcs(o.qp)) : ''}${o.qf !== o.qp ? k(w.Was + ' όλο', pcs(o.qf)) : ''}${k('Αξία ' + w.now, eur(o.tc))}</div>` +
          (early ? '' : H.box(`${old ? w.Was + ' το έπαιρναν, ' + w.now : 'Πέρσι το έπαιρναν, φέτος'} όχι (${stop.length})`, H.list(stop.map((r) => row(r, 'dn')), 'Κανένας. 👌'), stop.length ? 'hi' : '')) +
          H.box(`Το πήραν ${w.now} (${now.length})`, H.list(now.map((r) => row(r)), 'Κανένας ' + w.now + '.')) +
          (rest.length ? H.box(`Το έπαιρναν πέρσι (${rest.length})`, H.list(rest.map((r) => row(r)))) : '') +
          H.nav() + `<p class="mu" style="font-size:calc(12*var(--u))">Τεμάχια ${old ? w.was : early ? 'όλο πέρσι' : 'πέρσι (ίδια περίοδο)'} → ${w.now}. Πάτα πελάτη για όλα όσα παίρνει.</p>`;
      };
      const Y = PL.year.page(e, el, ['items', 'cats'], paint);
      paint();
      const off = S.on('clients', paint);
      el.addEventListener('click', (ev) => { const r = ev.target.closest('[data-slb]'); if (r) PL.nav.push('buyer', { id: r.dataset.slb, n }); });
      return () => { Y.off(); off(); };
    },
  });
})();
