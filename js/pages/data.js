/* Σελίδα «Ρυθμίσεις» (κουμπί ⚙️ πάνω δεξιά στην Αρχική), σε ενότητες (28/11/2026):
   Εμφάνιση (θέμα, μέγεθος γραμμάτων) · Ειδοποιήσεις: ΟΛΕΣ, η καθεμία με διακόπτη on/off (28/11/2026) — κατάθεση πελάτη, ώρα
   εκκρεμότητας, αριθμός στη μπάρα (settings/notify, js/notify.js), αιτήματα τεχνικού (settings/tnotify, js/treq.js) και ό,τι βάζουν
   τα δοκιμαστικά lab/ (π.χ. ειδοποιήσεις με κλειστή εφαρμογή) · Δεδομένα (κάδος, js/trash.js· και, μόνο για τον χρήστη χωρίς server — PL.adapter.solo(), Sales 2.0 —
   μέτρηση, λήψη αντιγράφου και «Εισαγωγή ενημέρωσης» από το orders, js/dataio.js). Ενότητα χωρίς περιεχόμενο δεν φαίνεται.
   Ο «συνεργαζόμενος τεχνικός» διαλέγεται στην «Τεχνική υποστήριξη» (js/pages/tech.js). Με λογαριασμούς τα δεδομένα του orders τα περνά ο server. */
