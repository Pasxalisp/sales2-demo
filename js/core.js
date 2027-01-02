/* ΚΟΙΝΑ ΚΟΜΜΑΤΙΑ (μία φορά): bus, εικονίδια, κοινός χρονομετρητής, στοίβα πλοήγησης, γυάλινη μπάρα. */
(function () {
  const PL = (window.PL = window.PL || {});
  const $ = (s, r) => (r || document).querySelector(s);
  PL.$ = $;

  /* ---- μέγεθος γραμμάτων (base.css: --u) ----
     '' = όπως το κινητό· '1'–'7' = τα 7 σκαλιά του iPhone (4 = κανονικό). Ρύθμιση της συσκευής (localStorage), μπαίνει πριν ζωγραφιστεί τίποτα. */
  const FSK = 'pl.fs';
  PL.fontSize = {
    R: [14, 15, 16, 17, 19, 21, 23].map((x) => x / 17),   // σκαλί 1–7 → πόσες φορές το κανονικό
    get() { let v = ''; try { v = localStorage.getItem(FSK) || ''; } catch (e) { /* τίποτα */ } return /^[1-7]$/.test(v) ? v : ''; },
    /* το σκαλί που αντιστοιχεί στο τωρινό μέγεθος (και όταν ακολουθεί το κινητό) */
    step() { const w = PL.fontSize.unit(), R = PL.fontSize.R; return R.reduce((b, x, k) => (Math.abs(x - w) < Math.abs(R[b] - w) ? k : b), 0) + 1; },
    set(v) {
      v = /^[1-7]$/.test(String(v)) ? String(v) : '';
      const r = document.documentElement; if (v) r.dataset.fs = v; else delete r.dataset.fs;
      try { if (v) localStorage.setItem(FSK, v); else localStorage.removeItem(FSK); } catch (e) { /* μένει μόνο για αυτή τη φορά */ }
      PL.fontSize.mark();
    },
    /* html.big όταν τα γράμματα είναι πάνω από 10% μεγαλύτερα από το κανονικό (από το κινητό ή από την επιλογή):
       οθόνες φτιαγμένες να χωράνε σε μία οθόνη (Αρχική) κυλάνε αντί να στριμώχνονται. */
    unit() { const p = document.createElement('i'); p.style.cssText = 'position:absolute;visibility:hidden;width:calc(100 * var(--u))'; document.documentElement.appendChild(p); const w = p.getBoundingClientRect().width / 100; p.remove(); return w || 1; },
    mark() { document.documentElement.classList.toggle('big', PL.fontSize.unit() > 1.1); },
  };
  PL.fontSize.set(PL.fontSize.get());

  /* ---- θέμα (base.css: data-theme) ----
     '' = αυτόματο (όπως το κινητό), 'light' / 'dark' = επιλογή της συσκευής. Μέσα στο claude.ai η πλατφόρμα μπορεί να βάζει
     δικό της data-theme: με «Αυτόματο» το αφήνουμε, με επιλογή του χρήστη κρατάμε τη δική του. */
  const THK = 'pl.theme', root0 = document.documentElement;
  let theme = '';
  PL.theme = {
    L: [['', 'Αυτόματο'], ['light', 'Ανοιχτό'], ['dark', 'Σκούρο']],
    get() { try { return localStorage.getItem(THK) || ''; } catch (e) { return ''; } },
    set(v) {
      theme = v === 'light' || v === 'dark' ? v : '';
      if (theme) root0.dataset.theme = theme; else delete root0.dataset.theme;
      try { if (theme) localStorage.setItem(THK, theme); else localStorage.removeItem(THK); } catch (e) { /* μένει μόνο για αυτή τη φορά */ }
    },
  };
  PL.theme.set(PL.theme.get());
  new MutationObserver(() => { if (theme && root0.dataset.theme !== theme) root0.dataset.theme = theme; }).observe(root0, { attributes: true, attributeFilter: ['data-theme'] });
  addEventListener('resize', () => PL.fontSize.mark());

  /* ---- bus ---- */
  const subs = {};
  PL.bus = {
    on(t, f) { (subs[t] = subs[t] || []).push(f); return () => { subs[t] = subs[t].filter((x) => x !== f); }; },
    emit(t, d) { (subs[t] || []).slice().forEach((f) => f(d)); },
  };

  /* ---- εικονίδια ---- */
  const S = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  PL.icon = {
    tech16: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5" cy="18" r="2.6"/><circle cx="11.5" cy="18" r="2.6"/><path d="M6.8 16 13.5 3.5"/><path d="M9.7 16 3 3.5"/><rect x="15.5" y="3.5" width="6.5" height="3" rx="1"/><path d="M16.6 6.5v8M18.2 6.5v8M19.8 6.5v8M21.4 6.5v8"/></svg>',
    back: S('<path d="M15 5l-7 7 7 7"/>'),
    home: S('<path d="M4 11l8-7 8 7"/><path d="M6 10v9h12v-9"/>'),
    plus: S('<path d="M12 5v14M5 12h14"/>'),
    tasks: S('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'),
    mic: S('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>'),
    users: S('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.5a3 3 0 010 5.6M18 14.8c1.8.6 3 2.2 3 4.7"/>'),
    route: S('<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8 18h6a3 3 0 000-6h-4a3 3 0 010-6h6"/>'),
    wrench: S('<path d="M14.5 5.5a4 4 0 005 5L10 20a2.1 2.1 0 01-3-3z"/><path d="M14.5 5.5l3 3"/>'),
    box: S('<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>'),
    chart: S('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    deal: S('<path d="M3 12l4-4 3 2 3-2 4 4"/><path d="M7 16l2 2 3-2 2 2 3-2"/><path d="M3 12v3M21 12v3"/>'),
    /* καρτέλα πελάτη: Κλήση, Οδηγίες, Παραγγελία, SOS, Σεμινάριο, Καμπάνια */
    phone: S('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2"/>'),
    pin: S('<circle cx="12" cy="11" r="3"/><path d="M17.66 16.66l-4.25 4.24a2 2 0 01-2.83 0l-4.24-4.24a8 8 0 1111.32 0z"/>'),
    cart: S('<circle cx="6" cy="19" r="2"/><circle cx="17" cy="19" r="2"/><path d="M17 17H6V3H4"/><path d="M6 5l14 1-1 7H6"/>'),
    star: S('<path d="M12 17.75l-6.17 3.24 1.18-6.87-5-4.86 6.9-1L12 2l3.09 6.26 6.9 1-5 4.86 1.18 6.87z"/>'),
    cap: S('<path d="M22 9L12 5 2 9l10 4 10-4v6"/><path d="M6 10.6V16a6 3 0 0012 0v-5.4"/>'),
    pct: S('<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>'),
    msg: S('<path d="M8 9h8M8 13h6"/><path d="M18 4a3 3 0 013 3v8a3 3 0 01-3 3h-5l-5 3v-3H6a3 3 0 01-3-3V7a3 3 0 013-3z"/>'),
    /* σελίδα «Πρόγραμμα» */
    cal: S('<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M16 3v4M8 3v4M4 11h16"/><path d="M8 15h.01M12 15h.01M16 15h.01M8 18h.01M12 18h.01"/>'),
    folder: S('<path d="M5 4h4l3 3h7a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2"/>'),
  };

  /* ---- ένας κοινός χρονομετρητής (όχι πολλά setInterval) ---- */
  const jobs = new Map();
  let timer = null, n = 0;
  /* Μ5 (μπαταρία): όσο η εφαρμογή είναι κρυμμένη το ρολόι σταματά· όταν ξαναφανεί, κάθε εργασία τρέχει μέσα σε 1″ (ό,τι έμεινε πίσω). */
  PL.tick = {
    add(fn, everySec) { const id = ++n; jobs.set(id, { fn, every: everySec, left: everySec }); startTick(); return id; },
    remove(id) { jobs.delete(id); if (!jobs.size) stopTick(); },
    count: () => jobs.size,
    timers: () => (timer ? 1 : 0),
  };
  const startTick = () => { if (!timer && jobs.size && !document.hidden) timer = setInterval(run, 1000); };
  const stopTick = () => { if (timer) { clearInterval(timer); timer = null; } };
  function run() {
    jobs.forEach((j) => { if (--j.left <= 0) { j.left = j.every; try { j.fn(); } catch (e) { console.error(e); } } });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopTick(); return; }
    jobs.forEach((j) => { j.left = Math.min(j.left, 1); });
    startTick();
  });

  /* ---- σελίδες & στοίβα πλοήγησης ---- */
  /* σήμα των καμπανιών (προσφορές): «%» σε πορτοκαλί κυκλάκι, μέσα σε κείμενο (.pct, base.css) */
  PL.pct = '<span class="pct">%</span>';
  const pages = {};           // id -> { title, render(el,params,e)->cleanup?, nova?:()=>[{label,fn}] (ενέργειες του «•••»), hideBar?, split?:['ids σελίδων λεπτομέρειας'], aside?(el,params,e)->cleanup?, noTop?, topTitle?, topTabs?:()=>[[id σελίδας, κείμενο]], yearly? }
  const stack = [];           // [{id, params, y}]· y: η χρονιά που κοιτάει ο χρήστης σε αυτή τη σελίδα (js/year.js), κενό = φέτος
  PL.pages = pages;
  PL.register = (id, def) => { pages[id] = def; };
  PL.pageTitle = (id) => (pages[id] && pages[id].title) || id;
  PL.pageIds = () => [...new Set(Object.keys(pages).concat(Object.keys(LAZY)))];   // και όσες φορτώνουν με το πάτημα

  /* Οριζόντια οθόνη (τάμπλετ): μια σελίδα-λίστα με `split: ['client', …]` δείχνεται αριστερά και η λεπτομέρεια που
     ανοίγει από αυτήν δεξιά. Η ίδια συνθήκη υπάρχει στο CSS (base.css, «Οριζόντια οθόνη»).
     Η στοίβα μένει ίδια με του κινητού: [.., clients, client] — αλλάζει μόνο το πώς δείχνεται. */
  /* Το ύψος αποκλείει τα μεγάλα κινητά σε οριζόντια (π.χ. iPhone Pro Max: 932×430). */
  PL.WIDE = window.matchMedia('(min-width: 900px) and (min-height: 600px) and (orientation: landscape)');
  const details = (e) => [].concat(pages[e.id].split || []);
  const masterOf = () => {
    if (!PL.WIDE.matches) return null;
    const cur = stack[stack.length - 1], below = stack[stack.length - 2];
    if (details(cur).length) return cur;
    return below && details(below).includes(cur.id) ? below : null;
  };

  /* Το στοιχείο που κυλά για μια σελίδα: η δική της στήλη σε οριζόντια οθόνη με δύο στήλες, αλλιώς όλη η σελίδα. */
  PL.scroller = (el) => (el && el.closest('main.split>.page')) || document.scrollingElement;

  /* Σπάνιες σελίδες (Γραφήματα, FLASH, Τζίρος, Κάρτα QR): δεν φορτώνουν στην εκκίνηση, αλλά την πρώτη φορά που ανοίγουν.
     PL.lazy({σελίδα: [αρχεία]}) τις δηλώνει (pelatologio.html) · PL.need(σελίδα) φορτώνει τα αρχεία της (μία φορά). */
  const LAZY = {}, got = {};
  PL.lazy = (map) => Object.assign(LAZY, map);
  const load = (f) => got[f] || (got[f] = new Promise((ok, no) => {
    const css = f.endsWith('.css'), x = document.createElement(css ? 'link' : 'script');
    if (css) { x.rel = 'stylesheet'; x.href = f; } else { x.src = f; x.async = false; }
    x.onload = ok; x.onerror = () => { delete got[f]; x.remove(); no(new Error(f)); };
    document.head.appendChild(x);
  }));
  PL.need = (id) => (pages[id] || !LAZY[id] ? Promise.resolve() : Promise.all(LAZY[id].map(load)));

  /* Σελίδα που ανοίγει δικές της σελίδες μέσα της (π.χ. η Διαχείριση στο τάμπλετ): όσο είναι ανοιχτή, κάθε push και «Πίσω»
     πάει πρώτα σε αυτήν (host.go / host.back: true = το χειρίστηκε). Τη δηλώνει η ίδια με PL.nav.host(h) και τη σβήνει με PL.nav.host(null). */
  let host = null;
  /* νέα θέση στη στοίβα. Σελίδα με χρονιά (def.yearly, js/year.js) που ανοίγει από άλλη με κλειστή χρονιά (e.y) ανοίγει στην ίδια (Συμφωνίες 2026 →
     πελάτης)· από καρτέλα άλλη καρτέλα, πάντα στη χρονιά που τρέχει */
  const entry = (id, params, from) => { const e = { id, params: params || {} }; if (from && from.y && from.id !== id && pages[id].yearly) e.y = from.y; return e; };
  const ROOT = () => (window.PL_ADMINAPP && pages.admin ? 'admin' : 'home');
  /* σπάνια σελίδα που δεν έχει φορτώσει: φορτώνει πρώτα και μετά ανοίγει (go)· «Φορτώνει…» μόνο αν αργήσει (με αδύναμο σήμα) */
  const lazyFirst = (id, go) => {
    if (pages[id] || !LAZY[id]) return false;
    const tm = setTimeout(() => PL.dlg.toast('Φορτώνει…'), 300);
    PL.need(id).then(() => { clearTimeout(tm); go(); }, () => { clearTimeout(tm); PL.dlg.toast('Δεν φόρτωσε. Έλεγξε τη σύνδεση και ξαναπάτα.'); });
    return true;
  };
  PL.nav = {
    host(h) { host = h || null; },
    push(id, params) {
      if (host && host.go(id, params || {})) return;
      if (lazyFirst(id, () => PL.nav.push(id, params))) return;
      /* Δίπλα στη λίστα: νέα λεπτομέρεια αντικαθιστά την προηγούμενη (το «Πίσω» γυρνά στη λίστα, όχι από πελάτη σε πελάτη). */
      const m = masterOf(), top = stack[stack.length - 1], side = m && m !== top && details(m).includes(id), e = entry(id, params, side ? m : top);
      if (side) stack[stack.length - 1] = e; else stack.push(e);
      show('push');
      /* άνοιξε κάτι τωρινό (παραγγελία, αίτημα τεχνικού, άλλος πελάτης): όσες σελίδες έμειναν από κάτω σε κλειστή χρονιά γυρνούν σε αυτή που τρέχει */
      if (!e.y) PL.nav.year();
    },
    /* o.swiped: γύρισε με σύρσιμο από την άκρη (gestures.js), η σελίδα έχει ήδη φύγει· αλλιώς κίνηση «Πίσω» (js/slide.js) */
    back(o) { if (host && host.back()) return; if (stack.length > 1) { stack.pop(); show(o && o.swiped ? '' : 'back'); } },
    /* «‹ Πίσω» πάνω αριστερά μιας σελίδας: γυρνά στη σελίδα κάτω από αυτήν (στο τάμπλετ η λίστα αριστερά κλείνει και τη λεπτομέρεια δεξιά) */
    backFrom(e) {
      const i = stack.indexOf(e); if (i < 1) return;
      if (i === stack.length - 1) { PL.nav.up(); return; }
      if (PL.nav.guard && PL.nav.guard('back')) return;
      stack.length = i; show('back');
    },
    /* «Πίσω» του χρήστη (κουμπί ή σύρσιμο): ρωτάει πρώτα τον φύλακα της σελίδας, μετά γυρνά */
    up(o) { if (!(PL.nav.guard && PL.nav.guard('back'))) PL.nav.back(o); },
    /* η «αρχή» της εφαρμογής: Αρχική· στη σελίδα της Διαχείρισης (diaxeirisi.html, window.PL_ADMINAPP, 30/11) η Διαχείριση */
    home() { stack.length = 0; stack.push({ id: ROOT(), params: {} }); show('tab'); },
    /* ενότητα της κάτω μπάρας: Αρχική → ενότητα */
    tab(id) { if (lazyFirst(id, () => PL.nav.tab(id))) return; stack.length = 0; stack.push({ id: 'home', params: {} }, { id, params: {} }); show('tab'); },
    /* ίδια σελίδα με άλλο περιεχόμενο (π.χ. από το ένα ανοιχτό πρόγραμμα στο άλλο): μπαίνει στη θέση της, το «Πίσω» δεν μακραίνει·
       αν δεν είναι ήδη ανοιχτή, ανοίγει κανονικά */
    swap(id, params) { const i = stack.map((e) => e.id).lastIndexOf(id); if (i < 1) { PL.nav.push(id, params); return; } stack.length = i; stack.push({ id, params: params || {} }); show(''); },
    /* από τη μία καρτέλα στην άλλη όταν κάθε μία είναι σελίδα (Υπόλοιπα | Τζίρος | FLASH): η νέα μπαίνει στη θέση της e και το «Πίσω» μένει
       ίδιο (στο τάμπλετ κλείνει και η λεπτομέρεια που ήταν ανοιχτή δεξιά) */
    turn(e, id) {
      if (lazyFirst(id, () => PL.nav.turn(e, id))) return;
      const i = stack.indexOf(e); if (i < 1 || (PL.nav.guard && PL.nav.guard('back'))) return;
      stack.length = i; stack.push(entry(id, {}, e)); show('');
    },
    /* άλλη χρονιά (y· χωρίς: αυτή που τρέχει) σε μια σελίδα και σε ό,τι άνοιξε από αυτήν (τάμπλετ: η λεπτομέρεια δεξιά)· ξαναζωγραφίζονται στη θέση
       τους. Χωρίς e: σε όλες. */
    year(e, y) {
      const i = stack.indexOf(e), L = (e && i < 0 ? [e] : stack.slice(Math.max(0, i))).filter((x) => pages[x.id].yearly && (x.y || 0) !== (y || 0));
      L.forEach((x) => { x.y = y; }); if (L.length) PL.bus.emit('year', L);
    },
    current: () => stack[stack.length - 1],
    depth: () => stack.length,
    trail: () => stack.map((s) => s.id),
  };

  /* Δύο θέσεις: L (κύρια ή λίστα) και R (λεπτομέρεια, μόνο σε οριζόντια οθόνη). */
  /* Κάθε θέση κρατά και τα μισογραμμένα κείμενα της σελίδας της (drafts.js): φυλάγονται όταν η σελίδα φεύγει. */
  const slot = { L: { e: null, el: null, off: null, dr: null, obs: null }, R: { e: null, el: null, off: null, dr: null } };
  const unmount = (k) => {
    const s = slot[k];
    if (s.top) s.top.disconnect();
    if (s.obs) s.obs.disconnect();
    if (s.off) { try { s.off(); } catch (e) { console.error(e); } }   // πρώτα η σελίδα (η παραγγελία γράφει τότε ό,τι έμεινε), μετά τα μισογραμμένα
    if (s.dr) { try { s.dr.off(); } catch (e) { console.error(e); } }
    if (s.el) s.el.remove();
    slot[k] = { e: null, el: null, off: null, dr: null, obs: null };
  };
  /* Πάνω μέρος σελίδας, όπως στο iPhone (απόφαση 06/11): αριστερά «‹ Πίσω» με το όνομα της σελίδας όπου γυρνάς,
     δεξιά «•••» με τις ενέργειες της σελίδας (ό,τι έχει και το «Νέο» της κάτω μπάρας· ανοίγουν από κάτω).
     Μπαίνει πρώτο μέσα στη σελίδα και ξαναμπαίνει όταν η σελίδα ξαναγράψει όλο το περιεχόμενό της.
     Δεν μπαίνει στην Αρχική ή όταν δεν έχει τίποτα από τα δύο· noTop: η σελίδα έχει δικό της «Πίσω» (Υπαγόρευση).
     topTitle: ο τίτλος στη μέση της ίδιας γραμμής, ανάμεσα στο «‹ Πίσω» και το «•••», και κρύβεται το h2 (για να κερδίζει χώρο:
     «Η κάρτα μου», Εκκρεμότητες · Ημερολόγιο). topTabs: στη θέση του τίτλου καρτέλες, κάθε μία είναι σελίδα (Υπόλοιπα | Τζίρος | FLASH)·
     το «‹» μένει χωρίς κείμενο, για να χωράνε. */
  const backName = (b) => (b.id === 'client' && PL.model && PL.model.byId(b.params.id) ? PL.model.byId(b.params.id).name : PL.pageTitle(b.id));
  /* οι επιλογές του «•••» μιας σελίδας: ό,τι δίνει η ίδια (nova) και στο τέλος «Οδηγίες» αν υπάρχουν (js/help.js) */
  function moreOf(e) {
    const def = pages[e.id], L = (def.nova && def.nova(e.params)) || [];
    if (!PL.help || !PL.help.has(e.id) || e.id === 'help') return L;
    const M2 = PL.menu(L.title || def.title, L.slice());
    M2.push({ e: 'ℹ️', label: 'Οδηγίες', d: 'πώς δουλεύει αυτή η σελίδα', fn: () => PL.help.open(e.id) });
    return M2;
  }
  function topNav(el, e) {
    const def = pages[e.id], i = stack.indexOf(e), prev = i > 0 ? stack[i - 1] : null, nova = moreOf(e);
    if (def.noTop || (!prev && !(nova && nova.length))) return null;
    const nav = document.createElement('div');
    const tabs = def.topTabs && def.topTabs();
    nav.className = 'pnav' + (def.topTitle ? ' ptt' : '') + (tabs ? ' pts' : '');
    nav.innerHTML = (prev ? `<button class="pbk" data-a="pback">${SV('<path d="M15 5l-7 7 7 7"/>', 20, 2.2)}<span></span></button>` : '<span></span>') +
      (tabs ? `<div class="pti ptb">${PL.segs(tabs, e.id)}</div>` : def.topTitle ? `<b class="pti">${def.title}</b>` : '') +
      (nova && nova.length ? `<button class="pmo" data-a="pmore" aria-label="Περισσότερα">${SV('<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>', 20, 2.4)}</button>` : '');
    if (prev) { const t = backName(prev); nav.querySelector('.pbk span').textContent = t; nav.querySelector('.pbk').setAttribute('aria-label', 'Πίσω: ' + t); }
    nav.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.seg) { if (b.dataset.seg !== e.id) PL.nav.turn(e, b.dataset.seg); }
      else if (b.dataset.a === 'pback') PL.nav.backFrom(e);
      else { const items = moreOf(e); if (items.length === 1) items[0].fn(); else if (items.length) openMenu(items); }
    });
    const put = () => { if (el.firstChild !== nav) el.prepend(nav); };
    put();
    const obs = new MutationObserver(put); obs.observe(el, { childList: true });
    return obs;
  }
  /* asideOf: η σελίδα-λίστα· όταν δεξιά δεν είναι ανοιχτό τίποτα, δείχνει το δικό της aside(el) αν έχει (π.χ. ημερολόγιο). */
  const mount = (k, e, cls, asideOf) => {
    unmount(k);
    const el = document.createElement('section');
    el.className = 'page' + (cls ? ' ' + cls : '');
    if (e) el.dataset.page = e.id;
    $('#app').appendChild(el);
    if (k === 'L' && slot.R.el) $('#app').insertBefore(el, slot.R.el);
    const aside = !e && asideOf && pages[asideOf.id].aside;
    slot[k] = { e, el, off: e ? pages[e.id].render(el, e.params, e) || null : aside ? aside(el, asideOf.params, asideOf) || null : null, dr: e ? PL.drafts.track(el, e) : null };
    if (!e && !aside) el.innerHTML = '<p class="mu pgempty">Διάλεξε από τη λίστα.</p>';
    if (e) slot[k].top = topNav(el, e);
    /* Η λίστα ξαναζωγραφίζεται όταν αλλάζουν τα δεδομένα: η επιλογή ξαναμπαίνει. */
    if (cls === 'paneL') { slot.L.obs = new MutationObserver(() => requestAnimationFrame(markSel)); slot.L.obs.observe(el, { childList: true, subtree: true }); }
  };
  /* Στη λίστα αριστερά φαίνεται επιλεγμένο ό,τι είναι ανοιχτό δεξιά: το στοιχείο που έχει το id του σε κάποιο data-…
     (data-id, data-open, data-oo, data-sem …), μαζί με την κάρτα ή τη γραμμή που το περιέχει. */
  const SEL = '.card,.ndr,.wr';
  function markSel() {
    const L = slot.L.el; if (!L || !slot.L.obs) return;
    const pr = slot.R.e && slot.R.e.params, id = pr && (pr.id || pr.key), on = new Set();
    if (id) L.querySelectorAll('*').forEach((x) => { if (Object.values(x.dataset).includes(id)) on.add(x.closest(SEL) || x); });
    L.querySelectorAll('.sel').forEach((x) => { if (!on.has(x)) x.classList.remove('sel'); });
    on.forEach((x) => x.classList.add('sel'));
  }
  /* Κλείσιμο ή παρασκήνιο της εφαρμογής: φυλάγονται τα μισογραμμένα κείμενα των ανοιχτών σελίδων. */
  const keepDrafts = (closing) => ['L', 'R'].forEach((k) => { if (slot[k].dr) slot[k].dr.keep(closing); });
  /* Θέση στην εφαρμογή (Μ4): όταν η εφαρμογή κρύβεται φυλάγεται η στοίβα πλοήγησης· αν το iOS την κλείσει και ξανανοίξει μέσα σε
     RESUME_MS, επιστρέφει στην ίδια σελίδα (στη χρονιά που τρέχει) και όχι στην Αρχική. Αν η εφαρμογή ξαναφανεί χωρίς να έχει κλείσει, το φυλαγμένο σβήνει.
     Σε οθόνη χωρίς στοίβα (π.χ. σελίδα εισόδου) σβήνει κι αυτό, ώστε μια νέα είσοδος να μη βρει παλιά θέση. */
  const TRAIL = 'PL:trail', RESUME_MS = 15 * 60000;
  const trailUser = () => { const o = PL.adapter && PL.adapter.org; return (o && o.me && o.me.id) || ''; };
  const dropTrail = () => { try { localStorage.removeItem(TRAIL); } catch (e) { /* τίποτα */ } };
  const keepTrail = () => {
    if (stack.length < 2) { dropTrail(); return; }
    try { localStorage.setItem(TRAIL, JSON.stringify({ at: Date.now(), who: trailUser(), app: ROOT(), trail: stack.map((e) => ({ id: e.id, params: e.params })) })); }
    catch (e) { dropTrail(); }   // θέση που δεν φυλάγεται: μένει η Αρχική, όχι παλιά θέση
  };
  async function resumeTrail() {
    let s; try { s = JSON.parse(localStorage.getItem(TRAIL) || 'null'); } catch (e) { s = null; }
    dropTrail();
    if (!s || Date.now() - s.at > RESUME_MS || s.who !== trailUser() || s.app !== ROOT() || !Array.isArray(s.trail) || s.trail.length < 2 || s.trail[0].id !== ROOT()) return;
    try { await Promise.all([...new Set(s.trail.map((e) => e.id))].filter((id) => !pages[id]).map((id) => PL.need(id))); } catch (e) { return; }
    if (stack.length !== 1 || stack[0].id !== ROOT() || s.trail.some((e) => !pages[e.id])) return;   // στο μεταξύ πήγε αλλού ο χρήστης ή λείπει σελίδα: μένει η Αρχική
    stack.length = 0; s.trail.forEach((e) => stack.push({ id: e.id, params: e.params || {} })); show('');
  }
  addEventListener('pagehide', () => { keepDrafts(true); keepTrail(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { keepDrafts(); keepTrail(); } else dropTrail(); });
  /* how: 'push' (πιο μέσα), 'back' («Πίσω»), 'tab' (ενότητα της κάτω μπάρας, Αρχική), '' (σύρσιμο, στροφή οθόνης).
     Για τις κινήσεις: η σελίδα από δεξιά στο κινητό (js/slide.js) και η εμφάνιση της νέας σελίδας (js/enter.js). */
  const enter = (el, how) => { if (PL.enter) PL.enter.play(el, how); };
  function show(how) {
    const cur = stack[stack.length - 1], m = masterOf(), root = $('#app');
    root.classList.toggle('split', !!m);
    if (!m) {
      const slide = PL.slide && PL.slide.moves(how), snap = slide ? PL.slide.shot(slot.L.el) : null;   // η σελίδα που φεύγει, πριν βγει
      unmount('R'); mount('L', cur); window.scrollTo(0, 0);
      if (slide) PL.slide.play(how, snap, slot.L.el);
      enter(slot.L.el, how);
    }
    else {
      const newL = slot.L.e !== m, d = m === cur ? null : cur;
      if (newL) { mount('L', m, 'paneL'); enter(slot.L.el, how); }
      if (newL || !slot.R.el || slot.R.e !== d) { mount('R', d, 'paneR', m); slot.R.el.scrollTop = 0; enter(slot.R.el, how); }
      markSel();
    }
    placeDiv();
    PL.bar.update();
    PL.bus.emit('page', cur.id);   /* ποια σελίδα φαίνεται τώρα (π.χ. μέτρηση χρήσης στη δοκιμαστική) */
  }
  PL.WIDE.addEventListener('change', () => { if (stack.length) { unmount('L'); unmount('R'); show(); } });

  /* Χερούλι ανάμεσα στις δύο στήλες: σέρνεις και αλλάζει το πλάτος της λίστας (μεταβλητή CSS --paneL).
     Η συσκευή θυμάται το πλάτος (localStorage, μόνο για ευκολία)· διπλό πάτημα = αρχικό. Όρια: λίστα ≥ 300px, λεπτομέρεια ≥ 420px. */
  const PK = 'pl.paneL', root = document.documentElement;
  try { const w = +localStorage.getItem(PK); if (w) root.style.setProperty('--paneL', w + 'px'); } catch (e) { /* τίποτα */ }
  const div = document.createElement('div');
  div.id = 'pdiv'; div.setAttribute('role', 'separator'); div.setAttribute('aria-label', 'Πλάτος στηλών'); div.hidden = true;
  document.body.appendChild(div);
  function placeDiv() {
    const L = $('#app').classList.contains('split') && slot.L.el;
    div.hidden = !L; if (L) div.style.left = (L.getBoundingClientRect().right - 9) + 'px';
  }
  addEventListener('resize', placeDiv);
  let drag = null;
  div.addEventListener('pointerdown', (e) => { const L = slot.L.el; if (!L) return; drag = { x0: L.getBoundingClientRect().left }; div.setPointerCapture(e.pointerId); div.classList.add('on'); e.preventDefault(); });
  div.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const w = Math.round(Math.max(300, Math.min(innerWidth - drag.x0 - 420, e.clientX - drag.x0)));
    root.style.setProperty('--paneL', w + 'px'); placeDiv();
  });
  const end = () => { if (!drag) return; drag = null; div.classList.remove('on'); try { localStorage.setItem(PK, parseInt(root.style.getPropertyValue('--paneL'), 10) || ''); } catch (e) { /* τίποτα */ } };
  div.addEventListener('pointerup', end); div.addEventListener('pointercancel', end);
  div.addEventListener('dblclick', () => { root.style.removeProperty('--paneL'); try { localStorage.removeItem(PK); } catch (e) { /* τίποτα */ } placeDiv(); });

  /* ---- κάτω μπάρα: ίδια με της παλιάς σελίδας (nav, pm, pmb) ---- */
  const badge = { tasks: 0 };   /* σήματα με αριθμό ανά κουμπί της μπάρας */
  const live = {};              /* κουμπιά με ζωντανή κατάσταση (PL.bar.live) */
  const hideReasons = new Set();
  /* Ρόλος και δικαιώματα του συνδεδεμένου (29/11/2026). PL.perm(k) = η τιμή του στον πίνακα ρόλων (js/perms.js: 0 = Όχι, μετά
     δικά του / ομάδας / όλων), όπως τη δίνει ο server (PL.adapter.org.lvl). Χωρίς λογαριασμούς (Sales 2.0 στο claude.ai): ένας
     χρήστης, όλα ανοιχτά. PL.can(κουμπί/σελίδα) = τι δείχνει η εφαρμογή· ο server ούτως ή άλλως δεν δίνει ό,τι δεν δικαιούται. */
  PL.role = () => { const o = PL.adapter && PL.adapter.org; return (o && o.me && o.me.role) || 'sales'; };
  PL.perm = (k) => { const o = PL.adapter && PL.adapter.org; return o && o.lvl ? o.lvl(k) : 3; };
  const p1 = (k) => PL.perm(k) >= 1;
  const CAN = {
    money: () => p1('bal') || p1('tz'),            // ποσά (τζίροι, υπόλοιπα, τιμές)· χωρίς αυτά: η εικόνα του τεχνικού
    products: () => p1('bal') || p1('tz'),
    orders: () => p1('ord'),
    ordhist: () => p1('ord') && p1('ordh'),        // «Ιστορικό» πάνω στην παραγγελία (14/12/2026)
    plans: () => p1('pl'),
    sos: () => p1('cl'),
    campaigns: () => p1('cl'),                     // καμπάνιες στους πελάτες του (ενδιαφέρεται / την πήρε)
    campnew: () => p1('camp'),                     // νέα καμπάνια
    deals: () => p1('deal'),
    dictate: () => PL.adapter.ai.available() && p1('cl') && p1('nt'),   // μόνο όπου υπάρχει Claude (claude.ai)· αλλού οι ίδιες δουλειές γίνονται με φόρμες (newcust.js, taskedit.js)
    newcust: () => p1('cl') && p1('nt'),
    notes: () => p1('nt'),
    techlist: () => p1('trs'),                     // «Χρειάζεται τεχνικό» και αιτήματα που στέλνει (αλλιώς: η λίστα του τεχνικού)
    semreg: () => p1('semr'),                      // δηλώσεις σε σεμινάρια
    semnew: () => { const o = PL.adapter && PL.adapter.org; return !(o && o.semOk) || o.semOk(); },
    balances: () => p1('bal'),
    turnover: () => p1('tz'),
    flash: () => p1('fl'),
    flashall: () => PL.perm('fl') >= 2,
    goal: () => p1('goal'),
    xl: () => p1('xl'),
  };
  PL.can = (k) => (CAN[k] ? !!CAN[k]() : true);
  /* Υπόλοιπα, Τζίρος, FLASH: ένα κουμπί («Υπόλοιπα», ιδέα Πασχάλη 28/12/2026· ως τότε Τζίρος και FLASH ήταν κουμπιά στο Πελατολόγιο) και
     καρτέλες στην κορυφή των τριών σελίδων. Καθεμία με το δικαίωμά της: το κουμπί ανοίγει την πρώτη που επιτρέπεται· με μία μόνο, απλός τίτλος. */
  const MONEY = [['balances', 'Υπόλοιπα', 'balances'], ['charts', 'Τζίρος', 'turnover'], ['flash', 'FLASH', 'flash']];
  PL.moneyPages = () => MONEY.filter((x) => PL.can(x[2])).map((x) => x.slice(0, 2));
  PL.moneyTabs = () => { const L = PL.moneyPages(); return L.length > 1 ? L : null; };
  /* δύο ή τρεις καρτέλες στην κορυφή μιας σελίδας (.segs, base.css), L = [[κλειδί, κείμενο, πλήθος;]]· πάτημα: [data-seg] */
  PL.segs = (L, cur) => `<div class="segs" role="tablist">${L.map(([k, t, n]) => `<button role="tab" class="${k === cur ? 'on' : ''}" aria-selected="${k === cur}" data-seg="${k}">${t}${n == null ? '' : ` <b>${n}</b>`}</button>`).join('')}</div>`;
  /* κουμπιά της κάτω μπάρας: [σελίδα, κείμενο, aria-label, εικονίδιο]· στη θέση των «Υπόλοιπα»: η πρώτη σελίδα από τις τρεις
     (PL.moneyPages), και ο τεχνικός, που δεν έχει καμία, «Αιτήματα» */
  const TREQS = ['treqs', 'Αιτήματα', 'Αιτήματα τεχνικού', '<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M3.5 13.5h4l2.5 3h4l2.5-3h4"/>'];
  const tabs = () => { const m = PL.moneyPages()[0]; return TABS.map((t) => (t[0] !== 'balances' || (m && m[0] === t[0]) ? t : m ? [m[0], m[1], m[1], t[3]] : TREQS)); };
  /* το κουμπί όπου ανήκει μια σελίδα που δεν είναι η ίδια στην μπάρα: το ανοιχτό πρόγραμμα στο «Πρόγραμμα», Τζίρος και FLASH στα «Υπόλοιπα» */
  const ownBtn = (id) => (id === 'planview' ? 'plan' : MONEY.some((x) => x[0] === id) ? (PL.moneyPages()[0] || [id])[0] : id);
  const TABS = [
    ['home', 'Αρχική', 'Αρχική', '<path d="M3.5 11.5 12 4.5l8.5 7"/><path d="M6 10v9.5h12V10"/><path d="M10 19.5v-5h4v5"/>'],
    ['clients', 'Πελάτες', 'Πελατολόγιο', '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .7 3 2.8 3 6"/>'],
    ['balances', 'Υπόλοιπα', 'Υπόλοιπα, Τζίρος και FLASH', '<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9a2 2 0 0 0-1.8-1h-.5a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h.5a2 2 0 0 0 1.8-1"/><path d="M7.5 10.5h4M7.5 13.5h4"/>'],
    ['tech', 'Ενέργειες', 'Ενέργειες', '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.1 8.1 12 12M20 4 8.1 15.9M14.8 14.8 20 20"/>'],
    ['tasks', 'Ημερολόγιο', 'Εκκρεμότητες · Ημερολόγιο', '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>'],
  ];
  /* Πλαϊνή μπάρα στη μεγάλη οθόνη (PL.WIDE, απόφαση 11/12/2026): οι 5 ενότητες και τα πλακίδια της Αρχικής, σε
     ομάδες. Χωρίς Κάρτα (QR) και Ρυθμίσεις: αυτές μόνο πάνω δεξιά στην Αρχική (απόφαση 01/01/2027). [σελίδα, κείμενο, aria-label, εικονίδιο, ομάδα, δικαίωμα (PL.can)]. Στο κινητό: οι 5 ενότητες και, τέρμα δεξιά, το
     «Πρόγραμμα» (απόφαση 28/12/2026), για όποιον έχει προγράμματα.
     Τα δικαιώματα των πλακιδίων της Αρχικής βγαίνουν από εδώ (PL.bar.allowed). Δοκιμαστικά (lab/) προσθέτουν δικά τους
     με PL.labActs {page: 'rail', item: [σελίδα, κείμενο, aria-label, εικονίδιο]} (ομάδα 1). */
  const MORE = [
    ['plan', 'Πρόγραμμα', 'Πρόγραμμα', '<path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M16 3v4M8 3v4M4 11h16"/><path d="M9 15.5l2 2 4-4"/>', 1, 'plans'],
    ['products', 'Προϊόντα', 'Προϊόντα', '<path d="M10 2h4v3h-4z"/><path d="M9 5h6l1 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8z"/><path d="M8 12h8"/>', 1, 'products'],
    ['deals', 'Συμφωνίες', 'Συμφωνίες', '<path d="M3 12l4-4 4 3 3-3 7 6"/><path d="M7 8 3 12l5 5 2-2"/><path d="M21 14l-6 5-3-2"/><path d="M12 17l-2-2"/>', 1, 'deals'],
  ];
  const ok = (t) => !t[5] || PL.can(t[5]);
  const rail = () => {
    const lab = (PL.labActs || []).filter((x) => x.page === 'rail' && x.item).map((x) => x.item.slice(0, 4).concat(1));
    return tabs().map((t) => t.concat(0)).concat(MORE.filter(ok), lab);
  };
  const phone = () => tabs().concat(MORE.filter((t) => t[0] === 'plan' && ok(t)));
  const SV = (p, sz, sw) => `<svg viewBox="0 0 24 24" width="${sz || 22}" height="${sz || 22}" fill="none" stroke="currentColor" stroke-width="${sw || 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  /* Μενού του «•••» (πάνω δεξιά): τίτλος της οθόνης + επιλογές, ανοίγει από κάτω όπως στην παλιά σελίδα το «Νέο». */
  PL.menu = (title, items) => { items.title = title; return items; };
  PL.bar = {
    /* ίδιο δικαίωμα για το πλακίδιο της Αρχικής και το κουμπί της πλαϊνής μπάρας (π.χ. ο τεχνικός δεν έχει Πρόγραμμα) */
    allowed: (page) => { const t = MORE.find((x) => x[0] === page); return !t || ok(t); },
    /* σήμα με αριθμό σε κουμπί της μπάρας (χωρίς tab: Ημερολόγιο, εκκρεμότητες που περιμένουν) */
    setBadge(v, tab) { tab = tab || 'tasks'; badge[tab] = v; const b = $('#nav .nb[data-a="' + tab + '"] .bdg'); if (b) { b.textContent = v > 99 ? '99+' : v; b.style.display = v ? 'block' : 'none'; } },
    /* κουμπί με ζωντανή κατάσταση: γεμάτο χρώμα, σήμα και δικό του πάτημα· κείμενο και μέγεθος μένουν ίδια. st = {badge, aria, tap} ή null
       (όπως ήταν). Το χρησιμοποιεί το «Πρόγραμμα» στο κινητό όσο υπάρχει ανοιχτό πρόγραμμα (js/nvo.js) */
    live(tab, st) {
      live[tab] = st; const b = $('#nav .nb[data-a="' + tab + '"]'); if (!b) return;
      const sig = b.querySelector('.bdg'), had = b.classList.contains('go');
      b.classList.toggle('go', !!st); b.setAttribute('aria-label', st ? st.aria : MORE.find((x) => x[0] === tab)[2]);
      sig.textContent = st ? st.badge : ''; sig.style.display = st ? 'block' : 'none';
      if (had !== !!st) pill(true);   // άλλαξαν τα πλάτη των κουμπιών
    },
    hide(reason) { hideReasons.add(reason); apply(); },
    unhide(reason) { hideReasons.delete(reason); apply(); },
    /* Κάτω μπάρα (απόφαση 06/11): οι ενότητες που ανοίγεις συνέχεια, όπως στο iPhone. Σειρά (απόφαση 21/11): Αρχική,
       Πελάτες, Υπόλοιπα, Ενέργειες, Ημερολόγιο, Πρόγραμμα (28/12)· χωρίς κουμπί Υπαγόρευσης (19/11, ανοίγει από τα σημεία της σελίδας).
       «Πίσω» και ενέργειες είναι πάνω στη σελίδα («‹ …» και «•••»). Πατημένη φαίνεται η ενότητα όπου βρίσκεσαι:
       η πιο πρόσφατη σελίδα της στοίβας που είναι στην μπάρα (π.χ. καρτέλα από το Πελατολόγιο → «Πελάτες»). */
    update() {
      /* πατημένη: η πιο πρόσφατη σελίδα της στοίβας ανάμεσα στα κουμπιά που φαίνονται (κάτω μπάρα: 6· πλαϊνή: όλα) */
      const T = PL.WIDE.matches ? rail() : phone(), sec = [...stack].reverse().map((e) => ownBtn(e.id)).find((id) => T.some((t) => t[0] === id)) || 'home', nav = $('#nav');
      /* τα κουμπιά φτιάχνονται μία φορά (όλα της πλαϊνής· όσα δεν είναι ενότητες, .nx, φαίνονται μόνο στην πλαϊνή, εκτός από το «Πρόγραμμα»)·
         σε κάθε αλλαγή σελίδας αλλάζει μόνο ποιο είναι πατημένο (και γλιστράει το πλαίσιο) */
      if (!nav.querySelector('.nb')) {
        let g0 = 0;
        nav.innerHTML = '<i class="npill" aria-hidden="true"></i>' + rail().map(([id, label, aria, icon, g]) => { const n = badge[id] || 0, sep = g !== g0 ? '<i class="nsep" aria-hidden="true"></i>' : ''; g0 = g;
          return sep + `<button class="nb${id === 'home' ? ' nhome' : ''}${g ? ' nx' : ''}" data-a="${id}" aria-label="${aria}">${SV(icon, id === 'home' ? 25 : 22)}<span>${label}</span>` +
            (id !== 'home' && (!g || id === 'plan') ? `<i class="bdg" style="display:${n ? 'block' : 'none'}">${n > 99 ? '99+' : n}</i>` : '') + '</button>';
        }).join('');
        /* στροφή οθόνης (μπάρα κάτω ↔ στο πλάι): το πλαίσιο πάει στη θέση του χωρίς κίνηση. Μόνο όταν αλλάξει το πλάτος της
           μπάρας· το ύψος αλλάζει λίγο με κάθε πατημένο κουμπί και δεν πρέπει να κόβει την κίνηση. */
        let w0 = 0; if (window.ResizeObserver) new ResizeObserver(() => { if (nav.offsetWidth !== w0) { w0 = nav.offsetWidth; pill(true); } }).observe(nav);
      }
      nav.querySelectorAll('.nb').forEach((b) => { const on = b.dataset.a === sec; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
      closeMenu();
      apply();
    },
  };
  /* Το πλαίσιο της ενότητας όπου βρίσκεσαι (απόφαση Πασχάλη 17/11): ένα στοιχείο (.npill) που γλιστράει στο πατημένο κουμπί
     αντί να πηδάει. Θέση από το offsetLeft/Top (όχι από το «πάτημα» του κουμπιού). */
  function pill(instant) {
    const nav = $('#nav'), p = nav.querySelector('.npill'), b = nav.querySelector('.nb.on'); if (!p) return;
    if (!b) { p.classList.remove('vis'); return; }
    if (!b.offsetWidth) return;   // κρυμμένη μπάρα: μένει εκεί που ήταν
    const still = instant || !p.classList.contains('vis'); if (still) p.classList.add('np0');
    p.style.width = b.offsetWidth + 'px'; p.style.height = b.offsetHeight + 'px'; p.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`;
    p.classList.add('vis');
    if (still) { void p.offsetWidth; p.classList.remove('np0'); }
  }
  function apply() {
    $('#nav').classList.toggle('off', hideReasons.size > 0);
    pill();
    /* Υπαγόρευση όπως στην παλιά: χωρίς πληκτρολόγιο φαίνεται η μπάρα (body.dictnav)· όσο γράφεις κρύβεται και φαίνεται το «← Πίσω» */
    const cur = stack[stack.length - 1];
    document.body.classList.toggle('dictnav', !!(cur && cur.id === 'dictate' && !hideReasons.has('typing')));
    PL.bus.emit('bar');   /* άλλαξε σελίδα ή φάνηκε/κρύφτηκε η μπάρα: ενημερώνονται το κουμπί «Ανοιχτό πρόγραμμα» και η μπάρα κύλισης */
  }

  function closeMenu() {
    $('#pm').classList.remove('on'); $('#pmb').classList.remove('on'); $('#pmb').innerHTML = '';
  }
  const EMO = { 'Νέα εκκρεμότητα': '📝', 'Υπενθύμιση': '⏰', 'Νέο σεμινάριο': '🎓', 'Πρόσθεσε πελάτη': '➕', 'Νέο κομμωτήριο': '💈' };
  function openMenu(items) {
    const m = $('#pmb');
    const esc = PL.u.esc;   // τίτλος και κείμενα μπορεί να έχουν όνομα πελάτη· έτοιμο HTML μόνο στο it.html
    m.innerHTML = `<div class="pt">${esc(items.title || 'Νέο')}</div>` + items.map((it, k) =>
      `<button data-pmi="${k}" role="menuitem"><span class="pe">${it.e || EMO[it.label] || '＋'}</span><span><span style="display:block">${it.html || esc(it.label)}</span>${it.d ? `<span class="pd">${esc(it.d)}</span>` : ''}</span></button>`).join('');
    m._items = items;
    $('#pm').classList.add('on'); m.classList.add('on');
  }
  /* το ίδιο μενού από κάτω και για άλλα κουμπιά (π.χ. το όνομα του χρήστη στην Αρχική, lab/team) */
  PL.menu.open = (title, items) => openMenu(PL.menu(title, items));

  function wire() {
    $('#nav').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (live[a]) live[a].tap();
      else if (a === 'home') { if (!(PL.nav.guard && PL.nav.guard(a))) PL.nav.home(); }
      /* ενότητα: ανοίγει από την αρχή της (Αρχική → ενότητα), όπως οι καρτέλες κάτω στο iPhone· αν είσαι ήδη εκεί, τίποτα */
      else if (a) { if (PL.nav.current().id !== a && !(PL.nav.guard && PL.nav.guard('home'))) PL.nav.tab(a); }
    });
    $('#pm').addEventListener('click', closeMenu);
    $('#pmb').addEventListener('click', (e) => {
      const b = e.target.closest('[data-pmi]'); if (!b) return;
      const it = $('#pmb')._items[+b.dataset.pmi]; closeMenu(); if (it) it.fn();
    });
    /* Η μπάρα κρύβεται όταν γράφεις σε πεδίο (και στην Υπαγόρευση, όπως στην παλιά). */
    document.addEventListener('focusin', (e) => {
      if (e.target.matches('input,textarea,select')) PL.bar.hide('typing');
    });
    /* η μπάρα ξαναφαίνεται λίγο μετά (όπως στην παλιά, 120ms), ώστε ένα πάτημα π.χ. στο «← Πίσω» να προλάβει να γίνει */
    document.addEventListener('focusout', () => setTimeout(() => {
      const a = document.activeElement;
      if (!(a && a.matches && a.matches('input,textarea,select'))) PL.bar.unhide('typing');
    }, 120));
  }

  PL.start = function () {
    wire();
    PL.nav.home();
    resumeTrail();
    PL.bus.emit('started');
  };
})();
