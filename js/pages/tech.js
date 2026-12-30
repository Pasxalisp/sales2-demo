/* «Ενέργειες»: αρχική με τρεις κάρτες (Επίσκεψη τεχνικού, Σεμινάρια, Καμπάνιες), και η λίστα «Τεχνική υποστήριξη» (πελάτες που χρειάζονται τεχνικό).
   Με λογαριασμούς (27/11/2026, js/treq.js): πάνω-πάνω ο συνεργαζόμενος τεχνικός (χωρίς αυτόν δεν μπαίνει πελάτης)· ο πωλητής γράφει
   σημείωμα και πατά «Αποστολή στον τεχνικό» → αίτημα. Εμφάνιση 28/12/2026 (δείγμα που ενέκρινε ο Πασχάλης): χαμηλές κάρτες σε ομάδες —
   Από τον τεχνικό (τελείωσε, δες τα σχόλια) · Να σταλούν · Στον τεχνικό (πάτημα = το αίτημα με τα βήματά του). Στην κορυφή δύο καρτέλες,
   Ανοιχτά / Ολοκληρωμένα: το ιστορικό όσων έστειλε, τι έγινε και πότε (PL.treq.history, treqs.js).
   Ο τεχνικός έχει εδώ «Σεμινάρια» και «Καμπάνιες» (μόνο να τις βλέπει)· τα «Αιτήματα» του είναι στην κάτω μπάρα (29/11).
   Τάμπλετ: στη λίστα, δεξιά το φύλλο τεχνικού (techreq.js) ή, χωρίς πάτημα, οι πελάτες ανά πόλη. */
