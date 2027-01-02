/* Μία παραγγελία (νέο παραγγελιόχαρτο, απόφαση 10/12/2026 — claude/pelatologio-v2/paraggelia-prodiagrafes.md).
   Τάμπλετ πρώτα. Κεφαλίδα όπως το orders, «Αποθήκευση παραγγελίας» (με κανόνα έγκρισης) και μετά αυτόματη αποθήκευση σε κάθε αλλαγή,
   είδη με τη σειρά του orders (στοκ, Πέρσι→Φέτος, κίτρινοι κωδικοί), καλάθι σε δύο προβολές (Δίπλα-δίπλα / Παράθυρο),
   δώρα και έκπτωση 0–100, «Έκπτωση σε όλα», αναίρεση/επανάληψη, ερώτηση πριν από κάθε αφαίρεση, «Ολοκληρώθηκε», κείμενο για το orders,
   «Ιστορικό» (πότε καταχωρήθηκε / ολοκληρώθηκε / κλειδώθηκε: μόνο μεγάλη οθόνη, δικαίωμα «ordh», 14/12/2026).
   Ποτέ αποστολή στο orders. params: {id} υπάρχουσα · {cid} νέα για πελάτη · {} νέα (διαλέγεις πελάτη). */
(function () {
  const PL = window.PL, u = PL.u, M = PL.model, S = PL.store, esc = u.esc, money = u.money, db = () => PL.adapter.db, O = () => PL.orders;
  const VKEY = 'pl.orderView', NARROW = window.matchMedia('(max-width: 900px)');
  const getView = () => { try { return localStorage.getItem(VKEY) || 'win'; } catch (e) { return 'win'; } };   // αρχικά «Παράθυρο», μετά η τελευταία επιλογή
  const setView = (v) => { try { localStorage.setItem(VKEY, v); } catch (e) { /* τίποτα */ } };
  const N101 = [...Array(101).keys()];
  const sel = (k, c, v, dis, lab) => `<select class="od-n" data-${k}="${esc(c)}" ${dis ? 'disabled' : ''} aria-label="${lab}">${N101.map((i) => `<option${i === (+v || 0) ? ' selected' : ''}>${i}</option>`).join('')}</select>`;
  const opts = (L, v) => L.map((x) => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
  const hms = () => { const d = new Date(); return [d.getHours(), d.getMinutes(), d.getSeconds()].map(u.pad).join(':'); };
  const ICU = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
  const ICH = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/></svg>';
  const when = (at) => { const d = new Date(at); return isNaN(d) ? '' : `${u.pad(d.getDate())}/${u.pad(d.getMonth() + 1)}/${d.getFullYear()} ${u.pad(d.getHours())}:${u.pad(d.getMinutes())}`; };
  const ICR = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="m15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg>';

  PL.register('order', {
    title: 'Παραγγελία',
    render(el, params) {
      let id = params.id || null, cur = null, hdOpen = false, U = [], R = [], svT = null, dirty = false, busy = null, gone = false, saveErr = false, lastT = '';
      ['orders', 'clients', 'prospects', 'ocat', 'items', 'balances', 'deals', 'brands'].forEach((c) => S.use(c));
      el.innerHTML = `<div class="odp">
        <div class="od-top"><h1 id="odt">Παραγγελία</h1><span id="odst"></span><button class="od-s od-hib" id="odhi" hidden aria-expanded="false">${ICH}Ιστορικό</button><span class="od-sv" id="odsv"></span>
          <span class="od-ur" id="odur"><button id="odun" aria-label="Αναίρεση" title="Αναίρεση">${ICU}</button><button id="odre" aria-label="Επανάληψη" title="Επανάληψη">${ICR}</button></span>
          <span class="od-vw" id="odvw" role="group" aria-label="Προβολή"><button data-v="side">Δίπλα-δίπλα</button><button data-v="win">Παράθυρο</button></span></div>
        <div class="od-hp" id="odhp" hidden role="dialog" aria-label="Ιστορικό παραγγελίας"></div>
        <div class="od-hs" id="odhs" hidden></div><div class="od-hd" id="odhd"></div>
        <div class="od-body" id="odbody"><div class="od-pk" id="odpk"></div><aside class="od-cart" id="odcart"></aside></div>
        <div class="od-dlg" id="oddlg" hidden><div class="od-dbx" id="oddbx"></div></div></div>`;
      const $ = (s) => el.querySelector(s), page = $('.odp');
      const ro = () => O().status(cur) !== 'draft';
      /* ημερομηνία κλειστής χρονιάς → η σημερινή (catalog.js, dated), και το λέει */
      const inYear = (d) => { const n = O().dated(d); if (d && n !== d) PL.dlg.toast(`Το ${d.slice(0, 4)} έκλεισε. Η παραγγελία μπαίνει με σημερινή ημερομηνία.`); return n; };
      const line = (c) => cur.lines.find((l) => l.c === c), kinds = () => u.many(cur.lines.length, 'είδος', 'είδη');

      /* ---- αποθήκευση: ΜΟΝΟ αφού πατηθεί «Αποθήκευση παραγγελίας»· μετά κάθε αλλαγή αμέσως ---- */
      const paintSv = () => { const s = $('#odsv'); if (!id) { s.textContent = ''; return; } s.className = 'od-sv' + (saveErr ? ' no' : ''); s.textContent = saveErr ? '⚠ Δεν αποθηκεύτηκε' : dirty || busy ? 'Αποθηκεύεται…' : lastT ? '✓ Αποθηκεύτηκε ' + lastT : '✓ Αποθηκευμένη'; };
      /* dirty: άλλαξε κάτι μετά την τελευταία αποθήκευση που έφυγε. Ό,τι πατηθεί όσο μία αποθήκευση ταξιδεύει (busy) φεύγει αμέσως μετά, και το
         «✓ Αποθηκεύτηκε» βγαίνει μόνο όταν έχουν φύγει όλα (30/12/2026: το τελευταίο «+» χανόταν) */
      const flush = () => { clearTimeout(svT); if (busy || !id || !dirty || gone) return busy;
        busy = (async () => {
          while (dirty && !gone) { dirty = false; try { await PL.drafts.saving(el, db().set('orders/' + id, cur), 'odd odk odn odw'); saveErr = false; lastT = hms(); } catch (e) { dirty = true; saveErr = true; break; } }
          busy = null; paintSv(); })();
        return busy; };
      const save = () => { if (!id) return; dirty = true; paintSv(); clearTimeout(svT); svT = setTimeout(flush, 250); };
      const snap = () => { U.push(JSON.stringify(cur.lines)); if (U.length > 100) U.shift(); R = []; };
      const paintUR = () => { $('#odur').hidden = !id || ro(); $('#odun').disabled = !U.length; $('#odre').disabled = !R.length; };

      /* ---- κεφαλίδα ---- */
      const finBox = (c) => { const f = O().fin(c.i), dl = M.dealsAll()[c.i], bad = O().needAppr(c.i);
        const r = (k, v, red) => `<div class="od-fr"><span>${k}</span><b class="${red ? 'od-r' : ''}">${v}</b></div>`;
        return `<div class="od-fin${bad ? ' bad' : ''}"><h3>Οικονομικά στοιχεία πελάτη</h3>${r('Υπόλοιπο', money(f.amount))}${r('Υπέρβαση υπολοίπου', money(f.over), f.over > 0)}${r('Προειδοποίηση υπέρβασης', money(f.warn))}${f.bounced ? r('Διαμαρτυρημένα', money(f.bounced), true) : ''}${r('Τζίρος πελάτη φέτος', money(M.tz(c)))}${M.early() && M.tzf(c) > 0 ? r('Τζίρος πελάτη πέρσι', money(M.tzf(c))) : ''}${r('GOLDWELL συμφωνία έτους', dl && dl.goal ? Math.round((dl.ty || 0) / dl.goal * 100) + '% του ' + money(dl.goal) : '—')}</div>`; };
      const paintHead = () => {
        const c = cur.cid ? M.byId(cur.cid) : null, col = !!id && !hdOpen, f = c ? O().fin(c.i) : null, dl = c && M.dealsAll()[c.i], pa = c && !O().apprOk(cur);
        const hs = $('#odhs'); hs.hidden = !id || !c;
        if (id && c) hs.innerHTML = `<span class="od-who"><b>${PL.prospects.tag(c)}${esc(c.code || '')} | ${esc(c.name)}</b><span class="mu">${esc(cur.sal)} · ${esc(cur.pay)}${cur.camp !== O().blank().camp ? ' · ' + esc(cur.camp) : ''}</span></span>
          <span class="od-dv"></span><span>Υπόλ. <b>${money(f.amount)}</b></span>${f.over > 0 ? `<span class="od-r">Υπέρβ. ${money(f.over)}</span>` : ''}${f.bounced ? `<span class="od-r">Διαμ. ${money(f.bounced)}</span>` : ''}
          ${dl && dl.goal ? `<span class="od-dv"></span><span class="mu">Συμφ. <b>${Math.round((dl.ty || 0) / dl.goal * 100)}%</b></span>` : ''}${pa ? '<span class="od-r">Θέλει έγκριση</span>' : ''}<span class="od-sp"></span><button id="odhb">${col ? 'Στοιχεία ▾' : 'Κλείσιμο ▴'}</button>`;
        const hd = $('#odhd'); hd.hidden = col; if (col) return;
        const RO = ro() ? 'disabled' : '';
        hd.innerHTML = `<div class="od-hf">
          <div class="od-c4"><label>Πελάτης</label><div id="odcp">${c ? `<div class="od-cn"><b>${PL.prospects.tag(c)}${esc(c.code || '')} | ${esc(c.name)}</b><span class="mu"> · ${esc(c.city || '')}</span>${id ? '' : '<button class="od-s" id="odcx">Αλλαγή</button>'}</div>` : ''}</div></div>
          <div class="od-c2"><label for="odd">Ημερ/νία</label><input type="date" id="odd" value="${esc(cur.date)}" ${RO || `min="${PL.year.now()}-01-01"`}></div>
          <div class="od-c2"><label for="ods">Είδος</label><select id="ods" ${RO}>${opts(O().SAL, cur.sal)}</select></div>
          <div class="od-c2"><label for="odp">Τρόπος πληρωμής</label><select id="odp" ${RO}>${opts(O().PAY, cur.pay)}</select></div>
          <div class="od-c2"><label for="odk">Καμπάνια</label><input id="odk" value="${esc(cur.camp)}" ${RO}></div>
          <div class="od-c6"><label for="odn">Παρατηρήσεις</label><input id="odn" value="${esc(cur.note)}" ${RO}></div>
          ${c && O().needAppr(c.i) ? `<div class="od-c6 od-ap"><p>Ο πελάτης χρειάζεται έγκριση εταιρείας: ${[f.over > 0 ? 'υπέρβαση υπολοίπου ' + money(f.over) : '', f.bounced ? 'διαμαρτυρημένα ' + money(f.bounced) : ''].filter(Boolean).join(' · ')}</p>
            <label class="od-ck"><input type="checkbox" id="oda" ${cur.appr ? 'checked' : ''} ${RO}>Έγκριση εταιρείας</label><input id="odw" placeholder="Αιτιολογία έγκρισης…" aria-label="Αιτιολογία έγκρισης" value="${esc(cur.why)}" ${RO}></div>` : ''}
          ${c && c.i && !id ? `<div class="od-c6 od-sw"><button class="pri" id="odsave">Αποθήκευση παραγγελίας</button><span class="mu f" id="odswh"></span></div>` : ''}
          ${c && !c.code ? '<div class="od-c6 warn">⚠️ Ο πελάτης δεν έχει κωδικό συστήματος (προσωρινός). Πρέπει πρώτα να ανοιχτεί στο orders.</div>' : ''}
        </div>${c ? finBox(c) : '<div class="od-fin"><h3>Οικονομικά στοιχεία πελάτη</h3><p class="mu f">Διάλεξε πελάτη.</p></div>'}`;
        if (!c) PL.picker($('#odcp'), { placeholder: 'Όνομα, κωδικός ή πόλη…', onPick: (x) => { cur.cid = x.i; paintAll(); } });
        updSave();
      };
      const updSave = () => { const b = $('#odsave'); if (!b) return; const ok = O().apprOk(cur); b.disabled = !ok; const h = $('#odswh');
        h.textContent = ok ? 'Μετά την αποθήκευση, κάθε είδος και κάθε αλλαγή αποθηκεύεται αμέσως.' : 'Για να αποθηκευτεί, τσέκαρε «Έγκριση εταιρείας» και γράψε αιτιολογία.'; h.classList.toggle('od-r', !ok); };

      /* ---- είδη ---- */
      let K = '', Y = '';
      const paintPkHead = () => { const ks = O().cats(); if (!K || !ks.includes(K)) K = ks[0] || ''; const ys = O().subs(K); if (!Y || !ys.includes(Y)) Y = ys[0] || '';
        $('#odpk').innerHTML = `<div class="od-pkx"><b>Επιλογή ειδών</b><span class="mu" id="odpks"></span><button class="pri" id="odx">✕ Πίσω στο καλάθι</button></div>
          <div class="od-pkh"><div><label for="odkc">Κατηγορία</label><select id="odkc">${opts(ks, K)}</select></div><div><label for="odky">Υποομάδα</label><select id="odky">${opts(ys, Y)}</select></div>
            <div><label for="odq">Αναζήτηση σε όλα τα είδη</label><input id="odq" class="od-srch" placeholder="π.χ. βαφή 7n, silklift" autocomplete="off"></div>
            <label class="od-only"><input type="checkbox" id="odo">Μόνο όσα παίρνει</label>${PL.adapter.ai.available() ? '<button class="od-s" id="odtk">🎙 Πες τα</button>' : ''}</div>
          <div class="od-tk" id="odtp" hidden><textarea id="odtt" rows="3" placeholder="π.χ. βαφή 7N 3, 6N 2, ντεκαπάζ strong 1, οξυζενέ 6% λίτρο 2, και δώρο μια ποδιά"></textarea><button class="pri" id="odtg">✨ Πρόσθεσε στην παραγγελία</button><div class="mu f pre" id="odts"></div></div>
          <div class="od-tb"><table class="od-t"><thead><tr><th style="width:96px">Κωδικός</th><th>Περιγραφή</th><th class="num od-ig" style="width:58px">Στοκ</th><th class="num od-ig od-xc" style="width:58px">Δεσμ.</th><th class="num od-ig od-xc" style="width:58px">Αναμ.</th><th class="num od-ig od-xc" style="width:58px">Διαθ.</th><th class="num od-ig" style="width:96px" title="Τεμάχια του πελάτη: πέρσι (${M.early() ? 'όλη η χρονιά' : 'ίδια περίοδο'}) → φέτος">Πέρσι→Φέτος</th><th class="num od-ig" style="width:84px">Τιμή</th><th class="od-og od-og1" style="width:144px">Ποσότητα</th><th class="od-og" style="width:80px">Δώρα</th></tr></thead><tbody id="odki"></tbody></table></div>`;
        paintItems(); };
      const NC = () => (page.classList.contains('win') ? 10 : 7);
      const paintItems = () => { const tb = $('#odki'); if (!tb) return;
        if (!id) { tb.innerHTML = `<tr><td colspan="${NC()}" class="od-empty">${cur.cid ? 'Πάτα «Αποθήκευση παραγγελίας» επάνω για να αρχίσεις να βάζεις είδη.' : 'Διάλεξε πελάτη και πάτα «Αποθήκευση παραγγελίας».'}</td></tr>`; return; }
        const q = ($('#odq') || {}).value || '', only = ($('#odo') || {}).checked, sub = !!q.trim() || only, RO = ro();
        let L = q.trim() ? O().search(q, '', '', 60) : only ? O().items().filter((x) => O().histOf(cur.cid, x)) : O().inSub(K, Y);
        if (only) { if (q.trim()) L = L.filter((x) => O().histOf(cur.cid, x)); L = O().sortLines(L.map((x) => O().lineFrom(x))).map((l) => O().byCode(l.c)); }
        tb.innerHTML = L.length ? L.map((x) => { const l = line(x[0]) || { q: 0, gf: 0 }, s = O().stock(x), h = O().histOf(cur.cid, x), p = O().popOf(x), w = s && (+l.q + +l.gf) > s.av;
          return `<tr class="${w ? 'warn' : l.q || l.gf ? 'on' : ''}"><td class="od-cd">${p ? `<span class="od-pop" title="Το παίρνουν ${p.n} από ${p.of} πελάτες σου">${esc(x[0])}</span>` : esc(x[0])}</td>
            <td>${p ? `<span class="od-popn" title="Το παίρνουν ${p.n} από ${p.of} πελάτες σου">${esc(x[1])}</span>` : esc(x[1])}${sub ? `<span class="od-sub">${esc(x[2])} › ${esc(x[3])}</span>` : ''}${w ? `<span class="od-wn">Στοκ ${s.st} · Δεσμευμένα ${s.res} · Αναμενόμενα ${s.exp}</span>` : ''}</td>
            <td class="num od-ig ${s && s.av < 10 ? 'od-stl' : ''}">${s ? s.st : '—'}</td><td class="num od-ig od-xc">${s ? s.res : ''}</td><td class="num od-ig od-xc">${s && s.exp ? s.exp : ''}</td><td class="num od-ig od-xc ${s && s.av < 10 ? 'od-r' : ''}"><b>${s ? s.av : ''}</b></td>
            <td class="num od-ig ${h ? (h.gone ? 'od-hst' : !h.qp && h.qc ? 'od-hup' : '') : 'mu'}">${h ? h.qp + ' → ' + h.qc : '—'}</td><td class="num od-ig od-pr">${money(+x[4] || 0)}</td>
            <td class="od-og od-og1"><span class="od-stp"><button data-m="${esc(x[0])}" ${RO ? 'disabled' : ''} aria-label="λιγότερο">−</button><input inputmode="numeric" data-q="${esc(x[0])}" value="${+l.q || ''}" placeholder="0" ${RO ? 'disabled' : ''} aria-label="Ποσότητα"><button data-p="${esc(x[0])}" ${RO ? 'disabled' : ''} aria-label="περισσότερο">+</button></span></td>
            <td class="od-og">${sel('g', x[0], l.gf, RO || !+x[4], 'Δώρα')}</td></tr>`; }).join('')
          : `<tr><td colspan="${NC()}" class="od-empty">${only ? 'Ο πελάτης δεν έχει αγορές.' : q.trim() ? 'Δεν βρέθηκε είδος.' : 'Δεν υπάρχουν είδη σε αυτή την υποομάδα.'}</td></tr>`;
        const ps = $('#odpks'); if (ps) ps.textContent = `· στο καλάθι ${kinds()} · ${money(O().sums(cur).t)}`; };
      /* κάθε αλλαγή του καλαθιού: αναίρεση, ζωγράφισμα, αποθήκευση */
      const setQ = (c, q, g, d) => { snap(); let l = line(c); if (!l) { const x = O().byCode(c); if (!x) return; l = O().lineFrom(x, 0, 0); cur.lines.push(l); }
        if (q != null) l.q = Math.max(0, q); if (g != null) l.gf = Math.max(0, g); if (d != null) l.d = Math.min(100, Math.max(0, d));
        if (!l.q && !l.gf) cur.lines = cur.lines.filter((y) => y !== l); changed(); };
      const changed = () => { paintItems(); paintCart(); paintHead(); paintUR(); save(); };

      /* ---- καλάθι ---- */
      const paintCart = () => { const sa = O().sums(cur), vr = O().rate(cur), RO = ro(), win = page.classList.contains('win'), L = O().sortLines(cur.lines), c = cur.cid && M.byId(cur.cid);
        const vz = c && PL.vat.of(c, cur.date), vl = `ΦΠΑ ${vr}%` + (vz && vz.zone && vz.r === vr ? ' · ' + esc(c.city) : '');   // «ΦΠΑ 17% · ΧΙΟΣ»: φαίνεται γιατί δεν είναι το συνηθισμένο
        const last = id && c && Object.entries(S.all('orders')).filter(([k, o]) => o.cid === c.i && k !== id && (o.lines || []).length).sort((a, b) => String(b[1].date).localeCompare(String(a[1].date)))[0];
        const acts = RO ? `<button class="pri" id="odtx">Κείμενο για το orders</button>${O().status(cur) === 'ready' ? '<button class="od-s" id="odbk">Επαναφορά σε ΣΕ ΕΞΕΛΙΞΗ</button>' : ''}${O().status(cur) !== 'locked' ? '<button class="od-s dn" id="oddel">🗑 Διαγραφή</button>' : ''}`
          : `<button class="pri" id="oddone" ${cur.lines.length && id ? '' : 'disabled'}>Ολοκληρώθηκε</button>${last ? `<button class="od-s" id="odrep">Επανάληψη τελευταίας (${u.fd(last[1].date)})</button>` : ''}${id ? '<button class="od-s dn" id="oddel">🗑 Διαγραφή</button>' : ''}`;
        const alld = !RO && cur.lines.length ? `<div class="od-alld"><span>Έκπτωση σε όλα</span>${sel('ad', 'all', 0, false, 'Έκπτωση σε όλα')}<span>%</span><button class="od-s" id="odad">Εφαρμογή</button></div>` : '';
        const row = (l) => { const s = O().stock(O().byCode(l.c)), w = s && (+l.q + +l.gf) > s.av;
          return `<div class="od-ci"><span class="od-nm">${esc(l.n)}</span><span class="num"><b>${+l.q || 0}</b>${+l.gf ? ' +' + l.gf + ' δ.' : ''}${+l.d ? ` <span class="od-r">−${l.d}%</span>` : ''}</span>${RO ? '<span></span>' : `<button class="od-x" data-rm="${esc(l.c)}" aria-label="αφαίρεση">✕</button>`}
            <span class="od-d">${esc(l.g || '')} · ${money(+l.p || 0)} · ${money(O().lineNet(l))}${w ? ` · <b class="od-r">πάνω από το διαθέσιμο (${s.av})</b>` : ''}</span>${RO || !+l.p ? '' : `<span class="od-ds">Έκπτ.% ${sel('cd', l.c, l.d, false, 'Έκπτωση %')}</span>`}</div>`; };
        const trow = (l) => { const s = O().stock(O().byCode(l.c)), w = s && (+l.q + +l.gf) > s.av, n = Math.round(O().lineNet(l) * 100) / 100, v = Math.round(n * vr) / 100;
          return `<tr class="${w ? 'warn' : ''}"><td class="od-cd">${esc(l.c)}</td><td>${esc(l.n)}${w ? `<span class="od-wn">Στοκ ${s.st} · Δεσμευμένα ${s.res} · Αναμενόμενα ${s.exp}</span>` : ''}</td>
            <td>${RO ? `<b>${+l.q || 0}</b>` : `<span class="od-stp"><button data-cm="${esc(l.c)}" aria-label="λιγότερο">−</button><input inputmode="numeric" data-cq="${esc(l.c)}" value="${+l.q || ''}" placeholder="0" aria-label="Ποσότητα"><button data-cp="${esc(l.c)}" aria-label="περισσότερο">+</button></span>`}</td>
            <td>${RO ? +l.gf || 0 : sel('cg', l.c, l.gf, !+l.p, 'Δώρα')}</td><td>${RO ? +l.d || 0 : sel('cd', l.c, l.d, !+l.p, 'Έκπτωση %')}</td>
            <td class="num">${money(+l.p || 0)}</td><td class="num od-pw">${money(n)}</td><td class="num od-pw">${money(v)}</td><td class="num"><b>${money(n + v)}</b></td><td>${RO ? '' : `<button class="od-x" data-rm="${esc(l.c)}" aria-label="αφαίρεση">✕</button>`}</td></tr>`; };
        $('#odcart').innerHTML = win
          ? `<h2>Καλάθι <span class="od-cnt">${kinds()}</span></h2><div class="od-wbar">${!RO && id ? '<button class="pri" id="odadd">+ Προσθήκη ειδών</button>' : ''}<span class="od-sp"></span>${alld}</div>
            ${cur.lines.length ? `<div class="od-scroll"><table class="od-t od-wt"><thead><tr><th style="width:96px">Κωδικός</th><th>Περιγραφή</th><th style="width:144px">Ποσότητα</th><th style="width:80px">Δώρα</th><th style="width:80px">Έκπτ.%</th><th class="num" style="width:84px">Τιμή</th><th class="num od-pw" style="width:96px">Καθ. αξία</th><th class="num od-pw" style="width:84px">ΦΠΑ</th><th class="num" style="width:96px">Σύνολο</th><th style="width:44px"></th></tr></thead><tbody>${L.map(trow).join('')}</tbody></table></div>` : `<p class="od-empty">${id ? 'Πάτα «+ Προσθήκη ειδών».' : 'Αποθήκευσε πρώτα την παραγγελία.'}</p>`}
            <div class="od-wtot"><div><label>Ποσότητα</label><b>${sa.q}</b></div><div><label>Δώρα</label><b>${sa.g}</b></div><div><label>Σύνολο ποσοτήτων</label><b>${sa.q + sa.g}</b></div><div><label>Έκπτωση σε είδος</label><b>${sa.dv ? '−' + money(sa.dv) : money(0)}</b></div><div><label>Καθαρή αξία</label><b>${money(sa.n)}</b></div><div><label>${vl}</label><b>${money(sa.v)}</b></div><div class="od-big"><label>Σύνολο</label><b>${money(sa.t)}</b></div></div>
            <div class="od-act">${acts}</div>`
          : `<h2>Καλάθι <span class="od-cnt">${kinds()}</span></h2>${alld}${cur.lines.length ? L.map(row).join('') : `<p class="od-empty">${id ? 'Διάλεξε είδη από αριστερά.' : 'Αποθήκευσε πρώτα την παραγγελία.'}</p>`}
            <div class="od-tot"><div class="od-fr"><span>Ποσότητα / Δώρα</span><b>${sa.q} / ${sa.g}</b></div>${sa.dv ? `<div class="od-fr"><span>Έκπτωση σε είδος</span><span>−${money(sa.dv)}</span></div>` : ''}<div class="od-fr"><span>Καθαρή αξία</span><b>${money(sa.n)}</b></div><div class="od-fr"><span>${vl}</span><span>${money(sa.v)}</span></div><div class="od-fr od-big"><span>Σύνολο</span><b>${money(sa.t)}</b></div></div>
            <div class="od-act">${acts}</div>`; };

      /* ---- παράθυρο μέσα στη σελίδα (μηνύματα, κείμενο) ---- */
      const dlg = (html) => { $('#oddbx').innerHTML = html; $('#oddlg').hidden = false; };
      const closeD = () => { $('#oddlg').hidden = true; };
      const askRemove = (code) => { const l = line(code); if (!l) return;
        dlg(`<h2>Αφαίρεση από το καλάθι;</h2><p>${esc(l.n)} · ${+l.q || 0} τεμ.${+l.gf ? ' + ' + l.gf + ' δώρα' : ''}</p><div class="od-db"><button class="od-s" data-x>Όχι</button><button class="pri" id="odrmy">Ναι, αφαίρεσέ το</button></div>`);
        $('#odrmy').onclick = () => { snap(); cur.lines = cur.lines.filter((y) => y.c !== code); closeD(); changed(); }; };
      const showText = () => { const t = O().toText(cur);
        dlg(`<h2>Κείμενο για το orders</h2><p class="mu f">Με τη σειρά που τα περνάς: Κατηγορία › Υποομάδα.</p><pre class="od-pre">${esc(t)}</pre><div class="od-db"><span class="mu f" id="odcpm"></span><button class="od-s" data-x>Κλείσιμο</button><button class="pri" id="odcp2">Αντιγραφή</button></div>`);
        $('#odcp2').onclick = async () => { try { await navigator.clipboard.writeText(t); $('#odcpm').textContent = 'Αντιγράφηκε.'; } catch (e) { $('#odcpm').textContent = 'Δεν επιτρέπεται εδώ· επίλεξε το κείμενο με το χέρι.'; } }; };
      const finish = () => { const c = M.byId(cur.cid), err = [], warn = [];
        if (!O().apprOk(cur)) err.push('Ο πελάτης θέλει «Έγκριση εταιρείας» με αιτιολογία.');
        cur.lines.forEach((l) => { const s = O().stock(O().byCode(l.c)); if (s && (+l.q + +l.gf) > s.av) warn.push(`${l.n}: ζητάς ${+l.q + +l.gf}, διαθέσιμα ${s.av} (στοκ ${s.st}, δεσμευμένα ${s.res}, αναμενόμενα ${s.exp})`); });
        if (err.length) { hdOpen = true; paintHead(); dlg(`<h2>Δεν μπορεί να ολοκληρωθεί</h2><ul>${err.map((s) => `<li>${esc(s)}</li>`).join('')}</ul><div class="od-db"><button class="pri" data-x>Εντάξει</button></div>`); return; }
        dlg(`<h2>Ολοκληρώθηκε η παραγγελία;</h2><p>${esc(c ? c.name : '')} · ${esc(cur.pay)} · ${kinds()} · ${money(O().sums(cur).t)}</p>${warn.length ? `<p class="od-r"><b>Πρόβλημα με διαθέσιμες ποσότητες</b></p><ul class="f">${warn.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
          <div class="od-db"><button class="od-s" data-x>Πίσω</button><button class="pri" id="odgo">${warn.length ? 'Ολοκληρώθηκε, παρ\' όλα αυτά' : 'Ναι, ολοκληρώθηκε'}</button></div>`);
        $('#odgo').onclick = () => { U = []; R = []; O().setSt(cur, 'ready'); closeD(); paintAll(); save(); showText(); }; };

      /* ---- ιστορικό (απόφαση 14/12/2026): μόνο στη μεγάλη οθόνη, με το δικαίωμα «Βλέπει ιστορικό παραγγελιών» ---- */
      const histOk = () => !!id && PL.can('ordhist') && PL.WIDE.matches;
      const paintHist = () => { const b = $('#odhi'), hp = $('#odhp'), ok = histOk(); b.hidden = !ok; if (!ok) hp.hidden = true; b.setAttribute('aria-expanded', String(!hp.hidden)); if (hp.hidden) return;
        const row = (e) => { const note = e.none ? 'Χωρίς καταγραφή (το ιστορικό κρατιέται από ' + u.fd(O().LOG_FROM) + ').' : e.wait ? 'Όχι ακόμα.'
            : e.ev === 'locked' && e.sync && !e.exact ? 'Εντοπίστηκε στην ενημέρωση από το orders· η ώρα του λογιστηρίου δεν δίνεται.'
            : e.rcv ? 'Έφτασε στη βάση ' + when(e.rcv) + ' (χωρίς ίντερνετ στο μεταξύ).' : '';
          return `<li class="${e.none ? 'none' : e.wait ? 'wait' : 'done'}"><b>${esc(e.t)}</b>${e.at ? `<span>${esc(when(e.at))}${e.by ? ' · ' + esc(e.by) : ''}</span>` : ''}${note ? `<span class="mu">${esc(note)}</span>` : ''}</li>`; };
        hp.innerHTML = `<div class="od-hph"><b>Ιστορικό παραγγελίας</b><button class="od-x" id="odhx" aria-label="Κλείσιμο">✕</button></div><ol class="od-hl">${O().history(cur).map(row).join('')}</ol>`; };
      const togHist = (open) => { $('#odhp').hidden = !open; paintHist(); };

      /* ---- προβολή ---- */
      /* δύο στήλες χωράνε πάνω από 900 στιγμές (ίδιο όριο στο orders.css)· πιο στενά πάντα «Παράθυρο», χωρίς διακόπτη */
      const setMode = () => { const v = NARROW.matches ? 'win' : getView(); $('#odvw').hidden = NARROW.matches; page.classList.toggle('win', v === 'win'); page.classList.remove('pko'); $('#odvw').querySelectorAll('[data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); if (cur) { paintItems(); paintCart(); } };
      const paintAll = () => { $('#odt').textContent = id ? 'Παραγγελία' : 'Νέα παραγγελία'; $('#odst').innerHTML = id ? PL.orders.badge(cur) : ''; paintHist(); paintHead(); paintPkHead(); paintCart(); paintUR(); paintSv(); };

      const boot = () => {
        if (id) { const o = S.get('orders', id); if (!o) { if (S.loaded('orders')) $('#odhd').innerHTML = '<div class="stub"><b>Δεν βρέθηκε η παραγγελία</b></div>'; return; }
          if (cur && (dirty || busy)) return; const n = JSON.parse(JSON.stringify(o)); if (O().status(n) === 'draft') n.date = cur ? O().dated(n.date) : inYear(n.date); if (cur && JSON.stringify(n) === JSON.stringify(cur)) return;
          cur = Object.assign(O().blank(), n); cur.lines = (cur.lines || []).map((l) => Object.assign({ gf: 0, d: 0 }, l)); }
        else if (!cur) cur = O().blank(params.cid);
        paintAll(); };
      setMode(); boot(); NARROW.addEventListener('change', setMode);
      Promise.all(['orders', 'ocat', 'clients', 'items', 'balances'].map((c) => S.use(c))).then(() => { boot(); });
      const offs = [S.on('ocat', () => cur && paintPkHead()), S.on('orders', () => id && boot()), S.on('balances', () => cur && paintHead()), S.on('items', () => cur && paintItems())];

      /* ---- ενέργειες ---- */
      el.addEventListener('input', (e) => { const t = e.target; if (!cur) return;
        if (t.id === 'odq') paintItems();
        else if (t.id === 'odd') { if (t.value < '1000') return; cur.date = inYear(t.value); if (t.value !== cur.date) t.value = cur.date; save(); }   // μισή ακόμα με το πληκτρολόγιο (κενό ή έτος 0202): δεν μετράει
        else if (t.id === 'odk') { cur.camp = t.value; save(); } else if (t.id === 'odn') { cur.note = t.value; save(); }
        else if (t.id === 'odw') { cur.why = t.value; updSave(); save(); } });
      el.addEventListener('focusout', (e) => { if (e.target.id === 'odd' && cur) e.target.value = cur.date; });   // ημερομηνία που έμεινε μισή ή σβήστηκε: ξαναδείχνει αυτήν που έχει
      el.addEventListener('change', (e) => { const t = e.target; if (!cur) return;
        if (t.id === 'odkc') { K = t.value; Y = ''; $('#odq').value = ''; paintPkHead(); } else if (t.id === 'odky') { Y = t.value; $('#odq').value = ''; paintItems(); }
        else if (t.id === 'odo') paintItems();
        else if (t.id === 'ods') { cur.sal = t.value; save(); } else if (t.id === 'odp') { cur.pay = t.value; save(); }
        else if (t.id === 'oda') { cur.appr = t.checked; updSave(); save(); }
        else if (t.dataset.q) setQ(t.dataset.q, parseInt(t.value, 10) || 0); else if (t.dataset.g) setQ(t.dataset.g, null, parseInt(t.value, 10) || 0);
        else if (t.dataset.cq) setQ(t.dataset.cq, parseInt(t.value, 10) || 0); else if (t.dataset.cg) setQ(t.dataset.cg, null, parseInt(t.value, 10) || 0); else if (t.dataset.cd) setQ(t.dataset.cd, null, null, parseInt(t.value, 10) || 0); });
      el.addEventListener('click', async (e) => {
        if (!$('#odhp').hidden && !e.target.closest('#odhp, #odhi')) togHist(false);
        const t = e.target.closest('button'); if (!t || !cur) { if (e.target.id === 'oddlg') closeD(); return; }
        try {
          if (t.dataset.x != null) closeD();
          else if (t.dataset.v) { setView(t.dataset.v); setMode(); }
          else if (t.dataset.p) setQ(t.dataset.p, ((line(t.dataset.p) || {}).q || 0) + 1);
          else if (t.dataset.m) setQ(t.dataset.m, Math.max(0, ((line(t.dataset.m) || {}).q || 0) - 1));
          else if (t.dataset.cp) setQ(t.dataset.cp, ((line(t.dataset.cp) || {}).q || 0) + 1);
          else if (t.dataset.cm) { const l = line(t.dataset.cm); if (l.q <= 1 && !+l.gf) askRemove(l.c); else setQ(l.c, l.q - 1); }
          else if (t.dataset.rm) askRemove(t.dataset.rm);
          else if (t.id === 'odun' && U.length) { R.push(JSON.stringify(cur.lines)); cur.lines = JSON.parse(U.pop()); paintItems(); paintCart(); paintUR(); save(); }
          else if (t.id === 'odre' && R.length) { U.push(JSON.stringify(cur.lines)); cur.lines = JSON.parse(R.pop()); paintItems(); paintCart(); paintUR(); save(); }
          else if (t.id === 'odhb') { hdOpen = !hdOpen; paintHead(); }
          else if (t.id === 'odcx') { cur.cid = ''; paintAll(); }
          else if (t.id === 'odsave') { if (!cur.cid || !O().apprOk(cur)) return; t.disabled = true; id = await O().create(cur); const d = S.get('orders', id); cur.date = d.date; cur.ts = d.ts; cur.log = d.log; lastT = hms(); paintAll(); }
          else if (t.id === 'odadd') { page.classList.add('pko'); paintItems(); }
          else if (t.id === 'odx') page.classList.remove('pko');
          else if (t.id === 'odad') { const v = parseInt(el.querySelector('select[data-ad]').value, 10) || 0; snap(); cur.lines.forEach((l) => { if (+l.p) l.d = v; }); changed(); }
          else if (t.id === 'odrep') { const c = M.byId(cur.cid), last = Object.entries(S.all('orders')).filter(([k, o]) => o.cid === c.i && k !== id && (o.lines || []).length).sort((a, b) => String(b[1].date).localeCompare(String(a[1].date)))[0];
            snap(); last[1].lines.forEach((x) => { const m = line(x.c); if (m) { m.q += +x.q || 0; m.gf = (+m.gf || 0) + (+x.gf || 0); } else cur.lines.push(Object.assign({ gf: 0, d: 0 }, x)); }); changed(); }
          else if (t.id === 'oddone') finish();
          else if (t.id === 'odtx') showText();
          else if (t.id === 'odbk') { cur.date = inYear(cur.date); O().setSt(cur, 'draft'); paintAll(); save(); }
          else if (t.id === 'odhi') togHist($('#odhp').hidden);
          else if (t.id === 'odhx') togHist(false);
          else if (t.id === 'oddel') { if (!await PL.dlg.confirm('Να διαγραφεί αυτή η παραγγελία; (Πάει στον κάδο. Στο orders δεν αλλάζει τίποτα.)', 'Ναι, διαγραφή', 'Όχι')) return;
            gone = true; clearTimeout(svT); const c = M.byId(cur.cid); await PL.trash.doc('orders/' + id, 'Παραγγελία · ' + (c ? c.name : cur.name || '—')); PL.nav.back(); }
          else if (t.id === 'odtk') { $('#odtp').hidden = !$('#odtp').hidden; }
          else if (t.id === 'odtg') {   // «Πες τα»: το Claude βρίσκει τα είδη στον κατάλογο (δεν επινοεί κωδικούς)
            const txt = $('#odtt').value.trim(); if (!txt || ro() || !id) return; $('#odts').textContent = 'Το Claude ψάχνει τα είδη…'; t.disabled = true;
            const r = await PL.adapter.ai.json(`Είσαι βοηθός πωλητή προϊόντων κομμωτηρίου. Ο πωλητής υπαγορεύει είδη για παραγγελία. Για ΚΑΘΕ είδος κάλεσε το εργαλείο search_items (μόνο λέξεις του είδους, π.χ. «βαφή 7n», «silklift strong», «οξυζενέ 6% λίτρο») και διάλεξε το σωστό από τα αποτελέσματα. Μην επινοείς κωδικούς. Αν κάτι δεν βρίσκεται ή είναι αβέβαιο, βάλ' το στο unclear. Δώρο = gift:true. Απάντησε ΜΟΝΟ με JSON: {"lines":[{"code":"","q":1,"gift":false}],"unclear":[""]}\n\nΚείμενο: ${txt}`, { modelTier: 'default', cache: false, tools: [{ name: 'search_items', description: 'Ψάχνει στον κατάλογο ειδών. Επιστρέφει έως 8 είδη [κωδικός, περιγραφή, υποομάδα, τιμή].', inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] }, execute: ({ query }) => O().search(query, '', '', 8).map((x) => [x[0], x[1], x[3], x[4]]) }] });
            snap(); let n = 0; ((r && r.lines) || []).forEach((l) => { const x = O().byCode(String(l.code)); if (!x) return; const q = Math.max(1, +l.q || 1); let m = line(x[0]); if (!m) { m = O().lineFrom(x, 0, 0); cur.lines.push(m); } if (l.gift) m.gf = (+m.gf || 0) + q; else m.q = (+m.q || 0) + q; n++; });
            $('#odts').textContent = (n ? '✓ Μπήκαν στην παραγγελία: ' + u.many(n, 'είδος', 'είδη') + '.' : 'Δεν πρόσθεσα τίποτα.') + (r && r.unclear && r.unclear.length ? '\nΔεν κατάλαβα: ' + r.unclear.join(', ') + ' (ψάξε τα με την αναζήτηση)' : ''); $('#odtt').value = ''; t.disabled = false; changed();
          }
        } catch (err) { const s = $('#odts'); if (s) s.textContent = 'Δεν έγινε: ' + ((err && err.message) || 'σφάλμα'); const g = $('#odtg'); if (g) g.disabled = false; const sv = $('#odsave'); if (sv) sv.disabled = false; }
      });
      const onKey = (e) => { if (e.key === 'Escape' && !$('#odhp').hidden) togHist(false); }; document.addEventListener('keydown', onKey);
      return () => { if (dirty && !gone) flush(); offs.forEach((f) => f()); NARROW.removeEventListener('change', setMode); document.removeEventListener('keydown', onKey); };
    },
  });
})();
