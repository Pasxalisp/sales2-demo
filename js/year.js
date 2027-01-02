/* ΧΡΟΝΙΕΣ (απόφαση Πασχάλη 01/01/2027): κάθε 1η Ιανουαρίου τα «φέτος» ξεκινούν από το μηδέν, και η χρονιά που πέρασε μένει όπως έκλεισε.
   Τα νούμερα του orders είναι έγγραφα με ημερομηνία: cats/all, brands/all, deals/all, items/{πελάτης} (της τελευταίας ενημέρωσης) και flash/{έτος}.
   - ΡΑΦΙ: πριν γραφτεί από πάνω έγγραφο νεότερης χρονιάς, το παλιό φυλάγεται στη θέση της χρονιάς του (shelf): cats/2026, brands/2026,
     deals/2026, items/2026/cust/{πελάτης}. Το κάνουν οι δύο εισαγωγές (js/dataio.js, lab/team/import.js). Ό,τι μπήκε στο ράφι δεν αλλάζει.
   - ΟΨΗ: view(πηγή, έτος) = η ίδια πηγή (all, get) όπως φαίνεται σε μία χρονιά. Πάνω σε όψεις δουλεύει πάντα το μοντέλο (js/model.js), άρα
     σελίδες και υπολογισμοί δεν ξέρουν πού είναι φυλαγμένη κάθε χρονιά.
       Η χρονιά που τρέχει: ό,τι έγγραφο είναι ακόμα περσινό (1/1, πριν από την πρώτη ενημέρωση) μετρά φέτος 0 και «πέρσι όλο» = όσα είχε.
       Κλειστή χρονιά: όπως φυλάχτηκε. Μόλις η επόμενη φέρει «πέρσι όλο το έτος», αυτό είναι το τελικό της (μπαίνουν και οι τελευταίες μέρες).
   - ΣΕΛΙΔΑ: page(…) = ποια χρονιά κοιτάει ο χρήστης σε μια σελίδα, και ο διακόπτης 2027 | 2026. Η κλειστή χρονιά κρατάει μόνο όσο είναι ανοιχτή
     η σελίδα όπου τη διάλεξε (core.js, e.y) και για ό,τι ανοίγει από αυτήν. Μόλις βγει (Πίσω, άλλος πελάτης, Αρχική, παραγγελία, ξανάνοιγμα
     της εφαρμογής) όλα είναι πάλι στη χρονιά που τρέχει (απόφαση Πασχάλη 02/01/2027). */