(function () {
  const PL = window.PL, D = () => PL.dataio;
  PL.register('data', {
    title: 'Ρυθμίσεις',
    render(el) {
      el.innerHTML =
        `<h2>⚙️ Ρυθμίσεις</h2>
         <section class="dsec"><h3>Εμφάνιση</h3>
           <div class="card" style="cursor:default;margin-bottom:10px"><b>Θέμα</b>
             <p class="mu">Για αυτή τη συσκευή. «Αυτόματο» ακολουθεί το ανοιχτό ή σκούρο θέμα του κινητού.</p>
             <div class="chips wrap" id="thm">${PL.theme.L.map(([v, l]) => `<button class="chip${PL.theme.get() === v ? ' on' : ''}" data-th="${v}">${l}</button>`).join('')}</div></div>
           <div class="card" style="cursor:default;margin-bottom:10px"><b>Μέγεθος γραμμάτων</b>
             <p class="mu">Για αυτή τη συσκευή. Έτσι θα φαίνονται τα γράμματα σε όλη την εφαρμογή.</p>
             <label class="fsauto"><input type="checkbox" id="fsa"> Όπως το κινητό</label>
             <div class="fsbox" id="fsb"><span class="fsa" aria-hidden="true">A</span><input type="range" id="fsr" min="1" max="7" step="1" aria-label="Μέγεθος γραμμάτων"><span class="fsa big" aria-hidden="true">A</span>
               <div class="fsdots" aria-hidden="true">${'<i></i>'.repeat(7)}</div></div></div></section>
         <section class="dsec" id="dnot"><h3>Ειδοποιήσεις</h3><div id="dntf"></div><div id="dtech"></div><div id="dlabs"></div></section>
         <section class="dsec"><h3>Δεδομένα</h3>
           <div class="card" id="trgo" style="margin-bottom:10px"><div class="row"><b>🗑 Κάδος</b><span class="mu" id="trn"></span></div>
             <p class="mu">Ό,τι διαγράφεις μένει εδώ ${PL.trash.DAYS} μέρες και επαναφέρεται με ένα πάτημα.</p></div>${PL.adapter.solo() ? `
           <div class="card" style="cursor:default;margin-bottom:10px"><b>Έλεγχος</b>
             <p class="mu">Μετράει τι υπάρχει τώρα στη βάση. Δεν αλλάζει τίποτα.</p>
             <button id="cnt">Μέτρηση</button><div id="res"></div></div>
           <div class="card" style="cursor:default;margin-bottom:10px"><b>Λήψη αντιγράφου</b> <i class="rdot" id="bdot" hidden aria-label="Θέλει αντίγραφο"></i>
             <p class="mu">Όλα τα δεδομένα σε ένα αρχείο JSON. <span id="blast"></span></p>
             <button id="exp">Λήψη αντιγράφου</button><p class="mu" id="emsg"></p></div>
           <div class="card" style="cursor:default;margin-bottom:10px"><b>📥 Εισαγωγή ενημέρωσης</b>
             <p class="mu">Το αρχείο ενημέρωσης από το orders που σου στέλνει το Claude. Γράφει μόνο αριθμούς (υπόλοιπα, τζίροι, αγορές ανά είδος, κατάλογος). Σημειώσεις, επισκέψεις και πελάτες δεν αλλάζουν.</p>
             <input type="file" id="updf" accept=".json,application/json" hidden>
             <button id="updp">Διάλεξε αρχείο</button><div id="upds"></div></div>` : ''}</section>`;
      const $ = (s) => el.querySelector(s);
      /* Κάδος (js/trash.js): πόσα έχει, πάτημα → η λίστα με «Επαναφορά» */
      $('#trgo').onclick = () => PL.nav.push('trash');
      PL.store.use('trash').then(() => { const n = PL.trash.list().length; if (el.isConnected) $('#trn').textContent = n ? n + (n === 1 ? ' διαγραφή' : ' διαγραφές') : 'άδειος'; });
      if (PL.adapter.solo()) soloData();
      $('#thm').onclick = (e) => { const b = e.target.closest('#thm [data-th]'); if (!b) return; PL.theme.set(b.dataset.th); el.querySelectorAll('#thm [data-th]').forEach((x) => x.classList.toggle('on', x === b)); };
      /* «Όπως το κινητό» ή ένα από τα 7 σκαλιά· το ρυθμιστικό δείχνει πάντα το σκαλί που ισχύει τώρα */
      const fsShow = () => { const auto = !PL.fontSize.get(); $('#fsa').checked = auto; $('#fsb').classList.toggle('auto', auto); $('#fsr').value = PL.fontSize.step(); };
      $('#fsr').oninput = (e) => { PL.fontSize.set(e.target.value); fsShow(); };
      $('#fsa').onchange = (e) => { PL.fontSize.set(e.target.checked ? '' : String(PL.fontSize.step())); fsShow(); };
      fsShow();
      /* η ενότητα «Ειδοποιήσεις» φαίνεται μόνο όταν έχει κάτι μέσα */
      const showNot = () => { $('#dnot').hidden = !$('#dntf').children.length && !$('#dtech').children.length && !$('#dlabs').children.length; };
      const esc = PL.u.esc;
      /* μία γραμμή με διακόπτη (κοινό στυλ .ntog / input.sw στο base.css)· attr: data-nf (js/notify.js) ή data-tn (js/treq.js) */
      const tog = (t, sub, attr, on) => `<label class="ntog"><span>${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><input type="checkbox" role="switch" class="sw" ${attr}${on ? ' checked' : ''}></label>`;
      const box = (title, rows) => `<div class="card ncard">${title ? `<b>${title}</b>` : ''}${rows}</div>`;
      /* Πελάτες (όποιος βλέπει ποσά) και Ημερολόγιο (όλοι) */
      const N = PL.notify;
      const paintMine = () => {
        $('#dntf').innerHTML = (PL.can('money') ? box('💶 Πελάτες', tog('Κατάθεση πελάτη', 'Όταν το λογιστήριο περάσει κατάθεση', 'data-nf="dep" id="ddepc"', N.on('dep'))) : '') +
          box('📅 Ημερολόγιο', tog('Την ώρα της εκκρεμότητας', 'Κόκκινο πλαίσιο με δόνηση και Κλήση', 'data-nf="alarm"', N.on('alarm')) +
            tog('Αριθμός στη μπάρα', 'Πόσες εκκρεμότητες περιμένουν σήμερα', 'data-nf="badge"', N.on('badge')));
        showNot();
      };
      $('#dntf').addEventListener('change', async (e) => {
        const k = e.target.dataset.nf; if (!k) return;
        try { await N.set(k, e.target.checked); } catch (x) { PL.dlg.toast('Δεν αποθηκεύτηκε'); paintMine(); }
      });
      /* Αιτήματα τεχνικού (js/treq.js, μόνο με λογαριασμούς): για ποια βήματα θέλει ειδοποίηση ο πωλητής / ο τεχνικός / ο υπεύθυνος */
      const TR = PL.treq;
      const paintTech = () => {
        if (TR.on()) {
          const kind = TR.notifyKind();
          $('#dtech').innerHTML = box(kind === 'sales' ? '🧰 Από τον τεχνικό' : '🧰 Αιτήματα', TR.NOTIFY[kind].map(([k, l]) => tog(l, '', `data-tn="${k}"`, TR.notifyOn(k))).join(''));
        }
        showNot();
      };
      PL.store.use('settings').then(() => { paintMine(); paintTech(); });
      $('#dtech').addEventListener('change', async (e) => {
        if (!e.target.dataset.tn) return;
        try { await TR.setNotify(e.target.dataset.tn, e.target.checked); } catch (x) { PL.dlg.toast('Δεν αποθηκεύτηκε'); paintTech(); }
      });
      /* δοκιμαστικά (φάκελος lab/): PL.labActs με page 'data' και mount(κουτί) → καθάρισμα (π.χ. ειδοποιήσεις, lab/push) */
      const labs = (PL.labActs || []).filter((x) => x.page === 'data' && x.mount).map((x) => x.mount($('#dlabs')));
      /* Μόνο χρήστης χωρίς server (Sales 2.0): μέτρηση, λήψη αντιγράφου (κόκκινη τελεία όταν θέλει νέο), εισαγωγή ενημέρωσης από το orders */
      function soloData() {
        /* τελευταίο αντίγραφο· κόκκινη τελεία (όπως στο ⚙️ της Αρχικής) όταν θέλει νέο */
        const last = () => { const a = D().backupAge(), b = PL.store.get('settings', 'backup'); $('#blast').textContent = a == null ? 'Δεν έχει γίνει ακόμα αντίγραφο.' : 'Τελευταίο: ' + PL.u.fd(b.d) + (a ? ' (πριν ' + a + (a === 1 ? ' μέρα)' : ' μέρες)') : ' (σήμερα)'); $('#bdot').hidden = !D().backupDue(); };
        PL.store.use('settings').then(last);
        $('#cnt').onclick = async () => {
          $('#res').textContent = 'Μετράω…';
          try {
            const c = await D().count();
            const row = (l, a) => `<tr><td>${l}</td><td style="text-align:right"><b>${a}</b></td></tr>`;
            $('#res').innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:8px">` +
              row('Πελάτες', c.clients) + row('Εγγραφές', c.docs) + row('Συλλογές με δεδομένα', c.collections) + `</table>`;
          } catch (e) { $('#res').textContent = 'Σφάλμα: ' + ((e && e.message) || e); }
        };
        $('#exp').onclick = async () => {
          try { await D().backup(); $('#emsg').textContent = 'Έτοιμο.'; last(); }
          catch (e) { $('#emsg').textContent = 'Δεν έγινε λήψη: ' + ((e && e.message) || e); }
        };
        /* Εισαγωγή ενημέρωσης: διάλεξε αρχείο → τι έχει μέσα → «Εισαγωγή» → πρόοδος → αποτέλεσμα (με «Ξανά» αν κάτι δεν γράφτηκε) */
        const LBL = { items: 'Αγορές ανά είδος', balances: 'Υπόλοιπα', cats: 'Κατηγορίες', brands: 'Μάρκες', deals: 'Συμφωνίες', flash: 'FLASH', ocat: 'Κατάλογος' };
        let upd = null;
        const say = (h) => { $('#upds').innerHTML = h; };
        $('#updp').onclick = () => $('#updf').click();
        $('#updf').onchange = async (e) => {
          const f = e.target.files && e.target.files[0]; e.target.value = ''; upd = null;
          if (!f) return;
          try {
            const r = D().readUpdate(await f.text()), old = await D().closing(r.docs, D().readNow); upd = r;
            const rows = Object.entries(upd.by).filter(([c]) => LBL[c]).map(([c, n]) => `<tr><td>${LBL[c]}</td><td style="text-align:right"><b>${n}</b></td></tr>`).join('');
            say(`<p style="margin:10px 0 4px"><b>Ενημέρωση ${esc(upd.date ? PL.u.fd(upd.date) : '')}</b>${upd.note ? ' · ' + esc(upd.note) : ''}</p>` + D().closingNote(old && old.year) +
              `<table style="width:100%;border-collapse:collapse;font-size:14px">${rows}</table>` +
              `<p><button class="pri" id="updgo">Εισαγωγή</button> <button id="updx">Άκυρο</button></p>`);
          } catch (er) { say(`<p class="mu" style="color:var(--rd)">${esc((er && er.message) || String(er))}</p>`); }
        };
        $('#upds').onclick = async (e) => {
          const id = e.target.id;
          if (id === 'updx') { upd = null; say(''); return; }
          if ((id !== 'updgo' && id !== 'updre') || !upd) return;
          say('<p class="mu" id="updpr">Γράφω…</p>');
          try {
            const r = await D().applyUpdate(upd, (d, t) => { const p = el.querySelector('#updpr'); if (p) p.textContent = 'Γράφω ' + d + ' / ' + t + '…'; });
            if (!r.failed.length) { say(`<p style="margin-top:10px">✓ Έγινε: ${r.written === 1 ? '1 εγγραφή ενημερώθηκε' : r.written + ' εγγραφές ενημερώθηκαν'}.</p>`); upd = null; }
            else say(`<p class="mu" style="color:var(--rd);margin-top:10px">Γράφτηκαν ${r.written}, δεν γράφτηκαν ${r.failed.length}. Πάτα «Ξανά» (ό,τι γράφτηκε δεν διπλασιάζεται).</p><p><button class="pri" id="updre">Ξανά</button></p>`);
          } catch (er) { say(`<p class="mu" style="color:var(--rd)">Σφάλμα: ${esc((er && er.message) || String(er))}</p><p><button class="pri" id="updre">Ξανά</button></p>`); }
        };
      }
      showNot();
      return () => labs.forEach((f) => f && f());
    },
  });
})();
