/* «FLASH πωλήσεων & εισπράξεων» (καρτέλα δίπλα στα Υπόλοιπα και στον Τζίρο): η αναφορά 07 του orders, και οι 12 μήνες και σύνολο έτους.
   Στοιχεία στο flash/{έτος} = {d, y, me, cols, m:{μήνας:[[κωδ, πωλητής, στόχος, πωλήσεις, προς εκτέλεση, υπόλ. για 100%, %, υπόλοιπο, υπέρβαση, διαμαρτ., εισπράξεις, εκπτ.%, νέοι]]}}.
   Έρχονται με κάθε ενημέρωση από το orders (μόνο ανάγνωση), και οι μελλοντικοί μήνες (στόχος χωρίς πωλήσεις).
   Το «Σύνολο έτους» το υπολογίζει η σελίδα από τους μήνες: στόχος = άθροισμα και των 12 μηνών.
   Εμφάνιση 28/11/2026· 28/12/2026: πρώτα το νούμερο του μήνα, και ο μήνας αλλάζει με πάτημα πάνω στις μπάρες «μήνα με μήνα» (πριν: 13 κουμπιά
   πάνω και οι ίδιες μπάρες πιο κάτω). Όποιος δεν είναι πωλητής και βλέπει όλον τον πίνακα έχει εδώ το σύνολο όλων. Υπολογισμοί ίδιοι.
   Κάθε χρονιά έχει το δικό της έγγραφο (js/year.js)· η κλειστή ανοίγει στο «Όλο το 2026». */