(function () {
  const PL = window.PL, u = PL.u, S = PL.store;

  /* η χρονιά που τρέχει (ρωτιέται για κάθε νούμερο: φυλάγεται για ένα δευτερόλεπτο) */
  let at = 0, cur = 0;
  const now = () => { const t = Date.now(); if (Math.abs(t - at) > 1000) { at = t; cur = PL.adapter.year(); } return cur; };

  /* ---- έγγραφα του orders ---- */
  const MAPS = ['cats', 'brands', 'deals'], KEPT = MAPS.concat('items'), dates = new WeakMap();
  /* ημερομηνία στοιχείων· το cats/all την έχει σε κάθε πελάτη */
  const dateOf = (d) => { if (!d) return ''; let x = dates.get(d); if (x === undefined) dates.set(d, (x = String(d._d || d.d || Object.values(d).reduce((m, v) => (v && v.d > m ? v.d : m), '')))); return x; };
  const yearIn = (d) => +dateOf(d).slice(0, 4) || 0;
  const cust = (y) => 'items/' + y + '/cust', place = (col, id, y) => (col === 'items' ? [cust(y), id] : [col, String(y)]);
  /* το έγγραφο μιας χρονιάς: το τωρινό όσο είναι δικό της, αλλιώς από το ράφι */
  const own = (src, col, id, y) => { const d = src.get(col, id); return d && (yearIn(d) || now()) === y ? d : src.get(...place(col, id, y)) || null; };

  /* ποσά: [πέρσι ίδια περίοδο, φέτος, πέρσι όλο το έτος]· οι μάρκες έρχονται και χωρίς το τρίτο (full: το έχει). Το codes είναι κωδικοί, όχι ποσά. */
  const sums = (v) => Array.isArray(v) && typeof v[0] !== 'string', n0 = (x) => +x || 0, fulls = new WeakMap();
  const full = (d) => { let x = fulls.get(d); if (x === undefined) fulls.set(d, (x = Object.values(d).some((r) => r && Object.values(r).some((v) => sums(v) && v.length > 2)))); return x; };
  const lastYear = (row) => { const o = {}; for (const k in row) if (sums(row[k])) o[k] = [0, 0, n0(row[k][1])]; return o; };
  /* κατηγορίες / μάρκες της χρονιάς που τρέχει· c: φετινό έγγραφο (ή null), p: περσινό. Από το περσινό βγαίνουν όσοι δεν έχουν ακόμα φετινό, και
     το «πέρσι όλο» όπου λείπει */
  function running(c, p) {
    if (!p) return c;
    const out = Object.assign({}, c);
    new Set(Object.keys(p).concat(Object.keys(c || {}))).forEach((id) => {
      if (id[0] === '_') return; const a = out[id], b = p[id] || {};
      if (!a) { out[id] = lastYear(b); return; }
      if (!Object.values(a).some((v) => sums(v) && v.length < 3)) return;
      const o = (out[id] = Object.assign(lastYear(b), a)); for (const k in o) if (sums(o[k]) && o[k].length < 3) o[k] = [o[k][0], o[k][1], b[k] ? n0(b[k][1]) : 0];
    });
    return out;
  }
  /* …μιας κλειστής χρονιάς· c: όπως φυλάχτηκε, n: της επόμενης (αν έχει έρθει) */
  function finished(c, n) {
    if (!c || !n) return c;
    const out = {};
    new Set(Object.keys(c).concat(Object.keys(n))).forEach((id) => {
      if (id[0] === '_') { if (c[id]) out[id] = c[id]; return; }
      const a = c[id] || {}, b = n[id], o = {}; let any = false;
      new Set(Object.keys(a).concat(Object.keys(b || {}))).forEach((k) => {
        const v = sums(a[k]) ? a[k] : null, z = b && sums(b[k]) && b[k].length > 2 ? b[k] : null; if (!v && !z) { if (a[k]) o[k] = a[k]; return; }
        const full = v ? v[2] : 0, r = [z && full != null ? n0(full) : n0(v && v[0]), z ? n0(z[2]) : n0(v && v[1])]; if (full != null) r.push(n0(full));
        if (r.some((x) => x)) { o[k] = r; any = true; }
      });
      if (any) out[id] = o;
    });
    return out;
  }
  /* είδη ενός πελάτη: τα ίδια δύο */
  const runningItems = (c, p) => c || (p && { codes: p.codes, d: '', it: (p.it || []).map((x) => ({ g: x.g, n: x.n, qc: 0, qp: 0, qf: n0(x.qc), tc: 0, tp: 0, tf: n0(x.tc) })).filter((x) => x.qf || x.tf) }) || null;
  function finishedItems(c, n, y) {
    if (!n || !(n.it || []).some((x) => x.qf != null)) return c;
    const N = new Map(n.it.map((x) => [x.n, x])), it = ((c && c.it) || []).map((x) => { const z = N.get(x.n), f = x.qf != null; N.delete(x.n);
      return Object.assign({}, x, f ? { qp: x.qf, tp: x.tf } : {}, z ? { qc: n0(z.qf), tc: n0(z.tf) } : {}); });
    N.forEach((z) => { if (n0(z.qf) || n0(z.tf)) it.push({ g: z.g, n: z.n, qc: n0(z.qf), qp: 0, qf: 0, tc: n0(z.tf), tp: 0, tf: 0 }); });
    return { codes: (c || n).codes, d: y + '-12-31', it };
  }

  const views = new WeakMap();
  function view(src, y) {
    let V = views.get(src); if (!V) views.set(src, (V = {})); if (V[y]) return V[y];
    /* ό,τι βγήκε από τα ίδια έγγραφα δεν ξαναβγαίνει */
    const memo = {}, keep = (k, from, f) => { const m = memo[k]; if (m && from.every((x, i) => x === m.from[i])) return m.r; const r = f(); memo[k] = { from, r }; return r; };
    const open = () => y >= now(), next = (col) => own(src, col === 'deals' ? 'cats' : col, 'all', y + 1);
    const map = (col) => {
      const o = open(), c = own(src, col, 'all', y);
      if (o) { const p = col === 'deals' ? null : own(src, col, 'all', y - 1); return keep(col, [o, c, p], () => running(c, p)); }
      if (col !== 'deals') { const n = next(col); return keep(col, [o, c, n], () => finished(c, n)); }
      /* συμφωνία: το τελικό ποσό είναι το Goldwell του πελάτη σε όλη τη χρονιά (στο orders το «φέτος» της συμφωνίας είναι αυτό) */
      const K = map('cats'), n = next(col); return keep(col, [o, c, K, n], () => (c && n ? Object.fromEntries(Object.entries(c).map(([id, x]) => [id, id[0] === '_' || !n[id] ? x : Object.assign({}, x, { ty: n0(((K[id] || {}).Goldwell || [])[1]) })])) : c));
    };
    const item = (id) => { const o = open(), c = own(src, 'items', id, y), z = own(src, 'items', id, o ? y - 1 : y + 1); return keep('items/' + id, [o, c, z], () => (o ? runningItems(c, z) : finishedItems(c, z, y))); };
    const items = () => { const L = need('items', y).map((c) => src.all(c)); return keep('items', [open()].concat(L), () => { const o = {}; L.forEach((m) => Object.keys(m).forEach((id) => { if (!(id in o)) { const d = item(id); if (d) o[id] = d; } })); return o; }); };
    const flash = () => src.get('flash', String(y)) || null;
    return (V[y] = {
      get: (col, id) => (col === 'items' ? item(id) : MAPS.includes(col) ? map(col) || undefined : col === 'flash' ? flash() : src.get(col, id)),
      all: (col) => (col === 'items' ? items() : MAPS.includes(col) ? (map(col) ? { all: map(col) } : {}) : col === 'flash' ? (flash() ? { [y]: flash() } : {}) : src.all(col)),
      /* ως πότε είναι τα στοιχεία της χρονιάς· '' = δεν έχει έρθει ακόμα ενημέρωση */
      date: (col) => { if (col === 'flash') return dateOf(flash()); const c = own(src, col, 'all', y), n = c && !open() && next(col); return n && full(n) ? y + '-12-31' : dateOf(c); },
    });
  }
  /* από ποιες συλλογές βγαίνει μια συλλογή σε μια χρονιά (τα ράφια των ειδών φορτώνουν μόνο όταν ανοίξει κλειστή χρονιά) */
  const need = (col, y) => (col !== 'items' || y >= now() ? [col] : [col, cust(y)].concat(y + 1 < now() ? cust(y + 1) : []));

  /* Πάει να γραφτεί το doc εκεί όπου υπάρχει το was: η διαδρομή όπου φυλάγεται πρώτα το was, ή ''. Παλιότερη χρονιά πάνω σε νεότερη: λάθος. */
  function shelf(path, doc, was) {
    const [col, id, more] = path.split('/'); if (!was || more || !KEPT.includes(col) || (col !== 'items' && id !== 'all')) return '';
    const a = yearIn(was), b = yearIn(doc); if (!a || !b || a === b) return '';
    if (b < a) throw { message: `Το αρχείο έχει στοιχεία του ${b}, ενώ η εφαρμογή έχει ήδη του ${a}. Δεν γράφτηκε τίποτα.` };
    return place(col, id, a).join('/');
  }

  /* ---- στις σελίδες ---- */
  /* η τωρινή και όσες κλειστές έχουν οι πηγές L, η πιο νέα πρώτη */
  const list = (L) => { const Y = new Set([now()]); L.forEach((s) => MAPS.concat('flash').forEach((c) => { Object.keys(s.all(c)).forEach((id) => { if (/^\d{4}$/.test(id)) Y.add(+id); }); Y.add(yearIn(s.get(c, 'all'))); })); return [...Y].filter((y) => y && y <= now()).sort((a, b) => b - a); };
  const models = {}, model = (y) => (!y || y >= now() ? PL.model : models[y] || (models[y] = PL.model.over(S, y)));
  /* πώς λέγεται: φέτος / πέρσι, ή το 2026 / το 2025 */
  const words = (y) => (y >= now() ? { now: 'φέτος', was: 'πέρσι', Now: 'Φέτος', Was: 'Πέρσι' } : { now: 'το ' + y, was: 'το ' + (y - 1), Now: String(y), Was: String(y - 1) });

  /* Σελίδα με χρονιά (def.yearly). e: η θέση της στη στοίβα, cols: οι συλλογές με νούμερα της χρονιάς που διαβάζει, paint(άλλαξε η χρονιά): τις
     ξαναζωγραφίζει. Φορτώνει και ακούει ό,τι χρειάζεται η χρονιά που δείχνει. → { M: το μοντέλο της, y: η κλειστή χρονιά (0: αυτή που τρέχει),
     ok(συλλογή): ήρθε, sw(): ο διακόπτης (HTML· κενό όταν υπάρχει μόνο μία χρονιά), off() }.
     src() → οι πηγές των πωλητών που δείχνει η σελίδα, αντί για τα δικά μου στοιχεία (οθόνες ομάδας, lab/team). */
  function page(e, el, cols, paint, src) {
    e = e || {}; let offs = [];
    const y = () => Math.min(e.y || now(), now()), old = () => (y() < now() ? y() : 0);
    /* data-past="2026" στην οθόνη (main), ή στο τάμπλετ με δύο στήλες στη στήλη της σελίδας: μαύρο πλαίσιο όσο κοιτάς κλειστή χρονιά (css/base.css) */
    const g = el.closest('.page'), box = g && (g.matches('.paneL,.paneR') ? g : g.parentElement), mark = (v) => { if (!box) return; if (v) box.dataset.past = v; else delete box.dataset.past; };
    const listen = () => { mark(old()); offs.forEach((f) => f()); const L = src ? [] : [...new Set(cols.flatMap((c) => need(c, y())))]; L.forEach((c) => S.use(c)); offs = L.map((c) => S.on(c, () => paint())); };
    const tap = (ev) => { const b = ev.target.closest('[data-yr]'), v = b ? +b.dataset.yr : y(); if (v !== y()) PL.nav.year(e, v < now() ? v : 0); };
    const bus = PL.bus.on('year', (L) => { if (L.includes(e)) { listen(); paint(true); } });
    el.addEventListener('click', tap); listen();
    return {
      get M() { return model(y()); },
      get y() { return old(); },
      ok: (col) => need(col, y()).every(S.loaded),
      sw() {
        const from = src ? src() : [S], L = list(from); if (L.length < 2) return '';
        /* ως πότε είναι τα νούμερα της σελίδας: το πιο παλιό από όσα δείχνει */
        const K = cols.filter((c) => c !== 'items'), d = from.flatMap((s) => (K.length ? K : ['cats']).map((c) => view(s, y()).date(c))).filter(Boolean).sort()[0] || '';
        const sub = d.slice(5) === '12-31' ? 'όπως έκλεισε στις ' + u.fd(d) : d ? 'στοιχεία έως ' + u.fd(d) : 'δεν ήρθε ακόμα ενημέρωση';
        return `<div class="yr${old() ? ' old' : ''}"><span><b>${old() ? 'Βλέπεις το ' + y() : 'Φέτος'}</b><small>${sub}</small></span><div class="segs" role="group" aria-label="Χρονιά">${L.map((x) => `<button data-yr="${x}" class="${x === y() ? 'on' : ''}" aria-pressed="${x === y()}">${x}</button>`).join('')}</div></div>`;
      },
      off() { mark(0); offs.forEach((f) => f()); bus(); el.removeEventListener('click', tap); },
    };
  }
  PL.year = { now, view, KEPT, cust, shelf, need, list, model, words, page };
})();
