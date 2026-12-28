/* Αρχική οθόνη: ίδια δομή και εμφάνιση με την παλιά σελίδα (έκδοση 161). Ό,τι αφορά μόνο την αρχική μένει εδώ. */
(function () {
  const PL = window.PL;
  /* πάνω γραμμή: μικρό λογότυπο (πάτημα → «Σχετικά», js/about.js) και η ημερομηνία· δεξιά QR και ⚙️ */
  const MARKUP = `<div class="hh"><button id="hlogo" type="button" aria-label="Σχετικά με την εφαρμογή" title="Σχετικά">${PL.about.logo()}</button><div class="hdt" id="hdt"></div><button id="hqr" data-go="card" aria-label="Η κάρτα μου (QR)" title="Η κάρτα μου"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg></button><button id="hset" data-go="data" aria-label="Ρυθμίσεις" title="Ρυθμίσεις"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button></div><button id="hdue" class="duec"></button><div id="hmatch"></div><div class="hz" id="hz"></div><div class="hg"><button id="hc2" class="tl"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="var(--ac)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1m3 0v16"/><path d="M13 8h2M13 12h2"/></svg><span>Πελατολόγιο</span><span class="ts" id="hcnt"></span></button><button id="hp" class="tl"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="var(--ac)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M16 3v4M8 3v4M4 11h16"/><path d="M8 15h2v2H8z"/></svg><span>Πρόγραμμα</span><span class="ts" id="hps">Πού να πας και τι να πεις</span></button><button id="hbal" class="tl"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="var(--ac)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M14.8 9a2 2 0 0 0-1.8-1h-.5a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h.5a2 2 0 0 0 1.8-1"/><path d="M7 10h4M7 14h4"/></svg><span>Υπόλοιπα</span><span class="ts" id="hbs">Ανοιχτά υπόλοιπα</span></button><button id="htech" class="tl tech" title="Τεχνικός · Σεμινάρια · Καμπάνιες"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="var(--ac)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10h3V7L6.5 3.5a6 6 0 0 1 8 8l6 6a2 2 0 0 1-3 3l-6-6a6 6 0 0 1-8-8L7 10"/></svg><span>Ενέργειες</span><span class="ts" id="htc"></span></button><button id="hwb" class="tl"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="var(--ac)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2h4v3h-4z"/><path d="M9 5h6l1 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8z"/><path d="M8 12h8"/></svg><span>Προϊόντα</span></button><button id="hdl" class="tl" style="background:rgba(122,63,184,.08);border-color:#b48ce0"><svg style="stroke:#7a3fb8!important" viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#7a3fb8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12l4-4 4 3 3-3 7 6"/><path d="M7 8 3 12l5 5 2-2"/><path d="M21 14l-6 5-3-2"/><path d="M12 17l-2-2"/></svg><span style="color:#7a3fb8">Συμφωνίες</span><span class="ts" id="hdlc"></span></button></div>`;
  const NAV = { hc2: 'clients', hp: 'plan', hbal: 'balances', htech: 'tech', hwb: 'products', hdl: 'deals', htr: 'treqs' };
  /* πλακίδια ανά ρόλο: ίδιο δικαίωμα με την πλαϊνή μπάρα (PL.bar.allowed, core.js)· ο τεχνικός δεν έχει Πρόγραμμα, Προϊόντα,
     Συμφωνίες· στη θέση των Υπολοίπων «Αιτήματα» */
  const TREQ = '<button id="htr" class="tl"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="var(--ac)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M3.5 13.5h4l2.5 3h4l2.5-3h4"/></svg><span>Αιτήματα</span><span class="ts" id="htrs"></span></button>';

  PL.register('home', {
    title: 'Αρχική',
    render(el) {
      el.innerHTML = '<div id="home">' + MARKUP + '</div>';
      document.body.classList.add('home');
      const $ = (s) => el.querySelector(s);
      const t = new Date().toLocaleDateString('el-GR', { weekday: 'long', day: 'numeric', month: 'long' });
      $('#hdt').textContent = t.charAt(0).toUpperCase() + t.slice(1);
      if (!PL.can('money')) $('#hbal').outerHTML = TREQ;
      /* τα πλακίδια έχουν ως data-go το id της σελίδας */
      Object.entries(NAV).forEach(([id, page]) => { const b = $('#' + id); if (!b) return; if (PL.bar.allowed(page)) b.dataset.go = page; else b.remove(); });
      $('#hdue').dataset.go = 'tasks';
      el.addEventListener('click', async (e) => {
        if (e.target.closest('#hlogo')) { PL.about.open(); return; }
        const b = e.target.closest('[data-go]'); if (b) { PL.nav.push(b.dataset.go); return; }
        /* προσωρινός που πέρασε στο orders: «Ένωση» (το πάτημα είναι η έγκριση) ή «Όχι, άλλος» */
        const m = e.target.closest('[data-hmy],[data-hmn]'); if (!m) return;
        const [pid, cid] = (m.dataset.hmy || m.dataset.hmn).split('|'); m.parentNode.querySelectorAll('button').forEach((x) => { x.disabled = true; });
        try {
          if (m.dataset.hmy) { const c = await PL.prospects.merge(pid, cid); PL.dlg.toast('Ενώθηκε με «' + c.name + '»'); }
          else await PL.prospects.dismiss(pid, cid);
        } catch (x) { PL.dlg.toast('Δεν έγινε. Δοκίμασε ξανά.'); setMatch(); }
      });
      const S = PL.store, M = PL.model;
      /* settings: για να ανοίγει αμέσως «Η κάρτα μου» (QR) */
      ['clients', 'prospects', 'notes', 'tasks', 'plans', 'balances', 'tech', 'seminars', 'campaigns', 'deals', 'settings', 'treq'].concat(PL.can('flash') ? 'flash' : []).forEach((c) => S.use(c));
      const setCnt = () => { const n = S.loaded('clients') ? M.live().length : 0; if (n) $('#hcnt').textContent = n + ' πελάτες'; };
      const setDue = () => {
        const n = S.loaded('notes') ? M.dueList().length : 0, G = S.loaded('clients') ? PL.names.celebrants(PL.names.today()) : { list: [] };
        $('#hdue').innerHTML = '<span class="dc">' + (n ? n : '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>') + '</span><span class="dt"><span class="dl">Εκκρεμότητες · Ημερολόγιο</span><span class="dm">' + (n ? n + (n === 1 ? ' πελάτης περιμένει' : ' πελάτες περιμένουν') : 'Καμία σήμερα') + '</span>' +
          /* εορτολόγιο: μία διακριτική γραμμή· η λίστα είναι στις Εκκρεμότητες · Ημερολόγιο */
          (G.list.length ? '<span class="dnd">🎉 Γιορτάζουν ' + G.list.length + ' · ' + G.feasts.map((f) => f.s).join(', ') + '</span>' : '') + '</span>';
      };
      const setPlans = () => {
        if (!S.loaded('plans') || !$('#hps')) return;
        const L = PL.plans.activeList();
        $('#hps').textContent = L.length ? (L.length === 1 ? '1 ενεργό πρόγραμμα' : L.length + ' ενεργά προγράμματα') : 'Πού να πας και τι να πεις';
      };
      const setBits = () => {
        /* Ενέργειες: 🔧 τεχνικός · 🎓 ενεργά σεμινάρια · % ενεργές καμπάνιες (μία γραμμή, χωράει και στο μικρό πλακίδιο) */
        if (!PL.can('money')) {   /* τεχνικός: ανοιχτά αιτήματα· στις Ενέργειες σεμινάρια και καμπάνιες */
          if (S.loaded('treq')) { const n = PL.treq.list().filter(([, r]) => PL.treq.open(r)).length; $('#htrs').textContent = n ? n + (n === 1 ? ' ανοιχτό' : ' ανοιχτά') : 'Κανένα ανοιχτό'; }
          if (S.loaded('seminars') && S.loaded('campaigns')) $('#htc').innerHTML = '🎓 ' + PL.actions.seminar.active() + ' · ' + PL.pct + ' ' + PL.actions.campaign.active();
          return;
        }
        if (S.loaded('tech') && S.loaded('seminars') && S.loaded('campaigns')) $('#htc').innerHTML = '🔧 ' + Object.keys(S.all('tech')).filter((id) => M.byId(id)).length + ' · 🎓 ' + PL.actions.seminar.active() + ' · ' + PL.pct + ' ' + PL.actions.campaign.active();
        if (S.loaded('balances')) {
          const { v: bv, big } = M.bal;
          const L = M.bal.ids(), n = L.filter(big).length, tot = L.reduce((a, id) => a + bv(id, 'amount'), 0);
          $('#hbs').textContent = n ? n + ' πελάτες · ' + PL.u.money(tot) : 'Ανοιχτά υπόλοιπα';
        }
        if (S.loaded('deals') && $('#hdlc')) {   // χωρίς το δικαίωμα (π.χ. Λογιστήριο) δεν υπάρχει το πλακίδιο
          /* οι συμφωνίες είναι ΕΝΑ έγγραφο: deals/all = {πελάτης: {goal, ty, ly}, _d: ημερομηνία} */
          const L = Object.entries(M.dealsAll()).filter(([k]) => k[0] !== '_' && M.byId(k)), n = L.length;
          const tg = L.reduce((a, [, x]) => a + (x.goal || 0), 0), tt = L.reduce((a, [, x]) => a + (x.ty || 0), 0);
          $('#hdlc').textContent = n ? n + ' πελάτες · ' + (tg ? Math.round(tt / tg * 100) : 0) + '%' : 'Από το orders';
        }
      };
      /* «Τζίρος | FLASH» (28/12/2026· ως τότε δύο κουμπιά στο Πελατολόγιο): πού βρίσκεσαι με μια ματιά. Μόνο ποσοστά, χωρίς ποσά: η Αρχική
         ανοίγει και μπροστά σε πελάτη. Κάθε μισό με το δικαίωμά του. */
      const SVZ = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
      const half = (go, ic, t, s, cls) => `<button data-go="${go}">${SVZ(ic)}<span><b>${t}</b><small class="${cls || ''}">${s}</small></span></button>`;
      const setNums = () => {
        const tz = PL.can('turnover'), fl = PL.can('flash'), z = $('#hz'); z.hidden = !tz && !fl; if (z.hidden) return;
        const r = tz && S.loaded('brands') && S.loaded('cats') ? M.turnover(M.turnKeys()[0], '') : [], a = r.reduce((s, x) => s + x.a, 0), p = a > 0 ? Math.round((r.reduce((s, x) => s + x.b, 0) - a) / a * 100) : null;
        const F = fl ? M.flash() : null, m = F && F.m ? PL.flash.curM(F) : 0, L = m ? (F.m[m] || []).map(PL.flash.row) : [], me = L.find((x) => x.code === F.me), g = me ? PL.flash.ach(me) : !F || F.me || !PL.can('flashall') || !L.length ? null : PL.flash.ach(PL.flash.total(L));
        z.innerHTML = (tz ? half('charts', '<path d="M5 20v-7M12 20V5M19 20v-10"/>', 'Τζίρος', p == null ? 'Φέτος και πέρσι' : (p >= 0 ? '▲ +' : '▼ −') + Math.abs(p) + '% από πέρσι', p == null ? '' : p >= 0 ? 'up' : 'dn') : '') +
          (fl ? half('flash', '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>', 'FLASH' + (g == null ? '' : ' · ' + new Date(F.y, m - 1, 1).toLocaleDateString('el-GR', { month: 'short' }).replace('.', '')), g == null ? 'Στόχος του μήνα' : Math.round(g) + '% του στόχου', g == null ? '' : g >= 100 ? 'up' : 'dn') : '');
      };
      const setMatch = () => {
        const esc = PL.u.esc;
        $('#hmatch').innerHTML = PL.prospects.matches().map((m) => { const p = M.byId(m.pid), c = M.byId(m.cid);
          return `<div class="warn" style="margin:0 0 10px">🆕 Ο προσωρινός <b>${esc(p.name)}</b> πέρασε στο orders ως <b>${esc(c.name)}</b>${c.code ? ' (κωδ. ' + esc(c.code) + ')' : ''} · ${esc(m.why)}.<p style="margin:8px 0 0"><button class="pri" data-hmy="${esc(m.pid + '|' + m.cid)}">Ένωση</button> <button data-hmn="${esc(m.pid + '|' + m.cid)}">Όχι, άλλος</button></p></div>`; }).join('');
      };
      /* Υπενθύμιση αντιγράφου ασφαλείας (απόφαση 11/11, μόνο χρήστης χωρίς server — PL.adapter.solo(), Sales 2.0): κόκκινη τελεία
         στο ⚙️ όταν περάσουν BACKUP_DAYS μέρες ή δεν έγινε ποτέ· η λήψη γίνεται από τις Ρυθμίσεις. */
      const setBak = () => {
        if (!PL.adapter.solo()) return;
        const due = S.loaded('settings') && S.loaded('clients') && M.clients().length > 0 && PL.dataio.backupDue();
        $('#hset').classList.toggle('dot', due);
        $('#hset').setAttribute('aria-label', due ? 'Ρυθμίσεις: θέλει αντίγραφο ασφαλείας' : 'Ρυθμίσεις');
      };
      const all = () => { setCnt(); setDue(); setPlans(); setBits(); setNums(); setMatch(); setBak(); };
      all();
      /* δοκιμαστικά (φάκελος lab/, μόνο στη δοκιμαστική έκδοση): PL.labActs με page 'home' και mount(#home) → καθάρισμα */
      const labs = (PL.labActs || []).filter((x) => x.page === 'home' && x.mount).map((x) => x.mount($('#home') || el));
      const offs = ['clients', 'prospects', 'plans', 'tech', 'seminars', 'campaigns', 'balances', 'deals', 'settings', 'xout', 'treq', 'brands', 'cats', 'flash'].map((c) => S.on(c, all));
      offs.push(PL.bus.on('due', setDue));
      return () => { document.body.classList.remove('home'); offs.concat(labs).forEach((f) => f && f()); };
    },
  });
})();
