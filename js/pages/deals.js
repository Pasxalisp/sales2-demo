/* «Συμφωνίες»: λίστα πελατών με στόχο, ρυθμός, πρόταση παραγγελιών και μήνυμα στον πελάτη (SMS / αντιγραφή).
   Δίπλα στο «Μήνυμα» το «✓ Ενημερώθηκε» κρατά την τελευταία ημερομηνία που ενημερώθηκε ο πελάτης (συλλογή dealmsg,
   χωριστά από το deals/all ώστε να μη σβήνεται στον συγχρονισμό με το orders).
   Εκθέτει PL.deals.line / PL.deals.click ώστε να δουλεύουν και μέσα στην καρτέλα πελάτη και στο φύλλο συμφωνίας (deal.js). */
(function () {
  const PL = window.PL, u = PL.u, M = PL.model, S = PL.store, esc = u.esc, eur = u.eur;
  const r10 = (v) => Math.ceil(v / 10) * 10;
  /* X: το μοντέλο της χρονιάς (js/year.js)· όπου λείπει, φέτος */
  const list = (X) => Object.entries((X || M).dealsAll()).filter(([k]) => k[0] !== '_' && M.byId(k));
  const sums = (L) => ({ n: L.length, goal: L.reduce((a, [, x]) => a + (x.goal || 0), 0), ty: L.reduce((a, [, x]) => a + (x.ty || 0), 0) });
  const pct = (T) => (T.goal ? Math.round(T.ty / T.goal * 100) : 0);
  /* Δικές μου σημειώσεις ανά συμφωνία (συλλογή dealmsg/{cid}): d = τελευταία «✓ Ενημερώθηκε», ign = η χρονιά που μπήκε σε «Αγνόηση» (ως το 2026
     γραφόταν σκέτο true). Ισχύουν για τη συμφωνία της χρονιάς τους: του χρόνου όλα ξεκινούν από την αρχή.
     Χωριστά από το deals/all, για να μη σβήνονται στον συγχρονισμό με το orders. */
  const mine = (id) => S.get('dealmsg', id) || {};
  const sent = (id, X) => { const d = mine(id).d || ''; return +d.slice(0, 4) === (X || M).year() ? d : ''; };
  const ignored = (id, X) => { const g = mine(id).ign; return (g === true ? 2026 : g) === (X || M).year(); };
  const dmy = (d) => { const [y, m, dd] = d.split('-'); return dd + '/' + m + '/' + y.slice(2); };
  /* Μήνυμα | ✓ Ενημερώθηκε (με την τελευταία ημερομηνία από κάτω) και από κάτω μικρό «🚫 Αγνόηση» / «↩ Επαναφορά». */
  const btns = (id, label) => { const d = sent(id), ig = ignored(id);
    return `<div class="dlbtns"><button data-dlm="${esc(id)}">💬 ${label}</button><button class="dlsb${d ? ' on' : ''}" data-dlsent="${esc(id)}">✓ Ενημερώθηκε<span>${d ? dmy(d) : 'όχι ακόμα'}</span></button></div>` +
      `<div class="dlig"><button data-dlign="${esc(id)}">${ig ? '↩ Επαναφορά' : '🚫 Αγνόηση'}</button></div>`; };
  async function save(id, patch, msg) {
    const doc = Object.assign({}, mine(id), patch); if (!doc.ign) delete doc.ign;
    try { await PL.adapter.db.set('dealmsg/' + id, doc); PL.dlg.toast(msg); } catch (e) { PL.dlg.toast('Δεν αποθηκεύτηκε'); }
  }
  const markSent = (id) => save(id, { d: u.today() }, '✓ Ενημερώθηκε σήμερα (' + dmy(u.today()) + ')');
  const toggleIgnore = (id) => (ignored(id) ? save(id, { ign: 0 }, '↩ Η συμφωνία γύρισε στη θέση της') : save(id, { ign: M.year() }, '🚫 Σε αγνόηση: πήγε στο τέλος της λίστας'));
  /* Πάτημα σε «Μήνυμα», «Ενημερώθηκε», «Αγνόηση» (λίστα ή καρτέλα) ή στο κουτί της καρτέλας (άνοιγμα/κλείσιμο). Γυρνά true αν το χειρίστηκε. */
  const click = (t) => { const m = t.closest('[data-dlm]'), s = t.closest('[data-dlsent]'), g = t.closest('[data-dlign]'), o = t.closest('[data-dlt]');
    if (m) { open(m.dataset.dlm); return true; } if (s) { markSent(s.dataset.dlsent); return true; } if (g) { toggleIgnore(g.dataset.dlign); return true; }
    if (o) { toggle(o.closest('.dlk')); return true; } return false; };

  /* Πρόταση: ό,τι απομένει, μοιρασμένο στους μήνες που μένουν μετά τον τρέχοντα (π.χ. Οκτώβριο → 2: Νοέμβριος, Δεκέμβριος).
     Υπολογίζεται κάθε φορά από τη σημερινή ημερομηνία, άρα αλλάζει μόνη της κάθε μήνα. Τον Δεκέμβριο: μία παραγγελία.
     avg: πόσα παίρνει συνήθως τον μήνα· στην αρχή της χρονιάς από τους τελευταίους 12 μήνες, μετά από όσα πήρε φέτος. */
  function plan(id) {
    const x = M.dealsAll()[id]; if (!x) return null; const i = M.deal(x); if (i.done) return null; const d = M.today(), g = M.early() && M.gold({ i: id });
    const el = Math.max(1, (d - new Date(d.getFullYear(), 0, 1)) / (30.44 * 864e5)), avg = g ? Math.max(g[1], g[2] - g[0] + g[1]) / 12 : (x.ty || 0) / el;
    const Mn = 11 - d.getMonth(), N = Math.max(1, Mn), per = r10(i.left / N);
    const when = Mn >= 2 ? 'Για τους ' + Mn + ' μήνες που απομένουν, είναι ' + Mn + ' παραγγελίες των ~' + eur(per)
      : Mn === 1 ? 'Για τον μήνα που απομένει, είναι 1 παραγγελία των ~' + eur(per)
      : 'Μέχρι το τέλος του έτους, είναι μία παραγγελία των ~' + eur(per);
    return { N, per, avg, when };
  }
  /* κόκκινη κάτω από 70%, κίτρινη 70–99%, πράσινη στο 100%· η κάθετη γραμμή (πού θα έπρεπε να είναι σήμερα) μόνο φέτος */
  const bar = (x, X) => { const Z = X || M, i = Z.deal(x), p = Math.min(100, i.pct), col = i.done ? '#23875a' : i.pct >= 70 ? '#d9a91f' : '#d9382f';
    return `<div class="dlbar"><i style="width:${p}%;background:${col}"></i>${Z.closed() ? '' : `<s style="left:${Math.min(100, Z.yearFrac() * 100)}%" title="Πού θα έπρεπε να είναι σήμερα"></s>`}</div>`; };
  /* Το κουτί συμφωνίας μέσα στην καρτέλα πελάτη: κλειστό σε δύο γραμμές (ποσό, %, μπάρα, μένουν, ρυθμός) με κουμπί 💬 Μήνυμα·
     με πάτημα ανοίγει (φέτος/πέρσι, ανά μήνα, πρόταση, «Ενημερώθηκε», «Αγνόηση»). Το ανοιχτό/κλειστό το θυμάται η συσκευή.
     Κλειστή χρονιά: μόνο πώς έκλεισε. Φέτος χωρίς συμφωνία ακόμα: το λέει, με την περσινή δίπλα. */
  const OPEN_K = 'pl.dlopen';
  const isOpen = () => { try { return localStorage.getItem(OPEN_K) === '1'; } catch (e) { return false; } };
  const toggle = (box) => { const on = box.classList.toggle('open'); try { localStorage.setItem(OPEN_K, on ? '1' : '0'); } catch (e) { /* τίποτα */ } };
  const head = (t, p) => `<div class="row"><b style="color:var(--sem)">🤝 ${t}</b>${p == null ? '' : `<b style="white-space:nowrap">${Math.round(p)}%</b>`}</div>`;
  const strong = (v) => `<b style="color:var(--tx)">${v}</b>`;
  function line(id, X) {
    const Z = X || M, y = Z.year(), x = Z.dealsAll()[id];
    if (!x) { const p = Z.closed() ? null : Z.before().dealsAll()[id]; if (!p) return '';
      return `<div class="dlbox">${head('Συμφωνία ' + y)}<div class="mu">${list(Z).length ? 'Δεν έχει συμφωνία φέτος.' : 'Δεν έχει μπει ακόμα.'} Πέρσι ${eur(p.goal)}, έκλεισε στο ${Math.round(Z.before().deal(p).pct)}%</div></div>`; }
    const i = Z.deal(x);
    if (Z.closed()) return `<div class="dlbox">${head('Συμφωνία ' + y + ': ' + eur(x.goal), i.pct)}${bar(x, Z)}<div class="mu">Έκανε ${strong(eur(x.ty))}${i.done ? ' · <b style="color:var(--ok)">✓ Την έπιασε</b>' : ', έλειψαν ' + strong(eur(i.left))}</div></div>`;
    const ig = ignored(id), d = sent(id), P = i.done ? null : plan(id);
    const sub = i.done ? `Φέτος ${eur(x.ty)} · <b style="color:var(--ok)">✓ Την έπιασε</b>`
      : `Μένουν ${strong(eur(i.left))} · ${i.ahead >= 0 ? '<span class="up">▲ μπροστά ' + eur(i.ahead) + '</span>' : '<span class="dn">▼ πίσω ' + eur(-i.ahead) + '</span>'}`;
    const row = (l, v) => `<div class="dlr"><span>${l}</span><span style="color:var(--tx)">${v}</span></div>`;
    return `<div class="dlbox dlk${ig ? ' dlx' : ''}${isOpen() ? ' open' : ''}"><div class="dlkh"><div class="dlkm" data-dlt="1" role="button" aria-label="Λεπτομέρειες συμφωνίας">` +
      `${head('Συμφωνία ' + eur(x.goal) + (ig ? ' <span class="mu" style="font-weight:400">· σε αγνόηση</span>' : ''), i.pct)}${bar(x)}` +
      `<div class="dlr"><span>${sub}</span><span class="dlkc" aria-hidden="true">▾</span></div></div>` +
      `<button class="dlkmsg" data-dlm="${esc(id)}" aria-label="Μήνυμα στον πελάτη">${PL.icon.msg}</button></div>` +
      `<div class="dlkd">${row('Φέτος / πέρσι', eur(x.ty) + ' / ' + eur(x.ly))}${i.done || i.last ? '' : row('Χρειάζεται', '~' + eur(i.perM) + '/μήνα')}${P ? row('💡 Πρόταση', P.N + ' × ~' + eur(P.per)) + row('Συνήθως παίρνει', '~' + eur(P.avg) + '/μήνα') : ''}` +
      `<div class="dlr dlka"><span>Ενημερώθηκε: ${strong(d ? dmy(d) : 'όχι ακόμα')}</span><span class="dlkb"><button class="dlsb${d ? ' on' : ''}" data-dlsent="${esc(id)}">✓ Ενημερώθηκε</button><button data-dlign="${esc(id)}">${ig ? '↩ Επαναφορά' : 'Αγνόηση'}</button></span></div></div></div>`;
  }

  /* Κείμενο μηνύματος (ένα): χαιρετισμός ανάλογα με την ώρα, συμφωνία / μέχρι σήμερα / απομένουν, πρόταση. Χωρίς υπογραφή. */
  function text(id) {
    const x = M.dealsAll()[id], i = M.deal(x), P = plan(id);
    return PL.sheet.greet() + '\nΜια σύντομη ενημέρωση για τη συμφωνία μας Goldwell για το ' + M.year() + '.' +
      '\n\nΣυμφωνία: ' + eur(x.goal) + '\nΜέχρι σήμερα: ' + eur(x.ty) + ' (' + Math.round(i.pct) + '%)' +
      (i.done ? '\n✓ Η συμφωνία πιάστηκε!' : '\nΑπομένουν: ' + eur(i.left) + ' (μέχρι τέλος του έτους)') +
      (P ? '\n\n' + P.when + '.' : '');
  }

  /* Παράθυρο μηνύματος (φύλλο στο κάτω μέρος). */
  let md = null, MID = null;
  function ensureModal() {
    if (md && document.body.contains(md)) return md;
    md = document.createElement('div'); md.id = 'dlm'; md.style.display = 'none';
    md.style.cssText = 'display:none;position:fixed;inset:0;z-index:55;background:rgba(0,0,0,.45);align-items:flex-end;justify-content:center;padding:12px';
    md.innerHTML = '<div style="background:var(--card,#fff);color:var(--tx);border-radius:20px;padding:16px;max-width:440px;width:100%;margin-bottom:env(safe-area-inset-bottom,0px)"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b id="dlmt" style="color:var(--sem)"></b><button id="dlmx" aria-label="Κλείσιμο" style="padding:4px 12px">✕</button></div><textarea id="dlmb" rows="9" style="width:100%;margin-top:8px;box-sizing:border-box;font-size:calc(15*var(--u));line-height:1.4"></textarea><div class="mu" id="dlmn" style="font-size:calc(12*var(--u));margin:4px 0 8px"></div><div style="display:flex;gap:8px"><a class="btn" id="dlms" href="#" target="_blank" rel="noopener" style="flex:1;text-align:center;background:#23875a;border-color:#23875a;color:#fff;margin:0;font-weight:700">📱 Άνοιγμα SMS</a><button id="dlmc" style="flex:1;font-weight:700">📋 Αντιγραφή</button></div></div>';
    document.body.appendChild(md);
    md.addEventListener('click', async (e) => {
      const t = e.target;
      if (t === md || t.id === 'dlmx') { md.style.display = 'none'; return; }
      if (t.id === 'dlms') { fill(); setTimeout(() => { md.style.display = 'none'; }, 300); return; }
      if (t.id === 'dlmc') {
        const ta = md.querySelector('#dlmb'); let ok = false;
        try { await navigator.clipboard.writeText(ta.value); ok = true; } catch (x) { ta.focus(); ta.select(); try { ok = document.execCommand('copy'); } catch (y) { /* τίποτα */ } }
        t.textContent = ok ? '✓ Αντιγράφηκε' : 'Επίλεξε & αντέγραψε'; setTimeout(() => { t.textContent = '📋 Αντιγραφή'; }, 2000);
      }
    });
    md.querySelector('#dlmb').addEventListener('input', () => fill());
    return md;
  }
  function fill() {
    const c = M.byId(MID), num = c ? PL.names.mobile(c) : '';
    md.querySelector('#dlms').href = PL.call.sms(c, md.querySelector('#dlmb').value);
    md.querySelector('#dlmn').textContent = num ? 'Θα ανοίξει το SMS προς ' + num + ' με το κείμενο έτοιμο. Το στέλνεις εσύ.' : 'Δεν βρήκα κινητό για τον πελάτη. Το SMS θα ανοίξει χωρίς παραλήπτη.';
  }
  function open(id) {
    if (!M.dealsAll()[id]) return; ensureModal(); MID = id;
    md.querySelector('#dlmt').textContent = '💬 ' + (M.byId(id) || {}).name;
    md.querySelector('#dlmb').value = text(id); fill(); md.style.display = 'flex';
  }
  PL.deals = { list, sums, pct, plan, text, msg: open, click, sent, ignored, bar, line };

  /* σειρές· σε κλειστή χρονιά δεν υπάρχει «πίσω από τον ρυθμό» */
  const by = (f) => (X) => (a, b) => f(X.deal(b[1])) - f(X.deal(a[1])), city = (x) => M.byId(x[0]).city || '';
  const SORTS = { left: ['Μένουν περισσότερα', by((i) => i.left), 'Έλειψαν περισσότερα'], behind: ['Πιο πίσω', by((i) => -i.ahead), ''], pct: ['Μικρότερο %', by((i) => -i.pct)], city: ['Πόλη', () => (a, b) => city(a).localeCompare(city(b), 'el')] };
  let sortK = 'left';

  PL.register('deals', {
    title: 'Συμφωνίες',
    split: ['client', 'deal'],
    yearly: true,
    aside: (el, params, e) => PL.dealSheet.aside(el, e),   /* deal.js: ποιους να ενημερώσεις */
    render(el, params, e) {
      el.innerHTML = '<h2 style="color:var(--sem)">🤝 Συμφωνίες Goldwell</h2><div id="dlyr" class="yrw"></div><div id="dlsum"></div><div id="dlsort" class="chips" style="margin:6px 0"></div><div id="dll"></div><p class="mu" id="dlsrc" style="font-size:calc(12*var(--u))"></p>';
      ['clients', 'prospects', 'dealmsg'].forEach((c) => S.use(c));
      const $ = (q) => el.querySelector(q);
      const box = (T, X, foot) => `<div class="dlbox" style="margin-top:0"><div class="row"><b>${u.many(T.n, 'συμφωνία', 'συμφωνίες')} · ${eur(T.goal)}</b><b>${pct(T)}%</b></div>${bar(T, X)}${foot}</div>`;
      const two = (a, b) => `<div class="dlr"><span>${a}</span><span>${b}</span></div>`;
      const paint = () => {
        if (!Y.ok('deals')) return;
        const X = Y.M, old = X.closed(), L = list(X), T = sums(L), nd = L.filter(([, x]) => X.deal(x).done).length, left = eur(Math.max(0, T.goal - T.ty));
        $('#dlyr').innerHTML = Y.sw();
        if (!L.length) { /* η χρονιά δεν έχει ακόμα συμφωνίες: πώς έκλεισαν οι περσινές */
          const P = X.before(), PT = old ? { n: 0 } : sums(list(P));
          $('#dlsort').innerHTML = ''; $('#dll').innerHTML = ''; $('#dlsrc').textContent = '';
          $('#dlsum').innerHTML = !PT.n ? '<p class="mu">Δεν υπάρχουν συμφωνίες.</p>' : `<p class="mu">Δεν έχουν μπει ακόμα συμφωνίες για το ${X.year()}. Έρχονται με την ενημέρωση από το orders.</p><h3>Πώς έκλεισαν πέρσι</h3><button class="dlprev" data-yr="${P.year()}">${box(PT, P, two('Έκαναν ' + eur(PT.ty), 'Δες τις μία μία ›'))}</button>`;
          return;
        }
        $('#dlsum').innerHTML = old ? box(T, X, two('Έκαναν ' + eur(T.ty), 'Έλειψαν ' + left) + two(`<span class="up">✓ ${nd} την έπιασαν</span>`, `<span class="dn">✕ ${L.length - nd} δεν την έπιασαν</span>`))
          : box(T, X, two('Φέτος ' + eur(T.ty), 'Μένουν ' + left) + two(`<span class="up">✓ ${nd} την έπιασαν</span>`, `<span class="dn">▼ ${L.filter(([, x]) => !X.deal(x).done && X.deal(x).ahead < 0).length} πίσω από τον ρυθμό</span>`));
        const SO = Object.entries(SORTS).map(([k, [l, f, o]]) => [k, old && o != null ? o : l, f]).filter((x) => x[1]), cur = SO.find((x) => x[0] === sortK) || SO[0], sort = cur[2](X);
        $('#dlsort').innerHTML = SO.map(([k, l]) => `<button class="chip${k === cur[0] ? ' on' : ''}" data-dls="${k}">${l}</button>`).join('');
        /* οι συμφωνίες σε αγνόηση πάνε τέρμα κάτω, αχνά (μετράνε κανονικά στα σύνολα) */
        const on = L.filter(([id]) => !ignored(id, X)).sort(sort), off = L.filter(([id]) => ignored(id, X)).sort(sort), ok = '<b style="color:var(--ok)">✓ Την έπιασε</b>';
        const card = ([id, x]) => { const c = M.byId(id), i = X.deal(x), P = old ? null : plan(id);
          return `<div class="card dlc${ignored(id, X) ? ' dlx' : ''}" data-dlo="${esc(id)}"><div class="row"><span class="nm">${esc(c.name)}</span><b style="white-space:nowrap">${Math.round(i.pct)}%</b></div><div class="mu">${esc(c.city)} · συμφωνία ${eur(x.goal)}</div>${bar(x, X)}` +
            (old ? two('Έκανε ' + eur(x.ty), i.done ? ok : 'Έλειψαν ' + strong(eur(i.left))) : two('Φέτος ' + eur(x.ty), i.done ? ok : 'Μένουν ' + strong(eur(i.left)) + (i.last ? '' : ' · ~' + eur(i.perM) + '/μήνα'))) +
            (P ? `<div class="dlr" style="color:var(--tx)"><span>💡 ${P.N} × ~${eur(P.per)}</span><span class="mu">συνήθως ~${eur(P.avg)}/μήνα</span></div>` : '') + (old ? '' : btns(id, 'Μήνυμα')) + '</div>'; };
        $('#dll').innerHTML = on.map(card).join('') + (off.length ? `<h3 class="mu" id="dlxh" style="margin-top:22px">🚫 Σε αγνόηση (${off.length})</h3>` + off.map(card).join('') : '');
        $('#dlsrc').textContent = 'Πηγή: orders, «GOLDWELL – Πελάτες με συμφωνίες» (' + (u.fd(X.date('deals')) || '—') + ').' + (old ? '' : ' Η κάθετη γραμμή δείχνει πού θα έπρεπε να είναι σήμερα με σταθερό ρυθμό.');
      };
      const Y = PL.year.page(e, el, ['deals', 'cats'], paint);
      paint();
      const offs = ['clients', 'dealmsg'].map((c) => S.on(c, paint));
      el.addEventListener('click', (ev) => {
        const t = ev.target, s = t.closest('[data-dls]'), o = t.closest('[data-dlo]');
        if (s) { sortK = s.dataset.dls; paint(); } else if (click(t)) { /* μήνυμα / ενημερώθηκε / αγνόηση */ } else if (o) PL.nav.push(PL.WIDE.matches ? 'deal' : 'client', { id: o.dataset.dlo });   /* τάμπλετ: φύλλο συμφωνίας δεξιά */
      });
      return () => { Y.off(); offs.forEach((f) => f()); };
    },
  });
})();
