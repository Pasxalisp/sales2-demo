/* Σελίδες αιτημάτων τεχνικού (27/11/2026, js/treq.js· νέα εμφάνιση 29/11/2026, ίδια με τις ανανεωμένες σελίδες):
   «Αιτήματα» (treqs) = η λίστα του τεχνικού (κάτω μπάρα): καρτέλες με αριθμούς και χρώμα ανά στάδιο — Νέα · Σε αναμονή · Ραντεβού (ανά
   πόλη, κλείνει) · Ολοκληρωμένα — και από κάτω μόνο της καρτέλας που διάλεξες. Κάρτα: όνομα, κατάσταση (ή ημερομηνία ραντεβού),
   πόλη · περιοχή, από ποιον · πότε, σημείωμα σε απαλό κίτρινο.
   «Ολοκληρωμένα» (PL.treq.history, 28/12/2026, ιδέα Πασχάλη) = το ιστορικό, για τεχνικό ΚΑΙ πωλητή (στην κορυφή της «Τεχνική υποστήριξη»):
   τι ζητήθηκε, τι έγινε και πότε, με αναζήτηση, φίλτρα, ανά μήνα. Στο άνοιγμα της εφαρμογής έρχονται μόνο τα ανοιχτά και τα πρόσφατα·
   εδώ φέρνει από τον server το διάστημα που διάλεξες (org.treqDone).
   «Αίτημα» (treq) = ένα αίτημα, για τεχνικό και πωλητή: πελάτης (Κλήση, Οδηγίες), πρόοδος σε 4 σταθμούς, ραντεβού (μολυβάκι = αλλαγή),
   σημείωμα, σχόλια τεχνικού, ενέργειες, κατηγορίες ✓ φέτος/πέρσι, ιστορικό.
   Τεχνικός: ΕΝΑ μεγάλο πράσινο κουμπί για το επόμενο βήμα, τα υπόλοιπα μικρά από κάτω (απόφαση Πασχάλη 29/11):
     Νέο → Αποδοχή (+ Κλείσε ραντεβού) · Αποδεκτό → Κλείσε ραντεβού (+ Αναβολή, Ολοκληρώθηκε) · Ραντεβού → Ολοκληρώθηκε (+ Αναβολή)
     · Αναβολή → Νέο ραντεβού (+ Ολοκληρώθηκε). Ολοκληρώθηκε πάντα με υποχρεωτικά σχόλια, σε αναδυόμενο με το πληκτρολόγιο ανοιχτό (PL.dlg.text).
   Σπάνια, στις ••• πάνω δεξιά: «Άλλος τεχνικός» (Μοιράζει αιτήματα) και «Ακύρωση αιτήματος» (μόνο ο πωλητής που το έστειλε).
   Υπεύθυνος τεχνικών (28/11): η ίδια λίστα για ΟΛΟΥΣ τους τεχνικούς, ανά τεχνικό (με μετρητές), μόνο ανάγνωση. */
