/* Ανοιχτό πρόγραμμα ημέρας (ίδιο με της παλιάς σελίδας): ταξινόμηση, κάρτες στάσεων, ραντεβού, αφαίρεση με λόγο,
   αλλαγή πελάτη χωρίς τζίρο, προσθήκη πελάτη / νέο κομμωτήριο, ΟΚ-αποθήκευση πρόχειρου.
   Χωριστά κομμάτια (js/plans/): area.js «Στοιχεία περιοχής» · drag.js σύρσιμο · export.js Excel.
   Το «cur» είναι το ανοιχτό πρόγραμμα· αλλαγές γίνονται σε αυτό και γράφονται με savePlan(). */
(function () {
  const PL = window.PL, u = PL.u, M = PL.model, S = PL.store, E = PL.plans, D = PL.dlg, esc = u.esc, money = u.money, db = () => PL.adapter.db;
  const PV = (PL.planview = {});
  let cur = null;                                    // ανοιχτό πρόγραμμα: {id, saved, cities, parts?, created, stops, note, mode, sort, did}
  const plOpen = new Set();                          // στάσεις με ανοιχτές «Προτάσεις»
  let apEdit = '';                                   // πελάτης με ανοιχτό πεδίο ραντεβού
  const arClosed = new Set();                        // κλειστές περιοχές της λίστας ('πρόγραμμα|πόλη|περιοχή|ΤΚ'), μόνο για αυτή τη χρήση
  /* εικονίδια της σελίδας (εμφάνιση 28/11/2026) */
  const SV = (q) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${q}</svg>`;
  const IC = {
    cal: SV('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    pin: SV('<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>'),
    coins: SV('<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v4c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 10v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4M5 14v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4"/>'),
    x: SV('<path d="M6 6l12 12M18 6L6 18"/>'),
    up: SV('<path d="M6 15l6-6 6 6"/>'),
  };
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const cleanPlan = (p) => ({ sort: p.sort || '', mode: p.mode || '', cities: p.cities, parts: p.parts, created: p.created, closed: p.mode === 'free' || (p.stops.length > 0 && p.stops.every((s) => s.done)), stops: p.stops, note: p.note || '' });

  /* ---------- Άνοιγμα ---------- */
  PV.open = (id) => PL.nav.push('planview', { id });
  PV.openNew = (p) => { cur = p; if (p.saved) PL.nav.push('planview', { id: p.id }); else { if (!p.did) p.did = 'd' + Date.now(); PL.nav.push('planview', { did: p.did }); } };   // μόλις δημιουργημένο (ίσως και μη αποθηκευμένο)
  PV.current = () => cur;

  /* καμπάνιες που ενδιαφέρεται (ενεργές, δεν την πήρε ακόμα) */
  const campLine = (id) => M.campsInt(id).map((t) => `<div class="camp">${PL.pct} ${esc(t)}: ενδιαφέρεται</div>`).join('');
  const debtLine = (id) => { const b = S.get('balances', id); if (!b) return ''; const a = +b.amount || 0, o = +b.over || 0, d = +b.bounced || 0; if (Math.abs(a) < 1 && o < 1 && !d) return '';
    return `<div class="debt">💶 ${a < 0 ? 'Πιστωτικό' : 'Χρέος'} ${money(Math.abs(a))}${o > 0 ? ` · <span class="dn">υπέρβαση ${money(o)}</span>` : ''}${d ? ` · <span class="dn">διαμαρτυρημένα ${money(d)}</span>` : ''}${b.d ? ` <span class="mu">(${u.fd(b.d)})</span>` : ''}</div>`; };

  /* ---------- Πρόχειρα (μη αποθηκευμένα προγράμματα) ---------- */
  let pdT = null;
  function draftSave() {
    if (!cur) return;
    if (cur.saved) { if (cur.did) { clearTimeout(pdT); const d = cur.did; delete cur.did; db().remove('pdrafts/' + d).catch(() => {}); } return; }
    if (!cur.did) cur.did = 'd' + Date.now();
    clearTimeout(pdT); const d = cur.did, x = { cities: cur.cities || [], parts: cur.parts, created: cur.created || u.today(), stops: cur.stops || [], note: cur.note || '', mode: cur.mode || '', sort: cur.sort || '', ts: new Date().toISOString() };
    pdT = setTimeout(() => { const doc = clone(x); db().set('pdrafts/' + d, doc).catch(() => {}); }, 600);
  }
  PV.draftsHtml = () => {
    const L = Object.entries(S.all('pdrafts')).sort((a, b) => String(b[1].ts).localeCompare(String(a[1].ts)));
    if (!L.length) return '';
    return '<h3>📝 Πρόχειρα (δεν αποθηκεύτηκαν)</h3>' + L.map(([id, x]) => `<div class="card" style="cursor:default;border-style:dashed"><div class="row"><span class="nm">${esc(E.planName(x))}</span><span class="mu">${u.custs((x.stops || []).length)}</span></div><div class="mu" style="font-size:calc(13*var(--u))">Τελευταία αλλαγή ${esc((() => { try { return new Date(x.ts).toLocaleString('el-GR', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } })())}</div><div style="display:flex;gap:6px;margin-top:8px"><button class="pri" data-pdo="${esc(id)}">▶ Συνέχεια</button><button data-pdx="${esc(id)}">🗑 Διαγραφή</button></div></div>`).join('');
  };
  PV.openDraft = (id) => { const x = S.get('pdrafts', id); if (!x) return; PV.openNew(Object.assign(clone(x), { id: null, saved: false, did: id })); };
  /* ο χρήστης σβήνει πρόχειρο: στον κάδο, με «Αναίρεση» (js/trash.js) */
  PV.deleteDraft = async (id) => { const x = S.get('pdrafts', id); try { await PL.trash.doc('pdrafts/' + id, 'Πρόχειρο προγράμματος · ' + (x ? E.planName(x) : '')); } catch (e) { D.toast('Δεν διαγράφηκε. Έλεγξε τη σύνδεση.'); } };

  /* ---------- Οθόνη ---------- */
  PL.register('planview', {
    title: 'Πρόγραμμα',
    split: ['client', 'visit'],
    /* τάμπλετ, τίποτα πατημένο: δεξιά το φύλλο του επόμενου ανοιχτού πελάτη */
    aside(el, params) {
      const p = params.id && S.get('plans', params.id), s = p && (p.stops || []).find((x) => !x.done);
      if (!s) { el.innerHTML = '<p class="mu pgempty">' + (p ? '✅ Όλες οι επισκέψεις έγιναν.' : 'Πάτα έναν πελάτη από τη λίστα.') + '</p>'; return null; }
      return PL.pages.visit.render(el, { pid: params.id, id: s.id });
    },
    nova: () => PL.menu('Πρόγραμμα ημέρας', [
      { e: '👤', label: 'Πρόσθεσε πελάτη', d: 'από το πελατολόγιο', fn: () => { const i = document.getElementById('pladd'); if (i) { i.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => i.focus(), 350); } } },
      { e: '🆕', label: 'Νέο κομμωτήριο', d: 'δεν υπάρχει στη λίστα', fn: () => { const b = document.getElementById('plnewb'); if (b) { b.click(); b.scrollIntoView({ block: 'center', behavior: 'smooth' }); } } },
    ]),
    render(el, params) {
      /* plsw: «N ανοιχτά ▾», από το ένα ανοιχτό πρόγραμμα στο άλλο (js/nvo.js) */
      el.innerHTML = `<div class="pvtop"><h2 class="pgh pvh"><span class="pghi">${IC.cal}</span><span id="plt"></span></h2><button id="plsw" class="chip" aria-label="Άλλα ανοιχτά προγράμματα" hidden></button></div><div class="pvsub"><div id="plp" class="mu"></div><div id="pllab"></div></div><div id="plsum"></div><div id="plb"></div>
<div style="display:flex;gap:6px;margin-top:12px"><input id="pladd" list="dcl" placeholder="Πρόσθεσε πελάτη…" style="flex:1;min-width:0"><button id="pladdb">Προσθήκη</button></div>
<button id="plpick" style="width:100%;margin-top:6px;padding:12px;border-color:var(--ac);color:var(--ac)">📋 Επιλογή από όλο το πελατολόγιο</button>
<button id="plnewb" style="width:100%;margin-top:6px;padding:12px;border-color:var(--ac);color:var(--ac)">🆕 Νέο κομμωτήριο (δεν υπάρχει στο πελατολόγιο)</button>
<div id="plnew" class="card" style="cursor:default;margin-top:8px" hidden><b>Νέο κομμωτήριο</b>
<div class="mu" style="font-size:calc(13*var(--u))">Μπαίνει ως προσωρινός πελάτης και προστίθεται στο πρόγραμμα. Όταν ανοιχτεί στο σύστημα, το ενώνεις με τον κανονικό από την καρτέλα του.</div>
<label>Όνομα κομμωτηρίου / ιδιοκτήτη</label><input id="pnn" autocomplete="off"><label>Πόλη</label><input id="pnc" list="ccl" autocomplete="off"><label>Διεύθυνση</label><input id="pna" autocomplete="off">
<label>Τηλέφωνο</label><input id="pnp" type="tel" autocomplete="off"><label>Ώρα ραντεβού (αν έχεις κλείσει)</label><input id="pnh" type="time" style="width:auto"><label>Σημείωση (προαιρετικά)</label><input id="pnt" placeholder="π.χ. νέο σαλόνι, δουλεύει L'Oréal" autocomplete="off">
<p style="display:flex;gap:6px;margin:10px 0 0"><button class="pri" id="pnsave">Προσθήκη στο πρόγραμμα</button><button id="pncancel">Άκυρο</button></p><div id="pnst" class="mu"></div></div>
<p id="plact"></p><span id="dclh"></span>`;
      const $ = (s) => el.querySelector(s);
      /* Δοκιμαστικά (lab/, μόνο στη δοκιμαστική έκδοση): κουμπιά για αυτή τη σελίδα από το PL.labActs = [{page, label, fn(planId)}]. */
      const LA = (PL.labActs || []).filter((x) => x.page === 'planview');
      /* δεξιά από τις «επισκέψεις · ημερομηνία» (28/11/2026: δεν πιάνει δική του γραμμή) */
      $('#pllab').innerHTML = LA.map((x, k) => `<button class="chip" data-plab="${k}">${x.label}</button>`).join('');
      $('#pllab').hidden = !LA.length;
      $('#plsw').onclick = () => PL.nvo.list();
      $('#pllab').addEventListener('click', (ev) => { const b = ev.target.closest('[data-plab]'); if (b && cur && cur.saved) LA[+b.dataset.plab].fn(cur.id); });
      let alive = true;
      const canon = E.canonCity;

      const stopOf = (id) => (cur && cur.stops.find((s) => s.id === id)) || null;
      const savePlan = async () => { if (!cur || !cur.saved) return; try { await E.savePlan(cur.id, cleanPlan(cur)); } catch (e) { D.toast('Δεν αποθηκεύτηκε η αλλαγή'); } };

      /* σύρσιμο: η στάση μπαίνει πριν/μετά τον στόχο· σε σειρά «κατά περιοχή» η εφαρμογή μαθαίνει τη διαδρομή */
      const drag = E.drag({ root: el, list: () => $('#plb'), card: '.pcard', onCancel: () => renderPlan(),
        onDrop: (a, b, after) => {
          const mv = stopOf(a.dataset.sk), tg = stopOf(b.dataset.sk);
          if (!mv || !tg) { renderPlan(); return; }
          cur.stops.splice(cur.stops.indexOf(mv), 1); const i = cur.stops.indexOf(tg); cur.stops.splice(after ? i + 1 : i, 0, mv);
          if (cur.sort !== 'tz') E.learnRoute(cur.stops).catch(() => {}); renderPlan(); savePlan();
        } });

      /* ---- σχεδίαση ---- */
      function renderPlan() {
        if (drag.busy()) return;   /* όσο σέρνεις δεν ξαναζωγραφίζεται· στο τέλος ζωγραφίζεται */
        const p = cur; if (!p || !alive) return; const scr = PL.scroller(el), sc = scr.scrollTop;
        $('#plt').textContent = E.planName(p) + E.modeLbl(p.mode); $('#plsum').innerHTML = E.area.sum([...E.selOf(p)], p.id || 'x');
        const open = p.saved && p.mode !== 'free' ? PL.nvo.count() : 0; $('#plsw').hidden = open < 2; $('#plsw').textContent = open + ' ανοιχτά ▾';
        const d = p.stops.filter((s) => s.done).length;
        $('#plp').textContent = p.saved ? d + '/' + (p.stops.length === 1 ? '1 επίσκεψη' : p.stops.length + ' επισκέψεις') + ' · ' + u.fd(p.created) : 'Πρόχειρο: αφαίρεσε ή πρόσθεσε πελάτες και πάτα ΟΚ για να αποθηκευτεί. Αν βγεις, κρατιέται στα «Πρόχειρα» του Προγράμματος ημέρας. Τα τικ για τις επισκέψεις εμφανίζονται μετά το ΟΚ.';
        let h = '', cc = '', ga = '';
        /* ταξινόμηση σαν διακόπτης δύο θέσεων (όπως «Μήνας | Εβδομάδα» στο Ημερολόγιο), για να χωράει σε μία γραμμή */
        h += `<div class="pvsort" role="group" aria-label="Ταξινόμηση"><button class="${p.sort !== 'tz' ? 'on' : ''}" data-psort="area" aria-pressed="${p.sort !== 'tz'}">${IC.pin}Κατά περιοχή</button><button class="${p.sort === 'tz' ? 'on' : ''}" data-psort="tz" aria-pressed="${p.sort === 'tz'}">${IC.coins}Κατά τζίρο</button></div>`;
        const gkey = (c) => (E.areaOf(c) || '') + '|' + (c.zip || ''), gcnt = {}, gn = {};
        p.stops.forEach((x) => { const c = M.byId(x.id); if (c && !x.done) { (gcnt[c.city] = gcnt[c.city] || new Set()).add(gkey(c)); gn[c.city + '|' + gkey(c)] = (gn[c.city + '|' + gkey(c)] || 0) + 1; } });
        /* η πόλη γράφεται μόνο όταν το πρόγραμμα έχει πάνω από μία (με μία, τη λέει ήδη ο τίτλος) */
        const many = Object.keys(gcnt).length > 1, ck = (c) => (p.id || p.did || 'x') + '|' + c.city + '|' + gkey(c);
        const doneL = p.stops.filter((s) => s.done); let dh = false;
        p.stops.filter((s) => !s.done).concat(doneL).forEach((s) => {
          const c = M.byId(s.id); if (!c) return;
          if (s.done && !dh) { dh = true; cc = ''; ga = ''; h += `<h3 class="mu" style="margin-top:22px">✓ Ολοκληρωμένες (${doneL.length})</h3>`; }
          if (!s.done && c.city !== cc) { cc = c.city; ga = ''; if (many) h += `<h3 class="pvcity">${esc(cc)}</h3>`; }
          /* περιοχή (όταν η πόλη έχει 2+): πράσινη μπάρα, πάτημα → κλείνει/ανοίγει */
          if (!s.done) { const g = p.sort === 'tz' || (gcnt[c.city] || new Set()).size < 2 ? '' : gkey(c); if (g && g !== ga) { ga = g; const cl = arClosed.has(ck(c)); h += `<button class="pvar${cl ? ' cl' : ''}" data-pvar="${esc(ck(c))}" aria-expanded="${!cl}"><span class="pvai">${IC.pin}</span><b>${esc(E.areaOf(c) || 'ΤΚ')}</b>${c.zip ? `<span class="mu">· ${esc(c.zip)}</span>` : ''}${cl ? `<span class="pvan">${gn[c.city + '|' + g]}</span>` : ''}<span class="pvac">${IC.up}</span></button>`; } if (g && arClosed.has(ck(c))) return; }
          const callb = PL.call.cbtn(c), mapb = PL.call.map(c), tz = M.tz(c);
          /* κάρτα (εμφάνιση 28/11/2026): τικ · όνομα και διεύθυνση · τζίρος σε πράσινο κουτάκι · ✕ πάνω δεξιά·
             από κάτω Κλήση/Οδηγίες, χρέη/καμπάνιες, και «Προτάσεις | Ραντεβού». Σειρά: κράτα πατημένο το κουτί. */
          h += `<div class="card pcard pvc${s.done ? ' done' : ''}${p.saved ? ' ck' : ''}" data-sk="${esc(s.id)}"><div class="pvt">${p.saved ? `<label class="pvcl"><input type="checkbox" class="pvck" data-done="${esc(s.id)}" ${s.done ? 'checked' : ''} aria-label="Έγινε η επίσκεψη"></label>` : ''}<div class="pvm"><div class="nm" data-open="${esc(c.i)}">${s.appt ? `<span class="appt">🕐 ${esc(s.appt)}</span> ` : ''}${PL.names.badge(c)}${PL.prospects.tag(c)}${esc(c.name)}${s.sos ? ' <span class="dn">🆘 SOS</span>' : ''}${s.zero ? ' <span class="mu">· χωρίς τζίρο</span>' : ''}</div><div class="mu pvad">${esc(c.addr)}</div></div>${tz > 0 ? `<span class="pvtz">${money(tz)}</span>` : ''}<div class="pvx">${s.zero && !s.done ? `<button data-swap="${esc(s.id)}" aria-label="Αλλαγή πελάτη">🔄</button>` : ''}<button data-rm="${esc(s.id)}" aria-label="Αφαίρεση">${IC.x}</button></div></div>${callb || mapb ? `<div class="pvbt">${callb}${mapb}</div>` : ''}${debtLine(c.i)}${campLine(c.i)}${(s.why || (s.say || []).length) && plOpen.has(s.id) ? `<div class="pvwhy">${esc(s.why || '')}${(s.say || []).length ? `<ul>${s.say.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>` : ''}${s.why || (s.say || []).length || !s.done ? `<div class="acts pvacts">${s.why || (s.say || []).length ? `<button class="pvexp" data-exp="${esc(s.id)}">${plOpen.has(s.id) ? '▾ Λιγότερα' : '▸ Προτάσεις'}</button>` : ''}${s.done ? '' : `<button class="pvap" data-appt="${esc(s.id)}">${IC.cal}${s.appt ? 'Ώρα' : 'Ραντεβού'}</button>`}</div>` : ''}${apEdit === s.id ? `<div class="aped"><label style="margin:0;color:var(--tx)">Ραντεβού</label><input type="date" id="apd" data-dk="${esc(s.id)}" value="${esc(s.apptD || p.created || u.today())}"><input type="time" id="apt" data-dk="${esc(s.id)}" value="${esc(s.appt || '')}"><button class="pri" data-apsave="${esc(s.id)}">OK</button>${s.appt ? `<button data-apdel="${esc(s.id)}">Χωρίς ραντεβού</button>` : ''}<button data-apx="1">Άκυρο</button></div>` : ''}</div>`;
        });
        const A = p.stops.filter((s) => s.appt && !s.done && M.byId(s.id)).sort((a, b) => ((a.apptD || '') + a.appt).localeCompare((b.apptD || '') + b.appt));
        if (A.length) h = `<div class="apsum"><b>📅 Ραντεβού:</b> ${A.map((s) => '<b>' + (s.apptD && s.apptD !== p.created ? esc(s.apptD.split('-').reverse().slice(0, 2).join('/')) + ' ' : '') + esc(s.appt) + '</b> ' + esc(M.byId(s.id).name)).join(' · ')}</div>` + h;
        /* η οδηγία για τη σειρά κάτω από τη λίστα (όχι στην κορυφή: εκεί πρέπει να φαίνονται οι πελάτες) */
        if (h && p.saved) h += '<p class="mu" style="font-size:calc(12.5*var(--u));margin:10px 2px">Κράτα πατημένο έναν πελάτη για να αλλάξεις σειρά.</p>';
        $('#plb').innerHTML = h || '<p class="mu">Κανένας πελάτης.</p>'; scr.scrollTop = sc;
        $('#plact').innerHTML = p.saved ? (p.stops.length && p.stops.every((x) => x.done) ? '<div class="warn" style="font-weight:600">✅ Το πρόγραμμα ολοκληρώθηκε</div>' : '') + '<p style="display:flex;gap:6px;flex-wrap:wrap">' + (PL.can('xl') ? '<button class="pri" id="plxls">📤 Excel</button>' : '') + '<button id="pldel">🗑 Διαγραφή προγράμματος</button></p><div id="plxst" class="mu"></div>' : '<button class="pri" id="plok">ΟΚ — αποθήκευση προγράμματος</button>';
        $('#dclh').innerHTML = PL.dcl() + `<datalist id="ccl">${[...new Set(M.clients().map((c) => c.city))].sort((a, b) => a.localeCompare(b, 'el')).map((k) => `<option value="${esc(k)}">`).join('')}</datalist>`;
        draftSave();
      }
      PV.repaint = renderPlan;
      const offs = [];
      /* το πρόγραμμα που ανοίγει: από τη βάση (id) ή πρόχειρο (did). Το αποθηκευμένο διαβάζεται πάντα από την
         αρχή (μπορεί να άλλαξε από τις Εκκρεμότητες, το φύλλο επίσκεψης ή άλλη συσκευή)· το πρόχειρο μένει στο «cur» όσο γυρνάς μέσα-έξω. */
      const start = () => {
        if (!alive) return;
        if (params.id) { const p = S.get('plans', params.id); if (p) cur = Object.assign(clone(p), { id: params.id, saved: true }); else if (!cur || cur.id !== params.id) { PL.nav.back(); return; } }
        else if (params.did) { if (!cur || cur.did !== params.did) { const x = S.get('pdrafts', params.did); if (!x) { PL.nav.back(); return; } cur = Object.assign(clone(x), { id: null, saved: false, did: params.did }); } }
        else { PL.nav.back(); return; }
        renderPlan();
        offs.push(...['plans', 'clients', 'prospects', 'sos', 'balances', 'cats', 'campaigns'].map((c) => S.on(c, () => {
          if (cur && cur.saved && c === 'plans') { const p = S.get('plans', cur.id); if (p) { cur = Object.assign(clone(p), { id: cur.id, saved: true }); } else { cur = null; PL.nav.back(); return; } }
          if (!apEdit && cur) renderPlan();
        })));
      };
      Promise.all([E.use(), S.use('pdrafts'), S.use('campaigns')]).then(start);


      /* ---- αλλαγή πελάτη χωρίς τζίρο ---- */
      async function swapStop(id) {
        const s = stopOf(id); if (!s) return; const old = M.byId(s.id), z = S.get('zskip', s.id) || { n: 0 };
        if ((z.n || 0) >= 1 && !(await D.confirm('Τον «' + (old ? old.name : '') + '» τον αλλάζεις για δεύτερη φορά, οπότε δεν θα σου ξαναπροταθεί για 6 μήνες. Συνέχεια;', 'Ναι, αλλαγή'))) return;
        if (!cur) return;
        const q = E.zeroQueue(E.selOf(cur), new Set(cur.stops.map((x) => x.id))), nx = q.find((c) => old && c.city === old.city) || q[0];
        try { await E.bumpSkip(s.id); } catch (e) { /* τίποτα */ }
        if (!cur) return; const kk = cur.stops.findIndex((x) => x.id === s.id); if (kk < 0) return;
        if (!nx) { D.toast('Δεν υπάρχει άλλος πελάτης χωρίς τζίρο στην περιοχή.'); return; }
        cur.stops[kk] = { id: nx.i, why: 'Νέα πρόταση πελάτη χωρίς τζίρο', say: [], done: false, zero: true }; renderPlan(); savePlan();
        try { const r = await E.suggestOne(nx); if (!cur) return; const i2 = cur.stops.findIndex((y) => y.id === nx.i); if (i2 >= 0) { cur.stops[i2].why = r.why || cur.stops[i2].why; cur.stops[i2].say = r.say; renderPlan(); savePlan(); } } catch (e) { /* μένει η «Νέα πρόταση» */ }
      }

      /* ---- τικ επίσκεψης ---- */
      el.addEventListener('change', async (ev) => {
        const s = ev.target.dataset.done && stopOf(ev.target.dataset.done); if (!s) return;
        const wasAll = cur.stops.every((x) => x.done);
        s.done = ev.target.checked; s.doneDate = s.done ? u.today() : ''; renderPlan(); savePlan();
        E.PLDONE = cur.mode !== 'free' && s.done && !wasAll && cur.stops.every((x) => x.done) ? { p: clone(cur) } : null;
        /* Επίσκεψη και SOS γράφονται στο παρασκήνιο· η ερώτηση δεν περιμένει τη βάση. */
        Promise.all([E.setVisit(s.id, s.done), s.done ? E.clearSos(s.id) : null]).catch(() => D.toast('Δεν αποθηκεύτηκε η επίσκεψη. Δοκίμασε ξανά.'));
        if (s.done) {
          const c = M.byId(s.id);
          let r = false; if (c) { try { r = await PL.notes.ask(c); } catch (x) { D.toast('Δεν αποθηκεύτηκαν τα σχόλια. Δοκίμασε ξανά από την καρτέλα.'); } }
          if (r === null) {   /* ✕: κατά λάθος τικ → βγαίνει */
            if (!cur) return; const s2 = cur.stops.find((x) => x.id === s.id); if (s2) { s2.done = false; s2.doneDate = ''; } E.PLDONE = null; renderPlan(); savePlan();
            E.setVisit(s.id, false).catch(() => D.toast('Δεν αποθηκεύτηκε. Δοκίμασε ξανά.')); return;
          }
          if (E.PLDONE) E.finishPlan();
        }
      });

      /* ---- κλικ ---- */
      el.addEventListener('click', async (ev) => {
        const t = ev.target;
        try {
          const pa = t.closest('[data-pvar]');
          if (pa) { const k = pa.dataset.pvar; arClosed.has(k) ? arClosed.delete(k) : arClosed.add(k); renderPlan(); return; }
          const at = t.closest('[data-atog]');
          if (at) { E.area.toggle(at.dataset.atog); renderPlan(); return; }
          const ap = t.closest('[data-apick]');
          if (ap && cur) { E.area.pick(cur.id || 'x', ap.dataset.apick); $('#plsum').innerHTML = E.area.sum([...E.selOf(cur)], cur.id || 'x'); return; }
          if (!cur) return;
          /* τάμπλετ: πάτημα στην κάρτα ή στο όνομα (όχι σε κουμπί) → φύλλο επίσκεψης δεξιά */
          const pc = t.closest('.pcard');
          if (PL.WIDE.matches && cur.saved && pc && !t.closest('button,input,a,label,select,textarea')) { PL.nav.push('visit', { pid: cur.id, id: pc.dataset.sk }); return; }
          /* κινητό: πάτημα οπουδήποτε στο κουτί του πελάτη (όχι σε κουμπί) → καρτέλα (28/11/2026· χωρίς κουμπί «Καρτέλα») */
          const op = t.closest('[data-open]') || (pc && !t.closest('button,input,a,label,select,textarea') && pc.querySelector('[data-open]'));
          if (op) PL.nav.push('client', { id: op.dataset.open });
          else if (t.dataset.rm !== undefined) {
            const sid = t.dataset.rm, c = M.byId(sid);
            const RS = [['later', 'Άλλη φορά (ξαναμπαίνει κανονικά)'], ['closed', 'Έκλεισε το κομμωτήριο'], ['no', 'Δεν ενδιαφέρεται'], ['x', 'Άκυρο']];
            const ri = await D.choice('Γιατί βγαίνει ο «' + (c ? c.name : '') + '» από το πρόγραμμα;', RS.map((r) => r[1])), rr = (RS[ri] || ['x'])[0];
            if (rr === 'x' || !stopOf(sid)) return;
            cur.stops = cur.stops.filter((s) => s.id !== sid); renderPlan(); savePlan();
            try { await E.setExit(sid, rr); } catch (e) { D.toast('Δεν αποθηκεύτηκε ο λόγος. Δοκίμασε ξανά από την καρτέλα του.'); }
          }
          else if (t.dataset.swap !== undefined) await swapStop(t.dataset.swap);
          else if (t.dataset.exp !== undefined) { const id = t.dataset.exp; plOpen.has(id) ? plOpen.delete(id) : plOpen.add(id); renderPlan(); }
          else if (t.id === 'plok') {
            t.disabled = true; const id = 'pl' + Date.now(); cur.id = id; cur.saved = true; params.id = id; delete params.did;
            try { await E.savePlan(id, cleanPlan(cur)); } catch (e) { cur.saved = false; delete params.id; params.did = cur.did; D.toast('Δεν αποθηκεύτηκε'); t.disabled = false; return; }
            renderPlan();
          }
          else if (t.dataset.psort) { const m = t.dataset.psort; cur.stops = m === 'tz' ? E.tzSort(cur.stops) : E.routeSort(cur.stops); cur.sort = m === 'tz' ? 'tz' : 'area'; renderPlan(); savePlan(); }
          else if (t.id === 'plxls') { t.disabled = true; const st = $('#plxst'); st.textContent = 'Ετοιμάζω το Excel…'; st.textContent = await E.exportXlsx(cur); t.disabled = false; }
          else if (t.id === 'pldel') { $('#plact').innerHTML = `<span>Σίγουρα θες να διαγράψεις το πρόγραμμα «${esc(E.planName(cur))}»;</span><br><button class="pri" id="pldy" style="background:#d9382f;border-color:#d9382f;margin-top:8px">Ναι, διαγραφή</button> <button id="pldn" style="margin-top:8px">Άκυρο</button>`; }
          else if (t.id === 'pldn') renderPlan();
          else if (t.id === 'pldy') { const id = cur.id, nm = E.planName(cur); try { await PL.trash.doc('plans/' + id, 'Πρόγραμμα · ' + nm); } catch (e) { D.toast('Δεν διαγράφηκε. Έλεγξε τη σύνδεση.'); return; } cur = null; PL.nav.back(); }
          else if (t.id === 'pladdb') {
            const id = PL.dclId($('#pladd').value), c = M.byId(id);
            if (!c) { D.toast('Διάλεξε πελάτη από τη λίστα'); return; }
            if (cur.stops.some((s) => s.id === id)) { $('#pladd').value = ''; return; }
            E.insertStop(cur, { id, why: 'Προστέθηκε από εσένα', say: [], done: false, added: true });
            $('#pladd').value = ''; renderPlan(); savePlan();
          }
          else if (t.id === 'plpick') {
            PL.nav.push('smpick', {
              title: 'Για το πρόγραμμα: ' + E.planName(cur) + ' · όσοι είναι ήδη μέσα φαίνονται γκρι', cities: cur.cities,
              inSet: () => new Set(((cur && cur.stops) || []).map((s) => s.id)),
              onOk: async (ids) => { if (!cur) return; ids.forEach((id) => { if (!M.byId(id) || cur.stops.some((s) => s.id === id)) return; E.insertStop(cur, { id, why: 'Προστέθηκε από εσένα', say: [], done: false, added: true }); }); await savePlan(); },
            });
          }
          else if (t.id === 'plnewb') {
            const f = $('#plnew'); f.hidden = !f.hidden;
            if (!f.hidden) { ['pnn', 'pna', 'pnp', 'pnt', 'pnh'].forEach((k) => { $('#' + k).value = ''; }); $('#pnc').value = (cur.cities && cur.cities[0]) || ''; $('#pnst').textContent = ''; setTimeout(() => $('#pnn').focus(), 50); }
          }
          else if (t.id === 'pncancel') $('#plnew').hidden = true;
          else if (t.id === 'pnsave') {
            const name = $('#pnn').value.trim(), st = $('#pnst');
            if (!name) { st.textContent = 'Γράψε όνομα.'; return; }
            t.disabled = true;
            const prg = (pc, msg) => { st.innerHTML = `<div class="pbw"><div class="pbt"><span>${msg}</span><span>${pc}%</span></div><div class="pbar"><i style="width:${pc}%"></i></div></div>`; };
            prg(10, 'Αποθηκεύω το κομμωτήριο…');
            try {
              const id = await PL.drafts.saving(el, E.newProspect({ name, city: canon($('#pnc').value || ''), addr: $('#pna').value.trim(), phone: $('#pnp').value.trim() }), 'pnn pnc pna pnp pnt pnh'), c = M.byId(id);
              prg(45, 'Αποθηκεύω τη σημείωση…'); const note = $('#pnt').value.trim();
              if (note) { try { await PL.notes.update(id, (d) => { d.code = d.code || 'ΝΕΟΣ'; d.entries.unshift({ d: u.today(), products: '', text: note, todo: '', next: '' }); }); } catch (e) { /* τίποτα */ } }
              const stp = { id, why: 'Νέο κομμωτήριο' + (note ? ': ' + note : ''), say: [], done: false, added: true }, ht = $('#pnh').value; if (ht) { stp.appt = ht; stp.apptD = cur.created || u.today(); }
              E.insertStop(cur, stp); void c;
              prg(75, 'Ενημερώνω το πρόγραμμα…'); await savePlan(); await E.setManual(id); prg(100, 'Έτοιμο'); await new Promise((r) => setTimeout(r, 350));
              st.innerHTML = ''; $('#plnew').hidden = true; renderPlan();
            } catch (e) { st.textContent = 'Δεν αποθηκεύτηκε. Δοκίμασε ξανά.'; }
            t.disabled = false;
          }
          /* ραντεβού */
          else if (t.dataset.appt !== undefined) { apEdit = apEdit === t.dataset.appt ? '' : t.dataset.appt; renderPlan(); setTimeout(() => { const i = document.getElementById('apt'); if (i) i.focus(); }, 50); }
          else if (t.dataset.apx) { apEdit = ''; renderPlan(); }
          else if (t.dataset.apsave !== undefined) {
            const s = stopOf(t.dataset.apsave), v = ($('#apt') || {}).value || '', dv = ($('#apd') || {}).value || '';
            if (s) { if (v) { s.appt = v; s.apptD = dv || cur.created || u.today(); } else { delete s.appt; delete s.apptD; } }
            apEdit = ''; renderPlan(); savePlan();
          }
          else if (t.dataset.apdel !== undefined) { const s = stopOf(t.dataset.apdel); if (s) { delete s.appt; delete s.apptD; } apEdit = ''; renderPlan(); savePlan(); }
        } catch (e) { D.toast('Δεν έγινε. Δοκίμασε ξανά.'); }
      });

      return () => {
        alive = false; offs.forEach((f) => f()); PV.repaint = null; apEdit = ''; drag.off();
      };
    },
  });

  /* Όταν τελειώσει ένα πρόγραμμα: εφέ «Ολοκληρώθηκε» και γυρνάμε στην Αρχική. */
  E.PLDONE = null;
  E.finishPlan = () => { const pd = E.PLDONE; E.PLDONE = null; if (!pd) return; D.celebrate(pd.p, () => PL.nav.home()); };
})();