(function () {
  const PL = window.PL, u = PL.u, M = PL.model, S = PL.store, D = PL.dlg, esc = u.esc, db = () => PL.adapter.db;
  const COLS = ['clients', 'prospects', 'tech', 'seminars', 'campaigns', 'treq', 'treqstat', 'settings'];

  /* εμφάνιση 28/11/2026 (εικόνα Πασχάλη): τίτλος με ψαλίδι, κάρτες με εικονίδιο σε πράσινο κουτάκι, γραμμή, μετρητής, › */
  const SCI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12"/></svg>';
  PL.register('tech', {
    title: 'Ενέργειες',
    render(el) {
      const chev = '<svg class="hubc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
      el.innerHTML = `<h2 class="pgh"><span class="pghi">${SCI}</span>Ενέργειες</h2>
<button class="hubk" id="hubt"><span class="hubi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg></span><span class="hubx"><b>Επίσκεψη τεχνικού</b><span class="mu">Πελάτες που χρειάζονται τεχνικό</span></span><span class="hubn" id="hubtc"></span>${chev}</button>
<button class="hubk" id="hubs"><span class="hubi"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3 1 8.5 12 14l9-4.5V16h2V8.5z"/><path d="M5.5 12.2V16c0 1.8 3 3.5 6.5 3.5s6.5-1.7 6.5-3.5v-3.8L12 15.5z"/></svg></span><span class="hubx"><b>Σεμινάρια</b><span class="mu">Σεμινάρια Ακαδημίας και ποιοι πελάτες ενδιαφέρονται</span></span><span class="hubn" id="hubsc"></span>${chev}</button>
<button class="hubk" id="hubc"><span class="hubi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/></svg></span><span class="hubx"><b>Καμπάνιες</b><span class="mu">Προσφορές της εταιρείας και ποιοι πελάτες ενδιαφέρονται</span></span><span class="hubn" id="hubcc"></span>${chev}</button>`;
      const $ = (s) => el.querySelector(s);
      COLS.forEach((c) => S.use(c));
      const tech = !PL.can('techlist');
      /* τεχνικός: χωρίς «Επίσκεψη τεχνικού» (τα αιτήματά του είναι στην κάτω μπάρα)· οι καμπάνιες μόνο για να τις ξέρει */
      if (!tech && PL.treq.on()) $('#hubt .mu').textContent = 'Πελάτες που χρειάζονται τεχνικό, και τι έγινε στα παλιά';
      if (tech) { $('#hubt').remove(); $('#hubc .mu').textContent = 'Προσφορές της εταιρείας που τρέχουν τώρα'; }
      const paint = () => {
        if (!tech) $('#hubtc').textContent = Object.keys(S.all('tech')).filter((id) => M.byId(id)).length;
        $('#hubsc').textContent = PL.actions.seminar.active();
        $('#hubcc').textContent = PL.actions.campaign.active();
      };
      paint();
      if (!tech) $('#hubt').onclick = () => PL.nav.push('techlist');
      $('#hubs').onclick = () => PL.nav.push('semlist');
      $('#hubc').onclick = () => PL.nav.push('camplist');
      const offs = COLS.map((c) => S.on(c, paint));
      return () => offs.forEach((f) => f());
    },
  });

  PL.register('techlist', {
    title: 'Τεχνική υποστήριξη',
    split: ['client', 'techreq', 'treq'],
    aside: (el) => PL.techSheet.aside(el),   /* techreq.js: ανά πόλη */
    render(el, params) {
      el.innerHTML = `<h2 class="pgh"><span class="pghi">${PL.icon.tech16}</span>Τεχνική υποστήριξη</h2><div id="ttabs"></div><div id="topen"><div id="tmate"></div><div id="tl"></div>
<h3>Πρόσθεσε πελάτη</h3><div class="cform tadd"><input id="tadd" list="dcl" placeholder="Όνομα πελάτη…" aria-label="Πελάτης"><input id="tnote0" placeholder="Τι χρειάζεται (προαιρετικό)" aria-label="Τι χρειάζεται"></div><div class="csv"><button class="pri" id="taddb">Προσθήκη</button></div><div id="tall"></div><span id="dclh"></span></div><div id="tdone" hidden></div>`;
      const $ = (s) => el.querySelector(s);
      COLS.forEach((c) => S.use(c));
      const TR = PL.treq, on = TR.on(), hist = on ? TR.historyTab($('#topen'), $('#tdone'), params) : () => {};
      const DOTS = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
      /* κεφαλή κάρτας: όνομα, πόλη · διεύθυνση, και δεξιά ό,τι δώσει η ομάδα */
      const head = (c, right, sub) => `<div class="row"><span class="nm">${PL.prospects.tag(c)}${esc(c.name)}</span>${right || ''}</div><div class="mu">${esc(c.city)}${sub ? ' · ' + sub : c.addr ? ' · ' + esc(c.addr) : ''}</div>`;
      /* κουμπιά: ένα μεγάλο, κλήση, ••• (καρτέλα, αφαίρεση) */
      const acts = (id, main) => `<div class="tca">${main}<button data-callc="${esc(id)}" aria-label="Κλήση"${PL.call.tels(M.byId(id)).length ? '' : ' disabled'}>${PL.icon.phone}</button><button data-tmore="${esc(id)}" aria-label="Περισσότερα">${DOTS}</button></div>`;
      const note = (id) => `<textarea id="tn${esc(id)}" data-tn="${esc(id)}" rows="1" placeholder="Τι χρειάζεται ο πελάτης…" aria-label="Σημείωμα για τον τεχνικό"></textarea>`;   // το κείμενο μπαίνει στο paint
      const ROW = {
        /* πρόχειρο: ο τεχνικός δεν το βλέπει ακόμα */
        draft: ([id]) => `<div class="card tc" data-tro="${esc(id)}">${head(M.byId(id))}${note(id)}${acts(id, `<button class="pri" data-tsend="${esc(id)}">Αποστολή στον τεχνικό</button>`)}</div>`,
        /* χωρίς λογαριασμούς (Sales 2.0): λίστα αναμονής, «✓ Έγινε» όταν πάει ο τεχνικός */
        solo: ([id, t]) => `<div class="card tc" data-tro="${esc(id)}">${head(M.byId(id), `<span class="mu">από ${esc(u.fd(t.d || '').slice(0, 5))}</span>`)}${note(id)}${acts(id, `<button class="pri" data-tdone="${esc(id)}">✓ Έγινε</button>`)}</div>`,
        sent: ([id, t]) => { const r = TR.get(t.rid); return `<div class="card tc" data-treq="${esc(t.rid)}">${head(M.byId(id), r ? `<span class="trp ${TR.cls(r)}">${esc(TR.label(r))}</span>` : '', r ? 'στάλθηκε ' + esc(u.fd(r.sent).slice(0, 5)) : '')}</div>`; },
        back: ([id, t]) => { const r = TR.get(t.rid); return `<div class="card tc" data-treq="${esc(t.rid)}">${head(M.byId(id), `<span class="trp ${TR.cls(r)}">${esc(TR.label(r))}</span>`)}${r.rep ? `<p><b class="up">Τι έγινε:</b> ${esc(r.rep.t)}</p>` : ''}<div class="tca"><button data-tdone="${esc(id)}">✓ Το είδα</button></div></div>`; },
      };
      const grow = (x) => { x.style.height = ''; if (x.scrollHeight > x.clientHeight) x.style.height = x.scrollHeight + 2 + 'px'; };   // το σημείωμα ψηλώνει όσο γράφεις
      let top = '', shown = '', late = false;   // top, shown: ό,τι φαίνεται ήδη στις καρτέλες και στη λίστα· late: κάτι άλλαξε όσο έγραφε σημείωμα
      const paint = () => {
        if (document.activeElement && document.activeElement.dataset.tn) { late = true; return; }   // γράφει: δεν αλλάζει η λίστα κάτω από το δάχτυλό του
        const L = Object.entries(S.all('tech')).filter(([id]) => M.byId(id)).sort((a, b) => ((a[1].d || '') < (b[1].d || '') ? -1 : 1));
        /* καρτέλες (με λογαριασμούς): τα ανοιχτά, και το ιστορικό όσων τελείωσαν — πάντα στην κορυφή, και όταν είναι άδειο */
        const tab = on && params.tab === 'done' ? 'done' : 'open', tabs = on ? PL.segs([['open', 'Ανοιχτά', L.length], ['done', 'Ολοκληρωμένα', TR.doneCount()]], tab) : '';
        if (tabs !== top) { top = tabs; $('#ttabs').innerHTML = tabs; }
        hist(tab === 'done');
        /* μετά ο συνεργαζόμενος τεχνικός· χωρίς αυτόν δεν μπαίνει πελάτης στη λίστα */
        const m = TR.mate();
        const opts = `<select id="tmsel" aria-label="Συνεργαζόμενος τεχνικός"><option value=""${m ? '' : ' selected'} disabled>Διάλεξε τεχνικό</option>${TR.techs().map((x) => `<option value="${esc(x.id)}"${m && m.id === x.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`;
        if (on && !el.querySelector('#tmsel:focus')) $('#tmate').innerHTML = m ? `<div class="trmate"><span>Τεχνικός: <b>${esc(m.name)}</b></span><label class="fchip">Αλλαγή${opts}</label></div>`
          : `<div class="card need"><b>Συνεργαζόμενος τεχνικός</b>${opts}<p class="mu">Διάλεξε τεχνικό για να μπορείς να βάζεις πελάτες στη λίστα.</p></div>`;
        /* «Βλέπει αιτήματα» της ομάδας του / όλα: τα αιτήματα των άλλων στη λίστα ανά τεχνικό */
        $('#tall').innerHTML = on && TR.isLead() ? `<p><button class="shlink" id="tallb">Όλα τα αιτήματα ${PL.perm('trv') >= 3 ? 'όλων' : 'της ομάδας'} (${TR.list().filter(([, r]) => TR.open(r)).length} ανοιχτά) ›</button></p>` : '';
        /* σε ποια ομάδα είναι ο καθένας· αίτημα που δεν έχει φτάσει ακόμα στη συσκευή μετράει ως σταλμένο, ποτέ ως πρόχειρο */
        const G = { back: [], draft: [], solo: [], sent: [] }; L.forEach((x) => { const r = on && x[1].rid ? TR.get(x[1].rid) : null; G[!on ? 'solo' : !x[1].rid ? 'draft' : !r || TR.open(r) ? 'sent' : 'back'].push(x); });
        const html = [['back', 'Από τον τεχνικό'], ['draft', 'Να σταλούν'], ['solo', 'Περιμένουν τεχνικό'], ['sent', 'Στον τεχνικό']].map(([k, t]) => (G[k].length ? `<h3>${t} (${G[k].length})</h3>${G[k].map(ROW[k]).join('')}` : '')).join('') +
          (L.length ? '' : '<p class="mu">Κανένας πελάτης δεν χρειάζεται τεχνικό αυτή τη στιγμή.</p>');
        /* ίδια λίστα (π.χ. αποθηκεύτηκε μόνο ένα σημείωμα): τα κουμπιά μένουν στη θέση τους, αλλιώς χάνεται το πάτημα στην «Αποστολή» */
        if (html !== shown) { shown = html; $('#tl').innerHTML = html; }
        el.querySelectorAll('[data-tn]').forEach((x) => { x.value = (S.get('tech', x.dataset.tn) || {}).note || ''; grow(x); });
        $('#dclh').innerHTML = PL.dcl();
        if (on) TR.markSeen();
      };
      /* φεύγει από τη λίστα. Τελειωμένο αίτημα: «Το είδα», μένει στα Ολοκληρωμένα και στην καρτέλα· αλλιώς ρωτά πρώτα */
      async function done(id) {
        const c = M.byId(id), t = S.get('tech', id) || {}, r = t.rid ? TR.get(t.rid) : null, nm = '«' + (c ? c.name : '') + '»';
        if (!(r && !TR.open(r)) && !(await D.confirm(!on ? 'Ολοκληρώθηκε η τεχνική επίσκεψη στον ' + nm + '; Θα φύγει από τη λίστα.' : 'Να φύγει ο ' + nm + ' από τη λίστα; Δεν έχει σταλεί στον τεχνικό.', on ? 'Ναι, αφαίρεση' : 'Ναι, ολοκληρώθηκε'))) return;
        await db().remove('tech/' + id); paint();
        if (r && !TR.open(r)) D.toast('Θα το βρίσκεις στα «Ολοκληρωμένα»');
      }
      paint();
      const offs = COLS.map((c) => S.on(c, paint));
      /* το σημείωμα γράφεται μόλις φύγεις από το πεδίο (στο πρόχειρο· ο τεχνικός το βλέπει μόνο με την αποστολή) */
      $('#tl').addEventListener('input', (e) => { if (e.target.dataset.tn) grow(e.target); });
      $('#tl').addEventListener('focusout', () => setTimeout(() => { if (late) { late = false; paint(); } }, 400));   // αφού προλάβει το πάτημα στο κουμπί
      $('#tl').addEventListener('change', async (e) => {
        const id = e.target.dataset.tn, t = id && S.get('tech', id); if (!t || (t.note || '') === e.target.value.trim()) return;
        const doc = Object.assign({}, t, { note: e.target.value.trim() });
        try { await PL.drafts.saving(el, db().set('tech/' + id, doc), 'tn' + id); } catch (x) { D.toast('Δεν αποθηκεύτηκε το σημείωμα'); }
      });
      el.addEventListener('click', async (ev) => {
        const t = ev.target;
        try {
          if (t.id === 'tallb') { PL.nav.push('treqs'); return; }
          const tb = t.closest('[data-seg]'); if (tb) { document.activeElement.blur(); params.tab = tb.dataset.seg; paint(); return; }
          const more = t.closest('[data-tmore]');
          if (more) {
            const id = more.dataset.tmore;
            PL.menu.open(M.byId(id).name, [{ e: '👤', label: 'Καρτέλα πελάτη', fn: () => PL.nav.push('client', { id }) }, { e: '✕', label: 'Αφαίρεση από τη λίστα', fn: () => done(id) }]); return;
          }
          if (t.dataset.tsend) {
            const id = t.dataset.tsend, n = (el.querySelector('#tn' + id) || {}).value || '';
            if (!n.trim()) { D.toast('Γράψε πρώτα τι χρειάζεται ο πελάτης'); return; }
            t.disabled = true;
            try { await PL.drafts.saving(el, PL.treq.send(id, n.trim()), 'tn' + id); D.toast('✓ Στάλθηκε στον τεχνικό ' + (PL.treq.mate() || {}).name + '. Θα βλέπεις κάθε βήμα.'); }
            catch (e) { t.disabled = false; D.toast((e && e.message) || 'Δεν στάλθηκε'); }
          }
          else if (t.dataset.tdone) await done(t.dataset.tdone);
          else if (t.closest('[data-treq]')) PL.nav.push('treq', { id: t.closest('[data-treq]').dataset.treq });
          /* πάτημα οπουδήποτε στο κουτί (όχι σε κουμπί/πεδίο): τάμπλετ → φύλλο τεχνικού δεξιά, κινητό → καρτέλα (28/11/2026) */
          else if (t.closest('.card[data-tro]') && !t.closest('button,input,a,label,select,textarea')) PL.nav.push(PL.WIDE.matches ? 'techreq' : 'client', { id: t.closest('.card[data-tro]').dataset.tro });
          else if (t.id === 'taddb') {
            if (!TR.canAdd()) { D.toast(TR.NEED_MATE); $('#tmsel').focus(); return; }
            const id = PL.dclId($('#tadd').value);
            if (!M.byId(id)) { D.toast('Διάλεξε πελάτη από τη λίστα'); return; }
            const doc = { d: u.today(), note: $('#tnote0').value.trim() };
            await PL.drafts.saving(el, db().set('tech/' + id, doc), 'tadd tnote0'); $('#tadd').value = ''; $('#tnote0').value = ''; paint();
          }
        } catch (e) { D.toast('Δεν αποθηκεύτηκε'); }
      });
      $('#tmate').addEventListener('change', async (e) => {
        if (e.target.id !== 'tmsel') return;
        try { await TR.setMate(e.target.value); e.target.blur(); D.toast('🧰 Συνεργαζόμενος τεχνικός: ' + (TR.mate() || {}).name); paint(); }
        catch (x) { D.toast('Δεν αποθηκεύτηκε'); }
      });
      return () => { hist(false); offs.forEach((f) => f()); };
    },
  });
})();