(function () {
  const PL = window.PL, u = PL.u, S = PL.store, esc = u.esc, eur = u.eur, money = u.money;
  const MN = ['Ιαν', 'Φεβ', 'Μαρ', 'Απρ', 'Μάι', 'Ιουν', 'Ιουλ', 'Αυγ', 'Σεπ', 'Οκτ', 'Νοε', 'Δεκ'];
  const st = { p: {}, all: false, sort: 'pct' };   // p: ποιος μήνας ('Y' = όλο το έτος), για κάθε χρονιά
  const { yearRows, total, ach, curM, row: R } = PL.flash;   /* υπολογισμοί: model.js */
  const SV = (q) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${q}</svg>`;
  const IC = {
    bars: SV('<path d="M5 20v-6M10 20V9M15 20v-8M20 20V4"/>'),
    goal: SV('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>'),
    layers: SV('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'),
    card: SV('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>'),
    tag: SV('<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.3"/>'),
    users: SV('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>'),
    cal: SV('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    trophy: SV('<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8"/>'),
    euro: SV('<path d="M17 6.5A6.5 6.5 0 1 0 17 17.5"/><path d="M4 10.5h9M4 13.5h9"/>'),
    alert: SV('<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.01"/>'),
  };
  /* ένα κουτάκι των στοιχείων: εικονίδιο · ετικέτα · τιμή */
  const cell = (ic, label, val, cls) => `<div><span class="flgi">${ic}</span><span class="flgt"><span class="mu">${label}</span><b class="${cls || ''}">${val}</b></span></div>`;
  /* γραμμή λίστας: εικονίδιο · ετικέτα · τιμή δεξιά (Υπόλοιπα των πελατών μου) */
  const line = (ic, label, val, cls) => `<div><span class="flgi">${ic}</span><span class="mu">${label}</span><b class="${cls || ''}">${val}</b></div>`;
  const head = (ic, t) => `<div class="flhd"><span class="flhi">${ic}</span><h3>${t}</h3></div>`;

  PL.register('flash', {
    title: 'FLASH',
    topTitle: true,
    topTabs: PL.moneyTabs,
    yearly: true,
    render(el, params, e) {
      el.classList.add('gv', 'flv');
      el.innerHTML = `<h2>FLASH</h2><div id="flyr" class="yrw"></div><div id="flb"></div><p class="mu" id="fld" style="font-size:calc(13*var(--u))"></p>`;
      const $ = (q) => el.querySelector(q), ALL = PL.can('flashall');
      const paint = () => {
        const X = Y.M, F = X.flash(), old = X.closed();
        $('#flyr').innerHTML = Y.sw();
        if (!F || !F.m) { $('#fld').textContent = ''; $('#flb').innerHTML = `<p class="mu">${Y.ok('flash') ? `Δεν υπάρχουν ακόμα στοιχεία για το ${X.year()}. Έρχονται με την επόμενη ενημέρωση από το orders.` : 'Φορτώνω…'}</p>`; return; }
        const ms = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], cur = curM(F), rowsOf = (m) => (F.m[m] || []).map(R), of = (L) => L.find((x) => x.code === F.me);
        const sp = st.p[F.y] || (st.p[F.y] = old ? 'Y' : String(cur));
        $('#fld').textContent = 'Από το orders (αναφορά 07), στοιχεία ' + u.fd(F.d) + '.';
        const whole = sp === 'Y', fut = !whole && +sp > cur, L = whole ? yearRows(F) : rowsOf(sp), T = total(L), mine = ms.some((m) => of(rowsOf(m))), per = whole ? 'Όλο το ' + F.y : u.MONTHS[+sp - 1] + ' ' + F.y;
        /* x: ο ίδιος ο πωλητής· αλλιώς (διεύθυνση, λογιστήριο) το σύνολο όλων, αν βλέπει όλον τον πίνακα */
        const me = mine ? of(L) : null, x = me || (!mine && ALL && L.length ? T : null);
        const ranked = L.filter((z) => z.target > 0).sort((a, b) => ach(b) - ach(a)), rank = me && !fut ? ranked.indexOf(me) + 1 : 0;
        const MS = ms.map((m) => { const z = mine ? of(rowsOf(m)) || { sales: 0, target: 0 } : total(rowsOf(m)); return { m, s: z.sales, t: z.target }; }), mx = Math.max(1, ...MS.map((z) => Math.max(z.s, z.t)));
        /* στο σύνολο έτους: πού είμαι ως τον τρέχοντα μήνα (στόχος Ιαν–τρέχων) */
        const toNow = MS.filter((z) => z.m <= cur).reduce((t, z) => t + z.t, 0), past = MS.filter((z) => z.m <= cur && z.t > 0);
        const sub = [mine ? '' : 'Όλοι οι πωλητές', whole ? 'στόχος και των 12 μηνών' : fut ? 'δεν έχει ξεκινήσει' : ''].filter(Boolean).join(' · ');
        let h = '<div class="gcard flme">';
        h += `<div class="fltop"><div><b>${esc(per)}</b>${sub ? `<small>${sub}</small>` : ''}</div>${rank ? `<div class="flrk"><span>${IC.trophy}</span>${rank}ος από ${ranked.length}</div>` : ''}</div>`;
        if (x) {
          const a = ach(x) || 0, gap = x.target - x.sales, w = (v) => (x.target > 0 ? Math.max(0, Math.min(100, v / x.target * 100)) : 0);
          h += `<div class="flhero"><span>${eur(x.sales)}</span><span class="mu"> / στόχος ${eur(x.target)}</span></div>
<div class="flbar"><i style="width:${w(x.sales)}%"></i><b style="left:${w(x.sales)}%;width:${Math.max(0, Math.min(100 - w(x.sales), w(x.pend)))}%"></b></div>
<div class="flrow"><b class="${a >= 100 ? 'up' : 'dn'}">${a.toFixed(1).replace('.', ',')}% του στόχου</b>${x.pend > 0 ? '<span class="mu flpl"><i></i>προς εκτέλεση</span>' : ''}</div>
${!old && sp === String(cur) && gap > 0 ? `<div class="flwarn${gap > x.pend ? '' : ' ok'}"><span>${gap > x.pend ? IC.alert : IC.goal}</span><span>${gap > x.pend ? `Για τον στόχο του ${u.MONTHS_OF[cur - 1]} χρειάζονται ακόμα <b>${money(gap - x.pend)}</b>${x.pend > 0 ? ` (μετά τις παραγγελίες προς εκτέλεση των ${money(x.pend)})` : ''}.` : `Με τις παραγγελίες προς εκτέλεση (${money(x.pend)}) πιάνεται ο στόχος του ${u.MONTHS_OF[cur - 1]}.`}</span></div>` : ''}`;
        } else h += `<p class="mu">Δεν υπάρχουν ακόμα στοιχεία για αυτόν τον μήνα. Έρχονται με την επόμενη ενημέρωση από το orders.</p>`;
        /* μήνας προς μήνα: πωλήσεις (μπάρα) και στόχος (γραμμή)· πάτημα = αυτός ο μήνας */
        h += `<div class="flmon">${MS.map((z) => `<button class="flm${sp === String(z.m) ? ' on' : ''}${z.m > cur ? ' fut' : ''}" data-flp="${z.m}" aria-pressed="${sp === String(z.m)}" aria-label="${u.MONTHS[z.m - 1]}"><span class="flc"><i class="${z.t > 0 && z.s >= z.t ? 'ok' : ''}" style="height:${z.s / mx * 100}%"></i><b style="bottom:${z.t / mx * 100}%"></b></span><span class="fll">${MN[z.m - 1]}</span></button>`).join('')}</div>
<div class="flmf"><span class="mu">Στόχος σε <b>${past.filter((z) => z.s >= z.t).length}</b> από ${u.many(past.length, 'μήνα', 'μήνες')}</span><button class="chip${whole ? ' on' : ''}" data-flp="${whole ? cur : 'Y'}" aria-pressed="${whole}">Όλο το ${F.y}</button></div></div>`;
        if (x) { const gap = x.target - x.sales;
          h += `<div class="fl2"><div class="gcard"><div class="flgrid">
${cell(IC.goal, gap > 0 ? 'Λείπουν για το 100%' : 'Πάνω από τον στόχο', money(Math.abs(gap)), gap > 0 ? 'dn' : 'up')}
${cell(IC.layers, 'Παραγγελίες προς εκτέλεση', money(x.pend))}
${cell(IC.card, 'Εισπράξεις', money(x.coll))}
${cell(IC.tag, 'Εκπτώσεις', x.disc.toFixed(2).replace('.', ',') + '%')}
${cell(IC.users, 'Νέοι πελάτες', x.newc)}
${whole ? cell(IC.cal, 'Στόχος Ιαν–' + MN[cur - 1], eur(toNow)) + cell(IC.goal, 'Επίτευξη Ιαν–' + MN[cur - 1], toNow > 0 ? (x.sales / toNow * 100).toFixed(1).replace('.', ',') + '%' : '—', x.sales >= toNow ? 'up' : 'dn') : ''}
${me ? cell(IC.users, 'Μ.Ο. ομάδας (επίτευξη)', T.target > 0 ? (T.sales / T.target * 100).toFixed(1).replace('.', ',') + '%' : '—') : ''}
</div></div><div class="gcard">${head(IC.euro, mine ? 'Υπόλοιπα των πελατών μου' : 'Υπόλοιπα πελατών')}<div class="gsub">${old ? 'Όπως ήταν στις ' + u.fd(F.d) : 'Τωρινή εικόνα (δεν αλλάζει ανά μήνα)'}</div><div class="fllist">
${line(IC.euro, 'Υπόλοιπο', money(x.bal))}${line(IC.alert, 'Υπέρβαση', money(x.over), x.over > 0 ? 'dn' : '')}${line(IC.card, 'Διαμαρτυρημένα', money(x.prot), x.prot > 0 ? 'dn' : '')}</div></div></div>`;
        }
        /* όλοι οι πωλητές */
        const SK = { pct: (a, b) => (ach(b) ?? -1) - (ach(a) ?? -1), sales: (a, b) => b.sales - a.sales, coll: (a, b) => b.coll - a.coll };
        const rows = L.slice().sort(SK[st.sort]), pc = (x) => (ach(x) == null ? '—' : ach(x).toFixed(0) + '%');
        const tcell = (x, k) => (k === 'pct' ? pc(x) : k === 'disc' ? x.disc.toFixed(1).replace('.', ',') + '%' : k === 'newc' ? x.newc : Math.round(x[k]).toLocaleString('el-GR'));   /* χωρίς «€» σε κάθε κελί (γράφεται μία φορά πάνω), για να χωράει ο πίνακας στο κινητό */
        const C = st.all ? [['target', 'Στόχος'], ['sales', 'Πωλήσεις'], ['pct', '%'], ['pend', 'Προς εκτέλ.'], ['coll', 'Εισπράξεις'], ['disc', 'Εκπτ.'], ['newc', 'Νέοι'], ['bal', 'Υπόλοιπο'], ['over', 'Υπέρβαση'], ['prot', 'Διαμαρτ.']] : [['sales', 'Πωλήσεις'], ['target', 'Στόχος'], ['pct', '%'], ['coll', 'Εισπρ.']];
        /* ο πίνακας όλων των πωλητών μόνο με «FLASH: Όλον τον πίνακα» (αλλιώς μόνο η θέση του, πάνω) */
        if (ALL && L.length) h += `<div class="gcard">${head(IC.users, 'Όλοι οι πωλητές')}<div class="gsub">${esc(per)} · ποσά σε € · ταξινόμηση:</div><div class="chips flsort">${[['pct', '% στόχου'], ['sales', 'πωλήσεις'], ['coll', 'εισπράξεις']].map(([k, l]) => `<button class="chip${st.sort === k ? ' on' : ''}" data-fls="${k}">${l}</button>`).join('')}</div>
<div class="fltw"><table class="fltab"><thead><tr><th>Πωλητής</th>${C.map(([, l]) => `<th>${l}</th>`).join('')}</tr></thead><tbody>${rows.map((x) => `<tr class="${x.code === F.me ? 'me' : ''}"><td>${esc(x.name)}</td>${C.map(([k]) => `<td class="${k === 'pct' && ach(x) != null ? (ach(x) >= 100 ? 'up' : 'dn') : ''}">${tcell(x, k)}</td>`).join('')}</tr>`).join('')}</tbody>
<tfoot><tr><td>Σύνολο</td>${C.map(([k]) => `<td>${tcell(T, k)}</td>`).join('')}</tr></tfoot></table></div>
<p style="margin:10px 0 0"><button id="flall" class="flall">${st.all ? '▾ Λιγότερες στήλες' : '▸ Όλες οι στήλες'}</button></p></div>`;
        $('#flb').innerHTML = h;
      };
      const Y = PL.year.page(e, el, ['flash'], paint);
      paint();
      el.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-flp],[data-fls],#flall'); if (!b) return;
        if (b.dataset.flp) st.p[Y.M.year()] = b.dataset.flp; else if (b.dataset.fls) st.sort = b.dataset.fls; else st.all = !st.all;
        paint();
      });
      return Y.off;
    },
  });
})();