(function () {
  const PL = window.PL, u = PL.u, S = PL.store, D = PL.dlg, esc = u.esc, T = () => PL.treq;
  const COLS = ['treq', 'treqstat', 'clients'];
  const SV = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    check: SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    cal: SV('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>'),
    pen: SV('<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
    back: SV('<path d="M9 14l-4-4 4-4"/><path d="M5 10h9a5 5 0 0 1 0 10h-2"/>'),
    note: SV('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'),
    rep: SV('<path d="M12 21a9 9 0 1 0-9-9"/><path d="M8 12.5l3 3 5-6"/>'),
    user: SV('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>'),
    clock: SV('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    chev: SV('<path d="M9 6l6 6-6 6"/>'),
    inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M3.5 13.5h4l2.5 3h4l2.5-3h4"/></svg>',   /* εισερχόμενα (επιλογή Πασχάλη 29/11, αντί για κλειδί) */
    pin: SV('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  };
  /* κατάσταση σε μικρό σήμα, στο χρώμα του σταδίου: Νέο πράσινο, Ραντεβού χρυσό, Αποδεκτό/Αναβολή (σε αναμονή) πορτοκαλί,
     Ολοκληρώθηκε γκρι, Ακυρώθηκε κόκκινο. Στη λίστα το «σε αναμονή» λέει και τι θέλει. */
  const KIND = { new: 'nw', acc: 'pp', appt: 'ap', post: 'pp', cancel: 'cx', done: 'dn' };
  const WANT = { acc: 'Αποδεκτό · θέλει ραντεβού', post: 'Αναβολή · νέο ραντεβού' };
  const pill = (r, list) => `<span class="trp ${KIND[r.st] || ''}">${esc((list && WANT[r.st]) || T().ST[r.st] || r.st)}</span>`;
  const apptChip = (r) => `<span class="trap">${IC.cal}${esc(T().when(r.appt))}</span>`;
  const short = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const first = (n) => String(n || '').split(' ')[0];
  const noteBox = (t, full) => `<div class="trnote">${IC.note}<div>${full ? '<b>Σημείωμα πωλητή</b>' : ''}${esc(t)}</div></div>`;

  function card(id, r) {
    const c = r.c || {}, from = T().isLead() ? first(r.sname) + ' → ' + first(r.tname) : 'από ' + first(r.sname);
    return `<div class="card trcd" data-tr="${esc(id)}"><div class="trct"><div class="trcl"><div class="nm">${esc(c.name)}</div>` +
      `<div class="mu">${esc(c.city)}${c.area ? ' · ' + esc(c.area) : ''}</div><div class="mu">${esc(from)} · ${esc(u.fd(r.sent).slice(0, 5))}</div></div>` +
      `<div class="trcr">${r.st === 'appt' ? apptChip(r) : pill(r, true)}<span class="trgo">${IC.chev}</span></div></div>` +
      (r.note ? noteBox(short(r.note, 140)) : '') + '</div>';
  }

  /* καρτέλες στην κορυφή της σελίδας, L = [[κλειδί, κείμενο, πλήθος]]· row = χαμηλές, κείμενο και αριθμός σε μία γραμμή (πωλητής) */
  PL.treq.tabs = (L, cur, row) => `<div class="trcnts${row ? ' row' : ''}" role="tablist">${L.map(([k, t, n]) => `<button class="trcnt t-${k}${cur === k ? ' on' : ''}" role="tab" aria-selected="${cur === k}" data-tab="${k}"><span>${t}</span><b>${n}</b></button>`).join('')}</div>`;

  /* καρτέλες της λίστας: ένα στάδιο τη φορά, με το χρώμα του (πρόταση Πασχάλη 29/11), με αυτή τη σειρά: Νέα πράσινο ·
     Σε αναμονή πορτοκαλί · Ραντεβού χρυσό · Ολοκληρωμένα γκρι. Ανοίγει το στάδιο που άφησε ο χρήστης, αλλιώς τα Νέα αν υπάρχουν, αλλιώς τα Ραντεβού. */
  const TABS = [['new', 'Νέα', ['new']], ['wait', 'Σε αναμονή', ['acc', 'post']], ['appt', 'Ραντεβού', ['appt']]];
  const tabKey = () => 'pl.treqTab.' + ((PL.adapter.org.me || {}).id || '');
  const tabGet = () => { try { return localStorage.getItem(tabKey()) || ''; } catch (e) { return ''; } };
  const tabSet = (k) => { try { localStorage.setItem(tabKey(), k); } catch (e) { /* τίποτα */ } };

  PL.register('treqs', {
    title: 'Αιτήματα',
    split: ['treq', 'client'],
    aside: (el) => { el.innerHTML = '<p class="mu" style="margin-top:20px">Διάλεξε αίτημα από τη λίστα.</p>'; },
    render(el, params) {
      el.innerHTML = `<h2 class="pgh"><span class="pghi">${IC.inbox}</span>Αιτήματα</h2><div id="trh"></div><div id="trl"></div><div id="trdv" hidden></div>`;
      const $ = (s) => el.querySelector(s);
      COLS.forEach((c) => S.use(c));
      const lead = T().isLead(), sel = { t: '', tab: params.tab || tabGet() };   /* υπεύθυνος: φίλτρο τεχνικού ('' = όλοι) */
      const shut = new Set();                                    /* πόλεις ραντεβού που έκλεισε ο χρήστης */
      const hist = T().historyTab($('#trl'), $('#trdv'), params);
      const paint = () => {
        const A = T().list(), L = sel.t ? A.filter(([, r]) => r.tid === sel.t) : A;
        const G = {};
        TABS.forEach(([k, , st]) => { G[k] = L.filter(([, r]) => st.includes(r.st)); });
        G.appt.sort((a, b) => (a[1].appt < b[1].appt ? -1 : 1));
        if (sel.tab !== 'done' && !TABS.some(([k]) => k === sel.tab)) sel.tab = G.new.length ? 'new' : 'appt';
        /* υπεύθυνος: ένα κουτί ανά τεχνικό (ανοιχτά · ραντεβού · νέα), πάτημα = μόνο αυτού */
        const techs = []; A.forEach(([, r]) => { if (!techs.some((t) => t.id === r.tid)) techs.push({ id: r.tid, name: r.tname || '' }); });
        techs.sort((a, b) => a.name.localeCompare(b.name, 'el'));
        const cnt = (tid, st) => A.filter(([, r]) => r.tid === tid && st.includes(r.st)).length;
        const head = !lead ? '' : `<div class="trtechs">${techs.map((t) => `<button class="trtk${sel.t === t.id ? ' on' : ''}" data-tk="${esc(t.id)}"><b>${esc(t.name)}</b>` +
          `<span>${cnt(t.id, ['new', 'acc', 'appt', 'post'])} ανοιχτά · ${cnt(t.id, ['appt'])} ραντεβού${cnt(t.id, ['new']) ? ' · <em>' + cnt(t.id, ['new']) + ' νέα</em>' : ''}</span></button>`).join('')}</div>` +
          (sel.t ? '<p><button class="shlink" data-tk="">‹ Όλοι οι τεχνικοί</button></p>' : '');
        /* ό,τι ακύρωσε ο πωλητής την τελευταία εβδομάδα: να μην πάει τζάμπα ο τεχνικός */
        const w = u.addDays(u.today(), -7), cx = L.filter(([, r]) => r.st === 'cancel' && (r.upd || '') >= w).map(([, r]) => (r.c || {}).name || '');
        const n = T().doneCount(), R = G[sel.tab] || [], cards = (rows) => rows.map(([id, r]) => card(id, r)).join('');
        let body;
        if (sel.tab === 'done') body = '';
        else if (!A.length && !n) body = `<p class="mu">${lead ? 'Δεν υπάρχουν αιτήματα ακόμα.' : 'Δεν σου έχουν στείλει ακόμα αίτημα. Μόλις σου στείλει ένας πωλητής, θα έρθει εδώ.'}</p>`;
        else if (!R.length) body = `<p class="mu trempty">${{ new: 'Κανένα νέο αίτημα.', appt: 'Κανένα κλεισμένο ραντεβού.', wait: 'Τίποτα σε αναμονή.' }[sel.tab]}</p>`;
        else if (sel.tab === 'appt') {
          /* ραντεβού ανά πόλη (κανόνας Πασχάλη: ομαδοποίηση ανά πόλη), πόλεις με τη σειρά του πρώτου ραντεβού */
          const cities = []; R.forEach(([, r]) => { const k = (r.c && r.c.city) || ''; if (!cities.includes(k)) cities.push(k); });
          body = cities.map((k) => { const rows = R.filter(([, r]) => ((r.c && r.c.city) || '') === k);
            return `<details class="trcity"${shut.has(k) ? '' : ' open'} data-city="${esc(k)}"><summary>${IC.pin}<b>${esc(k || 'Χωρίς πόλη')}</b> (${rows.length})</summary>${cards(rows)}</details>`; }).join('');
        } else body = cards(R);
        $('#trh').innerHTML = head + (A.length || n ? T().tabs(TABS.map(([k, t]) => [k, t, G[k].length]).concat([['done', 'Ολοκληρωμένα', n]]), sel.tab) : '') + (cx.length && sel.tab !== 'done' ? `<button class="shlink trcx" data-tab="done">Ακυρώθηκε: ${esc(short(cx.join(', '), 48))} ›</button>` : '');
        $('#trl').innerHTML = `<div class="trtab t-${sel.tab}">${body}</div>`;
        hist(sel.tab === 'done', sel.t ? (techs.find((t) => t.id === sel.t) || {}).name : '');
        T().markSeen();
      };
      paint();
      const offs = COLS.map((c) => S.on(c, paint));
      el.addEventListener('toggle', (ev) => { const d = ev.target; if (d.dataset && 'city' in d.dataset) { if (d.open) shut.delete(d.dataset.city); else shut.add(d.dataset.city); } }, true);
      el.addEventListener('click', (ev) => {
        const g = ev.target.closest('[data-tab]'); if (g) { params.tab = sel.tab = g.dataset.tab; if (sel.tab !== 'done') tabSet(sel.tab); paint(); return; }
        const k = ev.target.closest('[data-tk]'); if (k) { sel.t = sel.t === k.dataset.tk ? '' : k.dataset.tk; paint(); return; }
        const c = ev.target.closest('#trl [data-tr]'); if (c) PL.nav.push('treq', { id: c.dataset.tr });
      });
      return () => { hist(false); offs.forEach((f) => f()); };
    },
  });

  /* «Ολοκληρωμένα»: διαστήματα [κείμενο, από, έως (χωρίς αυτή τη μέρα)] */
  const SPAN = { y12: ['12 μήνες', () => [u.addDays(u.today(), -365), '']], now: ['Φέτος', () => [u.today().slice(0, 4) + '-01-01', '']],
    last: ['Πέρσι', () => { const y = +u.today().slice(0, 4); return [(y - 1) + '-01-01', y + '-01-01']; }], all: ['Όλα', () => ['', '']] };
  const MN = ['Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'];
  const PAGE = 40, got = {};   /* got[διάστημα] = {αίτημα: στοιχεία} όπως ήρθαν από τον server, για όσο είναι ανοιχτή η εφαρμογή */
  const at = (r) => (r.rep && r.rep.at) || r.upd || r.sent || '';

  /* η καρτέλα «Ολοκληρωμένα» μιας σελίδας: δείχνει το ιστορικό (box) στη θέση των ανοιχτών (list) και το ξαναφτιάχνει μόνο αν αλλάξει ο τεχνικός */
  PL.treq.historyTab = (list, box, p) => { let off = null, w0 = '';
    return (on, who) => { list.hidden = on; box.hidden = !on; if (off && (!on || w0 !== (who || ''))) { off(); off = null; } if (on && !off) { w0 = who || ''; off = PL.treq.history(box, p, w0); } }; };

  /* Το ιστορικό μέσα στο box. p: οι παράμετροι της σελίδας (q = έτοιμη αναζήτηση)· εκεί μένουν και τα φίλτρα, για να τα βρεις όπως τα άφησες όταν
     γυρνάς από ένα αίτημα. who: μόνο ενός τεχνικού (υπεύθυνος τεχνικών). Επιστρέφει το κλείσιμο. */
  PL.treq.history = (box, p, who) => {
    const el = document.createElement('div'); box.replaceChildren(el);
    el.innerHTML = '<input id="tdq" type="search" placeholder="Πελάτης, τι ζητήθηκε, τι έγινε…" aria-label="Αναζήτηση στα ολοκληρωμένα"><div class="fchips" id="tdf"></div><div id="tdl"></div>';
    const $ = (s) => el.querySelector(s), f = p.done || (p.done = { q: p.q || '', who: '', city: '', span: p.q ? 'all' : 'y12' });
    let show = PAGE, off = false, alive = true;
    $('#tdq').value = f.q;
    /* ο τεχνικός και ο υπεύθυνος: από ποιον πωλητή· ο πωλητής: ποιος τεχνικός */
    const side = T().techSide() || T().isLead(), whoOf = (r) => (side ? r.sname : r.tname) || '', whoLbl = side ? 'Πωλητής' : 'Τεχνικός';
    const rows = () => { const m = Object.assign({}, got[f.span]), [a, b] = SPAN[f.span][1]();
      T().list().forEach(([id, r]) => { if (!T().open(r) && at(r) >= a && (!b || at(r) < b)) m[id] = r; else delete m[id]; });   // ό,τι έχει ήδη η συσκευή είναι το πιο φρέσκο
      return Object.entries(m).filter(([, r]) => !who || r.tname === who).sort((x, y) => (at(x[1]) < at(y[1]) ? 1 : -1)); };
    const chip = (k, lbl, L, v, all) => (L.length > 1 || v ? `<label class="fchip${v && v !== 'y12' ? ' on' : ''}"><span>${esc(v ? (L.find((x) => x[0] === v) || [v, v])[1] : lbl)}</span> ▾<select data-f="${k}" aria-label="${lbl}">${all ? `<option value="">${all}</option>` : ''}${L.map(([a, b]) => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select></label>` : '');
    const uniq = (L) => [...new Set(L.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'el')).map((x) => [x, x]);
    const paint = () => {
      const A = rows(), q = u.nn(f.q), L = A.filter(([, r]) => { const c = r.c || {}; return (!f.who || whoOf(r) === f.who) && (!f.city || c.city === f.city) && (!q || u.nn([c.name, c.code, c.city, c.area, r.note, r.rep && r.rep.t, r.sname, r.tname].join(' ')).includes(q)); });
      $('#tdf').innerHTML = chip('who', whoLbl, uniq(A.map(([, r]) => whoOf(r))), f.who, 'Όλοι') + chip('city', 'Πόλη', uniq(A.map(([, r]) => (r.c || {}).city)), f.city, 'Όλες οι πόλεις') + chip('span', 'Διάστημα', Object.entries(SPAN).map(([k, v]) => [k, v[0]]), f.span);
      const cnt = {}; L.forEach(([, r]) => { const m = at(r).slice(0, 7); cnt[m] = (cnt[m] || 0) + 1; });
      let mo = '';
      $('#tdl').innerHTML = (off ? '<p class="mu">Χωρίς σύνδεση φαίνονται μόνο τα πρόσφατα.</p>' : got[f.span] ? '' : '<p class="mu">Φορτώνω…</p>') + L.slice(0, show).map(([id, r]) => {
        const c = r.c || {}, m = at(r).slice(0, 7), h = m === mo ? '' : `<h3>${MN[+m.slice(5) - 1] || ''} ${m.slice(0, 4)} <span class="mu">${cnt[m]} ${cnt[m] === 1 ? 'αίτημα' : 'αιτήματα'}</span></h3>`; mo = m;
        const d = (x) => esc(u.fd(String(x || '').slice(0, 10)).slice(0, 5)), cx = r.st === 'cancel';
        return h + `<div class="card trdn" data-tr="${esc(id)}"><div class="row"><span class="nm">${esc(c.name)}</span><span class="trp ${cx ? 'cx' : 'ok'}">${cx ? '✕' : '✓'} ${d(at(r))}</span></div>` +
          `<div class="mu">${esc(c.city)} · ${side ? 'από ' + esc(first(r.sname)) + (T().isLead() ? ' → ' + esc(first(r.tname)) : '') : esc(first(r.tname))} · στάλθηκε&nbsp;${d(r.sent)}</div>` +
          (r.note ? `<p><b class="mu">${side ? 'Ζήτησε' : 'Ζήτησα'}:</b> ${esc(short(r.note, 160))}</p>` : '') + (cx ? '<p class="dn">Ακυρώθηκε</p>' : r.rep ? `<p><b class="up">Τι έγινε:</b> ${esc(short(r.rep.t, 220))}</p>` : '') + '</div>'; }).join('') +
        (L.length > show ? `<button class="trmore" id="tdmore">Δείξε κι άλλα (${L.length - show})</button>` : '') + (!L.length && (off || got[f.span]) ? `<p class="mu trempty">${A.length ? 'Κανένα δεν ταιριάζει.' : 'Κανένα ολοκληρωμένο αίτημα σε αυτό το διάστημα.'}</p>` : '');
    };
    const load = async () => { off = false; if (got[f.span]) { paint(); return; } paint(); const k = f.span, [a, b] = SPAN[k][1]();
      try { got[k] = Object.fromEntries(await PL.adapter.org.treqDone(a, b)); } catch (e) { off = true; }
      if (alive && k === f.span) paint(); };
    load();
    const offs = COLS.map((c) => S.on(c, paint));
    $('#tdq').addEventListener('input', (e) => { f.q = e.target.value; show = PAGE; paint(); });
    $('#tdf').addEventListener('change', (e) => { f[e.target.dataset.f] = e.target.value; show = PAGE; if (e.target.dataset.f === 'span') load(); else paint(); });
    el.addEventListener('click', (ev) => {
      if (ev.target.id === 'tdmore') { show += PAGE; paint(); return; }
      const c = ev.target.closest('[data-tr]'); if (!c) return;
      const id = c.dataset.tr; if (!T().get(id)) T().keep(id, got[f.span][id]);
      PL.nav.push('treq', { id });
    });
    return () => { alive = false; offs.forEach((x) => x()); el.remove(); };
  };

  /* σπάνιες ενέργειες ενός αιτήματος (••• πάνω δεξιά): ποιες ισχύουν για τον συνδεδεμένο */
  const mine = (r) => !!PL.adapter.org.me && r.sid === PL.adapter.org.me.id;
  const canMove = (r) => T().open(r) && T().canMove() && T().techs().length > 1;
  async function moveTo(id) {
    const r0 = T().get(id), L = T().techs().filter((x) => x.id !== r0.tid); if (!L.length) return;
    const i = await D.choice('Σε ποιον τεχνικό να πάει το αίτημα για τον «' + ((r0.c || {}).name || '') + '»;', L.map((x) => x.name).concat(['Άκυρο']));
    if (i == null || i < 0 || i >= L.length) return;
    try { await T().move(id, L[i].id); D.toast('Το αίτημα πήγε στον τεχνικό ' + L[i].name); } catch (e) { D.toast((e && e.message) || 'Δεν αποθηκεύτηκε'); }
  }
  async function cancel(id) {
    if (!await D.confirm('Να ακυρωθεί το αίτημα για τον «' + ((T().get(id).c || {}).name || '') + '»; Ο τεχνικός θα το δει ως ακυρωμένο.', 'Ναι, ακύρωση')) return;
    try { await T().cancel(id); D.toast('Το αίτημα ακυρώθηκε'); } catch (e) { D.toast((e && e.message) || 'Δεν αποθηκεύτηκε'); }
  }

  /* ενέργειες του τεχνικού ανά κατάσταση: [κύριο, ...μικρά]· [id, εικονίδιο, κείμενο] */
  const ACTS = {
    new: [['tracc', 'check', 'Αποδοχή'], ['trappt', 'cal', 'Κλείσε ραντεβού']],
    acc: [['trappt', 'cal', 'Κλείσε ραντεβού'], ['trpost', 'back', 'Αναβολή'], ['trfin', 'check', 'Ολοκληρώθηκε']],
    appt: [['trfin', 'check', 'Ολοκληρώθηκε'], ['trpost', 'back', 'Αναβολή']],
    post: [['trappt', 'cal', 'Νέο ραντεβού'], ['trfin', 'check', 'Ολοκληρώθηκε']],
  };

  PL.register('treq', {
    title: 'Αίτημα',
    nova: (p) => {
      const r = p && T().get(p.id); if (!r) return [];
      const L = PL.menu('Αίτημα', []);
      if (canMove(r)) L.push({ e: '🧰', label: 'Άλλος τεχνικός', d: 'το αίτημα πάει σε άλλον τεχνικό', fn: () => moveTo(p.id) });
      if (mine(r) && T().open(r)) L.push({ e: '✕', label: 'Ακύρωση αιτήματος', d: 'ο τεχνικός το βλέπει ως ακυρωμένο', fn: () => cancel(p.id) });
      return L;
    },
    render(el, params) {
      const id = params.id;
      const ui = { form: '' };   /* ανοιχτή φόρμα: '' | 'appt' | 'rep' */
      COLS.forEach((c) => S.use(c));
      const paint = () => {
        const r = T().get(id);
        if (!r) { el.innerHTML = '<div class="warn"><b>Δεν βρέθηκε το αίτημα</b>Ίσως δεν έχουν φορτώσει ακόμα τα δεδομένα.</div>'; return; }
        const tech = T().isTech(), lead = T().isLead(), c0 = r.c || {}, c = PL.model.byId(r.cid) || Object.assign({ i: r.cid }, c0), open = T().open(r), act = tech && open;
        const who = lead ? `Από <b>${esc(r.sname)}</b> στον τεχνικό <b>${esc(r.tname)}</b> · ${esc(u.fd(r.sent))}`
          : tech ? `Από <b>${esc(r.sname)}</b> · ${esc(u.fd(r.sent))}` : `Στον τεχνικό <b>${esc(r.tname)}</b> · στάλθηκε ${esc(u.fd(r.sent))}`;
        const log = (r.log || []).slice().reverse().map((x) => `<div class="trli0"><span>${esc(u.fd(x.at.slice(0, 10)).slice(0, 5))} ${esc(x.at.slice(11, 16))}</span>${esc(x.st === 'new' ? 'Στάλθηκε' : x.st === 'move' ? 'Στον τεχνικό ' + (x.to || '') : T().ST[x.st] || x.st)}</div>`).join('');
        let acts = '';
        if (act && ACTS[r.st]) {
          const [main, ...rest] = ACTS[r.st];
          acts = `<div class="tracts"><button class="trmain" id="${main[0]}">${IC[main[1]]}${main[2]}</button>` +
            (rest.length ? `<div class="trsub">${rest.map(([k, i, t]) => `<button id="${k}">${IC[i]}${t}</button>`).join('')}</div>` : '') + '</div>';
          if (ui.form === 'appt') { const [d, t] = (r.appt || '').split('T');
            acts += `<div class="trform"><label for="trd">Μέρα και ώρα</label><div style="display:flex;gap:6px"><input type="date" id="trd" value="${esc(d || '')}" style="flex:1"><input type="time" id="trt" value="${esc(t || '10:00')}" style="flex:none;width:120px" aria-label="Ώρα"></div>` +
              '<p><button class="pri" id="trapptok">Αποθήκευση</button> <button id="trx">Άκυρο</button></p></div>'; }
        }
        el.innerHTML = PL.sheet.head(c0, esc(c0.addr) + (c0.addr && c0.city ? ', ' : '') + esc(c0.city) + (r.st === 'appt' ? `<div>${apptChip(r)}</div>` : ''), r.st === 'appt' ? '' : pill(r)) +
          PL.sheet.acts(PL.sheet.call(c), PL.sheet.map(c)) +
          `<div class="trwho">${who}</div>` + T().steps(r) +
          (r.st === 'appt' ? `<div class="trappt">${IC.cal}<span>Ραντεβού: <b>${esc(T().when(r.appt))}</b></span>${act ? `<button class="trpen" id="trappt" aria-label="Αλλαγή ραντεβού">${IC.pen}</button>` : ''}</div>` : '') +
          (r.note ? noteBox(r.note, true) : '') +
          (r.rep ? `<div class="trrep">${IC.rep}<div><b>Σχόλια τεχνικού · ${esc(r.tname || '')} · ${esc(u.fd(r.rep.at.slice(0, 10)))}</b>${esc(r.rep.t)}</div></div>` : '') +
          acts + `<h3>Τι δουλεύει</h3>${T().catsTable(c0)}` +
          (PL.model.byId(r.cid) ? `<button class="trwide" id="trcard">${IC.user}Καρτέλα πελάτη</button>` : '') +
          `<details class="trlog"><summary>${IC.clock}Ιστορικό αιτήματος</summary>${log}</details>`;
      };
      paint();
      const offs = COLS.map((c) => S.on(c, () => { if (!el.querySelector('.trform')) paint(); }));
      el.addEventListener('click', async (ev) => {
        const b = ev.target.closest('button'); if (!b || !b.id) return;
        const $ = (s) => el.querySelector(s);
        try {
          if (b.id === 'trcard') { PL.nav.push('client', { id: T().get(id).cid }); return; }
          if (b.id === 'trx') { ui.form = ''; paint(); return; }
          if (b.id === 'trappt') { ui.form = 'appt'; paint(); const d = $('#trd'); if (d) d.scrollIntoView({ block: 'center' }); return; }
          /* «Ολοκληρώθηκε»: σχόλια σε αναδυόμενο με το πληκτρολόγιο ανοιχτό (Πασχάλης 29/11: η φόρμα μέσα στη σελίδα μπέρδευε) */
          if (b.id === 'trfin') {
            const t = await D.text({ title: 'Σχόλια', sub: (T().get(id).c || {}).name || '',
              ph: 'Τι είπατε, τι δείξατε, τι χρειάζεται ο πελάτης… (τα βλέπει ο πωλητής)', ok: 'Ολοκλήρωση', need: 'Γράψε σύντομα τι έγινε για να ολοκληρωθεί.' });
            if (t === null) return;
            await T().finish(id, t); ui.form = ''; D.toast('Ολοκληρώθηκε. Τα σχόλια πήγαν στον πωλητή.'); paint(); return;
          }
          b.disabled = true;
          if (b.id === 'tracc') { await T().accept(id); D.toast('Αποδεκτό. Ο πωλητής το βλέπει.'); }
          else if (b.id === 'trpost') { await T().postpone(id); D.toast('Αναβλήθηκε. Ο πωλητής το βλέπει.'); }
          else if (b.id === 'trapptok') { await T().appoint(id, $('#trd').value, $('#trt').value); ui.form = ''; D.toast('Ραντεβού ' + T().when(T().get(id).appt) + '. Ο πωλητής το βλέπει.'); }
          paint();
        } catch (e) { D.toast((e && e.message) || 'Δεν αποθηκεύτηκε'); b.disabled = false; }
      });
      return () => offs.forEach((f) => f());
    },
  });
})();
